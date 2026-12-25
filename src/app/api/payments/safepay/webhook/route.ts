import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/utils/logger';
import {
  markSafepayOrderPaid,
  verifySafepayWebhookSignature,
} from '@/lib/payments/safepay';

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signatureHeader =
      request.headers.get('x-sfpy-signature') ||
      request.headers.get('X-SFPY-SIGNATURE') ||
      '';

    let parsed: Record<string, any> = {};
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON payload' },
        { status: 400 }
      );
    }

    const isValid = verifySafepayWebhookSignature({
      rawBody,
      parsedData: parsed?.data,
      signatureHeader,
    });

    if (!isValid) {
      logger.warn('[Safepay Webhook] Signature verification failed');
      return NextResponse.json(
        { error: 'Invalid webhook signature' },
        { status: 401 }
      );
    }

    const eventType: string =
      parsed?.type || parsed?.data?.type || parsed?.event || '';
    const notification =
      parsed?.data?.notification || parsed?.data || parsed || {};
    const tracker: string =
      notification?.tracker ||
      notification?.token ||
      parsed?.data?.tracker ||
      '';
    const state: string = String(
      notification?.state || parsed?.data?.state || ''
    ).toUpperCase();
    const reference: string | null =
      notification?.reference || notification?.intent || null;
    const orderNumber: string | null =
      notification?.metadata?.order_id ||
      notification?.order_id ||
      parsed?.data?.metadata?.order_id ||
      null;

    logger.info('[Safepay Webhook] Received verified event', {
      eventType,
      state,
      tracker,
      orderNumber,
    });

    const isPaidEvent =
      eventType === 'payment:created' ||
      eventType === 'payment.succeeded' ||
      state === 'PAID' ||
      state === 'TRACKER_ENDED';

    const isFailedEvent =
      eventType === 'payment.failed' ||
      state === 'FAILED' ||
      state === 'CANCELLED';

    if (isPaidEvent && (tracker || orderNumber)) {
      await markSafepayOrderPaid({
        orderNumber,
        tracker,
        reference,
        gatewayPayload: parsed,
        source: 'webhook',
      });
    } else if (isFailedEvent && tracker) {
      await prisma.payment.updateMany({
        where: {
          gatewayTransactionId: tracker,
          status: { in: ['pending', 'processing'] },
        },
        data: {
          status: 'failed',
          failedAt: new Date(),
          failureReason: `Safepay event: ${eventType || state}`,
        },
      });
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (err) {
    logger.error('[Safepay Webhook] Unhandled error', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: 'Webhook processing error' },
      { status: 500 }
    );
  }
}
