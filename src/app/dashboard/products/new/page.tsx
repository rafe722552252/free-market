"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Sparkles, Calculator, AlertCircle } from "lucide-react";

export default function NewProductPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    category: "البرامج والأدوات",
    imageUrl: "",
    fileUrl: "",
    publishDays: 7,
    promoteDays: 0,
  });
  const [fees, setFees] = useState({
    publishFee: 0.75,
    promoFee: 1.75,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data) {
          setFees({
            publishFee: Number(data.productDailyFee) || 0.75,
            promoFee: Number(data.productPromoDaily) || 1.75,
          });
        }
      })
      .catch(() => {});
  }, []);

  const validPromoteDays = Math.min(form.publishDays, Math.max(0, form.promoteDays));
  const totalCost = (
    form.publishDays * fees.publishFee +
    validPromoteDays * fees.promoFee
  ).toFixed(2);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          promoteDays: validPromoteDays,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "حدث خطأ أثناء إضافة المنتج");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("فشل الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#09090b] px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/dashboard"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition"
        >
          <ArrowRight className="h-4 w-4" /> العودة للوحة التحكم
        </Link>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold text-white">إضافة منتج رقمي جديد</h1>
          <p className="mt-1 text-sm text-zinc-400">اعرض منتجك في السوق الرقمي وحدد مدة النشر والترويج</p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">اسم المنتج</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                placeholder="مثال: بوت ديسكورد لإدارة السيرفرات المتكامل"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">التصنيف</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                >
                  <option value="البرامج والأدوات">البرامج والأدوات</option>
                  <option value="بوتات ديسكورد">بوتات ديسكورد</option>
                  <option value="التصاميم والشعارات">التصاميم والشعارات</option>
                  <option value="قوالب المواقع">قوالب المواقع</option>
                  <option value="المشاريع البرمجية">المشاريع البرمجية</option>
                  <option value="الملفات والاشتراكات">الملفات والاشتراكات</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">سعر البيع (ر.س)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  placeholder="49.00"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">وصف المنتج ومميزاته</label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                placeholder="اشرح تفاصيل المنتج وطريقة استخدامه..."
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">رابط صورة معاينة (اختياري)</label>
                <input
                  type="url"
                  dir="ltr"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  placeholder="https://..."
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">رابط تحميل المنتج بعد الشراء</label>
                <input
                  type="url"
                  dir="ltr"
                  value={form.fileUrl}
                  onChange={(e) => setForm({ ...form, fileUrl: e.target.value })}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="rounded-2xl border border-violet-500/30 bg-violet-950/15 p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-violet-300">
                <Calculator className="h-4 w-4" />
                حاسبة مدة النشر والترويج
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-zinc-300">
                    مدة النشر بالأيام ({fees.publishFee} ر.س / يوم)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    required
                    value={form.publishDays}
                    onChange={(e) =>
                      setForm({ ...form, publishDays: Math.max(1, Number(e.target.value)) })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    أيام الترويج بأعلى القسم ({fees.promoFee} ر.س / يوم)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={form.publishDays}
                    value={validPromoteDays}
                    onChange={(e) =>
                      setForm({ ...form, promoteDays: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-violet-500/20 pt-3 text-sm">
                <span className="text-zinc-300">إجمالي رسوم النشر والترويج:</span>
                <span className="text-lg font-extrabold text-violet-400">{totalCost} ر.س</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/25 hover:opacity-90 disabled:opacity-50 transition"
            >
              {loading ? "جاري النشر..." : `نشر المنتج الآن (${totalCost} ر.س)`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
