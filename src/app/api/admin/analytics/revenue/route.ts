import { requireSuperAdmin } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError } from '@/lib/utils/errors';
import { getRevenueByDay } from '@/lib/services/admin.service';

export async function GET() {
  try {
    await requireSuperAdmin();
    const data = await getRevenueByDay(null);
    return apiSuccess(data);
  } catch (error) {
    return handleApiError(error);
  }
}
