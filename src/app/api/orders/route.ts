import { NextRequest } from 'next/server';
import { OrderStatus } from '@prisma/client';
import { requireAuth } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import { createOrderSchema } from '@/lib/validations/orders';
import { createOrder, getCustomerOrders } from '@/lib/services/orders.service';
import { deleteDesignReferencesForUser } from '@/lib/storage/r2';
import { apiLimiter, checkRateLimit } from '@/lib/utils/rate-limit';

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();

    const { searchParams } = new URL(request.url);
    const page = Math.max(
      1,
      parseInt(searchParams.get('page') || '1', 10) || 1
    );
    const limit = Math.min(
      50,
      Math.max(1, parseInt(searchParams.get('limit') || '10', 10) || 10)
    );
    const statusParam = searchParams.get('status');
    const validStatuses = new Set<string>(Object.values(OrderStatus));
    if (
      statusParam &&
      statusParam !== 'all' &&
      !validStatuses.has(statusParam)
    ) {
      throw AppError.badRequest('Invalid order status filter');
    }
    const status = statusParam && statusParam !== 'all' ? statusParam : null;

    const result = await getCustomerOrders(
      user.id,
      { status },
      { page, limit }
    );

    return apiSuccess({
      orders: result.orders,
      pagination: {
        total: result.total,
        page,
        limit,
        totalPages: Math.ceil(result.total / limit),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  let userId: string | null = null;
  let uploadedReferenceImages: unknown = undefined;

  try {
    const user = await requireAuth();
    userId = user.id;
    await checkRateLimit(`orders_create_${user.id}`, apiLimiter);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw AppError.badRequest('Invalid JSON body');
    }

    uploadedReferenceImages = (
      rawBody as { stylePreferences?: { referenceImages?: unknown } }
    )?.stylePreferences?.referenceImages;

    const validatedData = createOrderSchema.parse(rawBody);
    const order = await createOrder(user.id, validatedData);

    return apiSuccess(order, 201, { message: 'Order created successfully' });
  } catch (error) {
    // Atomic rollback: if order validation or creation fails, immediately delete
    // any R2 design photos uploaded during this submission attempt.
    if (
      userId &&
      Array.isArray(uploadedReferenceImages) &&
      uploadedReferenceImages.length > 0
    ) {
      const safeUrls = uploadedReferenceImages.filter(
        (u): u is string => typeof u === 'string' && u.length > 0
      );
      if (safeUrls.length > 0) {
        await deleteDesignReferencesForUser(userId, safeUrls).catch(() => {});
      }
    }
    return handleApiError(error);
  }
}
