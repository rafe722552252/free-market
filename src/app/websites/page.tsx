import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import { prisma } from "@/lib/prisma";
import { Sparkles, ExternalLink, PlusCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function WebsitesPage() {
  const now = new Date();
  const websites = await prisma.website.findMany({
    where: { isActive: true, expiresAt: { gt: now } },
    include: { owner: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  const sorted = [...websites].sort(
    (a, b) =>
      (b.promotedUntil && b.promotedUntil > now ? 1 : 0) -
      (a.promotedUntil && a.promotedUntil > now ? 1 : 0)
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-white">سوق المواقع الإلكترونية</h1>
            <p className="text-sm text-zinc-400">المتاجر والمواقع الجاهزة المعروضة للبيع أو التسويق</p>
          </div>
          <Link
            href="/dashboard/websites/new"
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            <PlusCircle className="h-4 w-4" /> أضف موقعك
          </Link>
        </div>

        {sorted.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 py-16 text-center text-zinc-400">
            لا توجد مواقع معروضة حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {sorted.map((site) => (
              <div
                key={site.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="rounded-lg bg-zinc-800 px-2.5 py-1 text-xs text-zinc-300">
                      {site.category}
                    </span>
                    {site.promotedUntil && site.promotedUntil > now && (
                      <span className="flex items-center gap-1 rounded-lg bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-400">
                        <Sparkles className="h-3 w-3" /> مُروَّج
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-white">{site.name}</h3>
                  <p className="mt-2 text-xs text-zinc-400 line-clamp-3">{site.description}</p>
                </div>

                <div className="mt-5 border-t border-zinc-800 pt-4 flex items-center justify-between">
                  <span className="text-sm font-extrabold text-indigo-400">
                    {site.listingType === "SALE" ? `${site.price} ر.س` : "للتسويق"}
                  </span>
                  <a
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-zinc-300 hover:text-white"
                  >
                    معاينة <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
