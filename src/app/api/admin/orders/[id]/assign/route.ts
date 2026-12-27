import { NextRequest } from 'next/server';
import { requireAdminActor } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import {
  assignTailor,
  sanitizeOrderForUnitAdmin,
} from '@/lib/services/admin.service';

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
    const { tailorId, suitIndex } = await request.json();

    if (!tailorId) throw AppError.badRequest('tailorId is required');
    const parsedSuitIndex =
      typeof suitIndex === 'number' && Number.isInteger(suitIndex)
        ? suitIndex
        : undefined;

    const order = await assignTailor(
      id,
      tailorId,
      actor.id,
      actor.isSuperAdmin ? null : actor.unit!.id,
      parsedSuitIndex
    );
    return apiSuccess(
      actor.isSuperAdmin
        ? order
        : sanitizeOrderForUnitAdmin(order, actor.unit!.id, actor.unit),
      200,
      {
        message:
          actor.isSuperAdmin && parsedSuitIndex
            ? `Tailor assigned to Suit #${parsedSuitIndex}`
            : 'Tailor assigned and order moved to In Stitching',
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
