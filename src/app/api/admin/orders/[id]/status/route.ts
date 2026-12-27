import { NextRequest } from 'next/server';
import { requireAdminActor } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import {
  overrideOrderStatus,
  sanitizeOrderForUnitAdmin,
} from '@/lib/services/admin.service';
import { isWorkflowOrderStatus } from '@/lib/constants/order-statuses';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireAdminActor();
    if (!actor.isSuperAdmin && !actor.unit) {
      throw AppError.forbidden('No tailoring unit is linked to your account.');
    }
    const { id } = await context.params;
    const { status } = await request.json();

    if (!isWorkflowOrderStatus(status)) {
      throw AppError.badRequest(
        'Status must be one of: Payment Verification, Payment Verified, In Stitching, or Dispatched'
      );
    }

    const order = await overrideOrderStatus(id, status, actor.id, {
      isSuperAdmin: actor.isSuperAdmin,
      scopedUnitId: actor.isSuperAdmin ? null : actor.unit!.id,
      canDispatch: actor.isSuperAdmin || Boolean(actor.unit?.hasStockAccess),
    });
    return apiSuccess(
      actor.isSuperAdmin
        ? order
        : sanitizeOrderForUnitAdmin(order, actor.unit!.id, actor.unit),
      200,
      {
        message: 'Status updated successfully',
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
