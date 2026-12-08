/**
 * Payment provider contract. The client never sends an amount — the
 * provider checkout is always created server-side from the stored
 * pending transaction amount.
 */
export interface CheckoutRequest {
  /** Our internal top-up transaction reference (gatewayRef). */
  reference: string;
  amountEGP: number;
  studentId: string;
  metadata?: Record<string, any>;
}

export interface CheckoutResult {
  /** URL the client redirects/iframes to for payment. */
  redirectUrl: string;
  /** Provider-side order identifier. */
  providerOrderId: string;
  /** Provider-side payment/transaction token if issued at checkout. */
  providerTransactionId?: string;
  /** Amount in the smallest currency unit (piastres). */
  amountCents: number;
  expiresAt: Date;
  instructions: string;
}

/** A callback whose authenticity has already been verified. */
export interface VerifiedPayment {
  provider: string;
  providerOrderId: string;
  providerTransactionId: string;
  amountCents: number;
  success: boolean;
  raw: any;
}

export interface PaymentProvider {
  readonly name: string;
  createCheckout(req: CheckoutRequest): Promise<CheckoutResult>;
  /**
   * Verify a provider callback. Must throw UnauthorizedException on a
   * missing/invalid signature — never return an unverified payment.
   */
  verifyCallback(rawBody: any, credential?: string): VerifiedPayment;
  refund(providerTransactionId: string, amountCents: number): Promise<{ refundId?: string }>;
}
