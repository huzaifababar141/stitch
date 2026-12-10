import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSuperAdmin } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError } from '@/lib/utils/errors';
import { prisma } from '@/lib/prisma';
import {
  adminTestEmail,
  getAdminAlertEmail,
  getSenderEmail,
  getSiteUrl,
  getSupportEmail,
  isEmailConfigured,
  sendEmail,
} from '@/lib/email';

export const dynamic = 'force-dynamic';

const testEmailSchema = z.object({
  to: z.string().email('Please provide a valid recipient email').optional(),
});

/**
 * Super Admin email system diagnostics & recent delivery log.
 */
export async function GET() {
  try {
    await requireSuperAdmin();

    const recentLogs = await prisma.notification.findMany({
      where: { channel: 'email' },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        templateKey: true,
        subject: true,
        status: true,
        sentAt: true,
        failedAt: true,
        failureReason: true,
        createdAt: true,
        metadata: true,
      },
    });

    return apiSuccess({
      configured: isEmailConfigured(),
      senderEmail: getSenderEmail(),
      supportEmail: getSupportEmail(),
      adminAlertEmail: getAdminAlertEmail(),
      siteUrl: getSiteUrl(),
      recentLogs,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Sends a live diagnostic email using the Sui Dhagaa minimal editorial template.
 * Restricted strictly to Super Admin accounts.
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await request.json().catch(() => ({}));
    const parsed = testEmailSchema.parse(body);
    const recipient = parsed.to || admin.email || getAdminAlertEmail();

    const rendered = adminTestEmail({
      recipientEmail: recipient,
      triggeredBy: `${admin.fullName} (${admin.email})`,
    });

    const result = await sendEmail({
      to: recipient,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      audit: {
        userId: admin.id,
        templateKey: 'ADMIN_EMAIL_TEST',
        metadata: { recipient },
      },
    });

    return apiSuccess({
      recipient,
      configured: isEmailConfigured(),
      ...result,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
