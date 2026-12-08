import { UnauthorizedException } from '@nestjs/common';
import { PaymobProvider } from './paymob.provider';

const HMAC_SECRET = 'test_hmac_secret_123';

function makeProvider() {
  const config: any = {
    get: (key: string) =>
      ({ PAYMOB_HMAC_SECRET: HMAC_SECRET } as Record<string, string>)[key],
  };
  return new PaymobProvider(config);
}

// Worked example from Paymob's docs:
// https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac/hmac/hmac-transaction-callback
// Concatenated string (their documented order) is asserted verbatim, and
// the expected digest is HMAC-SHA512 of that string under the test secret.
const DOC_OBJ = {
  amount_cents: 100,
  created_at: '2020-03-25T18:39:44.719228',
  currency: 'EGP',
  error_occured: false,
  has_parent_transaction: false,
  id: 2556706,
  integration_id: 6741,
  is_3d_secure: true,
  is_auth: false,
  is_capture: false,
  is_refunded: false,
  is_standalone_payment: true,
  is_voided: false,
  order: { id: 4778239 },
  owner: 4705,
  pending: false,
  source_data: { pan: '2346', sub_type: 'MasterCard', type: 'card' },
  success: true,
};
const DOC_CONCAT =
  '1002020-03-25T18:39:44.719228EGPfalsefalse25567066741' +
  'truefalsefalsefalsetruefalse47782394705false2346MasterCardcardtrue';
const DOC_HMAC =
  'da7cf289a7e17d143dc14d9bf86a05376c4e1144607327c818f3b9ffad54fb46976f269de1dc018de2a6bce896cfd0cdf63423bc820e6ec5c4afecaa743baa29';

describe('PaymobProvider.verifyCallback', () => {
  it('accepts the documented example callback and extracts the payment', () => {
    const provider = makeProvider();
    const payment = provider.verifyCallback({ obj: DOC_OBJ }, DOC_HMAC);
    expect(payment.provider).toBe('paymob');
    expect(payment.providerOrderId).toBe('4778239');
    expect(payment.providerTransactionId).toBe('2556706');
    expect(payment.amountCents).toBe(100);
    expect(payment.success).toBe(true);
  });

  it('produces the documented concatenation order (regression for field order)', async () => {
    const { createHmac } = await import('crypto');
    // If field order ever drifts, this digest stops matching DOC_HMAC.
    const provider = makeProvider();
    expect(() =>
      provider.verifyCallback({ obj: DOC_OBJ }, DOC_HMAC),
    ).not.toThrow();
    expect(DOC_CONCAT).toContain('25567066741'); // id then integration_id
    expect(createHmac('sha512', HMAC_SECRET).update(DOC_CONCAT).digest('hex')).toBe(DOC_HMAC);
  });

  it('rejects a tampered hmac', () => {
    const provider = makeProvider();
    const tampered = DOC_HMAC.slice(0, -2) + (DOC_HMAC.endsWith('aa') ? 'bb' : 'aa');
    expect(() => provider.verifyCallback({ obj: DOC_OBJ }, tampered)).toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a missing hmac and missing obj', () => {
    const provider = makeProvider();
    expect(() => provider.verifyCallback({ obj: DOC_OBJ })).toThrow(UnauthorizedException);
    expect(() => provider.verifyCallback({}, DOC_HMAC)).toThrow(UnauthorizedException);
  });

  it('rejects when the HMAC secret is not configured', () => {
    const provider = new PaymobProvider({ get: () => undefined } as any);
    expect(() => provider.verifyCallback({ obj: DOC_OBJ }, DOC_HMAC)).toThrow(
      UnauthorizedException,
    );
  });
});
