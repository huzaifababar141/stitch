import { prisma } from '../prisma';
import { createClient } from '../supabase/server';
import { NotificationTemplates } from '../notifications/templates';
import { logger } from '../utils/logger';
import { NotificationChannel } from '@prisma/client';
import { escapeHtml, sendEmail } from '../email';
import { renderEmailLayout } from '../email/templates';

export class NotificationsService {
  /**
   * Queue a notification in the DB and trigger the Edge Function asynchronously
   */
  static async queueNotification(
    userId: string,
    templateKey: keyof typeof NotificationTemplates,
    variables: any,
    orderId?: string
  ) {
    const templateFn = NotificationTemplates[templateKey];
    if (!templateFn) {
      logger.error(`Notification template ${templateKey as string} not found`);
      return;
    }

    const { title, body, channels } = templateFn(variables);

    // Save one notification per channel
    const createdNotifications = await Promise.all(
      channels.map(async (ch) => {
        const channelEnum = (
          ch === 'sms'
            ? 'sms'
            : ch === 'whatsapp'
              ? 'whatsapp'
              : ch === 'email'
                ? 'email'
                : 'in_app'
        ) as NotificationChannel;
        return await prisma.notification.create({
          data: {
            userId,
            orderId,
            channel: channelEnum,
            templateKey: templateKey as string,
            subject: title,
            body: body,
            metadata: variables || {},
            status: 'pending',
          },
        });
      })
    );

    // Dispatch email directly via Resend for email-channel notifications
    const emailRow = createdNotifications.find((n) => n.channel === 'email');
    if (emailRow) {
      void (async () => {
        try {
          const recipient = await prisma.user.findUnique({
            where: { id: userId },
            select: { email: true },
          });
          if (!recipient?.email) return;

          const html = renderEmailLayout({
            preheader: body,
            refCode: String(templateKey).replace(/_/g, ' '),
            eyebrow: 'Sui Dhagaa Notification',
            title,
            leadHtml: escapeHtml(body),
            bodyHtml: '',
            footerNote: 'You received this update from Sui Dhagaa.',
          });

          const res = await sendEmail({
            to: recipient.email,
            subject: title,
            html,
            text: body,
          });

          await prisma.notification.update({
            where: { id: emailRow.id },
            data: {
              status: res.success
                ? 'sent'
                : res.simulated
                  ? 'pending'
                  : 'failed',
              sentAt: res.success ? new Date() : null,
              failedAt: !res.success && !res.simulated ? new Date() : null,
              failureReason: res.error || res.reason || null,
            },
          });
        } catch (err) {
          logger.error(
            'Direct email dispatch failed in NotificationsService',
            err
          );
        }
      })();
    }

    // Asynchronously trigger Edge Function for external WhatsApp/SMS delivery
    if (channels.some((c) => c === 'whatsapp' || c === 'sms')) {
      this.triggerEdgeFunction(createdNotifications[0]?.id).catch((err) => {
        logger.error(`Failed to trigger Edge Function for notification`, err);
      });
    }

    return createdNotifications[0];
  }

  private static async triggerEdgeFunction(notificationId?: string) {
    if (!notificationId) return;
    try {
      const supabase = await createClient();
      await supabase.functions.invoke('send-notification', {
        body: { notificationId },
      });
    } catch (err) {
      logger.warn(
        'Edge function send-notification invocation skipped/failed',
        err
      );
    }
  }

  /**
   * Mark specific notifications as read
   */
  static async markAsRead(userId: string, notificationIds: string[]) {
    await prisma.notification.updateMany({
      where: {
        id: { in: notificationIds },
        userId,
      },
      data: {
        status: 'read',
        readAt: new Date(),
      },
    });
  }

  /**
   * Get total unread count for a user
   */
  static async getUnreadCount(userId: string): Promise<number> {
    const count = await prisma.notification.count({
      where: {
        userId,
        status: { not: 'read' },
      },
    });
    return count;
  }
}
