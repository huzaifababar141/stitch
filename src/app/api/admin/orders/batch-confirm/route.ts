import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAdminActor } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { AppError, handleApiError } from '@/lib/utils/errors';
import { confirmBatchPayment } from '@/lib/services/admin.service';

export const dynamic = 'force-dynamic';

const batchConfirmSchema = z.object({
  batchId: z.string().min(3).max(40),
});

export async function POST(request: NextRequest) {
  try {
    const actor = await requireAdminActor();
    if (!actor.isSuperAdmin) {
      throw AppError.forbidden(
        'Only Super Admin can verify HQ bank transfer payments.'
      );
    }

    const body = await request.json();
    const { batchId } = batchConfirmSchema.parse(body);
    const result = await confirmBatchPayment(batchId, actor.id);

    return apiSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}
