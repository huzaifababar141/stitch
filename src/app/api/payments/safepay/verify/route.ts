import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/utils/auth';
import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import {
  markSafepayOrderPaid,
  verifySafepayReturnSignature,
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

    if (!orderId || !tracker || !sig) {
      throw AppError.badRequest('orderId, tracker, and sig are required.');
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId: user.id, deletedAt: null },
      select: { id: true, orderNumber: true },
    });
    if (!order) {
      throw AppError.notFound('Order not found.');
    }

    if (!verifySafepayReturnSignature(tracker, sig)) {
      throw AppError.forbidden('Invalid Safepay payment signature.');
    }

    const result = await markSafepayOrderPaid({
      orderId: order.id,
      orderNumber: order.orderNumber,
      tracker,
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
