import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/layout/Navbar";
import { ShieldCheck, Clock, AlertTriangle, CheckCircle2, ArrowRight } from "lucide-react";
import { AutoSettleButton, DisputeResolutionButtons } from "./EscrowAdminActions";

export const dynamic = "force-dynamic";

function formatRemainingTime(expiresAt: Date | null, now: Date) {
  if (!expiresAt) return "لم تبدأ المهلة بعد";
  const diffMs = expiresAt.getTime() - now.getTime();
  if (diffMs <= 0) return "انتهت المهلة (جاهز للتسوية)";
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours} ساعة و ${minutes} دقيقة`;
}

export default async function AdminEscrowPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const adminUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });
  if (adminUser?.role !== "ADMIN") redirect("/");

  const { tab = "all" } = await searchParams;
  const now = new Date();

  const orders = await prisma.escrowOrder.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      buyer: { select: { id: true, name: true, username: true } },
      seller: { select: { id: true, name: true, username: true } },
      product: { select: { title: true } },
      dispute: true,
      auditLogs: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });

  const awaitingDelivery = orders.filter((o) => o.status === "PAID_AWAITING_DELIVERY");
  const inGuarantee = orders.filter(
    (o) => o.status === "IN_GUARANTEE_48H" && o.guaranteeExpiresAt && o.guaranteeExpiresAt > now
  );
  const expiredGuarantee = orders.filter(
    (o) => o.status === "IN_GUARANTEE_48H" && o.guaranteeExpiresAt && o.guaranteeExpiresAt <= now
  );
  const disputed = orders.filter((o) => o.status === "DISPUTED");
  const settledOrRefunded = orders.filter(
    (o) => o.status === "COMPLETED_SETTLED" || o.status === "REFUNDED"
  );

  const pendingSellerFunds = orders
    .filter((o) => ["PAID_AWAITING_DELIVERY", "IN_GUARANTEE_48H", "DISPUTED"].includes(o.status))
    .reduce((sum, o) => sum + o.sellerNetAmount, 0);

  const filteredOrders =
    tab === "awaiting"
      ? awaitingDelivery
      : tab === "guarantee"
      ? inGuarantee
      : tab === "expired"
      ? expiredGuarantee
      : tab === "disputed"
      ? disputed
      : tab === "settled"
      ? settledOrRefunded
      : orders;

  return (
    <div className="min-h-screen bg-[#09090b] text-white" dir="rtl">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/admin"
              className="mb-2 inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
            >
              <ArrowRight className="h-3.5 w-3.5" /> العودة للوحة الإدارة
            </Link>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold">
              <ShieldCheck className="h-6 w-6 text-emerald-400" />
              إدارة ضمان السوق الحر 48H والنزاعات
            </h1>
          </div>
          <AutoSettleButton />
        </div>

        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <span className="text-xs text-zinc-400">إجمالي الطلبات المدفوعة</span>
            <p className="mt-1 text-2xl font-extrabold text-white">{orders.length}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <span className="text-xs text-zinc-400">بانتظار التسليم</span>
            <p className="mt-1 text-2xl font-extrabold text-amber-400">{awaitingDelivery.length}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <span className="text-xs text-zinc-400">داخل ضمان 48 ساعة</span>
            <p className="mt-1 text-2xl font-extrabold text-violet-400">{inGuarantee.length}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <span className="text-xs text-zinc-400">انتهت مهلة ضمانها</span>
            <p className="mt-1 text-2xl font-extrabold text-emerald-400">{expiredGuarantee.length}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <span className="text-xs text-zinc-400">الشكاوى والنزاعات</span>
            <p className="mt-1 text-2xl font-extrabold text-rose-400">{disputed.length}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <span className="text-xs text-zinc-400">مستحقات البائعين المعلقة</span>
            <p className="mt-1 text-xl font-extrabold text-indigo-400">
              {pendingSellerFunds.toFixed(2)} ر.س
            </p>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { id: "all", label: `الكل (${orders.length})` },
            { id: "awaiting", label: `بانتظار التسليم (${awaitingDelivery.length})` },
            { id: "guarantee", label: `فترة ضمان 48H (${inGuarantee.length})` },
            { id: "expired", label: `انتهت المهلة (${expiredGuarantee.length})` },
            { id: "disputed", label: `النزاعات المفتوحة (${disputed.length})` },
            { id: "settled", label: `المسوّاة والمستردة (${settledOrRefunded.length})` },
          ].map((item) => (
            <Link
              key={item.id}
              href={`/admin/escrow?tab=${item.id}`}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === item.id
                  ? "bg-violet-600 text-white"
                  : "border border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
        {filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 p-12 text-center text-sm text-zinc-400">
            لا توجد طلبات في هذا القسم حالياً.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-zinc-800 px-2.5 py-1 font-mono text-xs text-zinc-300">
                        #{order.orderNumber.slice(-8)}
                      </span>
                      <span className="rounded-lg bg-violet-500/15 px-2.5 py-1 text-xs font-bold text-violet-300">
                        {order.status}
                      </span>
                      <span className="text-xs text-zinc-400">
                        مزود الدفع: {order.paymentProvider} ({order.settlementStatus})
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-white">
                      {order.product?.title || "طلب رقمي مضمون"}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-zinc-400">
                      <span>
                        المشتري:{" "}
                        <Link href={`/admin/users/${order.buyer.id}`} className="text-violet-400 hover:underline">
                          {order.buyer.name}
                        </Link>
                      </span>
                      <span>
                        البائع:{" "}
                        <Link href={`/admin/users/${order.seller.id}`} className="text-indigo-400 hover:underline">
                          {order.seller.name}
                        </Link>
                      </span>
                      {order.status === "IN_GUARANTEE_48H" && (
                        <span className="flex items-center gap-1 font-bold text-amber-400">
                          <Clock className="h-3.5 w-3.5" />
                          الوقت المتبقي: {formatRemainingTime(order.guaranteeExpiresAt, now)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-left text-xs">
                    <p className="text-zinc-400">
                      الإجمالي: <strong className="text-white">{order.totalAmount} ر.س</strong>
                    </p>
                    <p className="text-emerald-400">
                      حصة البائع (90%): <strong>{order.sellerNetAmount} ر.س</strong>
                    </p>
                    <p className="text-zinc-400">
                      عمولة المنصة (10%): {order.platformCommission} ر.س
                    </p>
                  </div>
                </div>

                {order.dispute && (
                  <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-950/15 p-4 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-rose-400">
                      <AlertTriangle className="h-4 w-4" />
                      شكوى مفتوحة ({order.dispute.status})
                    </div>
                    <p className="mt-1 text-zinc-200">
                      <strong>سبب المشتري:</strong> {order.dispute.reason}
                    </p>
                    {order.dispute.sellerResponse && (
                      <p className="mt-1 text-zinc-200">
                        <strong>رد البائع:</strong> {order.dispute.sellerResponse}
                      </p>
                    )}
                    {order.dispute.appealNote && (
                      <p className="mt-1 text-amber-300">
                        <strong>اعتراض ({order.dispute.appealedBy}):</strong> {order.dispute.appealNote}
                      </p>
                    )}
                    {order.dispute.adminDecision && (
                      <p className="mt-1 flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {order.dispute.adminDecision}
                      </p>
                    )}
                  </div>
                )}

                {["IN_GUARANTEE_48H", "DISPUTED", "PAID_AWAITING_DELIVERY"].includes(order.status) && (
                  <DisputeResolutionButtons orderId={order.id} />
                )}

                {order.auditLogs.length > 0 && (
                  <div className="mt-3 rounded-xl bg-zinc-950/60 p-3 text-[11px] text-zinc-400">
                    <p className="mb-1 font-bold text-zinc-300">سجل العمليات والتوقيتات:</p>
                    <ul className="space-y-1">
                      {order.auditLogs.map((log) => (
                        <li key={log.id}>
                          • [{new Date(log.createdAt).toLocaleString("ar-SA")}] ({log.actorRole}): {log.details}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
