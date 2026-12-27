import crypto from 'crypto';
import {
  buildSafepayCheckoutUrl,
  verifySafepayReturnSignature,
  verifySafepayWebhookSignature,
} from '@/lib/payments/safepay';

describe('Safepay Payment Integration Helpers', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.SAFEPAY_ENV = 'sandbox';
    process.env.SAFEPAY_API_KEY = 'sec_test_public_key';
    process.env.SAFEPAY_SECRET_KEY = 'test_secret_key_123';
    process.env.SAFEPAY_WEBHOOK_SECRET = 'test_webhook_secret_456';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('builds a valid Safepay Payments 2.0 hosted checkout URL with tbt, redirect, cancel, and webhook flags', () => {
    const url = buildSafepayCheckoutUrl({
      tracker: 'track_abc123',
      tbt: 'tbt_token_xyz',
      orderId: 'order-uuid-1',
      orderNumber: 'ORD-12345678',
      origin: 'https://stitch-lake-sigma.vercel.app/',
    });

    const parsed = new URL(url);
    expect(parsed.origin).toBe('https://sandbox.api.getsafepay.com');
    expect(parsed.pathname).toBe('/embedded/');
    expect(parsed.searchParams.get('environment')).toBe('sandbox');
    expect(parsed.searchParams.get('tracker')).toBe('track_abc123');
    expect(parsed.searchParams.get('tbt')).toBe('tbt_token_xyz');
    expect(parsed.searchParams.get('source')).toBe('hosted');
    expect(parsed.searchParams.get('order_id')).toBe('ORD-12345678');
    expect(parsed.searchParams.get('redirect_url')).toBe(
      'https://stitch-lake-sigma.vercel.app/orders/order-uuid-1?safepay=success'
    );
    expect(parsed.searchParams.get('cancel_url')).toBe(
      'https://stitch-lake-sigma.vercel.app/orders/order-uuid-1?safepay=cancelled'
    );
  });

  it('verifies valid Safepay return signatures and rejects tampered ones', () => {
    const tracker = 'track_xyz789';
    const validSig = crypto
      .createHmac('sha256', 'test_secret_key_123')
      .update(tracker)
      .digest('hex');

    expect(verifySafepayReturnSignature(tracker, validSig)).toBe(true);
    expect(verifySafepayReturnSignature(tracker, '0'.repeat(64))).toBe(false);
    expect(verifySafepayReturnSignature(tracker, '')).toBe(false);
  });

  it('verifies valid Safepay X-SFPY-SIGNATURE webhooks (v1 SHA-512 data and v2 SHA-256 raw)', () => {
    const payload = {
      type: 'payment:created',
      data: {
        notification: {
          tracker: 'track_xyz789',
          state: 'PAID',
          metadata: { order_id: 'ORD-12345678' },
        },
      },
    };
    const rawBody = JSON.stringify(payload);

    const v1Sig = crypto
      .createHmac('sha512', 'test_webhook_secret_456')
      .update(JSON.stringify(payload.data))
      .digest('hex');
    const v2Sig = crypto
      .createHmac('sha256', 'test_webhook_secret_456')
      .update(rawBody)
      .digest('hex');

    expect(
      verifySafepayWebhookSignature({
        rawBody,
        parsedData: payload.data,
        signatureHeader: v1Sig,
      })
    ).toBe(true);

    expect(
      verifySafepayWebhookSignature({
        rawBody,
        parsedData: payload.data,
        signatureHeader: v2Sig,
      })
    ).toBe(true);

    expect(
      verifySafepayWebhookSignature({
        rawBody,
        parsedData: payload.data,
        signatureHeader: 'invalid-signature',
      })
    ).toBe(false);
  });
});
