import { NextRequest } from 'next/server';
import { requireAuth, resolveUserRole } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError } from '@/lib/utils/errors';
import { getOrderById } from '@/lib/services/orders.service';
import { sanitizeOrderForUnitAdmin } from '@/lib/services/admin.service';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id: orderId } = await context.params;
    const role = await resolveUserRole(user);

    const order = await getOrderById(orderId, user.id, role);

    if (role === 'admin') {
      const unit = await prisma.tailoringUnit.findUnique({
        where: { managerId: user.id },
        select: { id: true, name: true, location: true, city: true },
      });
      return apiSuccess(
        sanitizeOrderForUnitAdmin(order, unit?.id ?? null, unit)
      );
    }

    return apiSuccess(order);
  } catch (error) {
    return handleApiError(error);
  }
}
