import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { userId, email, phone, emailCode, phoneCode } = await req.json();

    if (!userId || !emailCode || !phoneCode) {
      return NextResponse.json(
        { error: "يرجى إدخال رمزي التحقق للإيميل والجوال" },
        { status: 400 }
      );
    }

    const emailRecord = await prisma.verificationCode.findUnique({
      where: { identifier_type: { identifier: email.toLowerCase(), type: "EMAIL" } },
    });

    const phoneRecord = await prisma.verificationCode.findUnique({
      where: { identifier_type: { identifier: phone, type: "PHONE" } },
    });

    if (!emailRecord || emailRecord.code !== emailCode || emailRecord.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "رمز التحقق الخاص بالبريد الإلكتروني غير صحيح أو منتهي" },
        { status: 400 }
      );
    }

    if (!phoneRecord || phoneRecord.code !== phoneCode || phoneRecord.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "رمز التحقق الخاص برقم الجوال غير صحيح أو منتهي" },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        emailVerified: new Date(),
        phoneVerified: new Date(),
        isVerified: true,
      },
    });

    await prisma.verificationCode.deleteMany({
      where: {
        id: { in: [emailRecord.id, phoneRecord.id] },
      },
    });

    return NextResponse.json({ message: "تم توثيق الحساب بنجاح" }, { status: 200 });
  } catch (error) {
    console.error("Verify OTP error:", error);
    return NextResponse.json(
      { error: "حدث خطأ أثناء التحقق من الرموز" },
      { status: 500 }
    );
  }
}