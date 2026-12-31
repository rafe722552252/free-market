import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { userId, phone, phoneCode } = await req.json();

    if (!userId || !phoneCode) {
      return NextResponse.json(
        { error: "يرجى إدخال رمز التحقق المرسل على الواتساب" },
        { status: 400 }
      );
    }

    const phoneRecord = await prisma.verificationCode.findUnique({
      where: { identifier_type: { identifier: phone, type: "PHONE" } },
    });

    if (!phoneRecord || phoneRecord.code !== phoneCode || phoneRecord.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "رمز التحقق غير صحيح أو منتهي الصلاحية" },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        phoneVerified: new Date(),
        isVerified: true,
      },
    });

    await prisma.verificationCode.delete({
      where: { id: phoneRecord.id },
    });

    return NextResponse.json({ message: "تم توثيق رقم الجوال بنجاح" }, { status: 200 });
  } catch (error) {
    console.error("Verify OTP error:", error);
    return NextResponse.json(
      { error: "حدث خطأ أثناء التحقق من الرمز" },
      { status: 500 }
    );
  }
}
