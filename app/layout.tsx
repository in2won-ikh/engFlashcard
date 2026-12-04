import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "영어 단어 플래시카드",
  description: "개인용 영어 단어 플래시카드",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full bg-zinc-100 text-zinc-900">{children}</body>
    </html>
  );
}
