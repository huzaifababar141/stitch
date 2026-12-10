import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/utils/response';
import { AppError, handleApiError } from '@/lib/utils/errors';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const { orderNumber } = await context.params;
    const cleaned = decodeURIComponent(orderNumber || '').trim();
    if (!cleaned) {
      throw AppError.badRequest('Order number is required');
    }

    const order = await prisma.order.findFirst({
      where: {
        orderNumber: { equals: cleaned, mode: 'insensitive' },
        deletedAt: null,
      },
      select: {
        orderNumber: true,
        status: true,
        garmentType: true,
        createdAt: true,
        updatedAt: true,
        estimatedDeliveryDate: true,
        productSnapshot: true,
        assignedUnit: {
          select: { name: true, city: true },
        },
        delivery: {
          select: {
            courierName: true,
            trackingNumber: true,
            status: true,
          },
        },
        statusHistory: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            toStatus: true,
            createdAt: true,
          },
        },
      },
    });

    if (!order) {
      throw AppError.notFound(`No order found with number ${cleaned}`);
    }

    const rawProduct = (order.productSnapshot || {}) as Record<string, unknown>;
    return apiSuccess({
      orderNumber: order.orderNumber,
      status: order.status,
      garmentType: order.garmentType,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      estimatedDeliveryDate: order.estimatedDeliveryDate,
      assignedUnit: order.assignedUnit,
      delivery: order.delivery,
      statusHistory: order.statusHistory,
      productSnapshot: {
        name: rawProduct.name || null,
        brand: rawProduct.brand || null,
        images: Array.isArray(rawProduct.images)
          ? rawProduct.images.slice(0, 1)
          : [],
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
