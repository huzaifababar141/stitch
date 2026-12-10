import { requireAuth } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError } from '@/lib/utils/errors';
import { notifyCustomerWelcome } from '@/lib/email/dispatchers';

export const dynamic = 'force-dynamic';

/**
 * Authenticated, idempotent endpoint called once after new customer registration
 * to dispatch the Sui Dhagaa welcome email.
 */
export async function POST() {
  try {
    const user = await requireAuth();
    const sent = await notifyCustomerWelcome(user.id);
    return apiSuccess({ sent }, 200);
  } catch (error) {
    return handleApiError(error);
  }
}
