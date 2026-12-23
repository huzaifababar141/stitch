import { NextRequest } from 'next/server';
import { requireAdminActor } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError } from '@/lib/utils/errors';
import { listReviews } from '@/lib/services/admin.service';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const actor = await requireAdminActor();

    const { searchParams } = new URL(request.url);
    const page = Math.max(
      1,
      parseInt(searchParams.get('page') || '1', 10) || 1
    );
    const limit = Math.max(
      1,
      Math.min(50, parseInt(searchParams.get('limit') || '12', 10) || 12)
    );
    const search = searchParams.get('search');
    const ratingParam = searchParams.get('rating');
    const parsedRating = ratingParam ? parseInt(ratingParam, 10) : NaN;
    const rating =
      !Number.isNaN(parsedRating) && parsedRating >= 1 && parsedRating <= 5
        ? parsedRating
        : null;
    const requestedUnitId = searchParams.get('unitId');

    // Unit Admin is strictly scoped to reviews for orders assigned to their own unit
    if (!actor.isSuperAdmin) {
      if (!actor.unit) {
        return apiSuccess({
          reviews: [],
          stats: {
            totalReviews: 0,
            avgOverall: 0,
            avgFit: 0,
            fiveStarCount: 0,
          },
          pagination: { total: 0, page, limit, totalPages: 0 },
        });
      }
      const result = await listReviews(
        { rating, search, unitId: actor.unit.id },
        { page, limit }
      );
      return apiSuccess({
        reviews: result.reviews,
        stats: result.stats,
        pagination: {
          total: result.total,
          page,
          limit,
          totalPages: Math.ceil(result.total / limit),
        },
      });
    }

    // Super Admin sees all reviews (with optional unitId filter)
    const result = await listReviews(
      { rating, search, unitId: requestedUnitId || null },
      { page, limit }
    );

    return apiSuccess({
      reviews: result.reviews,
      stats: result.stats,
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
