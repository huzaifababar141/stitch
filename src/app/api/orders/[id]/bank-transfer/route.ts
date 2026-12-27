import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/utils/auth';
import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import { extractOwnedPaymentProofKey } from '@/lib/storage/r2';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id: orderId } = await context.params;
    const body = await request.json();
    const paymentProofUrl =
      typeof body?.paymentProofUrl === 'string'
        ? body.paymentProofUrl.trim()
        : '';

    if (
      !paymentProofUrl ||
      paymentProofUrl.length > 2048 ||
      !extractOwnedPaymentProofKey(user.id, paymentProofUrl)
    ) {
      throw AppError.badRequest(
        'Invalid or unauthorized payment receipt URL. Please re-upload your bank transfer screenshot.'
      );
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId: user.id, deletedAt: null },
      include: {
        payments: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!order) {
      throw AppError.notFound('Order not found.');
    }
    if (order.status !== 'pending_payment') {
      throw AppError.badRequest(
        'This order has already been verified or closed.'
      );
    }

    const existingMeta =
      order.metadata && typeof order.metadata === 'object'
        ? { ...(order.metadata as Record<string, unknown>) }
        : {};
    const nextMeta = {
      ...existingMeta,
      paymentMethod: 'bank_transfer',
      paymentProofUrl,
    };

    const existingBankPayment = order.payments.find(
      (p) => p.method === 'bank_transfer'
    );

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { metadata: nextMeta as any },
      });

      if (existingBankPayment) {
        await tx.payment.update({
          where: { id: existingBankPayment.id },
          data: {
            status: 'processing',
            gatewayResponse: { proofUrl: paymentProofUrl } as any,
          },
        });
      } else {
        await tx.payment.create({
          data: {
            orderId: order.id,
            customerId: user.id,
            amount: order.totalAmount,
            currency: 'PKR',
            method: 'bank_transfer',
            status: 'processing',
            gatewayResponse: { proofUrl: paymentProofUrl } as any,
          },
        });
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: order.status,
          notes:
            'Bank transfer payment receipt uploaded by customer for verification.',
          changedById: user.id,
        },
      });
    });

    return apiSuccess(
      { orderId: order.id, paymentProofUrl, paymentMethod: 'bank_transfer' },
      200,
      { message: 'Bank transfer receipt submitted for verification.' }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
