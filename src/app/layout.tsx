import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { SessionProvider } from "next-auth/react";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "السوق الحر | FREE MARKET",
  description: "كل ما تحتاجه رقمياً، في سوق واحد.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className="dark">
      <body
        className={`${cairo.className} bg-[#09090b] text-zinc-100 antialiased selection:bg-violet-600 selection:text-white`}
      >
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
