import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const requests = await prisma.request.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        _count: { select: { offers: true } },
      },
    });
    return NextResponse.json(requests);
  } catch (error) {
    console.error("Fetch requests error:", error);
    return NextResponse.json({ error: "فشل في جلب الطلبات" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }

    const body = await req.json();
    const {
      title,
      description,
      category,
      budget,
      durationDays,
      type,
      websiteSpecs,
      attachments,
    } = body;

    if (!title || !description || Number(budget) <= 0) {
      return NextResponse.json(
        { error: "يرجى تعبئة العنوان والوصف والميزانية بشكل صحيح" },
        { status: 400 }
      );
    }

    const newRequest = await prisma.request.create({
      data: {
        title: String(title),
        description: String(description),
        category: category ? String(category) : "برمجة مواقع",
        budget: Number(budget),
        durationDays: Number(durationDays) || 7,
        type: type === "CUSTOM_WEBSITE" ? "CUSTOM_WEBSITE" : "GENERAL",
        websiteSpecs: websiteSpecs ? String(websiteSpecs) : null,
        attachments: Array.isArray(attachments) ? attachments : [],
        userId: session.user.id,
      },
    });

    return NextResponse.json(newRequest, { status: 201 });
  } catch (error) {
    console.error("Create request error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء نشر الطلب" }, { status: 500 });
  }
}
