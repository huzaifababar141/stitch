import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { emitOrderEvent } from '@/lib/services/orders.service';
import { NotificationsService } from '@/lib/services/notifications.service';
import { notifyOrderStatusChanged } from '@/lib/email/dispatchers';
import { logger } from '@/lib/utils/logger';

export type SafepayEnvironment = 'sandbox' | 'production';

export function getSafepayEnv(): SafepayEnvironment {
  return process.env.SAFEPAY_ENV?.trim().toLowerCase() === 'production'
    ? 'production'
    : 'sandbox';
}

export function getSafepayBaseUrl(env = getSafepayEnv()): string {
  return env === 'production'
    ? 'https://api.getsafepay.com'
    : 'https://sandbox.api.getsafepay.com';
}

export function getSafepayCheckoutBaseUrl(env = getSafepayEnv()): string {
  return env === 'production'
    ? 'https://getsafepay.com'
    : 'https://sandbox.api.getsafepay.com';
}

export function isSafepayConfigured(): boolean {
  return Boolean(
    process.env.SAFEPAY_API_KEY?.trim() &&
    process.env.SAFEPAY_SECRET_KEY?.trim()
  );
}

/**
 * Initializes a Safepay Payments 2.0 (v3) payment tracker (`track_...`) and a
 * short-lived Passport TBT token on the server using the canonical PKR total.
 */
export async function initSafepayTracker(params: {
  amountPkr: number;
  orderNumber: string;
}): Promise<{ tracker: string; tbt: string; raw: unknown }> {
  const apiKey = process.env.SAFEPAY_API_KEY?.trim();
  const secretKey = process.env.SAFEPAY_SECRET_KEY?.trim();
  if (!apiKey || !secretKey) {
    throw new Error('Online payment gateway keys are not configured.');
  }

  const env = getSafepayEnv();
  const baseUrl = getSafepayBaseUrl(env);
  const amountMajor = Number(params.amountPkr);
  if (!Number.isFinite(amountMajor) || amountMajor <= 0) {
    throw new Error('Order total must be greater than PKR 0.');
  }
  // Safepay Payments 2.0 (v3) expects integer minor units (paisa = PKR * 100)
  const amountMinor = Math.round(amountMajor * 100);

  const [orderRes, tokenRes] = await Promise.all([
    fetch(`${baseUrl}/order/payments/v3/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-SFPY-MERCHANT-SECRET': secretKey,
      },
      body: JSON.stringify({
        merchant_api_key: apiKey,
        intent: 'CYBERSOURCE',
        mode: 'payment',
        currency: 'PKR',
        amount: amountMinor,
      }),
    }),
    fetch(`${baseUrl}/client/passport/v1/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-SFPY-MERCHANT-SECRET': secretKey,
      },
    }),
  ]);

  const orderJson = await orderRes.json().catch(() => ({}));
  const tokenJson = await tokenRes.json().catch(() => ({}));

  const tracker: string | undefined =
    orderJson?.data?.tracker?.token || orderJson?.data?.token;
  const tbt: string | undefined =
    typeof tokenJson?.data === 'string'
      ? tokenJson.data
      : tokenJson?.data?.token;

  if (!orderRes.ok || !tracker) {
    const errMsg =
      orderJson?.status?.errors?.join(', ') ||
      orderJson?.status?.message ||
      orderJson?.message ||
      `Online payment init failed (${orderRes.status})`;
    logger.error('[Safepay] Tracker v3 init failed', {
      status: orderRes.status,
      orderNumber: params.orderNumber,
      errMsg,
    });
    throw new Error(errMsg);
  }

  if (!tokenRes.ok || !tbt) {
    const errMsg =
      tokenJson?.status?.errors?.join(', ') ||
      tokenJson?.status?.message ||
      tokenJson?.message ||
      `Online payment auth token failed (${tokenRes.status})`;
    logger.error('[Safepay] Passport TBT token failed', {
      status: tokenRes.status,
      orderNumber: params.orderNumber,
      errMsg,
    });
    throw new Error(errMsg);
  }

  return { tracker, tbt, raw: orderJson };
}

/**
 * Builds the hosted Safepay Payments 2.0 Checkout redirect URL matching
 * `@sfpy/node-core`'s `checkout.createCheckoutUrl` specification.
 */
export function buildSafepayCheckoutUrl(params: {
  tracker: string;
  tbt: string;
  orderId: string;
  orderNumber: string;
  origin: string;
}): string {
  const env = getSafepayEnv();
  const checkoutBaseUrl = getSafepayCheckoutBaseUrl(env);
  const cleanOrigin = params.origin.replace(/\/+$/, '');

  const redirectUrl = `${cleanOrigin}/orders/${params.orderId}?safepay=success`;
  const cancelUrl = `${cleanOrigin}/orders/${params.orderId}?safepay=cancelled`;

  const url = new URL(`${checkoutBaseUrl}/embedded/`);
  url.searchParams.set('environment', env);
  url.searchParams.set('tracker', params.tracker);
  url.searchParams.set('tbt', params.tbt);
  url.searchParams.set('source', 'hosted');
  url.searchParams.set('order_id', params.orderNumber);
  url.searchParams.set('redirect_url', redirectUrl);
  url.searchParams.set('cancel_url', cancelUrl);
  return url.toString();
}

/**
 * Server-side fallback verification of a Payments 2.0 tracker state directly
 * against Safepay's API when a hosted redirect omits `sig`.
 */
export async function verifySafepayTrackerPaid(
  tracker: string
): Promise<boolean> {
  const secretKey = process.env.SAFEPAY_SECRET_KEY?.trim();
  if (!secretKey || !tracker) return false;

  const baseUrl = getSafepayBaseUrl();
  try {
    const res = await fetch(
      `${baseUrl}/order/payments/v3/${encodeURIComponent(tracker)}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'X-SFPY-MERCHANT-SECRET': secretKey,
        },
      }
    );
    if (!res.ok) return false;
    const json = await res.json().catch(() => ({}));
    const state = String(
      json?.data?.tracker?.state || json?.data?.state || ''
    ).toUpperCase();
    return state === 'TRACKER_ENDED' || state === 'PAID';
  } catch {
    return false;
  }
}

function timingSafeHexEquals(a: string, b: string): boolean {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (!normA || normA.length !== normB.length) return false;
  try {
    return crypto.timingSafeEqual(
      Buffer.from(normA, 'utf8'),
      Buffer.from(normB, 'utf8')
    );
  } catch {
    return false;
  }
}

/**
 * Verifies the `sig` query parameter returned on Safepay's `redirect_url`:
 * `sig === HMAC-SHA256(SAFEPAY_SECRET_KEY, tracker)`
 */
export function verifySafepayReturnSignature(
  tracker: string,
  signature: string
): boolean {
  const secret = process.env.SAFEPAY_SECRET_KEY?.trim();
  if (!secret || !tracker || !signature) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(tracker)
    .digest('hex');
  return timingSafeHexEquals(expected, signature);
}

/**
 * Verifies Safepay's `X-SFPY-SIGNATURE` webhook header using HMAC-SHA512 or
 * HMAC-SHA256 against the webhook shared secret (Safepay v1 signs
 * `JSON.stringify(payload.data)` with SHA-512; v2 signs raw body with SHA-256).
 */
export function verifySafepayWebhookSignature(params: {
  rawBody: string;
  parsedData: unknown;
  signatureHeader: string;
}): boolean {
  const secret = process.env.SAFEPAY_WEBHOOK_SECRET?.trim();
  if (!secret || !params.signatureHeader) return false;

  const candidates: string[] = [];

  if (params.parsedData !== undefined) {
    const dataJson = JSON.stringify(params.parsedData);
    candidates.push(
      crypto.createHmac('sha512', secret).update(dataJson).digest('hex'),
      crypto.createHmac('sha256', secret).update(dataJson).digest('hex')
    );
  }

  candidates.push(
    crypto.createHmac('sha512', secret).update(params.rawBody).digest('hex'),
    crypto.createHmac('sha256', secret).update(params.rawBody).digest('hex')
  );

  return candidates.some((expected) =>
    timingSafeHexEquals(expected, params.signatureHeader)
  );
}

/**
 * Idempotently marks a Safepay-paid order as `payment_confirmed` and its
 * Payment record as `completed`, then notifies the customer & Super Admin.
 */
export async function markSafepayOrderPaid(params: {
  orderId?: string | null;
  orderNumber?: string | null;
  tracker: string;
  reference?: string | null;
  gatewayPayload?: unknown;
  source: 'webhook' | 'return_verify';
}): Promise<{
  orderId: string;
  orderNumber: string;
  alreadyConfirmed: boolean;
}> {
  // Locate the payment & order by tracker, orderId, or orderNumber
  let payment = params.tracker
    ? await prisma.payment.findFirst({
        where: { gatewayTransactionId: params.tracker },
        include: {
          order: {
            select: {
              id: true,
              orderNumber: true,
              customerId: true,
              status: true,
              totalAmount: true,
            },
          },
        },
      })
    : null;

  if (!payment && (params.orderId || params.orderNumber)) {
    const order = await prisma.order.findFirst({
      where: params.orderId
        ? { id: params.orderId, deletedAt: null }
        : { orderNumber: params.orderNumber!, deletedAt: null },
      include: {
        payments: {
          where: { method: 'safepay' },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
    if (order) {
      if (order.payments[0]) {
        payment = {
          ...order.payments[0],
          order: {
            id: order.id,
            orderNumber: order.orderNumber,
            customerId: order.customerId,
            status: order.status,
            totalAmount: order.totalAmount,
          },
        };
      }
    }
  }

  if (!payment || !payment.order) {
    throw new Error('Matching Safepay order payment was not found.');
  }

  const { order } = payment;
  if (payment.status === 'completed' && order.status !== 'pending_payment') {
    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      alreadyConfirmed: true,
    };
  }

  const noteText = params.reference
    ? `Online payment verified (Ref: ${params.reference})`
    : 'Online payment verified';

  const confirmedNow = await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment!.id },
      data: {
        status: 'completed',
        paidAt: new Date(),
        gatewayTransactionId: params.tracker || payment!.gatewayTransactionId,
        gatewayResponse: {
          ...((payment!.gatewayResponse as Record<string, unknown> | null) ||
            {}),
          tracker: params.tracker,
          reference: params.reference || null,
          verifiedVia: params.source,
          ...(params.gatewayPayload ? { payload: params.gatewayPayload } : {}),
        } as any,
      },
    });

    // Atomic conditional transition prevents duplicate history/notifications on
    // concurrent webhook + return_verify callbacks.
    const { count } = await tx.order.updateMany({
      where: { id: order.id, status: 'pending_payment' },
      data: { status: 'payment_confirmed' },
    });

    if (count === 1) {
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: 'pending_payment',
          toStatus: 'payment_confirmed',
          changedById: order.customerId,
          notes: noteText,
        },
      });
      return true;
    }

    return false;
  });

  if (confirmedNow) {
    await emitOrderEvent(order.id, 'payment_confirmed', {
      method: 'safepay',
      tracker: params.tracker,
    });
    await NotificationsService.notifyCustomerOrderStatus({
      customerId: order.customerId,
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: 'payment_confirmed',
    });
    await notifyOrderStatusChanged(order.id, 'payment_confirmed').catch((err) =>
      logger.error('[Safepay] notifyOrderStatusChanged failed', {
        orderId: order.id,
        error: err instanceof Error ? err.message : String(err),
      })
    );
  }

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    alreadyConfirmed: !confirmedNow,
  };
}
