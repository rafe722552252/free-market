"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function UserStatusControls({
  userId,
  currentStatus,
  isVerified,
}: {
  userId: string;
  currentStatus: string;
  isVerified: boolean;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  async function updateStatus(accountStatus: "ACTIVE" | "SUSPENDED" | "BANNED") {
    if (!confirm(`هل أنت متأكد من تغيير حالة الحساب إلى ${accountStatus}؟`)) return;
    setLoading(true);
    try {
      await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "UPDATE_STATUS", targetUserId: userId, accountStatus, reason }),
      });
      setReason("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function toggleVerify() {
    setLoading(true);
    try {
      await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "TOGGLE_VERIFY", targetUserId: userId }),
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
      <h3 className="text-sm font-bold text-white">أدوات التحكم في الحساب</h3>
      <input
        type="text"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="سبب الإيقاف أو الحظر (يُسجّل في سجل التدقيق)..."
        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
      />
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => updateStatus("ACTIVE")}
          disabled={loading || currentStatus === "ACTIVE"}
          className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
        >
          تفعيل الحساب
        </button>
        <button
          onClick={() => updateStatus("SUSPENDED")}
          disabled={loading || currentStatus === "SUSPENDED"}
          className="rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
        >
          إيقاف مؤقت
        </button>
        <button
          onClick={() => updateStatus("BANNED")}
          disabled={loading || currentStatus === "BANNED"}
          className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
        >
          حظر نهائي
        </button>
        <button
          onClick={toggleVerify}
          disabled={loading}
          className="rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
        >
          {isVerified ? "إلغاء التوثيق" : "توثيق الحساب"}
        </button>
      </div>
    </div>
  );
}

export function AddAdminNoteForm({ userId }: { userId: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [isViolation, setIsViolation] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    setLoading(true);
    try {
      await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ADD_NOTE", targetUserId: userId, note, isViolation }),
      });
      setNote("");
      setIsViolation(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleAddNote} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
      <h3 className="text-sm font-bold text-white">إضافة ملاحظة إدارية داخلية أو مخالفة</h3>
      <textarea
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="اكتب الملاحظة الإدارية أو تفاصيل المخالفة..."
        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs text-white"
      />
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-xs text-rose-400">
          <input
            type="checkbox"
            checked={isViolation}
            onChange={(e) => setIsViolation(e.target.checked)}
          />
          تسجيل كمخالفة رسمية في سجل المستخدم
        </label>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white hover:bg-violet-500"
        >
          حفظ في السجل
        </button>
      </div>
    </form>
  );
}

export function ProductModerationButton({
  productId,
  currentStatus,
}: {
  productId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggleHide() {
    const nextStatus = currentStatus === "HIDDEN" ? "APPROVED" : "HIDDEN";
    setLoading(true);
    try {
      await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "MODERATE_PRODUCT",
          productId,
          moderationStatus: nextStatus,
        }),
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={toggleHide}
      disabled={loading}
      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
        currentStatus === "HIDDEN"
          ? "bg-emerald-600 text-white"
          : "bg-rose-600/20 text-rose-400 hover:bg-rose-600 hover:text-white"
      }`}
    >
      {currentStatus === "HIDDEN" ? "إعادة عرض المنتج" : "إخفاء المنتج المخالف"}
    </button>
  );
}
