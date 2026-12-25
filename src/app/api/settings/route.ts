import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    let settings = await prisma.systemSettings.findUnique({
      where: { id: "default" },
    });

    if (!settings) {
      settings = await prisma.systemSettings.create({
        data: { id: "default" },
      });
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error("Fetch settings error:", error);
    return NextResponse.json(
      {
        productDailyFee: 0.75,
        productPromoDaily: 1.75,
        websiteDailyFee: 2.25,
        websitePromoDaily: 2.5,
        commissionPercent: 10,
      },
      { status: 200 }
    );
  }
}
