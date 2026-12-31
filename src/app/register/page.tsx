"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UserPlus, AlertCircle, ShieldCheck } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<"REGISTER" | "VERIFY">("REGISTER");
  const [userId, setUserId] = useState("");
  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    phone: "",
    password: "",
    role: "SELLER",
  });
  const [codes, setCodes] = useState({
    emailCode: "",
    phoneCode: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "فشل إنشاء الحساب");
      } else {
        setUserId(data.userId);
        setStep("VERIFY");
      }
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          email: form.email,
          phone: form.phone.trim(),
          emailCode: codes.emailCode.trim(),
          phoneCode: codes.phoneCode.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "فشل التحقق من الرموز");
      } else {
        router.push("/login?registered=true");
      }
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090b] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 shadow-2xl backdrop-blur">
        <div className="mb-6 text-center">
          <Link href="/" className="inline-block text-2xl font-extrabold text-white">
            السوق الحر <span className="text-violet-500">| FREE MARKET</span>
          </Link>
          <p className="mt-2 text-sm text-zinc-400">
            {step === "REGISTER"
              ? "أنشئ حسابك وابدأ البيع أو الشراء فوراً"
              : "أدخل رموز التحقق المرسلة لبريدك ورقم جوالك"}
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === "REGISTER" ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">الاسم الكامل</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                placeholder="مثال: أحمد العتيبي"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">اسم المستخدم (إنجليزي)</label>
              <input
                type="text"
                required
                dir="ltr"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                placeholder="ahmed_dev"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">البريد الإلكتروني</label>
              <input
                type="email"
                required
                dir="ltr"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                placeholder="name@example.com"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">رقم الجوال (إجباري)</label>
              <input
                type="tel"
                required
                dir="ltr"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                placeholder="05XXXXXXXX"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">نوع الحساب</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="SELLER">بائع منتجات رقمية ومواقع</option>
                <option value="PROVIDER">مقدم خدمات ومبرمج</option>
                <option value="BUYER">مشتري وصاحب مشاريع</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">كلمة المرور</label>
              <input
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/25 hover:opacity-90 disabled:opacity-50 transition"
            >
              <UserPlus className="h-4 w-4" />
              {loading ? "جاري إنشاء الحساب..." : "متابعة للتحقق"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                رمز التحقق المرسل إلى ({form.email})
              </label>
              <input
                type="text"
                required
                maxLength={6}
                dir="ltr"
                value={codes.emailCode}
                onChange={(e) => setCodes({ ...codes, emailCode: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-center text-lg tracking-widest text-white focus:border-violet-500 focus:outline-none"
                placeholder="000000"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                رمز التحقق المرسل إلى الجوال ({form.phone})
              </label>
              <input
                type="text"
                required
                maxLength={6}
                dir="ltr"
                value={codes.phoneCode}
                onChange={(e) => setCodes({ ...codes, phoneCode: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-center text-lg tracking-widest text-white focus:border-violet-500 focus:outline-none"
                placeholder="000000"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/25 hover:opacity-90 disabled:opacity-50 transition"
            >
              <ShieldCheck className="h-4 w-4" />
              {loading ? "جاري التحقق..." : "تأكيد وتفعيل الحساب"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-zinc-400">
          لديك حساب بالفعل؟{" "}
          <Link href="/login" className="font-semibold text-violet-400 hover:underline">
            تسجيل الدخول
          </Link>
        </p>
      </div>
    </div>
  );
}
