import { NextRequest } from 'next/server';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError } from '@/lib/utils/errors';
import { requireSuperAdmin } from '@/lib/utils/auth';
import { DeliveryService } from '@/lib/services/delivery.service';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const actor = await requireSuperAdmin();
    const { orderId } = await context.params;

    const delivery = await DeliveryService.dispatchOrder(orderId, actor.id);

    return apiSuccess({ delivery }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
