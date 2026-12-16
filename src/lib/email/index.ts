import { Resend } from 'resend';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/utils/logger';

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || 'https://suidhagaa.com';
  return raw.replace(/\/+$/, '');
}

export function getSupportEmail(): string {
  return (process.env.SUPPORT_EMAIL || 'support@suidhagaa.com').trim();
}

export function getSenderEmail(): string {
  return (
    process.env.SENDER_EMAIL || 'Sui Dhagaa <no-reply@suidhagaa.com>'
  ).trim();
}

export function getAdminAlertEmail(): string {
  return (process.env.ADMIN_ALERT_EMAIL || getSupportEmail()).trim();
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export const SUPPORT_EMAIL = getSupportEmail();
export const SENDER_EMAIL = getSenderEmail();

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatPkr(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return 'PKR 0';
  return `PKR ${Math.round(num).toLocaleString('en-PK')}`;
}

export function canSendOptionalEmail(metadata: unknown): boolean {
  if (!metadata || typeof metadata !== 'object') return true;
  const notifications = (metadata as Record<string, unknown>).notifications;
  if (!notifications || typeof notifications !== 'object') return true;
  return (notifications as Record<string, unknown>).email !== false;
}

export interface EmailAuditContext {
  userId?: string | null;
  orderId?: string | null;
  templateKey: string;
  metadata?: Record<string, unknown>;
}

export interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  audit?: EmailAuditContext;
}

export interface SendEmailResult {
  success: boolean;
  id?: string;
  simulated?: boolean;
  reason?: string;
  error?: string;
}

async function recordEmailAudit(
  params: SendEmailParams,
  outcome: SendEmailResult
) {
  const userId = params.audit?.userId;
  if (!userId) return;

  try {
    const status = outcome.success
      ? 'sent'
      : outcome.simulated
        ? 'pending'
        : 'failed';

    await prisma.notification.create({
      data: {
        userId,
        orderId: params.audit?.orderId ?? null,
        channel: 'email',
        status,
        templateKey: params.audit?.templateKey ?? 'GENERIC_EMAIL',
        subject: params.subject,
        body: params.text || params.subject,
        metadata: {
          ...(params.audit?.metadata ?? {}),
          to: params.to,
          resendId: outcome.id ?? null,
          simulated: Boolean(outcome.simulated),
        },
        sentAt: outcome.success ? new Date() : null,
        failedAt: !outcome.success && !outcome.simulated ? new Date() : null,
        failureReason: outcome.error || outcome.reason || null,
      },
    });
  } catch (err) {
    logger.warn('[Email Service] Audit log insert failed', {
      templateKey: params.audit?.templateKey,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/**
 * Universal non-throwing transactional email dispatcher powered by Resend.
 * Safely simulates when RESEND_API_KEY is unset and records delivery status
 * in the notifications table whenever an audit userId is supplied.
 */
export async function sendEmail(
  params: SendEmailParams
): Promise<SendEmailResult> {
  const recipients = Array.isArray(params.to)
    ? params.to.map((r) => r.trim()).filter(Boolean)
    : [params.to.trim()].filter(Boolean);

  if (recipients.length === 0) {
    return { success: false, reason: 'NO_RECIPIENT' };
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const replyTo = params.replyTo || getSupportEmail();

  if (!apiKey) {
    logger.warn(
      `[Email Service] RESEND_API_KEY not set — simulated "${params.subject}" to ${recipients.join(', ')}`
    );
    const simulatedResult: SendEmailResult = {
      success: false,
      simulated: true,
      reason: 'RESEND_API_KEY_MISSING',
    };
    await recordEmailAudit(params, simulatedResult);
    return simulatedResult;
  }

  try {
    const client = new Resend(apiKey);
    const response = await client.emails.send({
      from: getSenderEmail(),
      to: recipients.length === 1 ? recipients[0] : recipients,
      subject: params.subject,
      html: params.html,
      text: params.text,
      replyTo,
    });

    if (response.error) {
      logger.error('[Email Service] Resend API returned error', {
        subject: params.subject,
        to: recipients,
        error: response.error.message,
      });
      const errResult: SendEmailResult = {
        success: false,
        error: response.error.message,
      };
      await recordEmailAudit(params, errResult);
      return errResult;
    }

    const okResult: SendEmailResult = {
      success: true,
      id: response.data?.id,
    };
    await recordEmailAudit(params, okResult);
    return okResult;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error('[Email Service] Exception sending email', {
      subject: params.subject,
      to: recipients,
      error: message,
    });
    const failResult: SendEmailResult = {
      success: false,
      error: message,
    };
    await recordEmailAudit(params, failResult);
    return failResult;
  }
}

export {
  welcomeCustomerEmail,
  orderConfirmationEmail,
  orderMilestoneEmail,
  orderCancelledEmail,
  alterationRequestedEmail,
  referralRewardEmail,
  hqNewOrderAlertEmail,
  hqOrderExceptionAlertEmail,
  hqStockSubmittedAlertEmail,
  unitWelcomeEmail,
  unitOrderAssignedEmail,
  unitOrderCancelledEmail,
  unitStockDecisionEmail,
  accountStatusEmail,
  adminTestEmail,
  passwordResetEmail,
} from './templates';
