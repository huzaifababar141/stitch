import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/utils/logger';
import { OrderStatus } from '@prisma/client';
import {
  formatGarmentDisplay,
  getOrderFabricFee,
} from '@/lib/utils/order-display';
import { canSendOptionalEmail, getAdminAlertEmail, sendEmail } from './index';
import {
  accountStatusEmail,
  CustomerMilestoneStatus,
  hqNewOrderAlertEmail,
  hqOrderExceptionAlertEmail,
  hqStockSubmittedAlertEmail,
  orderCancelledEmail,
  orderConfirmationEmail,
  orderMilestoneEmail,
  unitOrderAssignedEmail,
  unitOrderCancelledEmail,
  unitStockDecisionEmail,
  unitWelcomeEmail,
  welcomeCustomerEmail,
} from './templates';

const CUSTOMER_MILESTONES = new Set<OrderStatus>([
  'payment_confirmed',
  'in_stitching',
  'qc_approved',
  'dispatched',
  'delivered',
]);

function formatFullName(first?: string | null, last?: string | null): string {
  return [first, last].filter(Boolean).join(' ').trim() || 'Customer';
}

function formatGarmentLabel(
  garmentType?: string | null,
  styleSnapshot?: unknown
): string {
  const snap =
    styleSnapshot && typeof styleSnapshot === 'object'
      ? (styleSnapshot as Record<string, unknown>)
      : null;
  if (snap && (snap.garmentSubtype || snap.gender || snap.waistcoatStyle)) {
    const effectiveSubtype =
      snap.waistcoatStyle === 'sherwani' ? 'sherwani' : snap.garmentSubtype;
    return formatGarmentDisplay(effectiveSubtype, garmentType, snap.gender);
  }
  if (!garmentType) return 'Custom Tailored Suit';
  return garmentType
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatAddressOneLine(
  addr: {
    addressLine1?: string | null;
    city?: string | null;
    province?: string | null;
  } | null
): string | null {
  if (!addr) return null;
  const parts = [addr.addressLine1, addr.city, addr.province].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : null;
}

async function getPrimarySuperAdminId(): Promise<string | null> {
  try {
    const admin = await prisma.user.findFirst({
      where: { role: 'super_admin', isActive: true, deletedAt: null },
      select: { id: true },
      orderBy: { createdAt: 'asc' },
    });
    return admin?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * 1. Customer Welcome Email (idempotent per user)
 */
export async function notifyCustomerWelcome(userId: string): Promise<boolean> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, firstName: true, lastName: true },
    });
    if (!user?.email) return false;

    const alreadySent = await prisma.notification.findFirst({
      where: {
        userId: user.id,
        channel: 'email',
        templateKey: 'CUSTOMER_WELCOME',
      },
      select: { id: true },
    });
    if (alreadySent) return false;

    const rendered = welcomeCustomerEmail({
      customerName: formatFullName(user.firstName, user.lastName),
    });

    await sendEmail({
      to: user.email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      audit: {
        userId: user.id,
        templateKey: 'CUSTOMER_WELCOME',
      },
    });
    return true;
  } catch (err) {
    logger.error('[Email Dispatch] notifyCustomerWelcome failed', {
      userId,
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}

/**
 * 2. Order Created — Customer receipt + HQ alert + Unit alert (if unit own-stock)
 */
export async function notifyOrderCreated(orderId: string): Promise<void> {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: {
          select: {
            id: true,
            email: true,
            phone: true,
            firstName: true,
            lastName: true,
          },
        },
        product: {
          select: { id: true, name: true, unitId: true },
        },
        deliveryAddress: {
          select: { addressLine1: true, city: true, province: true },
        },
        assignedUnit: {
          select: {
            id: true,
            name: true,
            manager: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });
    if (!order) return;

    const customerName = formatFullName(
      order.customer.firstName,
      order.customer.lastName
    );
    const garmentLabel = formatGarmentLabel(
      order.garmentType,
      order.styleSnapshot
    );
    const styleSnap = (order.styleSnapshot as Record<string, unknown>) || {};
    const styleSummary = [
      styleSnap.fitType,
      styleSnap.collarStyle || styleSnap.neckStyle,
    ]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .join(' · ');
    const addressLine = formatAddressOneLine(order.deliveryAddress);
    const city = order.deliveryAddress?.city || 'Pakistan';

    const tasks: Array<Promise<unknown>> = [];

    // 2a. Customer Order Confirmation Receipt (always sent — mandatory transactional receipt)
    if (order.customer.email) {
      const snapObj = (order.productSnapshot as Record<string, unknown>) || {};
      const fabricFee = getOrderFabricFee(order);
      const tierRaw =
        typeof styleSnap.stitchingTier === 'string'
          ? styleSnap.stitchingTier.toLowerCase()
          : 'standard';
      const isAlteration = styleSnap.serviceType === 'alteration';
      const isSherwani =
        !isAlteration &&
        (styleSnap.garmentSubtype === 'sherwani' ||
          styleSnap.waistcoatStyle === 'sherwani');
      const isPantCoat2Piece =
        !isAlteration &&
        styleSnap.garmentSubtype === 'pant_coat' &&
        (!styleSnap.pantCoatPieces || styleSnap.pantCoatPieces === '2_piece');
      const turnaroundLabel = isAlteration
        ? tierRaw === 'luxury'
          ? '3–4 working days'
          : tierRaw === 'basic'
            ? '6–7 working days'
            : '5–6 working days'
        : isPantCoat2Piece
          ? tierRaw === 'luxury'
            ? '4–6 working days'
            : tierRaw === 'basic'
              ? '9–10 working days'
              : '7–8 working days'
          : tierRaw === 'luxury'
            ? '5 working days'
            : tierRaw === 'basic'
              ? isSherwani
                ? '9–10 working days'
                : '7–10 working days'
              : isSherwani
                ? '7–8 working days'
                : '6–8 working days';

      const orderMeta =
        order.metadata && typeof order.metadata === 'object'
          ? (order.metadata as Record<string, unknown>)
          : {};
      const paymentMethodLabel =
        orderMeta.paymentMethod === 'safepay'
          ? 'Online Payment'
          : 'Bank Transfer (Meezan Bank)';

      const receipt = orderConfirmationEmail({
        orderNumber: order.orderNumber,
        customerName,
        garmentLabel,
        productName: order.product?.name ?? null,
        styleSummary: styleSummary || null,
        fabricFee,
        isInHouseFabric: Boolean(snapObj.isInHouseStock),
        stitchingFee: Number(order.stitchingFee),
        addonFee: Number(order.addonFee || 0),
        deliveryFee: Number(order.deliveryFee),
        discountAmount: Number(order.discountAmount || 0),
        totalAmount: Number(order.totalAmount),
        paymentMethod: paymentMethodLabel,
        deliveryAddress: addressLine,
        turnaroundLabel,
      });

      tasks.push(
        sendEmail({
          to: order.customer.email,
          subject: receipt.subject,
          html: receipt.html,
          text: receipt.text,
          audit: {
            userId: order.customer.id,
            orderId: order.id,
            templateKey: 'ORDER_CONFIRMED',
          },
        })
      );
    }

    // 2b. HQ / Super Admin Alert
    const superAdminId = await getPrimarySuperAdminId();
    const hqAlert = hqNewOrderAlertEmail({
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerName,
      customerPhone: order.customer.phone || 'N/A',
      city,
      garmentLabel: order.product?.name
        ? `${order.product.name} (${garmentLabel})`
        : garmentLabel,
      totalAmount: Number(order.totalAmount),
      autoAssignedUnitName: order.assignedUnit?.name ?? null,
    });

    tasks.push(
      sendEmail({
        to: getAdminAlertEmail(),
        subject: hqAlert.subject,
        html: hqAlert.html,
        text: hqAlert.text,
        audit: {
          userId: superAdminId,
          orderId: order.id,
          templateKey: 'HQ_NEW_ORDER',
        },
      })
    );

    // 2c. Unit Manager Alert if order auto-routed to unit's own fabric stock
    if (order.assignedUnit?.manager?.email) {
      const unitAlert = unitOrderAssignedEmail({
        managerName: formatFullName(
          order.assignedUnit.manager.firstName,
          order.assignedUnit.manager.lastName
        ),
        unitName: order.assignedUnit.name,
        orderId: order.id,
        orderNumber: order.orderNumber,
        garmentLabel,
        fabricSource: 'Unit Own Stock (Auto-Routed)',
        city,
        priorityLevel: order.priorityLevel,
      });

      tasks.push(
        sendEmail({
          to: order.assignedUnit.manager.email,
          subject: unitAlert.subject,
          html: unitAlert.html,
          text: unitAlert.text,
          audit: {
            userId: order.assignedUnit.manager.id,
            orderId: order.id,
            templateKey: 'UNIT_ORDER_ASSIGNED',
          },
        })
      );
    }

    await Promise.allSettled(tasks);
  } catch (err) {
    logger.error('[Email Dispatch] notifyOrderCreated failed', {
      orderId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/**
 * 3. Customer Order Milestone Update (in_stitching, qc_approved, dispatched, delivered)
 */
export async function notifyOrderStatusChanged(
  orderId: string,
  newStatus: OrderStatus,
  extra?: { trackingNumber?: string | null; courierName?: string | null }
): Promise<void> {
  if (!CUSTOMER_MILESTONES.has(newStatus)) return;

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            metadata: true,
          },
        },
        delivery: {
          select: { trackingNumber: true, courierName: true },
        },
        deliveryAddress: {
          select: { city: true },
        },
      },
    });
    if (!order?.customer.email) return;
    if (!canSendOptionalEmail(order.customer.metadata)) return;

    const rendered = orderMilestoneEmail({
      orderNumber: order.orderNumber,
      customerName: formatFullName(
        order.customer.firstName,
        order.customer.lastName
      ),
      status: newStatus as CustomerMilestoneStatus,
      garmentLabel: formatGarmentLabel(order.garmentType, order.styleSnapshot),
      trackingNumber:
        extra?.trackingNumber ?? order.delivery?.trackingNumber ?? null,
      courierName: extra?.courierName ?? order.delivery?.courierName ?? null,
      city: order.deliveryAddress?.city ?? null,
    });

    await sendEmail({
      to: order.customer.email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      audit: {
        userId: order.customer.id,
        orderId: order.id,
        templateKey: `ORDER_${newStatus.toUpperCase()}`,
      },
    });
  } catch (err) {
    logger.error('[Email Dispatch] notifyOrderStatusChanged failed', {
      orderId,
      newStatus,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/**
 * 4. Order Cancelled — Customer confirmation + HQ alert (if customer cancelled) + Unit stop-work alert
 */
export async function notifyOrderCancelled(
  orderId: string,
  reason: string | null | undefined,
  cancelledBy: 'customer' | 'admin'
): Promise<void> {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
        assignedUnit: {
          select: {
            id: true,
            name: true,
            manager: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });
    if (!order) return;

    const customerName = formatFullName(
      order.customer.firstName,
      order.customer.lastName
    );
    const tasks: Array<Promise<unknown>> = [];

    // Customer mandatory cancellation confirmation
    if (order.customer.email) {
      const custMail = orderCancelledEmail({
        orderNumber: order.orderNumber,
        customerName,
        reason,
        cancelledBy,
      });
      tasks.push(
        sendEmail({
          to: order.customer.email,
          subject: custMail.subject,
          html: custMail.html,
          text: custMail.text,
          audit: {
            userId: order.customer.id,
            orderId: order.id,
            templateKey: 'ORDER_CANCELLED',
          },
        })
      );
    }

    // HQ alert when customer initiates cancellation
    if (cancelledBy === 'customer') {
      const superAdminId = await getPrimarySuperAdminId();
      const hqMail = hqOrderExceptionAlertEmail({
        orderId: order.id,
        orderNumber: order.orderNumber,
        kind: 'cancelled',
        customerName,
        assignedUnitName: order.assignedUnit?.name ?? null,
        details: reason?.trim() || 'Cancelled by customer',
      });
      tasks.push(
        sendEmail({
          to: getAdminAlertEmail(),
          subject: hqMail.subject,
          html: hqMail.html,
          text: hqMail.text,
          audit: {
            userId: superAdminId,
            orderId: order.id,
            templateKey: 'HQ_ORDER_CANCELLED',
          },
        })
      );
    }

    // Unit Manager stop-work alert if order was already assigned to a workshop
    if (order.assignedUnit?.manager?.email) {
      const unitMail = unitOrderCancelledEmail({
        managerName: formatFullName(
          order.assignedUnit.manager.firstName,
          order.assignedUnit.manager.lastName
        ),
        unitName: order.assignedUnit.name,
        orderId: order.id,
        orderNumber: order.orderNumber,
        reason,
      });
      tasks.push(
        sendEmail({
          to: order.assignedUnit.manager.email,
          subject: unitMail.subject,
          html: unitMail.html,
          text: unitMail.text,
          audit: {
            userId: order.assignedUnit.manager.id,
            orderId: order.id,
            templateKey: 'UNIT_ORDER_CANCELLED',
          },
        })
      );
    }

    await Promise.allSettled(tasks);
  } catch (err) {
    logger.error('[Email Dispatch] notifyOrderCancelled failed', {
      orderId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/**
 * 5. Unit Admin Created — Onboarding welcome email
 */
export async function notifyUnitCreated(unitId: string): Promise<void> {
  try {
    const unit = await prisma.tailoringUnit.findUnique({
      where: { id: unitId },
      include: {
        manager: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
    });
    if (!unit?.manager?.email) return;

    const rendered = unitWelcomeEmail({
      managerName: formatFullName(
        unit.manager.firstName,
        unit.manager.lastName
      ),
      managerEmail: unit.manager.email,
      unitName: unit.name,
      location: unit.location,
      city: unit.city,
      maxDailyCapacity: unit.maxDailyCapacity,
      hasStockAccess: unit.hasStockAccess,
    });

    await sendEmail({
      to: unit.manager.email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      audit: {
        userId: unit.manager.id,
        templateKey: 'UNIT_WELCOME',
        metadata: { unitId: unit.id },
      },
    });
  } catch (err) {
    logger.error('[Email Dispatch] notifyUnitCreated failed', {
      unitId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/**
 * 7. HQ Assigned Order to Tailoring Unit — Dispatch alert to Unit Manager
 */
export async function notifyOrderAssignedToUnit(
  orderId: string,
  unitId: string
): Promise<void> {
  try {
    const [order, unit] = await Promise.all([
      prisma.order.findUnique({
        where: { id: orderId },
        include: {
          product: { select: { name: true, unitId: true } },
          deliveryAddress: { select: { city: true } },
        },
      }),
      prisma.tailoringUnit.findUnique({
        where: { id: unitId },
        include: {
          manager: {
            select: { id: true, email: true, firstName: true, lastName: true },
          },
        },
      }),
    ]);
    if (!order || !unit?.manager?.email) return;

    const meta =
      order.metadata && typeof order.metadata === 'object'
        ? (order.metadata as Record<string, unknown>)
        : null;
    const rawItems = Array.isArray(meta?.items)
      ? (meta.items as Array<Record<string, unknown>>)
      : null;
    const unitSuits =
      rawItems && rawItems.length > 1
        ? rawItems.filter(
            (s) =>
              (s.assignedUnitId ?? order.assignedUnitId ?? null) === unit.id
          )
        : null;

    let resolvedGarmentLabel = formatGarmentLabel(
      order.garmentType,
      order.styleSnapshot
    );
    let fabricSource =
      order.product?.unitId === unit.id
        ? 'Unit Own Stock'
        : order.product?.name
          ? `HQ Stock — ${order.product.name}`
          : 'Customer Fabric / External Link';

    if (unitSuits && unitSuits.length === 1) {
      const suit = unitSuits[0];
      const ps =
        suit.productSnapshot && typeof suit.productSnapshot === 'object'
          ? (suit.productSnapshot as Record<string, unknown>)
          : null;
      resolvedGarmentLabel = formatGarmentLabel(
        String(suit.garmentType || order.garmentType),
        suit.styleSnapshot
      );
      fabricSource =
        ps?.unitId === unit.id
          ? 'Unit Own Stock'
          : ps?.isInHouseStock && typeof ps?.name === 'string'
            ? `HQ Stock — ${ps.name}`
            : 'Customer Fabric / External Link';
    } else if (unitSuits && unitSuits.length > 1) {
      resolvedGarmentLabel = `${unitSuits.length} Suits`;
    }

    const rendered = unitOrderAssignedEmail({
      managerName: formatFullName(
        unit.manager.firstName,
        unit.manager.lastName
      ),
      unitName: unit.name,
      orderId: order.id,
      orderNumber: order.orderNumber,
      garmentLabel: resolvedGarmentLabel,
      fabricSource,
      city: order.deliveryAddress?.city || 'Pakistan',
      priorityLevel: order.priorityLevel,
    });

    await sendEmail({
      to: unit.manager.email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      audit: {
        userId: unit.manager.id,
        orderId: order.id,
        templateKey: 'UNIT_ORDER_ASSIGNED',
      },
    });
  } catch (err) {
    logger.error('[Email Dispatch] notifyOrderAssignedToUnit failed', {
      orderId,
      unitId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/**
 * 8. Unit Admin Submitted New Stock — HQ Review Alert
 */
export async function notifyStockSubmitted(productId: string): Promise<void> {
  try {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        unit: { select: { id: true, name: true, city: true } },
      },
    });
    if (!product?.unit) return;

    const superAdminId = await getPrimarySuperAdminId();
    const rendered = hqStockSubmittedAlertEmail({
      productName: product.name || 'Untitled Article',
      brand: product.brand || 'In-House',
      price: Number(product.priceOriginal || 0),
      unitName: product.unit.name,
      unitCity: product.unit.city,
    });

    await sendEmail({
      to: getAdminAlertEmail(),
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      audit: {
        userId: superAdminId,
        templateKey: 'HQ_STOCK_SUBMITTED',
        metadata: { productId: product.id, unitId: product.unit.id },
      },
    });
  } catch (err) {
    logger.error('[Email Dispatch] notifyStockSubmitted failed', {
      productId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/**
 * 9. HQ Approved / Rejected Unit Stock — Decision email to Unit Manager
 */
export async function notifyStockReviewed(
  productId: string,
  decision: 'approved' | 'rejected',
  rejectionNote?: string | null
): Promise<void> {
  try {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        unit: {
          select: {
            id: true,
            name: true,
            manager: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });
    if (!product?.unit?.manager?.email) return;

    const rendered = unitStockDecisionEmail({
      managerName: formatFullName(
        product.unit.manager.firstName,
        product.unit.manager.lastName
      ),
      unitName: product.unit.name,
      productName: product.name || 'Untitled Article',
      decision,
      rejectionNote,
    });

    await sendEmail({
      to: product.unit.manager.email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      audit: {
        userId: product.unit.manager.id,
        templateKey:
          decision === 'approved'
            ? 'UNIT_STOCK_APPROVED'
            : 'UNIT_STOCK_REJECTED',
        metadata: { productId: product.id },
      },
    });
  } catch (err) {
    logger.error('[Email Dispatch] notifyStockReviewed failed', {
      productId,
      decision,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/**
 * 10. Account Blocked / Reactivated Notice
 */
export async function notifyAccountStatusChanged(
  userId: string,
  isBlocked: boolean,
  reason?: string | null
): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, firstName: true, lastName: true },
    });
    if (!user?.email) return;

    const rendered = accountStatusEmail({
      userName: formatFullName(user.firstName, user.lastName),
      isBlocked,
      reason,
    });

    await sendEmail({
      to: user.email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      audit: {
        userId: user.id,
        templateKey: isBlocked ? 'ACCOUNT_BLOCKED' : 'ACCOUNT_UNBLOCKED',
      },
    });
  } catch (err) {
    logger.error('[Email Dispatch] notifyAccountStatusChanged failed', {
      userId,
      isBlocked,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
