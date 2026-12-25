import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import Navbar from "@/components/layout/Navbar";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPlatformPricing } from "@/lib/pricing";
import { Trash2, ShieldCheck, Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (role !== "ADMIN") redirect("/");

  const [
    usersCount,
    productsCount,
    websitesCount,
    requestsCount,
    disputesCount,
    transactions,
    settings,
    users,
    products,
    websites,
    requests,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.product.count(),
    prisma.website.count(),
    prisma.request.count(),
    prisma.escrowOrder.count({ where: { status: "DISPUTED" } }),
    prisma.transaction.findMany({ where: { status: "COMPLETED" } }),
    getPlatformPricing(),
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.product.findMany({ include: { seller: true }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.website.findMany({ include: { owner: true }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.request.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 30 }),
  ]);

  const platformRevenue = transactions.reduce((sum, t) => sum + t.platformFee, 0);

  async function updateSettings(formData: FormData) {
    "use server";
    const s = await auth();
    if ((s?.user as { role?: string } | undefined)?.role !== "ADMIN") return;
    await prisma.systemSettings.update({
      where: { id: "default" },
      data: {
        productDailyFee: Number(formData.get("productDailyFee")),
        productPromoDaily: Number(formData.get("productPromoDaily")),
        websiteDailyFee: Number(formData.get("websiteDailyFee")),
        websitePromoDaily: Number(formData.get("websitePromoDaily")),
        commissionPercent: Number(formData.get("commissionPercent")),
      },
    });
    revalidatePath("/admin");
  }

  async function adminDeleteProduct(formData: FormData) {
    "use server";
    const s = await auth();
    if ((s?.user as { role?: string } | undefined)?.role !== "ADMIN") return;
    await prisma.product.delete({ where: { id: String(formData.get("id")) } });
    revalidatePath("/admin");
    revalidatePath("/products");
  }

  async function adminDeleteWebsite(formData: FormData) {
    "use server";
    const s = await auth();
    if ((s?.user as { role?: string } | undefined)?.role !== "ADMIN") return;
    await prisma.website.delete({ where: { id: String(formData.get("id")) } });
    revalidatePath("/admin");
    revalidatePath("/websites");
  }

  async function adminDeleteRequest(formData: FormData) {
    "use server";
    const s = await auth();
    if ((s?.user as { role?: string } | undefined)?.role !== "ADMIN") return;
    await prisma.request.delete({ where: { id: String(formData.get("id")) } });
    revalidatePath("/admin");
    revalidatePath("/requests");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl px-4 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-extrabold text-white">لوحة تحكم الإدارة</h1>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/admin/escrow"
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 transition"
            >
              <ShieldCheck className="h-4 w-4" />
              إدارة ضمان 48H والنزاعات
              {disputesCount > 0 && (
                <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                  {disputesCount}
                </span>
              )}
            </Link>
            <Link
              href="/admin/users"
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-violet-500 transition"
            >
              <Users className="h-4 w-4" />
              إدارة المستخدمين والملفات الشاملة
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <p className="text-xs text-zinc-400">المستخدمون</p>
            <p className="text-2xl font-extrabold text-white mt-1">{usersCount}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <p className="text-xs text-zinc-400">المنتجات</p>
            <p className="text-2xl font-extrabold text-white mt-1">{productsCount}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <p className="text-xs text-zinc-400">المواقع</p>
            <p className="text-2xl font-extrabold text-white mt-1">{websitesCount}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <p className="text-xs text-zinc-400">الطلبات</p>
            <p className="text-2xl font-extrabold text-white mt-1">{requestsCount}</p>
          </div>
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
            <p className="text-xs text-amber-300">أرباح المنصة</p>
            <p className="text-2xl font-extrabold text-amber-400 mt-1">{platformRevenue.toFixed(2)} ر.س</p>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="text-lg font-bold text-white mb-4">التحكم بالأسعار ونسبة العمولة</h2>
          <form action={updateSettings} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs text-zinc-400">نشر منتج/يوم</label>
              <input name="productDailyFee" type="number" step="0.01" defaultValue={settings.productDailyFee} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white mt-1" />
            </div>
            <div>
              <label className="text-xs text-zinc-400">ترويج منتج/يوم</label>
              <input name="productPromoDaily" type="number" step="0.01" defaultValue={settings.productPromoDaily} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white mt-1" />
            </div>
            <div>
              <label className="text-xs text-zinc-400">نشر موقع/يوم</label>
              <input name="websiteDailyFee" type="number" step="0.01" defaultValue={settings.websiteDailyFee} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white mt-1" />
            </div>
            <div>
              <label className="text-xs text-zinc-400">ترويج موقع/يوم</label>
              <input name="websitePromoDaily" type="number" step="0.01" defaultValue={settings.websitePromoDaily} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white mt-1" />
            </div>
            <div>
              <label className="text-xs text-zinc-400">نسبة العمولة %</label>
              <input name="commissionPercent" type="number" step="0.1" defaultValue={settings.commissionPercent} className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white mt-1" />
            </div>
            <div className="flex items-end">
              <button type="submit" className="w-full rounded-xl bg-amber-500 py-2 text-sm font-bold text-zinc-950 hover:bg-amber-400">
                حفظ الإعدادات
              </button>
            </div>
          </form>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="text-lg font-bold text-white mb-4">إدارة المنتجات ({products.length})</h2>
          <div className="space-y-2 text-sm">
            {products.map((p) => (
              <div key={p.id} className="flex items-center justify-between border-b border-zinc-800/60 py-2.5">
                <div>
                  <span className="font-bold text-white">{p.title}</span>
                  <span className="mr-2 text-xs text-zinc-400">({p.price} ر.س — البائع: {p.seller.name})</span>
                </div>
                <form action={adminDeleteProduct}>
                  <input type="hidden" name="id" value={p.id} />
                  <button type="submit" className="flex items-center gap-1 rounded-lg bg-red-500/10 px-3 py-1 text-xs text-red-400 hover:bg-red-500 hover:text-white transition">
                    <Trash2 className="h-3.5 w-3.5" /> حذف المنتج
                  </button>
                </form>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="text-lg font-bold text-white mb-4">إدارة المواقع ({websites.length})</h2>
          <div className="space-y-2 text-sm">
            {websites.map((w) => (
              <div key={w.id} className="flex items-center justify-between border-b border-zinc-800/60 py-2.5">
                <div>
                  <span className="font-bold text-white">{w.name}</span>
                  <span className="mr-2 text-xs text-zinc-400">(المالك: {w.owner.name})</span>
                </div>
                <form action={adminDeleteWebsite}>
                  <input type="hidden" name="id" value={w.id} />
                  <button type="submit" className="flex items-center gap-1 rounded-lg bg-red-500/10 px-3 py-1 text-xs text-red-400 hover:bg-red-500 hover:text-white transition">
                    <Trash2 className="h-3.5 w-3.5" /> حذف الموقع
                  </button>
                </form>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="text-lg font-bold text-white mb-4">إدارة الطلبات ({requests.length})</h2>
          <div className="space-y-2 text-sm">
            {requests.map((r) => (
              <div key={r.id} className="flex items-center justify-between border-b border-zinc-800/60 py-2.5">
                <div>
                  <span className="font-bold text-white">{r.title}</span>
                  <span className="mr-2 text-xs text-zinc-400">({r.budget} ر.س — صاحب الطلب: {r.user.name})</span>
                </div>
                <form action={adminDeleteRequest}>
                  <input type="hidden" name="id" value={r.id} />
                  <button type="submit" className="flex items-center gap-1 rounded-lg bg-red-500/10 px-3 py-1 text-xs text-red-400 hover:bg-red-500 hover:text-white transition">
                    <Trash2 className="h-3.5 w-3.5" /> حذف الطلب
                  </button>
                </form>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="text-lg font-bold text-white mb-4">أحدث المستخدمين المسجلين</h2>
          <ul className="space-y-2 text-sm text-zinc-300">
            {users.map((u) => (
              <li key={u.id} className="flex items-center justify-between border-b border-zinc-800 py-2">
                <span>
                  {u.name} (@{u.username}) — {u.email} [{u.role}]
                </span>
                <Link
                  href={`/admin/users/${u.id}`}
                  className="rounded-lg bg-violet-600/20 px-3 py-1 text-xs font-bold text-violet-300 hover:bg-violet-600 hover:text-white transition"
                >
                  فتح الملف الشامل
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
