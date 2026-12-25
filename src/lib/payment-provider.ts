export interface SplitSettlementInput {
  providerPaymentId: string;
  sellerId: string;
  totalAmount: number;
  sellerAmount: number; // 90%
  platformFee: number;  // 10%
}

export interface PaymentProviderAdapter {
  providerName: string;

  createDelayedPayment(params: {
    orderId: string;
    amount: number;
    currency: string;
    callbackUrl: string;
  }): Promise<{ checkoutUrl: string; providerPaymentId: string }>;

  suspendSettlement(providerPaymentId: string, reason: string): Promise<boolean>;

  releaseAndSplitFunds(input: SplitSettlementInput): Promise<{ transferId: string }>;

  refundBuyer(
    providerPaymentId: string,
    amount: number,
    reason: string
  ): Promise<{ refundId: string }>;
}

// واجهة مرنة قابلة للربط الفوري مع أي مزود دفع مرخص يدعم تأجيل التسوية وتقسيم المدفوعات
export const paymentGateway: PaymentProviderAdapter = {
  providerName: process.env.PAYMENT_PROVIDER_NAME || "EXTERNAL_SPLIT_GATEWAY",

  async createDelayedPayment({ orderId, amount, callbackUrl }) {
    // عند ربط مفاتيح API مزود الدفع الفعلي، يتم تمرير خيار delayed_settlement / manual_capture هنا
    const providerPaymentId = `ext_pay_${orderId}_${Date.now()}`;
    return {
      checkoutUrl: `${callbackUrl}?provider_payment_id=${providerPaymentId}&amount=${amount}`,
      providerPaymentId,
    };
  },

  async suspendSettlement(providerPaymentId, reason) {
    // أمر تعليق التسوية لدى مزود الدفع عند فتح شكوى
    console.log(`[PaymentGateway] Settlement SUSPENDED for ${providerPaymentId} | Reason: ${reason}`);
    return true;
  },

  async releaseAndSplitFunds({ providerPaymentId, sellerAmount, platformFee }) {
    // أمر فك التعليق وتحويل 90% للبائع و 10% للمنصة لدى مزود الدفع
    console.log(
      `[PaymentGateway] Settlement RELEASED for ${providerPaymentId} | Seller (90%): ${sellerAmount} | Platform (10%): ${platformFee}`
    );
    return { transferId: `ext_tr_${Date.now()}` };
  },

  async refundBuyer(providerPaymentId, amount, reason) {
    // أمر استرداد المبلغ للمشتري وفق سياسة الاسترداد
    console.log(
      `[PaymentGateway] REFUND issued for ${providerPaymentId} | Amount: ${amount} | Reason: ${reason}`
    );
    return { refundId: `ext_ref_${Date.now()}` };
  },
};
