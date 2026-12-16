import { NextRequest } from 'next/server';
import { requireAuth, resolveUserRole } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import { prisma } from '@/lib/prisma';
import { notifyAlterationRequested } from '@/lib/email/dispatchers';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id: orderId } = await context.params;
    const body = await request.json();

    const { items, notes, pickupAddressId, pickupNotes } = body;

    if (!notes || notes.trim().length < 5) {
      throw AppError.badRequest(
        'Please provide detailed alteration instructions (at least 5 characters).'
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    });

    if (!order) {
      throw AppError.notFound('Order not found.');
    }

    const role = await resolveUserRole(user);
    if (
      order.customerId !== user.id &&
      role !== 'admin' &&
      role !== 'super_admin'
    ) {
      throw AppError.forbidden(
        'You are not authorized to request alteration for this order.'
      );
    }

    if (order.status !== 'dispatched' && order.status !== 'delivered') {
      throw AppError.badRequest(
        'Alteration requests can only be submitted after an order has been dispatched or delivered.'
      );
    }

    const currentMetadata = (order.metadata as Record<string, any>) || {};

    const alterationRecord = {
      requestedAt: new Date().toISOString(),
      status: 'pending_pickup',
      items: items || [],
      notes: notes.trim(),
      pickupAddressId: pickupAddressId || order.deliveryAddressId,
      pickupNotes: pickupNotes || 'Standard doorstep suit collection',
    };

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'return_requested',
        metadata: {
          ...currentMetadata,
          alterationRequest: alterationRecord,
        },
      },
    });

    // Create a notification for the user
    await prisma.notification.create({
      data: {
        userId: user.id,
        orderId: order.id,
        channel: 'in_app',
        status: 'sent',
        subject: '7-Day Free Alteration Request Received',
        body: `Your alteration request for order #${order.orderNumber || order.id.slice(0, 8)} has been recorded. Our team will contact you to coordinate pickup.`,
        metadata: { alteration: alterationRecord },
      },
    });

    await notifyAlterationRequested(order.id, notes.trim());

    return apiSuccess(
      {
        orderId: updatedOrder.id,
        status: updatedOrder.status,
        alteration: alterationRecord,
      },
      201,
      {
        message:
          '7-Day Free Alteration request submitted successfully. Our team will contact you shortly.',
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
