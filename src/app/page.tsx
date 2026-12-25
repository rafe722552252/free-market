import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import { prisma } from "@/lib/prisma";
import {
  Search,
  Sparkles,
  Bot,
  Palette,
  LayoutTemplate,
  Code2,
  Globe,
  FileCode,
  ArrowLeft,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const now = new Date();

  const [latestProducts, latestWebsites, latestRequests] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true, expiresAt: { gt: now } },
      orderBy: [{ promotedUntil: "desc" }, { createdAt: "desc" }],
      take: 4,
      include: { seller: { select: { name: true, isVerified: true } } },
    }),
    prisma.website.findMany({
      where: { isActive: true, expiresAt: { gt: now } },
      orderBy: [{ promotedUntil: "desc" }, { createdAt: "desc" }],
      take: 4,
      include: { owner: { select: { name: true, isVerified: true } } },
    }),
    prisma.request.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "desc" },
      take: 4,
      include: { user: { select: { name: true } } },
    }),
  ]);

  const categories = [
    { name: "البرامج والأدوات", icon: FileCode },
    { name: "بوتات ديسكورد", icon: Bot },
    { name: "التصاميم والشعارات", icon: Palette },
    { name: "قوالب المواقع", icon: LayoutTemplate },
    { name: "المشاريع البرمجية", icon: Code2 },
    { name: "المواقع والمتاجر", icon: Globe },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <section className="relative overflow-hidden border-b border-zinc-800/80 bg-gradient-to-b from-violet-950/20 via-[#09090b] to-[#09090b] py-20 px-4">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold text-violet-300">
            <Sparkles className="h-3.5 w-3.5" />
            منصة التجارة الرقمية الأولى للمبدعين والمطورين
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-tight">
            السوق الحر{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">
              FREE MARKET
            </span>
          </h1>
          <p className="mt-4 text-lg text-zinc-400 sm:text-xl">
            كل ما تحتاجه رقمياً، في سوق واحد. بيع وشراء البرامج، البوتات، المواقع الجاهزة، وتنفيذ المشاريع التقنية.
          </p>

          <form action="/search" className="mt-10 mx-auto max-w-2xl">
            <div className="flex items-center rounded-2xl border border-zinc-800 bg-zinc-900/90 p-2 shadow-2xl focus-within:border-violet-500 transition">
              <Search className="mr-3 h-5 w-5 text-zinc-400" />
              <input
                type="text"
                name="q"
                placeholder="ابحث عن بوت ديسكورد، قالب موقع، متجر إلكتروني، أو مبرمج..."
                className="w-full bg-transparent px-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:opacity-90 transition shrink-0"
              >
                بحث
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-14">
        <h2 className="mb-6 text-xl font-bold text-white">تصفح حسب التصنيف</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                href={`/products?category=${encodeURIComponent(cat.name)}`}
                className="group flex flex-col items-center justify-center rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 text-center hover:border-violet-500/50 hover:bg-zinc-900 transition"
              >
                <div className="mb-3 rounded-xl bg-violet-500/10 p-3 text-violet-400 group-hover:bg-violet-600 group-hover:text-white transition">
                  <Icon className="h-6 w-6" />
                </div>
                <span className="text-sm font-semibold text-zinc-200">{cat.name}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">أحدث المنتجات الرقمية</h2>
          <Link href="/products" className="flex items-center gap-1 text-sm font-medium text-violet-400 hover:underline">
            عرض الكل <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        {latestProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/20 p-12 text-center">
            <p className="text-zinc-400">لا توجد منتجات معروضة حالياً. كن أول من يعرض منتجه الرقمي!</p>
            <Link
              href="/dashboard/products/new"
              className="mt-4 inline-block rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 transition"
            >
              أضف منتجاً الآن
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {latestProducts.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.id}`}
                className="group rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 hover:border-violet-500/50 transition"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="rounded-lg bg-zinc-800 px-2.5 py-1 text-xs text-zinc-300">
                    {product.category}
                  </span>
                  {product.promotedUntil && product.promotedUntil > now && (
                    <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-400">
                      مُروَّج
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-white group-hover:text-violet-400 transition line-clamp-1">
                  {product.title}
                </h3>
                <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{product.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-zinc-800/80 pt-3">
                  <span className="text-xs text-zinc-400">{product.seller.name}</span>
                  <span className="text-sm font-extrabold text-violet-400">{product.price} ر.س</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">أحدث المواقع المعروضة</h2>
            <Link href="/websites" className="text-xs font-medium text-violet-400 hover:underline">
              عرض الكل
            </Link>
          </div>
          {latestWebsites.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
              لا توجد مواقع معروضة حالياً.
            </div>
          ) : (
            <div className="space-y-3">
              {latestWebsites.map((site) => (
                <Link
                  key={site.id}
                  href={`/websites/${site.id}`}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 hover:border-violet-500/50 transition"
                >
                  <div>
                    <h3 className="font-bold text-white">{site.name}</h3>
                    <span className="text-xs text-zinc-400">{site.category}</span>
                  </div>
                  <span className="text-sm font-bold text-indigo-400">
                    {site.listingType === "SALE" ? `${site.price} ر.س` : "للتسويق"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">أحدث الطلبات المفتوحة</h2>
            <Link href="/requests" className="text-xs font-medium text-violet-400 hover:underline">
              عرض الكل
            </Link>
          </div>
          {latestRequests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-400">
              لا توجد طلبات مفتوحة حالياً.
            </div>
          ) : (
            <div className="space-y-3">
              {latestRequests.map((req) => (
                <Link
                  key={req.id}
                  href={`/requests/${req.id}`}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 hover:border-violet-500/50 transition"
                >
                  <div>
                    <h3 className="font-bold text-white">{req.title}</h3>
                    <span className="text-xs text-zinc-400">بواسطة {req.user.name}</span>
                  </div>
                  <span className="text-sm font-bold text-emerald-400">{req.budget} ر.س</span>
                </Link>
              ))}
            </div>
          )}
        </div>
            </section>

      <footer className="mt-auto border-t border-zinc-800/80 bg-zinc-950 py-8 text-center text-xs text-zinc-500">
        السوق الحر | FREE MARKET — كل ما تحتاجه رقمياً، في سوق واحد. © 2026
      </footer>
    </div>
  );
}
