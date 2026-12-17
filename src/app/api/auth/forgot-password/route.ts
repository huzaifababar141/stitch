import { NextRequest } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { prisma } from '@/lib/prisma';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError, AppError } from '@/lib/utils/errors';
import { authLimiter, checkRateLimit } from '@/lib/utils/rate-limit';
import { logger } from '@/lib/utils/logger';
import {
  getSiteUrl,
  isEmailConfigured,
  passwordResetEmail,
  sendEmail,
} from '@/lib/email';

export const dynamic = 'force-dynamic';

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
});

/**
 * Generates a Supabase recovery token_hash and sends a branded dark-mode-safe
 * Sui Dhagaa password reset email via Resend (no-reply@suidhagaa.com).
 * Always returns 200 without revealing whether the account exists.
 */
export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      'unknown';
    const rl = await checkRateLimit(`forgot-password:${ip}`, authLimiter);
    if (!rl.success) {
      throw AppError.tooManyRequests(
        'Too many password reset requests. Please wait a few minutes and try again.'
      );
    }

    const body = await request.json().catch(() => ({}));
    const { email } = forgotPasswordSchema.parse(body);
    const normalizedEmail = email.toLowerCase();

    if (!isEmailConfigured()) {
      return apiSuccess({ sent: false, fallbackToSupabase: true });
    }

    const { data, error } = await supabaseAdmin.auth.admin.generateLink({
      type: 'recovery',
      email: normalizedEmail,
    });

    if (error || !data?.properties?.hashed_token) {
      logger.info('[Auth] Forgot password skipped (no matching auth user)', {
        reason: error?.message || 'NO_TOKEN',
      });
      return apiSuccess({ sent: true });
    }

    const dbUser = await prisma.user
      .findFirst({
        where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
        select: { id: true, firstName: true, lastName: true },
      })
      .catch(() => null);

    const customerName = dbUser
      ? [dbUser.firstName, dbUser.lastName].filter(Boolean).join(' ').trim()
      : null;

    const resetUrl = `${getSiteUrl()}/reset-password?token_hash=${encodeURIComponent(
      data.properties.hashed_token
    )}&type=recovery`;

    const rendered = passwordResetEmail({
      recipientEmail: normalizedEmail,
      resetUrl,
      customerName,
    });

    await sendEmail({
      to: normalizedEmail,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      audit: {
        userId: dbUser?.id ?? data.user?.id ?? null,
        templateKey: 'PASSWORD_RESET',
        metadata: { email: normalizedEmail },
      },
    });

    return apiSuccess({ sent: true });
  } catch (error) {
    return handleApiError(error);
  }
}
