"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";

export default function NewRequestPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "برمجة مواقع",
    budget: "",
    durationDays: 7,
  });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, type: "GENERAL" }),
    });
    if (res.ok) {
      router.push("/requests");
      router.refresh();
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8">
          <h1 className="text-2xl font-extrabold text-white mb-6">نشر طلب جديد</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              required
              placeholder="عنوان الطلب (مثال: أحتاج بوت ديسكورد متكامل)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-4">
              <input
                required
                type="number"
                placeholder="الميزانية (ر.س)"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
              />
              <input
                required
                type="number"
                placeholder="مدة التنفيذ بالأيام"
                value={form.durationDays}
                onChange={(e) => setForm({ ...form, durationDays: Number(e.target.value) })}
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
              />
            </div>
            <textarea
              required
              rows={5}
              placeholder="اشرح تفاصيل طلبك ومواصفاته بدقة..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
            />
            <button
              disabled={loading}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-500"
            >
              {loading ? "جاري النشر..." : "نشر الطلب واستقبال العروض"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
