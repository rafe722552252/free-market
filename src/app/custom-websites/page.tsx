"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import { Code2 } from "lucide-react";

export default function CustomWebsitesPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    websiteType: "متجر إلكتروني",
    designStyle: "",
    features: "",
    budget: "",
    durationDays: 14,
  });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `إنشاء موقع خاص: ${form.title}`,
        description: `نوع الموقع: ${form.websiteType} | التصميم: ${form.designStyle}`,
        websiteSpecs: form.features,
        category: "إنشاء مواقع خاصة",
        budget: form.budget,
        durationDays: form.durationDays,
        type: "CUSTOM_WEBSITE",
      }),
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
          <div className="mb-2 inline-flex items-center gap-2 text-violet-400 text-sm font-bold">
            <Code2 className="h-4 w-4" /> خدمة تطوير المواقع
          </div>
          <h1 className="text-2xl font-extrabold text-white mb-6">
            اطلب إنشاء موقعك الإلكتروني الخاص
          </h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              required
              placeholder="فكرة أو اسم المشروع"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
            />
            <select
              value={form.websiteType}
              onChange={(e) => setForm({ ...form, websiteType: e.target.value })}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
            >
              <option>متجر إلكتروني</option>
              <option>منصة خدمات</option>
              <option>موقع تعريفي لشركة</option>
              <option>لوحة تحكم أو نظام SaaS</option>
            </select>
            <input
              required
              placeholder="التصميم والألوان المطلوبة"
              value={form.designStyle}
              onChange={(e) => setForm({ ...form, designStyle: e.target.value })}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
            />
            <textarea
              required
              rows={4}
              placeholder="الخصائص والصفحات المطلوبة في الموقع..."
              value={form.features}
              onChange={(e) => setForm({ ...form, features: e.target.value })}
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
            <button
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-bold text-white"
            >
              {loading ? "جاري الإرسال..." : "إرسال طلب إنشاء الموقع"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
