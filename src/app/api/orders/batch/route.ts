import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import { createBatchOrderSchema } from '@/lib/validations/orders';
import { createBatchOrders } from '@/lib/services/orders.service';
import { apiLimiter, checkRateLimit } from '@/lib/utils/rate-limit';

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();

    const rl = await checkRateLimit(`orders_batch_${user.id}`, apiLimiter);
    if (!rl.success) {
      throw AppError.tooManyRequests(
        'Too many order attempts. Please wait a moment and try again.'
      );
    }

    const body = await request.json();
    const validatedData = createBatchOrderSchema.parse(body);
    const result = await createBatchOrders(user.id, validatedData);

    return apiSuccess(result, 201);
  } catch (error) {
    // Do not blindly delete bag items' persisted R2 reference photos on batch failure;
    // the client rolls back newly uploaded active-suit photos and cleans removed bag items.
    return handleApiError(error);
  }
}
