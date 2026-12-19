import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import Navbar from "@/components/layout/Navbar";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Wallet, ArrowDownToLine } from "lucide-react";

export default async function WithdrawalsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { withdrawals: { orderBy: { createdAt: "desc" } } },
  });
  if (!user) redirect("/login");

  async function requestWithdrawal(formData: FormData) {
    "use server";
    const s = await auth();
    if (!s?.user?.id) return;

    const amount = Number(formData.get("amount"));
    const method = String(formData.get("method"));
    const details = String(formData.get("details")).trim();

    const currentUser = await prisma.user.findUnique({ where: { id: s.user.id } });
    if (!currentUser || amount <= 0 || amount > currentUser.balance || !details) return;

    await prisma.$transaction([
      prisma.user.update({
        where: { id: s.user.id },
        data: { balance: { decrement: amount } },
      }),
      prisma.withdrawal.create({
        data: {
          amount,
          method,
          details,
          userId: s.user.id,
        },
      }),
    ]);

    revalidatePath("/dashboard/withdrawals");
    revalidatePath("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl px-4 py-10 space-y-8">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400">الرصيد القابل للسحب</p>
            <p className="mt-1 text-3xl font-extrabold text-emerald-400">
              {user.balance.toFixed(2)} ر.س
            </p>
          </div>
          <Wallet className="h-10 w-10 text-emerald-400/50" />
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8">
          <h1 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <ArrowDownToLine className="h-5 w-5 text-violet-400" /> طلب سحب أرباح
          </h1>
          <form action={requestWithdrawal} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">المبلغ المطلوب (ر.س)</label>
                <input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="1"
                  max={user.balance}
                  required
                  placeholder="100"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">وسيلة التحويل</label>
                <select
                  name="method"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
                >
                  <option value="تحويل بنكي (IBAN)">تحويل بنكي (IBAN)</option>
                  <option value="STC Pay">STC Pay</option>
                  <option value="برق / urpay">برق / urpay</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">بيانات الحساب (رقم الآيبان أو رقم الجوال واسم المستفيد)</label>
              <input
                name="details"
                type="text"
                required
                placeholder="SA0000000000000000000000 - الاسم الكامل"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              disabled={user.balance <= 0}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-40 transition"
            >
              إرسال طلب السحب
            </button>
          </form>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="text-lg font-bold text-white mb-4">سجل طلبات السحب</h2>
          {user.withdrawals.length === 0 ? (
            <p className="text-xs text-zinc-500">لا توجد طلبات سحب سابقة.</p>
          ) : (
            <div className="space-y-3 text-sm">
              {user.withdrawals.map((w) => (
                <div key={w.id} className="flex items-center justify-between border-b border-zinc-800/60 pb-3">
                  <div>
                    <p className="font-bold text-white">{w.amount} ر.س — {w.method}</p>
                    <p className="text-xs text-zinc-400">{w.details}</p>
                  </div>
                  <span
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      w.status === "APPROVED"
                        ? "bg-emerald-500/15 text-emerald-400"
                        : w.status === "REJECTED"
                        ? "bg-red-500/15 text-red-400"
                        : "bg-amber-500/15 text-amber-400"
                    }`}
                  >
                    {w.status === "APPROVED" ? "تم التحويل" : w.status === "REJECTED" ? "مرفوض" : "قيد المراجعة"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
