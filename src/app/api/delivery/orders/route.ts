import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole, resolveUserRole } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError } from '@/lib/utils/errors';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest) {
  try {
    const user = await requireRole('delivery_agent', 'admin', 'super_admin');
    const role = await resolveUserRole(user);

    const orders = await prisma.order.findMany({
      where: {
        deletedAt: null,
        status: { in: ['dispatched', 'in_transit', 'out_for_delivery'] },
        ...(role === 'delivery_agent'
          ? {
              OR: [
                { delivery: { is: { deliveryAgentId: user.id } } },
                { delivery: { is: { deliveryAgentId: null } } },
                { delivery: { is: null } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: 'desc' },
      take: 50,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        deliveryAddressSnapshot: true,
        isCod: true,
        totalAmount: true,
        createdAt: true,
        updatedAt: true,
        customer: {
          select: {
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        delivery: {
          select: {
            id: true,
            courierName: true,
            trackingNumber: true,
            status: true,
            podImageUrl: true,
          },
        },
      },
    });

    return apiSuccess({ orders });
  } catch (error) {
    return handleApiError(error);
  }
}
