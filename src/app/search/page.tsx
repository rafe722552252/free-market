import { prisma } from "@/lib/prisma";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() || "";

  const [products, websites, requests] = query
    ? await Promise.all([
        prisma.product.findMany({
          where: {
            isActive: true,
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
              { category: { contains: query, mode: "insensitive" } },
            ],
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.website.findMany({
          where: {
            isActive: true,
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
              { category: { contains: query, mode: "insensitive" } },
            ],
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.request.findMany({
          where: {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
            ],
          },
          orderBy: { createdAt: "desc" },
        }),
      ])
    : [[], [], []];

  const totalResults = products.length + websites.length + requests.length;

  return (
    <div className="min-h-screen bg-[#09090b] text-white" dir="rtl">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-extrabold mb-6">
          نتائج البحث عن: <span className="text-violet-400">"{query}"</span>
        </h1>

        {totalResults === 0 ? (
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-12 text-center text-zinc-400">
            لا توجد نتائج مطابقة لبحثك في المنتجات أو المواقع أو الطلبات حالياً.
          </div>
        ) : (
          <div className="space-y-10">
            {products.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-zinc-200 mb-4">
                  المنتجات الرقمية ({products.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {products.map((item) => (
                    <div
                      key={item.id}
                      className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between"
                    >
                      <div>
                        <h3 className="text-base font-bold mb-2">{item.title}</h3>
                        <p className="text-zinc-400 text-sm mb-4 line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                      <div className="flex justify-between items-center pt-3 border-t border-zinc-800">
                        <span className="text-violet-400 font-bold">
                          {item.price} ر.س
                        </span>
                        <Link
                          href={`/products/${item.id}`}
                          className="bg-violet-600 hover:bg-violet-700 px-4 py-2 rounded-xl text-xs font-bold"
                        >
                          عرض المنتج
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {websites.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-zinc-200 mb-4">
                  المواقع المعروضة ({websites.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {websites.map((site) => (
                    <div
                      key={site.id}
                      className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between"
                    >
                      <div>
                        <h3 className="text-base font-bold mb-2">{site.name}</h3>
                        <p className="text-zinc-400 text-sm mb-4 line-clamp-2">
                          {site.description}
                        </p>
                      </div>
                      <div className="flex justify-between items-center pt-3 border-t border-zinc-800">
                        <span className="text-violet-400 font-bold">
                          {site.price ? `${site.price} ر.س` : "للتسويق"}
                        </span>
                        <Link
                          href={`/websites/${site.id}`}
                          className="bg-violet-600 hover:bg-violet-700 px-4 py-2 rounded-xl text-xs font-bold"
                        >
                          عرض الموقع
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {requests.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-zinc-200 mb-4">
                  الطلبات المفتوحة ({requests.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {requests.map((req) => (
                    <div
                      key={req.id}
                      className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between"
                    >
                      <div>
                        <h3 className="text-base font-bold mb-2">{req.title}</h3>
                        <p className="text-zinc-400 text-sm mb-4 line-clamp-2">
                          {req.description}
                        </p>
                      </div>
                      <div className="flex justify-between items-center pt-3 border-t border-zinc-800">
                        <span className="text-emerald-400 font-bold">
                          الميزانية: {req.budget} ر.س
                        </span>
                        <Link
                          href={`/requests/${req.id}`}
                          className="bg-zinc-800 hover:bg-zinc-700 px-4 py-2 rounded-xl text-xs font-bold"
                        >
                          تفاصيل الطلب
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
