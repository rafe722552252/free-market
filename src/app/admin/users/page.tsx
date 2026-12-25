import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/layout/Navbar";
import { Users, Search, ShieldCheck, ArrowRight, Eye } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const adminUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });
  if (adminUser?.role !== "ADMIN") redirect("/");

  const { q = "", status = "ALL" } = await searchParams;
  const query = q.trim();

  const users = await prisma.user.findMany({
    where: {
      AND: [
        status !== "ALL" ? { accountStatus: status as "ACTIVE" | "SUSPENDED" | "BANNED" } : {},
        query
          ? {
              OR: [
                { name: { contains: query, mode: "insensitive" } },
                { username: { contains: query, mode: "insensitive" } },
                { email: { contains: query, mode: "insensitive" } },
                { phone: { contains: query } },
              ],
            }
          : {},
      ],
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      phone: true,
      role: true,
      accountStatus: true,
      isVerified: true,
      createdAt: true,
      reviews: { select: { rating: true } },
      _count: {
        select: {
          escrowSales: true,
          escrowPurchases: true,
          openedDisputes: true,
          adminNotesReceived: { where: { isViolation: true } },
        },
      },
    },
  });

  return (
    <div className="min-h-screen bg-[#09090b] text-white" dir="rtl">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-6">
          <Link
            href="/admin"
            className="mb-2 inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
          >
            <ArrowRight className="h-3.5 w-3.5" /> العودة للوحة الإدارة
          </Link>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold">
            <Users className="h-6 w-6 text-violet-400" />
            إدارة المستخدمين ({users.length})
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            بيانات سرية مخصصة للمسؤولين المصرح لهم فقط — يتم تسجيل كل عملية وصول في سجل التدقيق
          </p>
        </div>

        {/* شريط البحث والتصفية */}
        <form className="mb-6 flex flex-wrap gap-3">
          <div className="flex flex-1 items-center rounded-xl border border-zinc-800 bg-zinc-900/70 px-3">
            <Search className="h-4 w-4 text-zinc-400" />
            <input
              type="text"
              name="q"
              defaultValue={query}
              placeholder="ابحث بالاسم، اسم المستخدم، الإيميل، أو رقم الجوال..."
              className="w-full bg-transparent px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>
          <select
            name="status"
            defaultValue={status}
            className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-4 py-2 text-xs text-white"
          >
            <option value="ALL">جميع الحالات</option>
            <option value="ACTIVE">نشط</option>
            <option value="SUSPENDED">موقوف مؤقتاً</option>
            <option value="BANNED">محظور</option>
          </select>
          <button
            type="submit"
            className="rounded-xl bg-violet-600 px-5 py-2 text-xs font-bold text-white hover:bg-violet-500"
          >
            تصفية
          </button>
        </form>

        {/* جدول المستخدمين */}
        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/40">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-900 text-zinc-400">
              <tr>
                <th className="p-4">المستخدم</th>
                <th className="p-4">التواصل (سري)</th>
                <th className="p-4">التوثيق والحالة</th>
                <th className="p-4">النشاط (بيع / شراء)</th>
                <th className="p-4">النزاعات والمخالفات</th>
                <th className="p-4">التقييم وتاريخ التسجيل</th>
                <th className="p-4">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {users.map((u) => {
                const avgRating =
                  u.reviews.length > 0
                    ? (u.reviews.reduce((s, r) => s + r.rating, 0) / u.reviews.length).toFixed(1)
                    : "جديد";

                return (
                  <tr key={u.id} className="hover:bg-zinc-900/70 transition">
                    <td className="p-4">
                      <p className="font-bold text-white">{u.name}</p>
                      <p className="font-mono text-zinc-400">@{u.username}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-zinc-300" dir="ltr">{u.email}</p>
                      <p className="text-zinc-400" dir="ltr">{u.phone || "غير مسجل"}</p>
                    </td>
                    <td className="p-4 space-y-1">
                      <div>
                        {u.isVerified ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-400">
                            <ShieldCheck className="h-3 w-3" /> موثق
                          </span>
                        ) : (
                          <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-400">
                            غير موثق
                          </span>
                        )}
                      </div>
                      <div>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            u.accountStatus === "ACTIVE"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : u.accountStatus === "SUSPENDED"
                              ? "bg-amber-500/15 text-amber-400"
                              : "bg-rose-500/15 text-rose-400"
                          }`}
                        >
                          {u.accountStatus === "ACTIVE"
                            ? "نشط"
                            : u.accountStatus === "SUSPENDED"
                            ? "موقوف"
                            : "محظور"}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="text-emerald-400">مبيعات: {u._count.escrowSales}</p>
                      <p className="text-indigo-400">مشتريات: {u._count.escrowPurchases}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-amber-400">شكاوى: {u._count.openedDisputes}</p>
                      <p className="text-rose-400">مخالفات: {u._count.adminNotesReceived}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-yellow-400">★ {avgRating} ({u.reviews.length})</p>
                      <p className="text-zinc-500">
                        {new Date(u.createdAt).toLocaleDateString("ar-SA")}
                      </p>
                    </td>
                    <td className="p-4">
                      <Link
                        href={`/admin/users/${u.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 font-bold text-white hover:bg-violet-500"
                      >
                        <Eye className="h-3.5 w-3.5" /> الملف الشامل
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
