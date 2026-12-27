import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/utils/auth';
import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import {
  markSafepayOrderPaid,
  verifySafepayReturnSignature,
  verifySafepayTrackerPaid,
} from '@/lib/payments/safepay';

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const orderId = typeof body?.orderId === 'string' ? body.orderId : '';
    const tracker = typeof body?.tracker === 'string' ? body.tracker : '';
    const sig = typeof body?.sig === 'string' ? body.sig : '';
    const reference =
      typeof body?.reference === 'string' ? body.reference : null;

    if (!orderId) {
      throw AppError.badRequest('orderId is required.');
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId: user.id, deletedAt: null },
      select: {
        id: true,
        orderNumber: true,
        payments: {
          where: { method: 'safepay' },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { gatewayTransactionId: true },
        },
      },
    });
    if (!order) {
      throw AppError.notFound('Order not found.');
    }

    const storedTracker = order.payments[0]?.gatewayTransactionId || '';
    if (!storedTracker) {
      throw AppError.badRequest(
        'No online payment session exists for this order.'
      );
    }
    if (tracker && tracker !== storedTracker) {
      throw AppError.forbidden('Payment tracker does not match this order.');
    }
    const resolvedTracker = storedTracker;

    const sigValid = sig
      ? verifySafepayReturnSignature(resolvedTracker, sig)
      : false;
    const apiVerified = sigValid
      ? true
      : await verifySafepayTrackerPaid(resolvedTracker);

    if (!apiVerified) {
      throw AppError.forbidden('Could not verify online payment signature.');
    }

    const result = await markSafepayOrderPaid({
      orderId: order.id,
      orderNumber: order.orderNumber,
      tracker: resolvedTracker,
      reference,
      source: 'return_verify',
    });

    return apiSuccess(result, 200, {
      message: result.alreadyConfirmed
        ? 'Payment already verified.'
        : 'Payment verified successfully!',
    });
  } catch (error) {
    return handleApiError(error);
  }
}
