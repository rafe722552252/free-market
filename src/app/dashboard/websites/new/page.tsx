"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Calculator, Sparkles } from "lucide-react";

export default function NewWebsitePage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    url: "",
    description: "",
    category: "المتاجر الإلكترونية",
    listingType: "SALE",
    price: "",
    publishDays: 7,
    promoteDays: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const validPromo = Math.min(form.publishDays, Math.max(0, form.promoteDays));
  const total = (form.publishDays * 2.25 + validPromo * 2.5).toFixed(2);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/websites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, promoteDays: validPromo }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "حدث خطأ");
      setLoading(false);
    } else {
      router.push("/websites");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen bg-[#09090b] px-4 py-10">
      <div className="mx-auto max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8">
        <Link href="/dashboard" className="mb-6 inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-white">
          <ArrowRight className="h-4 w-4" /> العودة للوحة التحكم
        </Link>
        <h1 className="text-2xl font-extrabold text-white">إضافة موقع إلكتروني</h1>
        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            required
            placeholder="اسم الموقع"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
          />
          <input
            required
            type="url"
            dir="ltr"
            placeholder="https://example.com"
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
          />
          <div className="grid grid-cols-2 gap-4">
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
            >
              <option>المتاجر الإلكترونية</option>
              <option>مواقع الخدمات</option>
              <option>مواقع الألعاب</option>
              <option>المواقع البرمجية</option>
              <option>المشاريع الرقمية</option>
            </select>
            <select
              value={form.listingType}
              onChange={(e) => setForm({ ...form, listingType: e.target.value })}
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white"
            >
              <option value="SALE">بيع الموقع بالكامل</option>
              <option value="MARKETING">تسويق الموقع</option>
            </select>
          </div>
          {form.listingType === "SALE" && (
            <input
              required
              type="number"
              placeholder="سعر البيع (ر.س)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
            />
          )}
          <textarea
            required
            rows={4}
            placeholder="وصف الموقع..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
          />
          <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-indigo-300">
              <Calculator className="h-4 w-4" /> حاسبة النشر (2.25 ر.س/يوم) والترويج (2.50 ر.س/يوم)
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-zinc-400">أيام النشر</label>
                <input
                  type="number"
                  min="1"
                  value={form.publishDays}
                  onChange={(e) => setForm({ ...form, publishDays: Math.max(1, Number(e.target.value)) })}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-amber-400 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> أيام الترويج
                </label>
                <input
                  type="number"
                  min="0"
                  max={form.publishDays}
                  value={validPromo}
                  onChange={(e) => setForm({ ...form, promoteDays: Math.max(0, Number(e.target.value)) })}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <p className="text-sm font-bold text-white">
              الإجمالي: <span className="text-indigo-400">{total} ر.س</span>
            </p>
          </div>
          <button
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-500"
          >
            {loading ? "جاري النشر..." : `نشر الموقع (${total} ر.س)`}
          </button>
        </form>
      </div>
    </div>
  );
}
