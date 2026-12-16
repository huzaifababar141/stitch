import { NextRequest } from 'next/server';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError } from '@/lib/utils/errors';
import { requireAuth } from '@/lib/utils/auth';
import { prisma } from '@/lib/prisma';
import { NotificationsService } from '@/lib/services/notifications.service';

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();

    // Pagination params
    const searchParams = request.nextUrl.searchParams;
    const limit = Math.min(
      Math.max(parseInt(searchParams.get('limit') || '20', 10) || 20, 1),
      50
    );
    const skip = Math.max(
      parseInt(searchParams.get('skip') || '0', 10) || 0,
      0
    );

    const where = { userId: user.id, channel: 'in_app' as const };

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
      prisma.notification.count({ where }),
      NotificationsService.getUnreadCount(user.id),
    ]);

    return apiSuccess({
      notifications,
      unreadCount,
      meta: { total, limit, skip },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
