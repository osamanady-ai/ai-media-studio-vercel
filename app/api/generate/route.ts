import { NextRequest, NextResponse } from "next/server";
import { fal } from "@fal-ai/client";

const IMAGE_MODEL = process.env.FAL_IMAGE_MODEL || "fal-ai/flux/schnell";
const VIDEO_MODEL = process.env.FAL_VIDEO_MODEL || "fal-ai/ltx-video";

export async function POST(req: NextRequest) {
  try {
    if (!process.env.FAL_KEY) {
      return NextResponse.json({ error: "مفتاح FAL_KEY غير مضاف في Environment Variables على Vercel." }, { status: 500 });
    }
    const body = await req.json();
    const action = body.action === "video" ? "video" : "image";
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) return NextResponse.json({ error: "من فضلك اكتب وصفًا أولًا." }, { status: 400 });

    fal.config({ credentials: process.env.FAL_KEY });

    if (action === "image") {
      const imageSize = typeof body.imageSize === "string" ? body.imageSize : "square_hd";
      const result = await fal.subscribe(IMAGE_MODEL, {
        input: { prompt, image_size: imageSize, num_inference_steps: 4, num_images: 1 },
      });
      const data = result.data as { images?: Array<{ url: string }> };
      const url = data?.images?.[0]?.url;
      if (!url) return NextResponse.json({ error: "لم يتم إرجاع رابط صورة." }, { status: 502 });
      return NextResponse.json({ url, model: IMAGE_MODEL });
    }

    const { request_id } = await fal.queue.submit(VIDEO_MODEL, { input: { prompt } });
    return NextResponse.json({ requestId: request_id, model: VIDEO_MODEL, status: "IN_QUEUE" });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "حدث خطأ غير متوقع." }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    if (!process.env.FAL_KEY) return NextResponse.json({ error: "مفتاح FAL_KEY غير مضاف." }, { status: 500 });
    const requestId = req.nextUrl.searchParams.get("requestId");
    if (!requestId) return NextResponse.json({ error: "معرّف الطلب مفقود." }, { status: 400 });

    fal.config({ credentials: process.env.FAL_KEY });
    const statusRes = await fal.queue.status(VIDEO_MODEL, { requestId, logs: false });

    if (statusRes.status === "COMPLETED") {
      const result = await fal.queue.result(VIDEO_MODEL, { requestId });
      const data = result.data as { video?: { url: string } };
      const url = data?.video?.url;
      if (!url) return NextResponse.json({ status: "FAILED", error: "لم يتم العثور على الفيديو." }, { status: 502 });
      return NextResponse.json({ status: "COMPLETED", url });
    }
    return NextResponse.json({ status: statusRes.status });
  } catch (err: unknown) {
    return NextResponse.json({ status: "FAILED", error: err instanceof Error ? err.message : "خطأ أثناء متابعة الفيديو." }, { status: 500 });
  }
}
