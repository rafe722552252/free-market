import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { paymentGateway } from "@/lib/payment-provider";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }

    const { productId } = await req.json();
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product || !product.isActive) {
      return NextResponse.json({ error: "المنتج غير متوفر حالياً" }, { status: 404 });
    }

    if (product.sellerId === session.user.id) {
      return NextResponse.json({ error: "لا يمكنك شراء منتجك الخاص" }, { status: 400 });
    }

    const settings = await prisma.systemSettings.findUnique({ where: { id: "default" } });
    const commissionRate = (settings?.commissionPercent ?? 10) / 100;

    const totalAmount = Number(product.price);
    const platformCommission = Number((totalAmount * commissionRate).toFixed(2));
    const sellerNetAmount = Number((totalAmount - platformCommission).toFixed(2));

    const order = await prisma.escrowOrder.create({
      data: {
        totalAmount,
        platformCommission,
        sellerNetAmount,
        paymentProvider: paymentGateway.providerName,
        settlementStatus: "HELD_AT_PROVIDER",
        status: "PAID_AWAITING_DELIVERY",
        buyerId: session.user.id,
        sellerId: product.sellerId,
        productId: product.id,
      },
    });

    const payment = await paymentGateway.createDelayedPayment({
      orderId: order.id,
      amount: totalAmount,
      currency: "SAR",
      callbackUrl: `${process.env.NEXT_PUBLIC_APP_URL || ""}/dashboard/orders/${order.id}`,
    });

    const updatedOrder = await prisma.escrowOrder.update({
      where: { id: order.id },
      data: { providerPaymentId: payment.providerPaymentId },
    });

    await prisma.escrowAuditLog.create({
      data: {
        orderId: order.id,
        action: "PAYMENT_CONFIRMED_DELAYED_SETTLEMENT",
        actorRole: "BUYER",
        actorId: session.user.id,
        details: `تم دفع ${totalAmount} ر.س عبر مزود الدفع بتأجيل التسوية.`,
      },
    });

    return NextResponse.json({ order: updatedOrder, checkoutUrl: payment.checkoutUrl }, { status: 201 });
  } catch (error) {
    console.error("Escrow create order error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء إنشاء الطلب المضمون" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }

    const { orderId, deliveryProof, deliveryFileUrl } = await req.json();

    const order = await prisma.escrowOrder.findUnique({
      where: { id: orderId },
      include: { product: true },
    });

    if (!order) {
      return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
    }

    if (order.sellerId !== session.user.id) {
      return NextResponse.json({ error: "غير مصرح لك بتسليم هذا الطلب" }, { status: 403 });
    }

    if (order.status !== "PAID_AWAITING_DELIVERY") {
      return NextResponse.json({ error: "تم تسليم هذا الطلب مسبقاً أو تغيرت حالته" }, { status: 400 });
    }

    const now = new Date();
    const guaranteeExpiresAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);

    const deliveredSnapshot = {
      title: order.product?.title || "منتج رقمي",
      description: order.product?.description || "",
      category: order.product?.category || "",
      fileUrl: deliveryFileUrl || order.product?.fileUrl || "",
      capturedAt: now.toISOString(),
    };

    const updatedOrder = await prisma.escrowOrder.update({
      where: { id: order.id },
      data: {
        status: "IN_GUARANTEE_48H",
        deliveredAt: now,
        guaranteeExpiresAt,
        deliveredSnapshot,
        deliveryProof: deliveryProof || "تمت إتاحة رابط تحميل المنتج للمشتري",
      },
    });

    await prisma.escrowAuditLog.create({
      data: {
        orderId: order.id,
        action: "PRODUCT_DELIVERED_GUARANTEE_STARTED",
        actorRole: "SELLER",
        actorId: session.user.id,
        details: `تم تسليم المنتج وبدأت مهلة ضمان 48 ساعة وتنتهي في ${guaranteeExpiresAt.toISOString()}.`,
        metadata: deliveredSnapshot,
      },
    });

    return NextResponse.json({ order: updatedOrder });
  } catch (error) {
    console.error("Escrow deliver order error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء تأكيد التسليم" }, { status: 500 });
  }
}
