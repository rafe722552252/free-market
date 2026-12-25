"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AutoSettleButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleAutoSettle() {
    setLoading(true);
    try {
      const res = await fetch("/api/escrow/settle");
      const data = await res.json();
      alert(data.message || "تم فحص وتسوية الطلبات المنتهية");
      router.refresh();
    } catch {
      alert("حدث خطأ أثناء الفحص");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleAutoSettle}
      disabled={loading}
      className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50 transition"
    >
      {loading ? "جاري الفحص..." : "تسوية الطلبات المنتهية (48H) تلقائياً"}
    </button>
  );
}

export function DisputeResolutionButtons({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleDecision(decision: "RELEASE_TO_SELLER" | "REFUND_BUYER") {
    if (!confirm("هل أنت متأكد من تنفيذ هذا القرار النهائي؟")) return;
    setLoading(true);
    try {
      const res = await fetch("/api/escrow/settle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, decision, adminNote: note }),
      });
      if (res.ok) {
        router.refresh();
      } else {
        const err = await res.json();
        alert(err.error || "حدث خطأ");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-3 space-y-2 border-t border-zinc-800 pt-3">
      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="اكتب سبب القرار الإداري (يُسجّل في سجل التدقيق)..."
        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white"
      />
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => handleDecision("RELEASE_TO_SELLER")}
          disabled={loading}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          حسم للبائع (تحويل 90%)
        </button>
        <button
          onClick={() => handleDecision("REFUND_BUYER")}
          disabled={loading}
          className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
        >
          حسم للمشتري (استرداد كامل)
        </button>
      </div>
    </div>
  );
}
