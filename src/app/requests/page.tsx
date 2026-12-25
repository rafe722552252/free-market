import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import { prisma } from "@/lib/prisma";
import { PlusCircle, Clock, MessageSquare } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function RequestsPage() {
  const requests = await prisma.request.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true } },
      _count: { select: { offers: true } },
    },
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-white">قسم الطلبات والمشاريع</h1>
            <p className="text-sm text-zinc-400">
              اطلب منتجاً غير متوفر أو قدّم عرضك لتنفيذ طلبات العملاء
            </p>
          </div>
          <Link
            href="/requests/new"
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-500"
          >
            <PlusCircle className="h-4 w-4" /> نشر طلب جديد
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 py-16 text-center text-zinc-400">
            لا توجد طلبات منشورة حالياً.
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => (
              <Link
                key={req.id}
                href={`/requests/${req.id}`}
                className="block rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 hover:border-emerald-500/50 transition"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <span className="rounded-md bg-zinc-800 px-2.5 py-1 text-xs text-zinc-300">
                      {req.category}
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-white">{req.title}</h3>
                    <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{req.description}</p>
                    <div className="mt-3 flex items-center gap-4 text-xs text-zinc-500">
                      <span>بواسطة: {req.user.name}</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {req.durationDays} أيام
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5" /> {req._count.offers} عروض
                      </span>
                    </div>
                  </div>
                  <div className="text-left">
                    <span className="block text-xs text-zinc-400">الميزانية</span>
                    <span className="text-xl font-extrabold text-emerald-400">
                      {req.budget} ر.س
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
