import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/utils/auth';
import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import {
  buildSafepayCheckoutUrl,
  initSafepayTracker,
  isSafepayConfigured,
} from '@/lib/payments/safepay';
import { getSiteUrl } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    if (
      process.env.NEXT_PUBLIC_ENABLE_ONLINE_PAYMENT !== 'true' ||
      !isSafepayConfigured()
    ) {
      throw AppError.badRequest(
        'Online payment is not enabled right now. Please use Direct Bank Transfer.'
      );
    }

    const body = await request.json();
    const orderId = typeof body?.orderId === 'string' ? body.orderId : '';
    if (!orderId) {
      throw AppError.badRequest('orderId is required.');
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId: user.id, deletedAt: null },
      include: {
        payments: {
          where: { method: 'safepay' },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!order) {
      throw AppError.notFound('Order not found.');
    }
    if (order.status !== 'pending_payment') {
      throw AppError.badRequest('This order has already been paid or closed.');
    }

    const amountPkr = Number(order.totalAmount);
    const { tracker, tbt, raw } = await initSafepayTracker({
      amountPkr,
      orderNumber: order.orderNumber,
    });

    const existingPayment = order.payments[0];
    if (existingPayment) {
      await prisma.payment.update({
        where: { id: existingPayment.id },
        data: {
          gatewayTransactionId: tracker,
          status: 'pending',
          gatewayResponse: {
            tracker,
            init: raw,
          } as any,
        },
      });
    } else {
      await prisma.payment.create({
        data: {
          orderId: order.id,
          customerId: user.id,
          amount: order.totalAmount,
          currency: 'PKR',
          method: 'safepay',
          status: 'pending',
          gatewayTransactionId: tracker,
          gatewayResponse: {
            tracker,
            init: raw,
          } as any,
        },
      });
    }

    const reqOrigin =
      request.headers.get('origin') ||
      (request.headers.get('host')
        ? `${request.headers.get('x-forwarded-proto') || 'https'}://${request.headers.get('host')}`
        : getSiteUrl());

    const checkoutUrl = buildSafepayCheckoutUrl({
      tracker,
      tbt,
      orderId: order.id,
      orderNumber: order.orderNumber,
      origin: reqOrigin,
    });

    return apiSuccess({
      checkoutUrl,
      tracker,
      orderId: order.id,
      orderNumber: order.orderNumber,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
