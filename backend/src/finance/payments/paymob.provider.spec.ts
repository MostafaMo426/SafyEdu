import { UnauthorizedException } from '@nestjs/common';
import { PaymobProvider } from './paymob.provider';

const HMAC_SECRET = 'test_hmac_secret_123';

function makeProvider(secret: string | undefined = HMAC_SECRET) {
  const config: any = {
    get: (key: string) =>
      key === 'PAYMOB_HMAC_SECRET' ? secret : undefined,
  };
  return new PaymobProvider(config);
}

// ── Paymob's own documented example ─────────────────────────────────
// Source: https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac/hmac/hmac-transaction-callback
// The page publishes the full sample TRANSACTION callback payload, the
// resulting concatenated string, and a sample HMAC (computed with a
// masked secret "04DC1A94xxxxxxxxx11FC055ADCDB", so the digest itself
// cannot be reproduced — but the concatenated string CAN, and that is
// what proves field order and extraction).
const DOC_CONCAT =
  '1000002024-06-13T11:33:44.592345EGPfalsefalse1920364654097558' +
  'truefalsefalsefalsetruefalse217503754302852false2346MasterCardcardtrue';

// Values reconstructed from the doc's sample payload + concatenated
// string (error_occured/owner/pending are not visible in the truncated
// payload JSON but are pinned by the documented concatenation).
const DOC_OBJ = {
  amount_cents: 100000,
  created_at: '2024-06-13T11:33:44.592345',
  currency: 'EGP',
  error_occured: false,
  has_parent_transaction: false,
  id: 192036465,
  integration_id: 4097558,
  is_3d_secure: true,
  is_auth: false,
  is_capture: false,
  is_refunded: false,
  is_standalone_payment: true,
  is_voided: false,
  order: { id: 217503754 },
  owner: 302852,
  pending: false,
  source_data: { pan: '2346', sub_type: 'MasterCard', type: 'card' },
  success: true,
};

function hmacFor(obj: any, secret = HMAC_SECRET): string {
  return require('crypto')
    .createHmac('sha512', secret)
    .update(PaymobProvider.concatHmacFields(obj))
    .digest('hex');
}

describe('PaymobProvider HMAC (documented field order)', () => {
  it('reproduces Paymob\'s documented concatenated string exactly', () => {
    // This is the strongest verification available: the doc publishes the
    // expected concatenation, so matching it proves field order, nesting
    // (order.id, source_data.*) and stringification are correct.
    expect(PaymobProvider.concatHmacFields(DOC_OBJ)).toBe(DOC_CONCAT);
  });

  it('verifies a callback signed with the configured secret', () => {
    const provider = makeProvider();
    const payment = provider.verifyCallback(
      { type: 'TRANSACTION', obj: DOC_OBJ },
      hmacFor(DOC_OBJ),
    );
    expect(payment.providerOrderId).toBe('217503754');
    expect(payment.providerTransactionId).toBe('192036465');
    expect(payment.amountCents).toBe(100000);
    expect(payment.success).toBe(true);
  });

  it('rejects a tampered hmac', () => {
    const provider = makeProvider();
    const good = hmacFor(DOC_OBJ);
    const tampered = good.slice(0, -2) + (good.endsWith('aa') ? 'bb' : 'aa');
    expect(() =>
      provider.verifyCallback({ obj: DOC_OBJ }, tampered),
    ).toThrow(UnauthorizedException);
  });

  it('rejects a callback signed with a different secret', () => {
    const provider = makeProvider();
    expect(() =>
      provider.verifyCallback({ obj: DOC_OBJ }, hmacFor(DOC_OBJ, 'wrong-secret')),
    ).toThrow(UnauthorizedException);
  });

  it('rejects missing hmac / missing obj / unconfigured secret', () => {
    const provider = makeProvider();
    expect(() => provider.verifyCallback({ obj: DOC_OBJ })).toThrow(
      UnauthorizedException,
    );
    expect(() => provider.verifyCallback({}, hmacFor(DOC_OBJ))).toThrow(
      UnauthorizedException,
    );
    const noSecret = new PaymobProvider({ get: () => undefined } as any);
    expect(() =>
      noSecret.verifyCallback({ obj: DOC_OBJ }, hmacFor(DOC_OBJ)),
    ).toThrow(UnauthorizedException);
  });
});
