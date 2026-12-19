import { notFound, redirect } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getPlatformPricing } from "@/lib/pricing";
import { ShoppingCart, User, Eye } from "lucide-react";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: { seller: true },
  });
  if (!product) notFound();

  await prisma.product.update({
    where: { id },
    data: { views: { increment: 1 } },
  });

  const session = await auth();

  async function buyProduct() {
    "use server";
    const s = await auth();
    if (!s?.user?.id) redirect("/login");

    const item = await prisma.product.findUnique({ where: { id } });
    if (!item) return;

    const settings = await getPlatformPricing();
    const platformFee = Number(
      ((item.price * settings.commissionPercent) / 100).toFixed(2)
    );
    const netAmount = Number((item.price - platformFee).toFixed(2));

    await prisma.$transaction([
      prisma.transaction.create({
        data: {
          amount: item.price,
          platformFee,
          netAmount,
          type: "PRODUCT_PURCHASE",
          status: "COMPLETED",
          buyerId: s.user.id,
          sellerId: item.sellerId,
          productId: item.id,
        },
      }),
      prisma.user.update({
        where: { id: item.sellerId },
        data: { balance: { increment: netAmount } },
      }),
    ]);

    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl px-4 py-10">
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-8">
          <div className="mb-4 flex items-center justify-between">
            <span className="rounded-lg bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-400">
              {product.category}
            </span>
            <span className="flex items-center gap-1 text-xs text-zinc-400">
              <Eye className="h-4 w-4" /> {product.views + 1} مشاهدة
            </span>
          </div>

          <h1 className="text-3xl font-extrabold text-white">{product.title}</h1>
          <p className="mt-4 text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
            {product.description}
          </p>

          <div className="mt-8 flex flex-col justify-between gap-4 border-t border-zinc-800 pt-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 text-violet-400">
                <User className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">{product.seller.name}</p>
                <p className="text-xs text-zinc-400">@{product.seller.username}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-2xl font-extrabold text-violet-400">
                {product.price} ر.س
              </span>
              {session?.user?.id !== product.sellerId && (
                <form action={buyProduct}>
                  <button
                    type="submit"
                    className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white hover:bg-violet-500 transition"
                  >
                    <ShoppingCart className="h-4 w-4" /> شراء المنتج الآن
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
