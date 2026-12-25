import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paymentGateway } from "@/lib/payment-provider";

// 1. فحص وإغلاق الطلبات التي انتهت مهلة ضمانها (48 ساعة) دون شكاوى وتسويتها تلقائياً
export async function GET() {
  try {
    const now = new Date();

    const expiredOrders = await prisma.escrowOrder.findMany({
      where: {
        status: "IN_GUARANTEE_48H",
        guaranteeExpiresAt: { lte: now },
        dispute: null,
      },
    });

    const settledIds: string[] = [];

    for (const order of expiredOrders) {
      let transferId = `auto_tr_${order.id}`;

      if (order.providerPaymentId) {
        const result = await paymentGateway.releaseAndSplitFunds({
          providerPaymentId: order.providerPaymentId,
          sellerId: order.sellerId,
          totalAmount: order.totalAmount,
          sellerAmount: order.sellerNetAmount, // 90%
          platformFee: order.platformCommission, // 10%
        });
        transferId = result.transferId;
      }

      await prisma.escrowOrder.update({
        where: { id: order.id },
        data: {
          status: "COMPLETED_SETTLED",
          settlementStatus: "SETTLED",
          providerTransferId: transferId,
          settledAt: now,
        },
      });

      await prisma.escrowAuditLog.create({
        data: {
          orderId: order.id,
          action: "AUTO_SETTLED_AFTER_48H",
          actorRole: "SYSTEM",
          details: `انتهت مهلة ضمان 48 ساعة دون شكوى. تمت التسوية تلقائياً: ${order.sellerNetAmount} ر.س للبائع (90%) و ${order.platformCommission} ر.س للمنصة (10%).`,
        },
      });

      settledIds.push(order.id);
    }

    return NextResponse.json({
      message: `تمت تسوية ${settledIds.length} طلب مكتمل تلقائياً`,
      settledIds,
    });
  } catch (error) {
    console.error("Auto-settle error:", error);
    return NextResponse.json({ error: "فشل في تنفيذ التسوية التلقائية" }, { status: 500 });
  }
}

// 2. قرار الإدارة النهائي في النزاعات (تحويل للبائع أو استرداد للمشتري)
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }

    const adminUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (adminUser?.role !== "ADMIN") {
      return NextResponse.json({ error: "غير مصرح: صلاحيات الإدارة مطلوبة" }, { status: 403 });
    }

    const { orderId, decision, adminNote } = await req.json();

    const order = await prisma.escrowOrder.findUnique({
      where: { id: orderId },
      include: { dispute: true },
    });

    if (!order) {
      return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
    }

    const now = new Date();

    if (decision === "RELEASE_TO_SELLER") {
      let transferId = `admin_tr_${order.id}`;

      if (order.providerPaymentId) {
        const res = await paymentGateway.releaseAndSplitFunds({
          providerPaymentId: order.providerPaymentId,
          sellerId: order.sellerId,
          totalAmount: order.totalAmount,
          sellerAmount: order.sellerNetAmount,
          platformFee: order.platformCommission,
        });
        transferId = res.transferId;
      }

      await prisma.escrowOrder.update({
        where: { id: order.id },
        data: {
          status: "COMPLETED_SETTLED",
          settlementStatus: "SETTLED",
          providerTransferId: transferId,
          settledAt: now,
        },
      });

      if (order.dispute) {
        await prisma.dispute.update({
          where: { id: order.dispute.id },
          data: {
            status: "RESOLVED_FOR_SELLER",
            adminDecision: adminNote || "تم التحقق من سلامة المنتج وتحويل المستحقات للبائع.",
          },
        });
      }

      await prisma.escrowAuditLog.create({
        data: {
          orderId: order.id,
          action: "ADMIN_RESOLVED_FOR_SELLER",
          actorRole: "ADMIN",
          actorId: session.user.id,
          details: `قررت الإدارة تحويل المستحقات للبائع (${order.sellerNetAmount} ر.س). الملاحظة: ${adminNote || "لا يوجد"}`,
        },
      });

      await prisma.adminAuditLog.create({
        data: {
          adminId: session.user.id,
          action: "RESOLVE_DISPUTE_SELLER",
          targetType: "ESCROW_ORDER",
          targetId: order.id,
          details: `حسم النزاع لصالح البائع في الطلب #${order.orderNumber}`,
        },
      });

      return NextResponse.json({ success: true, status: "COMPLETED_SETTLED" });
    }

    if (decision === "REFUND_BUYER") {
      if (order.providerPaymentId) {
        await paymentGateway.refundBuyer(
          order.providerPaymentId,
          order.totalAmount,
          adminNote || "استرداد بقرار إدارة المنصة"
        );
      }

      await prisma.escrowOrder.update({
        where: { id: order.id },
        data: {
          status: "REFUNDED",
          settlementStatus: "REFUNDED",
          settledAt: now,
        },
      });

      if (order.dispute) {
        await prisma.dispute.update({
          where: { id: order.dispute.id },
          data: {
            status: "RESOLVED_FOR_BUYER",
            adminDecision: adminNote || "ثبت عدم مطابقة المنتج وتقرر استرداد المبلغ للمشتري.",
          },
        });
      }

      await prisma.escrowAuditLog.create({
        data: {
          orderId: order.id,
          action: "ADMIN_REFUNDED_BUYER",
          actorRole: "ADMIN",
          actorId: session.user.id,
          details: `قررت الإدارة استرداد المبلغ للمشتري (${order.totalAmount} ر.س). الملاحظة: ${adminNote || "لا يوجد"}`,
        },
      });

      await prisma.adminAuditLog.create({
        data: {
          adminId: session.user.id,
          action: "RESOLVE_DISPUTE_BUYER",
          targetType: "ESCROW_ORDER",
          targetId: order.id,
          details: `حسم النزاع واسترداد المبلغ للمشتري في الطلب #${order.orderNumber}`,
        },
      });

      return NextResponse.json({ success: true, status: "REFUNDED" });
    }

    return NextResponse.json({ error: "نوع القرار غير صحيح" }, { status: 400 });
  } catch (error) {
    console.error("Admin settle dispute error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء تنفيذ قرار الإدارة" }, { status: 500 });
  }
}
