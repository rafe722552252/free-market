"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import {
  Store,
  Globe,
  FileText,
  Code2,
  LogOut,
  Package,
  ShieldCheck,
} from "lucide-react";

export default function Navbar() {
  const { data: session, status } = useSession();
  const user = session?.user as { name?: string; role?: string } | undefined;

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800/80 bg-[#09090b]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white font-bold shadow-lg shadow-violet-600/20 group-hover:scale-105 transition">
            FM
          </div>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-white">
              السوق الحر
            </span>
            <span className="block text-[11px] font-semibold tracking-widest text-violet-400">
              FREE MARKET
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-300">
          <Link href="/products" className="flex items-center gap-1.5 hover:text-violet-400 transition">
            <Store className="h-4 w-4" /> السوق الرقمي
          </Link>
          <Link href="/websites" className="flex items-center gap-1.5 hover:text-violet-400 transition">
            <Globe className="h-4 w-4" /> سوق المواقع
          </Link>
          <Link href="/requests" className="flex items-center gap-1.5 hover:text-violet-400 transition">
            <FileText className="h-4 w-4" /> الطلبات
          </Link>
          <Link href="/custom-websites" className="flex items-center gap-1.5 hover:text-violet-400 transition">
            <Code2 className="h-4 w-4" /> إنشاء موقع خاص
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          {status === "loading" ? null : user ? (
            <>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-400 hover:bg-amber-500/20 transition"
                >
                  <ShieldCheck className="h-4 w-4" /> الإدارة
                </Link>
              )}
              <Link
                href="/dashboard"
                className="flex items-center gap-1.5 rounded-xl bg-zinc-800 px-4 py-2 text-sm font-bold text-white hover:bg-violet-600 transition"
              >
                <Package className="h-4 w-4 text-violet-400" />
                منتجاتي
              </Link>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                title="تسجيل الخروج"
                className="rounded-lg border border-zinc-800 p-2 text-zinc-400 hover:border-red-500/40 hover:text-red-400 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white transition"
              >
                تسجيل الدخول
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:opacity-90 transition"
              >
                إنشاء حساب
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
