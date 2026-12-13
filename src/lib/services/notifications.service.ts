import { prisma } from '../prisma';
import { createClient } from '../supabase/server';
import { NotificationTemplates } from '../notifications/templates';
import { logger } from '../utils/logger';
import { NotificationChannel, Prisma } from '@prisma/client';
import { formatWorkflowOrderStatus } from '../constants/order-statuses';
import { escapeHtml, sendEmail } from '../email';
import { renderEmailLayout } from '../email/templates';

function formatNotificationOrderStatus(status: string): string {
  if (status === 'delivered') return 'Delivered';
  return formatWorkflowOrderStatus(status);
}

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
   * Mark specific in-app notifications as read
   */
  static async markAsRead(userId: string, notificationIds: string[]) {
    if (!notificationIds.length) return;
    await prisma.notification.updateMany({
      where: {
        id: { in: notificationIds },
        userId,
        channel: 'in_app',
      },
      data: {
        status: 'read',
        readAt: new Date(),
      },
    });
  }

  /**
   * Mark all unread in-app notifications as read for a user
   */
  static async markAllAsRead(userId: string) {
    await prisma.notification.updateMany({
      where: {
        userId,
        channel: 'in_app',
        status: { not: 'read' },
      },
      data: {
        status: 'read',
        readAt: new Date(),
      },
    });
  }

  /**
   * Get total unread in-app count for a user
   */
  static async getUnreadCount(userId: string): Promise<number> {
    const count = await prisma.notification.count({
      where: {
        userId,
        channel: 'in_app',
        status: { not: 'read' },
      },
    });
    return count;
  }

  /**
   * Create a single in-app notification row safely
   */
  static async createInAppNotification(params: {
    userId: string;
    orderId?: string;
    templateKey: string;
    subject: string;
    body: string;
    metadata?: Record<string, unknown>;
  }) {
    try {
      return await prisma.notification.create({
        data: {
          userId: params.userId,
          orderId: params.orderId,
          channel: 'in_app',
          status: 'sent',
          sentAt: new Date(),
          templateKey: params.templateKey,
          subject: params.subject,
          body: params.body,
          metadata: (params.metadata || {}) as Prisma.InputJsonValue,
        },
      });
    } catch (err) {
      logger.error('Failed to create in-app notification', {
        templateKey: params.templateKey,
        userId: params.userId,
        error: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }

  /**
   * Notify all active Super Admins when a customer places a new order
   * (and notify the Unit Admin if an in-house stock order auto-routed to their unit)
   */
  static async notifySuperAdminsNewOrder(params: {
    orderId: string;
    orderNumber: string;
    customerName: string;
    totalAmount: number;
    assignedUnitId?: string | null;
  }) {
    try {
      const superAdmins = await prisma.user.findMany({
        where: { role: 'super_admin', isActive: true, deletedAt: null },
        select: { id: true },
      });

      const now = new Date();
      if (superAdmins.length > 0) {
        await prisma.notification.createMany({
          data: superAdmins.map((admin) => ({
            userId: admin.id,
            orderId: params.orderId,
            channel: 'in_app',
            status: 'sent',
            sentAt: now,
            templateKey: 'NEW_ORDER',
            subject: 'New Order Placed',
            body: `${params.customerName} placed order ${params.orderNumber} (PKR ${Number(params.totalAmount || 0).toLocaleString()}).`,
            metadata: {
              href: `/admin/orders/${params.orderId}`,
              orderNumber: params.orderNumber,
            } as Prisma.InputJsonValue,
          })),
        });
      }

      if (params.assignedUnitId) {
        const unit = await prisma.tailoringUnit.findUnique({
          where: { id: params.assignedUnitId },
          select: { name: true, managerId: true },
        });
        if (
          unit?.managerId &&
          !superAdmins.some((admin) => admin.id === unit.managerId)
        ) {
          await this.createInAppNotification({
            userId: unit.managerId,
            orderId: params.orderId,
            templateKey: 'UNIT_ORDER_ASSIGNED',
            subject: 'New Order Assigned to Your Unit',
            body: `Order ${params.orderNumber} was auto-assigned to ${unit.name}.`,
            metadata: {
              href: `/admin/orders/${params.orderId}`,
              orderNumber: params.orderNumber,
            },
          });
        }
      }
    } catch (err) {
      logger.error('Failed to notify super admins of new order', {
        orderId: params.orderId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  /**
   * Notify Unit Admin when Super Admin assigns an order to their tailoring unit
   */
  static async notifyUnitOrderAssigned(params: {
    orderId: string;
    orderNumber: string;
    managerUserId: string;
    unitName: string;
    garmentType?: string | null;
  }) {
    await this.createInAppNotification({
      userId: params.managerUserId,
      orderId: params.orderId,
      templateKey: 'UNIT_ORDER_ASSIGNED',
      subject: 'New Order Assigned to Your Unit',
      body: `Order ${params.orderNumber} has been assigned to ${params.unitName}.`,
      metadata: {
        href: `/admin/orders/${params.orderId}`,
        orderNumber: params.orderNumber,
      },
    });
  }

  /**
   * Notify Customer whenever their order status changes
   */
  static async notifyCustomerOrderStatus(params: {
    customerId: string;
    orderId: string;
    orderNumber: string;
    status: string;
    trackingNumber?: string | null;
    reason?: string | null;
  }) {
    const statusLabel = formatNotificationOrderStatus(params.status);
    let body = `Your order ${params.orderNumber} status updated to ${statusLabel}.`;

    if (params.status === 'payment_confirmed') {
      body = `Payment verified for order ${params.orderNumber}. Your suit is moving to workshop preparation.`;
    } else if (params.status === 'in_stitching') {
      body = `Great news! A master tailor is now stitching your order ${params.orderNumber}.`;
    } else if (params.status === 'dispatched') {
      body = params.trackingNumber
        ? `Your order ${params.orderNumber} has been dispatched. Tracking #${params.trackingNumber}.`
        : `Your order ${params.orderNumber} has been dispatched and is on its way.`;
    } else if (params.status === 'delivered') {
      body = `Your order ${params.orderNumber} has been delivered. Thank you for choosing Sui Dhagaa!`;
    } else if (params.status === 'cancelled') {
      body = params.reason?.trim()
        ? `Your order ${params.orderNumber} was cancelled (${params.reason.trim()}).`
        : `Your order ${params.orderNumber} has been cancelled.`;
    }

    await this.createInAppNotification({
      userId: params.customerId,
      orderId: params.orderId,
      templateKey: `ORDER_STATUS_${params.status.toUpperCase()}`,
      subject: `Order ${params.orderNumber} — ${statusLabel}`,
      body,
      metadata: {
        href: `/orders/${params.orderId}`,
        orderNumber: params.orderNumber,
        status: params.status,
      },
    });
  }
}
