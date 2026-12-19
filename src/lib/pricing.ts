import { prisma } from "./prisma";

export async function getPlatformPricing() {
  let settings = await prisma.systemSettings.findUnique({
    where: { id: "default" },
  });

  if (!settings) {
    settings = await prisma.systemSettings.create({
      data: {
        id: "default",
        productDailyFee: 0.75,
        productPromoDaily: 1.75,
        websiteDailyFee: 2.25,
        websitePromoDaily: 2.5,
        commissionPercent: 10.0,
      },
    });
  }

  return settings;
}

export async function calculateListingCost(params: {
  type: "PRODUCT" | "WEBSITE";
  publishDays: number;
  promoteDays: number;
}) {
  const settings = await getPlatformPricing();
  const publishDays = Math.max(1, Math.floor(params.publishDays));
  const promoteDays = Math.max(0, Math.min(publishDays, Math.floor(params.promoteDays)));

  const dailyFee =
    params.type === "PRODUCT" ? settings.productDailyFee : settings.websiteDailyFee;
  const promoFee =
    params.type === "PRODUCT" ? settings.productPromoDaily : settings.websitePromoDaily;

  const publishCost = Number((publishDays * dailyFee).toFixed(2));
  const promoCost = Number((promoteDays * promoFee).toFixed(2));
  const totalCost = Number((publishCost + promoCost).toFixed(2));

  return {
    publishDays,
    promoteDays,
    publishCost,
    promoCost,
    totalCost,
  };
}
