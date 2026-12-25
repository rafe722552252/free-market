import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paymentGateway } from "@/lib/payment-provider";

// 1. فتح شكوى أو نزاع من المشتري خلال مهلة 48 ساعة وتعليق التسوية تلقائياً
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }

    const { orderId, reason, evidence } = await req.json();

    if (!orderId || !reason?.trim()) {
      return NextResponse.json({ error: "يرجى كتابة سبب الشكوى بالتفصيل" }, { status: 400 });
    }

    const order = await prisma.escrowOrder.findUnique({
      where: { id: orderId },
      include: { dispute: true },
    });

    if (!order) {
      return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
    }

    if (order.buyerId !== session.user.id) {
      return NextResponse.json({ error: "فقط المشتري يمكنه فتح نزاع على هذا الطلب" }, { status: 403 });
    }

    if (order.dispute) {
      return NextResponse.json({ error: "يوجد نزاع مفتوح مسبقاً لهذا الطلب" }, { status: 400 });
    }

    if (order.status !== "IN_GUARANTEE_48H" && order.status !== "PAID_AWAITING_DELIVERY") {
      return NextResponse.json({ error: "لا يمكن فتح شكوى بعد تسوية الطلب أو إغلاقه" }, { status: 400 });
    }

    // تعليق التسوية لدى مزود الدفع الخارجي فوراً
    if (order.providerPaymentId) {
      await paymentGateway.suspendSettlement(order.providerPaymentId, reason);
    }

    const dispute = await prisma.dispute.create({
      data: {
        orderId: order.id,
        openedById: session.user.id,
        reason: reason.trim(),
        buyerEvidence: Array.isArray(evidence) ? evidence : [],
        status: "OPEN",
      },
    });

    await prisma.escrowOrder.update({
      where: { id: order.id },
      data: {
        status: "DISPUTED",
        settlementStatus: "SUSPENDED",
      },
    });

    await prisma.escrowAuditLog.create({
      data: {
        orderId: order.id,
        action: "DISPUTE_OPENED_SETTLEMENT_SUSPENDED",
        actorRole: "BUYER",
        actorId: session.user.id,
        details: `فتح المشتري نزاعاً وتم تعليق التسوية لدى مزود الدفع. السبب: ${reason}`,
      },
    });

    return NextResponse.json({ dispute }, { status: 201 });
  } catch (error) {
    console.error("Open dispute error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء فتح الشكوى" }, { status: 500 });
  }
}

// 2. رد البائع على الشكوى أو تقديم اعتراض من أحد الطرفين
export async function PATCH(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }

    const { disputeId, actionType, message, evidence } = await req.json();

    const dispute = await prisma.dispute.findUnique({
      where: { id: disputeId },
      include: { order: true },
    });

    if (!dispute) {
      return NextResponse.json({ error: "النزاع غير موجود" }, { status: 404 });
    }

    const isBuyer = dispute.order.buyerId === session.user.id;
    const isSeller = dispute.order.sellerId === session.user.id;

    if (!isBuyer && !isSeller) {
      return NextResponse.json({ error: "غير مصرح لك بالوصول لهذا النزاع" }, { status: 403 });
    }

    if (actionType === "SELLER_REPLY" && isSeller) {
      const updated = await prisma.dispute.update({
        where: { id: dispute.id },
        data: {
          sellerResponse: message,
          sellerEvidence: Array.isArray(evidence) ? evidence : [],
          status: "SELLER_RESPONDED",
        },
      });

      await prisma.escrowAuditLog.create({
        data: {
          orderId: dispute.orderId,
          action: "SELLER_RESPONDED_TO_DISPUTE",
          actorRole: "SELLER",
          actorId: session.user.id,
          details: `رد البائع على الشكوى: ${message}`,
        },
      });

      return NextResponse.json({ dispute: updated });
    }

    if (actionType === "APPEAL") {
      const roleLabel = isBuyer ? "BUYER" : "SELLER";
      const updated = await prisma.dispute.update({
        where: { id: dispute.id },
        data: {
          appealNote: message,
          appealedBy: roleLabel,
          status: "APPEALED",
        },
      });

      await prisma.escrowAuditLog.create({
        data: {
          orderId: dispute.orderId,
          action: "DISPUTE_APPEALED",
          actorRole: roleLabel,
          actorId: session.user.id,
          details: `تقديم اعتراض من (${roleLabel}): ${message}`,
        },
      });

      return NextResponse.json({ dispute: updated });
    }

    return NextResponse.json({ error: "إجراء غير صالح" }, { status: 400 });
  } catch (error) {
    console.error("Update dispute error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء تحديث النزاع" }, { status: 500 });
  }
}
