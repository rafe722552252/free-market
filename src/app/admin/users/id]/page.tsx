import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/layout/Navbar";
import { ArrowRight, ShieldCheck, AlertTriangle, Award } from "lucide-react";
import {
  UserStatusControls,
  AddAdminNoteForm,
  ProductModerationButton,
} from "./UserAdminControls";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const adminUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });
  if (adminUser?.role !== "ADMIN") redirect("/");

  const { id } = await params;
  const { tab = "profile" } = await searchParams;

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      products: { orderBy: { createdAt: "desc" } },
      websites: { orderBy: { createdAt: "desc" } },
      requests: { orderBy: { createdAt: "desc" } },
      escrowSales: {
        orderBy: { createdAt: "desc" },
        include: { product: { select: { title: true } }, dispute: true },
      },
      escrowPurchases: {
        orderBy: { createdAt: "desc" },
        include: { product: { select: { title: true } }, dispute: true },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: { reviewer: { select: { name: true } } },
      },
      reports: { orderBy: { createdAt: "desc" } },
      adminNotesReceived: {
        orderBy: { createdAt: "desc" },
        include: { admin: { select: { name: true } } },
      },
    },
  });

  if (!user) notFound();

  await prisma.adminAuditLog.create({
    data: {
      adminId: session.user.id,
      action: "VIEW_SENSITIVE_USER_PROFILE",
      targetType: "USER",
      targetId: user.id,
      details: `اطلع المشرف على الملف الإداري الشامل والبيانات الشخصية للمستخدم (${user.username})`,
    },
  });

  const adminHistory = await prisma.adminAuditLog.findMany({
    where: { targetId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { admin: { select: { name: true } } },
  });

  const totalSalesAmount = user.escrowSales
    .filter((o) => o.status === "COMPLETED_SETTLED")
    .reduce((s, o) => s + o.totalAmount, 0);
  const sellerNetEarned = user.escrowSales
    .filter((o) => o.status === "COMPLETED_SETTLED")
    .reduce((s, o) => s + o.sellerNetAmount, 0);
  const platformCommissions = user.escrowSales
    .filter((o) => o.status === "COMPLETED_SETTLED")
    .reduce((s, o) => s + o.platformCommission, 0);
  const pendingSellerFunds = user.escrowSales
    .filter((o) => ["PAID_AWAITING_DELIVERY", "IN_GUARANTEE_48H", "DISPUTED"].includes(o.status))
    .reduce((s, o) => s + o.sellerNetAmount, 0);
  const refundedAmount = [...user.escrowSales, ...user.escrowPurchases]
    .filter((o) => o.status === "REFUNDED")
    .reduce((s, o) => s + o.totalAmount, 0);
  const totalPurchasesAmount = user.escrowPurchases
    .filter((o) => o.status !== "REFUNDED")
    .reduce((s, o) => s + o.totalAmount, 0);

  const activeProducts = user.products.filter((p) => p.isActive && p.moderationStatus === "APPROVED");
  const hiddenProducts = user.products.filter((p) => !p.isActive || p.moderationStatus !== "APPROVED");
  const totalViews = user.products.reduce((s, p) => s + p.views, 0);
  const disputesCount =
    user.escrowSales.filter((o) => o.dispute).length +
    user.escrowPurchases.filter((o) => o.dispute).length;
  const violations = user.adminNotesReceived.filter((n) => n.isViolation);
  return (
    <div className="min-h-screen bg-[#09090b] text-white" dir="rtl">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/admin/users"
              className="mb-2 inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
            >
              <ArrowRight className="h-3.5 w-3.5" /> العودة لإدارة المستخدمين
            </Link>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold">{user.name}</h1>
              <span className="font-mono text-sm text-zinc-400">@{user.username}</span>
              {user.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-400">
                  <ShieldCheck className="h-3.5 w-3.5" /> حساب موثق
                </span>
              )}
            </div>
          </div>
          <a
            href={`mailto:${user.email}`}
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800"
          >
            التواصل مع المستخدم عبر البريد
          </a>
        </div>

        <div className="mb-6 flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
          {[
            { id: "profile", label: "أولاً: المعلومات الشخصية" },
            { id: "listings", label: `ثانياً: المنتجات والإعلانات (${user.products.length})` },
            { id: "finance", label: "ثالثاً: العمليات المالية" },
            { id: "trust", label: `رابعاً: الثقة والمخالفات (${violations.length})` },
            { id: "actions", label: "خامساً: أدوات الإدارة والتدقيق" },
          ].map((t) => (
            <Link
              key={t.id}
              href={`/admin/users/${user.id}?tab=${t.id}`}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? "bg-violet-600 text-white"
                  : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>

        {tab === "profile" && (
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            <div>
              <span className="text-zinc-400">الاسم الكامل</span>
              <p className="mt-1 text-sm font-bold text-white">{user.name}</p>
            </div>
            <div>
              <span className="text-zinc-400">اسم المستخدم</span>
              <p className="mt-1 font-mono text-sm text-white">@{user.username}</p>
            </div>
            <div>
              <span className="text-zinc-400">البريد الإلكتروني (سري)</span>
              <p className="mt-1 text-sm text-white" dir="ltr">{user.email}</p>
            </div>
            <div>
              <span className="text-zinc-400">رقم الجوال (سري)</span>
              <p className="mt-1 text-sm text-white" dir="ltr">{user.phone || "غير مسجل"}</p>
            </div>
            <div>
              <span className="text-zinc-400">تاريخ التسجيل</span>
              <p className="mt-1 text-sm text-white">
                {new Date(user.createdAt).toLocaleString("ar-SA")}
              </p>
            </div>
            <div>
              <span className="text-zinc-400">حالة الحساب</span>
              <p className="mt-1 text-sm font-bold text-emerald-400">
                {user.accountStatus} {user.suspensionReason ? `(${user.suspensionReason})` : ""}
              </p>
            </div>
          </div>
        )}
        {tab === "listings" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-xs">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">المنتجات المعروضة حالياً</span>
                <p className="mt-1 text-xl font-extrabold text-emerald-400">{activeProducts.length}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">المنتجات المخفية/المرفوضة</span>
                <p className="mt-1 text-xl font-extrabold text-rose-400">{hiddenProducts.length}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">المواقع والطلبات</span>
                <p className="mt-1 text-xl font-extrabold text-indigo-400">
                  {user.websites.length} مواقع / {user.requests.length} طلبات
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">إجمالي مشاهدات المنتجات</span>
                <p className="mt-1 text-xl font-extrabold text-violet-400">{totalViews}</p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white">جميع المنتجات الرقمية</h3>
              {user.products.length === 0 ? (
                <p className="text-xs text-zinc-400">لا توجد منتجات منشورة لهذا المستخدم.</p>
              ) : (
                user.products.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">{p.title}</p>
                      <p className="text-zinc-400">
                        {p.price} ر.س • المشاهدات: {p.views} • الحالة: {p.moderationStatus} •{" "}
                        {new Date(p.createdAt).toLocaleDateString("ar-SA")}
                      </p>
                    </div>
                    <ProductModerationButton
                      productId={p.id}
                      currentStatus={p.moderationStatus}
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "finance" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 text-xs">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">إجمالي المبيعات</span>
                <p className="mt-1 text-lg font-extrabold text-white">{totalSalesAmount.toFixed(2)} ر.س</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">صافي مستحقات البائع</span>
                <p className="mt-1 text-lg font-extrabold text-emerald-400">{sellerNetEarned.toFixed(2)} ر.س</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">عمولات المنصة (10%)</span>
                <p className="mt-1 text-lg font-extrabold text-violet-400">{platformCommissions.toFixed(2)} ر.س</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">المبالغ المعلقة</span>
                <p className="mt-1 text-lg font-extrabold text-amber-400">{pendingSellerFunds.toFixed(2)} ر.س</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">المبالغ المستردة</span>
                <p className="mt-1 text-lg font-extrabold text-rose-400">{refundedAmount.toFixed(2)} ر.س</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">إجمالي المشتريات</span>
                <p className="mt-1 text-lg font-extrabold text-indigo-400">{totalPurchasesAmount.toFixed(2)} ر.س</p>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-xs">
              <h3 className="mb-3 text-sm font-bold text-white">سجل الطلبات والتسويات المضمونة</h3>
              {[...user.escrowSales, ...user.escrowPurchases].length === 0 ? (
                <p className="text-zinc-400">لا توجد عمليات مالية مسجلة.</p>
              ) : (
                <div className="space-y-2">
                  {[...user.escrowSales, ...user.escrowPurchases].map((o) => (
                    <div key={o.id} className="flex justify-between border-b border-zinc-800/70 py-2">
                      <span>
                        #{o.orderNumber.slice(-8)} — {o.product?.title || "منتج"} ({o.status})
                      </span>
                      <span className="font-bold text-emerald-400">{o.totalAmount} ر.س</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {tab === "trust" && (
          <div className="space-y-6 text-xs">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">التقييمات</span>
                <p className="mt-1 text-xl font-extrabold text-yellow-400">{user.reviews.length}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">الشكاوى والنزاعات</span>
                <p className="mt-1 text-xl font-extrabold text-rose-400">{disputesCount}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">البلاغات المقدمة عليه</span>
                <p className="mt-1 text-xl font-extrabold text-amber-400">{user.reports.length}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <span className="text-zinc-400">الشارات</span>
                <p className="mt-1 flex items-center gap-1 font-bold text-sky-400">
                  <Award className="h-4 w-4" />
                  {user.badges.length > 0 ? user.badges.join("، ") : "لا توجد شارات"}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-3">
              <h3 className="text-sm font-bold text-white">المخالفات والملاحظات الإدارية</h3>
              {user.adminNotesReceived.length === 0 ? (
                <p className="text-zinc-400">سجل المستخدم نظيف ولا توجد مخالفات مسجلة.</p>
              ) : (
                user.adminNotesReceived.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-3 ${
                      n.isViolation
                        ? "border-rose-500/30 bg-rose-950/15 text-rose-300"
                        : "border-zinc-800 bg-zinc-950 text-zinc-300"
                    }`}
                  >
                    <p className="font-bold">
                      {n.isViolation && <AlertTriangle className="ml-1 inline h-3.5 w-3.5" />}
                      {n.note}
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      بواسطة المشرف: {n.admin.name} • {new Date(n.createdAt).toLocaleString("ar-SA")}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "actions" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <UserStatusControls
                userId={user.id}
                currentStatus={user.accountStatus}
                isVerified={user.isVerified}
              />
              <AddAdminNoteForm userId={user.id} />
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-xs">
              <h3 className="mb-3 text-sm font-bold text-white">
                سجل التدقيق الإداري (من قام بكل إجراء ومتى)
              </h3>
              <ul className="space-y-2 text-zinc-400">
                {adminHistory.map((log) => (
                  <li key={log.id} className="border-b border-zinc-800/60 pb-2">
                    • <strong className="text-violet-400">[{log.action}]</strong> بواسطة المشرف{" "}
                    <strong className="text-white">{log.admin.name}</strong> في{" "}
                    {new Date(log.createdAt).toLocaleString("ar-SA")} — {log.details}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
