import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { name, username, email, phone, password } = await req.json();

    if (!name || !username || !email || !phone || !password) {
      return NextResponse.json(
        { error: "جميع الحقول بما فيها رقم الجوال مطلوبة" },
        { status: 400 }
      );
    }

    let cleanPhone = phone.replace(/\s+/g, "").replace(/^\+/, "");
    if (cleanPhone.startsWith("05")) {
      cleanPhone = "966" + cleanPhone.slice(1);
    }

    if (cleanPhone.length < 10) {
      return NextResponse.json(
        { error: "يرجى إدخال رقم جوال صحيح" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "كلمة المرور يجب أن تكون 6 أحرف على الأقل" },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email.toLowerCase() },
          { username: username.toLowerCase() },
          { phone: cleanPhone },
        ],
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "البريد الإلكتروني أو اسم المستخدم أو رقم الجوال مستخدم مسبقاً" },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const usersCount = await prisma.user.count();

    const user = await prisma.user.create({
      data: {
        name,
        username: username.toLowerCase(),
        email: email.toLowerCase(),
        phone: cleanPhone,
        password: hashedPassword,
        role: usersCount === 0 ? "ADMIN" : "SELLER",
      },
    });

    const phoneCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.verificationCode.upsert({
      where: { identifier_type: { identifier: cleanPhone, type: "PHONE" } },
      update: { code: phoneCode, expiresAt },
      create: { identifier: cleanPhone, type: "PHONE", code: phoneCode, expiresAt },
    });

    const instanceId = process.env.ULTRAMSG_INSTANCE_ID;
    const token = process.env.ULTRAMSG_TOKEN;

    if (instanceId && token) {
      await fetch(`https://api.ultramsg.com/${instanceId}/messages/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          to: cleanPhone,
          body: `مرحباً ${name} في السوق الحر 👋\nرمز التحقق الخاص بحسابك هو: *${phoneCode}*\nصلاحية الرمز 15 دقيقة.`,
        }),
      });
    }

    return NextResponse.json(
      {
        message: "تم إرسال رمز التحقق إلى واتساب جوالك",
        userId: user.id,
        phone: cleanPhone,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "حدث خطأ في الخادم أثناء إنشاء الحساب" },
      { status: 500 }
    );
  }
}
