"use client";
import { useState } from "react";

type Mode = "image" | "video";

const SIZES = [
  { value: "square_hd", label: "مربع 1:1" },
  { value: "landscape_16_9", label: "عريض 16:9" },
  { value: "portrait_9_16", label: "طولي 9:16" },
];

export default function HomePage() {
  const [mode, setMode] = useState<Mode>("image");
  const [prompt, setPrompt] = useState("");
  const [imageSize, setImageSize] = useState("square_hd");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const [resultMode, setResultMode] = useState<Mode>("image");

  const pollVideo = async (requestId: string) => {
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 4000));
      const res = await fetch(`/api/generate?requestId=${encodeURIComponent(requestId)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل التحقق من حالة الفيديو.");
      if (data.status === "COMPLETED" && data.url) {
        setUrl(data.url);
        setResultMode("video");
        return;
      }
      setStatus(data.status === "IN_QUEUE" ? "الطلب في الطابور..." : "جاري رندرة الفيديو...");
    }
    throw new Error("استغرق الفيديو وقتًا أطول من المتوقع.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setError("");
    setStatus(mode === "image" ? "جاري توليد الصورة..." : "جاري إرسال طلب الفيديو...");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: mode, prompt, imageSize }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حدث خطأ أثناء التوليد.");
      if (mode === "image") {
        setUrl(data.url);
        setResultMode("image");
      } else {
        setStatus("تم إرسال الطلب... جاري متابعة التوليد");
        await pollVideo(data.requestId);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
      setStatus("");
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-2 text-center text-3xl font-bold text-white">استوديو توليد الصور والفيديو</h1>
      <p className="mb-8 text-center text-sm text-zinc-400">اكتب وصف المشهد وحوّله لصورة أو فيديو بالذكاء الاصطناعي</p>
      <div className="grid gap-6 md:grid-cols-12">
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 md:col-span-5">
          <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-zinc-950 p-1">
            <button type="button" onClick={() => setMode("image")} className={`rounded-lg py-2 text-sm font-semibold ${mode === "image" ? "bg-indigo-600 text-white" : "text-zinc-400"}`}>توليد صورة</button>
            <button type="button" onClick={() => setMode("video")} className={`rounded-lg py-2 text-sm font-semibold ${mode === "video" ? "bg-indigo-600 text-white" : "text-zinc-400"}`}>توليد فيديو</button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="اكتب وصف الصورة أو الفيديو هنا..." className="w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-sm text-white focus:border-indigo-500 focus:outline-none" />
            {mode === "image" && (
              <div className="grid grid-cols-3 gap-2">
                {SIZES.map((s) => (
                  <button key={s.value} type="button" onClick={() => setImageSize(s.value)} className={`rounded-lg border py-2 text-xs ${imageSize === s.value ? "border-indigo-500 bg-indigo-500/20 text-indigo-200" : "border-zinc-700 bg-zinc-950 text-zinc-400"}`}>{s.label}</button>
                ))}
              </div>
            )}
            <button type="submit" disabled={loading || !prompt.trim()} className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50">
              {loading ? status || "جاري التنفيذ..." : mode === "image" ? "توليد الصورة" : "توليد الفيديو"}
            </button>
            {error && <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">{error}</div>}
          </form>
        </section>
        <section className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 md:col-span-7">
          {loading ? (
            <p className="text-sm text-zinc-300">{status}</p>
          ) : url ? (
            <div className="w-full space-y-3 text-center">
              {resultMode === "image" ? (
                <img src={url} alt="النتيجة" className="mx-auto max-h-[420px] rounded-lg object-contain" />
              ) : (
                <video src={url} controls autoPlay loop className="mx-auto max-h-[420px] w-full rounded-lg" />
              )}
              <a href={url} target="_blank" rel="noopener noreferrer" download className="inline-block rounded-lg bg-zinc-800 px-4 py-2 text-xs text-white hover:bg-zinc-700">فتح / تحميل الملف</a>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">النتيجة هتظهر هنا</p>
          )}
        </section>
      </div>
    </main>
  );
}
