import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import { prisma } from "@/lib/prisma";
import { Sparkles, Eye, Search, PlusCircle } from "lucide-react";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; sort?: string }>;
}) {
  const params = await searchParams;
  const now = new Date();

  const where: Record<string, unknown> = {
    isActive: true,
    expiresAt: { gt: now },
  };

  if (params.category && params.category !== "الكل") {
    where.category = params.category;
  }

  if (params.q) {
    where.OR = [
      { title: { contains: params.q, mode: "insensitive" } },
      { description: { contains: params.q, mode: "insensitive" } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    include: {
      seller: { select: { name: true, username: true, isVerified: true } },
    },
    orderBy:
      params.sort === "price_asc"
        ? [{ price: "asc" }]
        : params.sort === "price_desc"
        ? [{ price: "desc" }]
        : params.sort === "views"
        ? [{ views: "desc" }]
        : [{ createdAt: "desc" }],
  });

  const sortedProducts = [...products].sort((a, b) => {
    const aPromoted = a.promotedUntil && a.promotedUntil > now ? 1 : 0;
    const bPromoted = b.promotedUntil && b.promotedUntil > now ? 1 : 0;
    return bPromoted - aPromoted;
  });

  const categories = [
    "الكل",
    "البرامج والأدوات",
    "بوتات ديسكورد",
    "التصاميم والشعارات",
    "قوالب المواقع",
    "المشاريع البرمجية",
    "الملفات والاشتراكات",
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-white">السوق الرقمي</h1>
            <p className="mt-1 text-sm text-zinc-400">
              اكتشف أحدث البرامج، البوتات، القوالب، والأدوات الرقمية الجاهزة
            </p>
          </div>
          <Link
            href="/dashboard/products/new"
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-500 transition"
          >
            <PlusCircle className="h-4 w-4" />
            أضف منتجك
          </Link>
        </div>

        <form className="mb-8 grid grid-cols-1 gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="absolute right-3 top-3 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              name="q"
              defaultValue={params.q || ""}
              placeholder="ابحث باسم المنتج أو الوصف..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2 pr-10 pl-4 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <select
            name="category"
            defaultValue={params.category || "الكل"}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="rounded-xl bg-zinc-800 px-4 py-2 text-sm font-bold text-white hover:bg-violet-600 transition"
          >
            تطبيق الفلتر
          </button>
        </form>

        {sortedProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 py-16 text-center">
            <p className="text-zinc-400">لا توجد منتجات مطابقة لبحثك حالياً.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {sortedProducts.map((product) => {
              const isPromoted = product.promotedUntil && product.promotedUntil > now;
              return (
                <Link
                  key={product.id}
                  href={`/products/${product.id}`}
                  className={`group flex flex-col justify-between rounded-2xl border p-5 transition ${
                    isPromoted
                      ? "border-amber-500/40 bg-gradient-to-b from-amber-500/10 to-zinc-900/60 shadow-lg shadow-amber-500/5"
                      : "border-zinc-800 bg-zinc-900/40 hover:border-violet-500/50"
                  }`}
                >
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-zinc-800 px-2.5 py-1 text-xs text-zinc-300">
                        {product.category}
                      </span>
                      {isPromoted && (
                        <span className="flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-extrabold text-amber-400">
                          <Sparkles className="h-3 w-3" /> مُروَّج
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-white group-hover:text-violet-400 transition line-clamp-1">
                      {product.title}
                    </h3>
                    <p className="mt-2 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-zinc-800/80 pt-3">
                    <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
                      <span>{product.seller.name}</span>
                      <span className="flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" /> {product.views}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-zinc-500">السعر</span>
                      <span className="text-base font-extrabold text-violet-400">
                        {product.price} ر.س
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
