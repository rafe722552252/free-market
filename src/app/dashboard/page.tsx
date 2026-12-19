import { redirect } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PlusCircle, Package, Globe, Wallet, Eye, Sparkles, FileText } from "lucide-react";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      products: { orderBy: { createdAt: "desc" } },
      websites: { orderBy: { createdAt: "desc" } },
      requests: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!user) redirect("/login");

  const now = new Date();
  const totalViews =
    user.products.reduce((acc, p) => acc + p.views, 0) +
    user.websites.reduce((acc, w) => acc + w.views, 0);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-extrabold text-white">مرحباً، {user.name}</h1>
            <p className="text-sm text-zinc-400">متابعة منتجاتك الرقمية، مواقعك، طلباتك، وأرباحك</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard/products/new"
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-500 transition"
            >
              <PlusCircle className="h-4 w-4" /> إضافة منتج رقمي
            </Link>
            <Link
              href="/dashboard/websites/new"
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 transition"
            >
              <Globe className="h-4 w-4" /> إضافة موقع إلكتروني
            </Link>
                        <Link
              href="/dashboard/withdrawals"
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 transition"
            >
              سحب الأرباح
            </Link>
            <Link
              href="/dashboard/settings"
              className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-zinc-700 transition"
            >
              إعدادات الحساب
            </Link>

          </div>
        </div>

        <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs font-medium">الرصيد المتاح</span>
              <Wallet className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-white">{user.balance.toFixed(2)} ر.س</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs font-medium">المنتجات المعروضة</span>
              <Package className="h-4 w-4 text-violet-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-white">{user.products.length}</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs font-medium">المواقع المعروضة</span>
              <Globe className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-white">{user.websites.length}</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs font-medium">إجمالي المشاهدات</span>
              <Eye className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-white">{totalViews}</p>
          </div>
        </div>

        <section className="mb-10">
          <h2 className="mb-4 text-lg font-bold text-white">منتجاتي الرقمية ({user.products.length})</h2>
          {user.products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
              لم تقم بإضافة أي منتج رقمي بعد.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {user.products.map((product) => {
                const isExpired = product.expiresAt <= now;
                const isPromoted = product.promotedUntil && product.promotedUntil > now;
                return (
                  <div key={product.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 flex flex-col justify-between">
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs text-zinc-400">{product.category}</span>
                        <div className="flex items-center gap-1.5">
                          {isPromoted && (
                            <span className="flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-400">
                              <Sparkles className="h-3 w-3" /> مُروَّج
                            </span>
                          )}
                          <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${isExpired ? "bg-red-500/15 text-red-400" : "bg-emerald-500/15 text-emerald-400"}`}>
                            {isExpired ? "منتهي" : "نشط"}
                          </span>
                        </div>
                      </div>
                      <h3 className="font-bold text-white">{product.title}</h3>
                      <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{product.description}</p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-3 text-xs text-zinc-400">
                      <span>السعر: <strong className="text-white">{product.price} ر.س</strong></span>
                      <span>المشاهدات: {product.views}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="mb-10">
          <h2 className="mb-4 text-lg font-bold text-white">مواقعي المعروضة ({user.websites.length})</h2>
          {user.websites.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
              لم تقم بإضافة أي موقع إلكتروني بعد.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {user.websites.map((site) => (
                <div key={site.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 flex flex-col justify-between">
                  <div>
                    <span className="text-xs text-zinc-400">{site.category}</span>
                    <h3 className="mt-1 font-bold text-white">{site.name}</h3>
                    <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{site.description}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-3 text-xs text-zinc-400">
                    <span>{site.listingType === "SALE" ? `للبيع: ${site.price} ر.س` : "للتسويق"}</span>
                    <span>المشاهدات: {site.views}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-lg font-bold text-white flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-400" /> طلباتي المنشورة ({user.requests.length})
          </h2>
          {user.requests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
              لم تقم بنشر أي طلب بعد.
            </div>
          ) : (
            <div className="space-y-3">
              {user.requests.map((req) => (
                <div key={req.id} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
                  <div>
                    <h3 className="font-bold text-white">{req.title}</h3>
                    <span className="text-xs text-zinc-400">الميزانية: {req.budget} ر.س</span>
                  </div>
                  <Link href={`/requests/${req.id}`} className="text-xs font-bold text-emerald-400 hover:underline">
                    عرض الطلب
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
