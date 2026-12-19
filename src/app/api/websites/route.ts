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
    const { name, url, description, category, listingType, price, publishDays, promoteDays } = body;

    if (!name || !url || !description || !category) {
      return NextResponse.json({ error: "يرجى تعبئة جميع الحقول المطلوبة" }, { status: 400 });
    }

    const pricing = await calculateListingCost({
      type: "WEBSITE",
      publishDays: Number(publishDays) || 1,
      promoteDays: Number(promoteDays) || 0,
    });

    const now = new Date();
    const expiresAt = new Date(now.getTime() + pricing.publishDays * 86400000);
    const promotedUntil =
      pricing.promoteDays > 0
        ? new Date(now.getTime() + pricing.promoteDays * 86400000)
        : null;

    const website = await prisma.website.create({
      data: {
        name,
        url,
        description,
        category,
        images: [],
        listingType: listingType === "MARKETING" ? "MARKETING" : "SALE",
        price: listingType === "SALE" ? Number(price) || 0 : null,
        expiresAt,
        promotedUntil,
        ownerId: session.user.id,
      },
    });

    await prisma.transaction.create({
      data: {
        amount: pricing.totalCost,
        platformFee: pricing.totalCost,
        netAmount: pricing.totalCost,
        type: pricing.promoteDays > 0 ? "WEBSITE_PROMOTION_FEE" : "WEBSITE_LISTING_FEE",
        status: "COMPLETED",
        buyerId: session.user.id,
      },
    });

    return NextResponse.json({ website }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "حدث خطأ في الخادم" }, { status: 500 });
  }
}
