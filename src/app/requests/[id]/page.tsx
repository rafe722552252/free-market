import { notFound, redirect } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const request = await prisma.request.findUnique({
    where: { id },
    include: {
      user: true,
      offers: { include: { provider: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!request) notFound();
  const session = await auth();

  async function submitOffer(formData: FormData) {
    "use server";
    const s = await auth();
    if (!s?.user?.id) redirect("/login");
    await prisma.offer.create({
      data: {
        price: Number(formData.get("price")),
        durationDays: Number(formData.get("durationDays")),
        details: String(formData.get("details")),
        requestId: id,
        providerId: s.user.id,
      },
    });
    redirect(`/requests/${id}`);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl px-4 py-10 space-y-8">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8">
          <div className="flex items-center justify-between mb-3">
            <span className="rounded-md bg-zinc-800 px-3 py-1 text-xs text-zinc-300">
              {request.category}
            </span>
            <span className="text-lg font-extrabold text-emerald-400">
              الميزانية: {request.budget} ر.س
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-white">{request.title}</h1>
          <p className="mt-4 text-sm text-zinc-300 whitespace-pre-line">{request.description}</p>
          {request.websiteSpecs && (
            <div className="mt-4 rounded-xl bg-zinc-950 p-4 text-xs text-zinc-400 whitespace-pre-line">
              {request.websiteSpecs}
            </div>
          )}
        </div>

        {session?.user?.id && session.user.id !== request.userId && (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
            <h2 className="text-lg font-bold text-white mb-4">قدّم عرضك لتنفيذ هذا الطلب</h2>
            <form action={submitOffer} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <input
                  name="price"
                  type="number"
                  required
                  placeholder="سعر العرض (ر.س)"
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
                />
                <input
                  name="durationDays"
                  type="number"
                  required
                  placeholder="مدة التنفيذ بالأيام"
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <textarea
                name="details"
                required
                rows={3}
                placeholder="اشرح خطة التنفيذ..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-violet-500"
              >
                إرسال العرض
              </button>
            </form>
          </div>
        )}

        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white">
            العروض المقدمة ({request.offers.length})
          </h2>
          {request.offers.map((offer) => (
            <div key={offer.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-white">{offer.provider.name}</span>
                <span className="font-extrabold text-violet-400">
                  {offer.price} ر.س — خلال {offer.durationDays} أيام
                </span>
              </div>
              <p className="text-sm text-zinc-400">{offer.details}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
