import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: Request) {
  try {
    const { name, username, email, phone, password, role } = await req.json();

    if (!name || !username || !email || !phone || !password) {
      return NextResponse.json(
        { error: "جميع الحقول بما فيها رقم الجوال مطلوبة" },
        { status: 400 }
      );
    }

    const cleanPhone = phone.trim();
    if (cleanPhone.length < 9) {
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

    const allowedRoles = ["BUYER", "SELLER", "PROVIDER"];
    const assignedRole =
      usersCount === 0
        ? "ADMIN"
        : allowedRoles.includes(role)
        ? role
        : "BUYER";

    const user = await prisma.user.create({
      data: {
        name,
        username: username.toLowerCase(),
        email: email.toLowerCase(),
        phone: cleanPhone,
        password: hashedPassword,
        role: assignedRole,
      },
    });

    const emailCode = Math.floor(100000 + Math.random() * 900000).toString();
    const phoneCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.verificationCode.upsert({
      where: { identifier_type: { identifier: email.toLowerCase(), type: "EMAIL" } },
      update: { code: emailCode, expiresAt },
      create: { identifier: email.toLowerCase(), type: "EMAIL", code: emailCode, expiresAt },
    });

    await prisma.verificationCode.upsert({
      where: { identifier_type: { identifier: cleanPhone, type: "PHONE" } },
      update: { code: phoneCode, expiresAt },
      create: { identifier: cleanPhone, type: "PHONE", code: phoneCode, expiresAt },
    });

    await resend.emails.send({
      from: "Free Market <onboarding@resend.dev>",
      to: email.toLowerCase(),
      subject: "رمز التحقق من حسابك - السوق الحر",
      html: `<div dir="rtl" style="font-family: sans-serif;">
        <h2>مرحباً ${name} في السوق الحر</h2>
        <p>رمز التحقق الخاص ببريدك الإلكتروني هو:</p>
        <h1 style="letter-spacing: 4px; color: #7c3aed;">${emailCode}</h1>
        <p>صلاحية الرمز 15 دقيقة.</p>
      </div>`,
    });

    console.log(`📱 كود الجوال للرقم ${cleanPhone} هو: ${phoneCode}`);

    return NextResponse.json(
      {
        message: "تم إنشاء الحساب، يرجى إدخال رموز التحقق",
        userId: user.id,
        email: user.email,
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
