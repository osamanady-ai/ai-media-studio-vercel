import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "استوديو توليد الصور والفيديو",
  description: "توليد الصور والفيديوهات من النص باستخدام Next.js و Vercel",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
