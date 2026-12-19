import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateListingCost } from "@/lib/pricing";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }

    const body = await req.json();
    const { title, description, price, category, imageUrl, fileUrl, publishDays, promoteDays } = body;

    if (!title || !description || !category || Number(price) < 0) {
      return NextResponse.json({ error: "يرجى تعبئة جميع الحقول المطلوبة بشكل صحيح" }, { status: 400 });
    }

    const pricing = await calculateListingCost({
      type: "PRODUCT",
      publishDays: Number(publishDays) || 1,
      promoteDays: Number(promoteDays) || 0,
    });

    const now = new Date();
    const expiresAt = new Date(now.getTime() + pricing.publishDays * 24 * 60 * 60 * 1000);
    const promotedUntil =
      pricing.promoteDays > 0
        ? new Date(now.getTime() + pricing.promoteDays * 24 * 60 * 60 * 1000)
        : null;

    const product = await prisma.product.create({
      data: {
        title,
        description,
        price: Number(price),
        category,
        images: imageUrl ? [imageUrl] : [],
        fileUrl: fileUrl || null,
        expiresAt,
        promotedUntil,
        sellerId: session.user.id,
      },
    });

    await prisma.transaction.create({
      data: {
        amount: pricing.totalCost,
        platformFee: pricing.totalCost,
        netAmount: pricing.totalCost,
        type: pricing.promoteDays > 0 ? "PRODUCT_PROMOTION_FEE" : "PRODUCT_LISTING_FEE",
        status: "COMPLETED",
        buyerId: session.user.id,
        productId: product.id,
      },
    });

    return NextResponse.json({ product, pricing }, { status: 201 });
  } catch (error) {
    console.error("Create product error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء نشر المنتج" }, { status: 500 });
  }
}
