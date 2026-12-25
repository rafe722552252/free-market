import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
    }

    const adminUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (adminUser?.role !== "ADMIN") {
      return NextResponse.json({ error: "غير مصرح: صلاحيات الإدارة مطلوبة" }, { status: 403 });
    }

    const body = await req.json();
    const {
      action,
      targetUserId,
      accountStatus,
      reason,
      note,
      isViolation,
      productId,
      moderationStatus,
    } = body;

    if (action === "UPDATE_STATUS") {
      if (!targetUserId || !["ACTIVE", "SUSPENDED", "BANNED"].includes(accountStatus)) {
        return NextResponse.json({ error: "بيانات الحالة غير صحيحة" }, { status: 400 });
      }

      const updatedUser = await prisma.user.update({
        where: { id: targetUserId },
        data: {
          accountStatus,
          isBanned: accountStatus === "BANNED",
          suspensionReason: accountStatus === "ACTIVE" ? null : reason || "بقرار من إدارة المنصة",
        },
      });

      await prisma.adminAuditLog.create({
        data: {
          adminId: session.user.id,
          action: `USER_STATUS_${accountStatus}`,
          targetType: "USER",
          targetId: targetUserId,
          details: `تغيير حالة الحساب إلى (${accountStatus}). السبب: ${reason || "لا يوجد"}`,
        },
      });

      return NextResponse.json({ user: updatedUser });
    }

    if (action === "TOGGLE_VERIFY") {
      const user = await prisma.user.findUnique({ where: { id: targetUserId } });
      if (!user) return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });

      const updatedUser = await prisma.user.update({
        where: { id: targetUserId },
        data: { isVerified: !user.isVerified },
      });

      await prisma.adminAuditLog.create({
        data: {
          adminId: session.user.id,
          action: updatedUser.isVerified ? "VERIFY_USER" : "UNVERIFY_USER",
          targetType: "USER",
          targetId: targetUserId,
          details: updatedUser.isVerified ? "تم توثيق حساب المستخدم" : "تم إلغاء توثيق حساب المستخدم",
        },
      });

      return NextResponse.json({ user: updatedUser });
    }

    if (action === "ADD_NOTE") {
      if (!targetUserId || !note?.trim()) {
        return NextResponse.json({ error: "يرجى كتابة نص الملاحظة" }, { status: 400 });
      }

      const createdNote = await prisma.adminUserNote.create({
        data: {
          targetUserId,
          adminId: session.user.id,
          note: note.trim(),
          isViolation: Boolean(isViolation),
        },
      });

      await prisma.adminAuditLog.create({
        data: {
          adminId: session.user.id,
          action: isViolation ? "ADD_VIOLATION_RECORD" : "ADD_ADMIN_NOTE",
          targetType: "USER",
          targetId: targetUserId,
          details: `${isViolation ? "تسجيل مخالفة" : "إضافة ملاحظة إدارية"}: ${note.trim()}`,
        },
      });

      return NextResponse.json({ note: createdNote });
    }

    if (action === "MODERATE_PRODUCT") {
      if (!productId || !["APPROVED", "HIDDEN", "REJECTED"].includes(moderationStatus)) {
        return NextResponse.json({ error: "بيانات المنتج غير صحيحة" }, { status: 400 });
      }

      const updatedProduct = await prisma.product.update({
        where: { id: productId },
        data: {
          moderationStatus,
          isActive: moderationStatus === "APPROVED",
        },
      });

      await prisma.adminAuditLog.create({
        data: {
          adminId: session.user.id,
          action: `PRODUCT_${moderationStatus}`,
          targetType: "PRODUCT",
          targetId: productId,
          details: `تعديل حالة المنتج (${updatedProduct.title}) إلى ${moderationStatus}`,
        },
      });

      return NextResponse.json({ product: updatedProduct });
    }

    return NextResponse.json({ error: "إجراء غير مدعوم" }, { status: 400 });
  } catch (error) {
    console.error("Admin user action error:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء تنفيذ الإجراء الإداري" }, { status: 500 });
  }
}
