import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/utils/errors';
import { supabaseAdmin } from '@/lib/supabase/admin';
import {
  emitOrderEvent,
  restoreOrderInHouseStock,
} from '@/lib/services/orders.service';
import {
  notifyOrderAssignedToUnit,
  notifyOrderCancelled,
  notifyOrderStatusChanged,
} from '@/lib/email/dispatchers';
import { NotificationsService } from '@/lib/services/notifications.service';
import {
  formatWorkflowOrderStatus,
  isWorkflowOrderStatus,
  normalizeToWorkflowStatus,
  validateWorkflowStatusTransition,
  WORKFLOW_ORDER_STATUSES,
} from '@/lib/constants/order-statuses';
import {
  getOrderAssignedUnitIds,
  getOrderSuits,
  isOrderSplitAcrossUnits,
  type OrderSuitItem,
} from '@/lib/utils/order-display';
import { OrderStatus, Prisma } from '@prisma/client';

function buildUnitScopeWhere(unitId: string): Prisma.OrderWhereInput {
  return {
    OR: [
      { assignedUnitId: unitId },
      {
        metadata: {
          path: ['assignedUnitIds'],
          array_contains: [unitId],
        },
      },
    ],
  };
}

function isUnitAssignedToOrder(
  order: { assignedUnitId?: string | null; metadata?: unknown },
  unitId: string
): boolean {
  if (order.assignedUnitId === unitId) return true;
  return getOrderAssignedUnitIds(order).includes(unitId);
}

function getAllOrderTailorIds(order: {
  assignedTailorId?: string | null;
  metadata?: unknown;
}): string[] {
  const ids = new Set<string>();
  const suits = getOrderSuits(order);
  if (suits) {
    for (const s of suits) {
      if (typeof s.assignedTailorId === 'string' && s.assignedTailorId) {
        ids.add(s.assignedTailorId);
      }
    }
  }
  if (order.assignedTailorId) ids.add(order.assignedTailorId);
  return Array.from(ids);
}

/**
 * Strips all customer financial, billing, payment proof, coupon fields, and any
 * suits/history belonging to other tailoring units before returning an order
 * payload to a Unit Admin (workshop manager). When only one suit of a
 * multi-suit order is assigned to the unit, the payload is normalized to a
 * standard single-suit order so no multi-suit indication leaks to the unit.
 */
export function sanitizeOrderForUnitAdmin<T extends Record<string, any>>(
  order: T,
  scopedUnitId?: string | null,
  scopedUnit?: {
    id: string;
    name: string;
    location?: string | null;
    city?: string | null;
  } | null
): T {
  if (!order || typeof order !== 'object') return order;

  const isSplitOrder = isOrderSplitAcrossUnits(order);

  const stripProductPrices = (snap: unknown) => {
    if (!snap || typeof snap !== 'object') return snap;
    const copy = { ...(snap as Record<string, unknown>) };
    delete copy.priceOriginal;
    delete copy.price;
    return copy;
  };

  let cleanProductSnap = stripProductPrices(order.productSnapshot);
  let cleanStyleSnap = order.styleSnapshot;
  let cleanMeasurementSnap = order.measurementSnapshot;
  let cleanGarmentType = order.garmentType;
  let cleanInternalNotes = order.internalNotes;
  let cleanAssignedTailor = order.assignedTailor;
  let cleanAssignedTailorId = order.assignedTailorId;
  let cleanAssignedUnit = order.assignedUnit;
  let cleanAssignedUnitId = order.assignedUnitId;
  let cleanStatusHistory = order.statusHistory;

  const unitSuitIndices = new Set<number>();
  let promotedSingleSuit = false;

  let cleanMeta = order.metadata;
  if (order.metadata && typeof order.metadata === 'object') {
    const metaCopy = { ...(order.metadata as Record<string, unknown>) };
    delete metaCopy.fabricPrice;
    delete metaCopy.paymentProofUrl;
    delete metaCopy.batchTotal;
    delete metaCopy.assignedUnitIds;
    if (isSplitOrder) {
      metaCopy._dispatchManagedBySuperAdmin = true;
    }

    if (Array.isArray(metaCopy.items)) {
      const sanitizedAll = metaCopy.items.map((item: any) => {
        if (!item || typeof item !== 'object') return item;
        const itemCopy = { ...item };
        delete itemCopy.fabricFee;
        delete itemCopy.stitchingFee;
        delete itemCopy.addonFee;
        delete itemCopy.subtotal;
        if (itemCopy.productSnapshot) {
          itemCopy.productSnapshot = stripProductPrices(
            itemCopy.productSnapshot
          );
        }
        return itemCopy;
      });

      const unitItems = scopedUnitId
        ? sanitizedAll.filter(
            (item: any) =>
              (item?.assignedUnitId ?? order.assignedUnitId ?? null) ===
              scopedUnitId
          )
        : sanitizedAll;

      for (const it of unitItems) {
        if (typeof it?.index === 'number') {
          unitSuitIndices.add(it.index);
        }
      }

      if (scopedUnitId && unitItems.length === 1) {
        // Normalize to a single-suit order for this unit so no multi-suit
        // badges, counters, or sibling suits appear anywhere in UI or PDF.
        const single = unitItems[0];
        promotedSingleSuit = true;
        delete metaCopy.items;
        delete metaCopy.suitCount;

        if (single.productSnapshot) {
          cleanProductSnap = single.productSnapshot;
        }
        if (single.styleSnapshot) {
          cleanStyleSnap = single.styleSnapshot;
        }
        if (single.measurementSnapshot) {
          cleanMeasurementSnap = single.measurementSnapshot;
        }
        if (single.garmentType) {
          cleanGarmentType = single.garmentType;
        }
        cleanInternalNotes = single.internalNotes ?? null;

        // Scope tailor display to this suit's assigned tailor
        if (single.assignedTailorId) {
          cleanAssignedTailorId = single.assignedTailorId;
          if (order.assignedTailor?.id !== single.assignedTailorId) {
            cleanAssignedTailor = {
              id: single.assignedTailorId,
              firstName: single.assignedTailorName || 'Assigned Tailor',
              lastName: null,
              phone: null,
            };
          }
        } else {
          cleanAssignedTailorId = null;
          cleanAssignedTailor = null;
        }

        // Scope unit display to this unit if order.assignedUnit belongs to another unit
        if (order.assignedUnit?.id !== scopedUnitId) {
          cleanAssignedUnitId = scopedUnitId;
          cleanAssignedUnit = {
            id: scopedUnitId,
            name:
              scopedUnit?.name ||
              single.assignedUnitName ||
              order.assignedUnit?.name ||
              'Assigned Unit',
            location: scopedUnit?.location ?? '',
            city: scopedUnit?.city ?? '',
            manager: null,
          };
        }
      } else if (scopedUnitId && unitItems.length > 1) {
        metaCopy.items = unitItems;
        metaCopy.suitCount = unitItems.length;
      } else {
        metaCopy.items = unitItems;
      }
    }
    cleanMeta = metaCopy;
  }

  // Filter statusHistory so notes referencing other units' suits are never shown,
  // and strip "Suit #N (...)" prefixes when normalized to a single-suit order.
  if (scopedUnitId && Array.isArray(order.statusHistory)) {
    cleanStatusHistory = order.statusHistory
      .filter((entry: any) => {
        const note = typeof entry?.notes === 'string' ? entry.notes : '';
        const match = note.match(/Suit #(\d+)/i);
        if (!match) return true;
        if (unitSuitIndices.size === 0) return false;
        return unitSuitIndices.has(Number(match[1]));
      })
      .map((entry: any) => {
        if (!promotedSingleSuit || typeof entry?.notes !== 'string') {
          return entry;
        }
        const cleanedNote = entry.notes
          .replace(/^Suit #\d+(?:\s*\([^)]*\))?\s+assigned\b/i, 'Assigned')
          .replace(/^Suit #\d+(?:\s*\([^)]*\))?\s*[:\-–—]?\s*/i, '');
        return { ...entry, notes: cleanedNote };
      });
  }

  return {
    ...order,
    totalAmount: '0',
    stitchingFee: '0',
    deliveryFee: '0',
    addonFee: '0',
    discountAmount: '0',
    payments: [],
    coupon: null,
    garmentType: cleanGarmentType,
    internalNotes: cleanInternalNotes,
    assignedTailorId: cleanAssignedTailorId,
    assignedTailor: cleanAssignedTailor,
    assignedUnitId: cleanAssignedUnitId,
    assignedUnit: cleanAssignedUnit,
    productSnapshot: cleanProductSnap,
    styleSnapshot: cleanStyleSnap,
    measurementSnapshot: cleanMeasurementSnap,
    statusHistory: cleanStatusHistory,
    metadata: cleanMeta,
  };
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

interface OrderFilters {
  status?: string | null;
  search?: string | null;
  unitId?: string | null; // 'unassigned' or UUID
  date?: string | null; // YYYY-MM-DD
}

interface Pagination {
  page: number;
  limit: number;
}

export async function listOrders(
  filters: OrderFilters,
  pagination: Pagination
) {
  const skip = (pagination.page - 1) * pagination.limit;
  const where: Prisma.OrderWhereInput = { deletedAt: null };

  const andConditions: Prisma.OrderWhereInput[] = [];

  if (filters.unitId === 'unassigned') {
    where.assignedUnitId = null;
  } else if (filters.unitId) {
    andConditions.push(buildUnitScopeWhere(filters.unitId));
  }

  if (filters.status) {
    if (!Object.values(OrderStatus).includes(filters.status as OrderStatus)) {
      throw AppError.badRequest(`Invalid status filter: ${filters.status}`);
    }
    where.status = filters.status as OrderStatus;
  }

  if (filters.date && /^\d{4}-\d{2}-\d{2}$/.test(filters.date)) {
    const start = new Date(`${filters.date}T00:00:00.000Z`);
    const end = new Date(`${filters.date}T23:59:59.999Z`);
    where.createdAt = { gte: start, lte: end };
  }

  if (filters.search) {
    andConditions.push({
      OR: [
        { orderNumber: { contains: filters.search, mode: 'insensitive' } },
        {
          customer: {
            firstName: { contains: filters.search, mode: 'insensitive' },
          },
        },
        {
          customer: {
            lastName: { contains: filters.search, mode: 'insensitive' },
          },
        },
      ],
    });
  }

  if (andConditions.length > 0) {
    where.AND = andConditions;
  }

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      skip,
      take: pagination.limit,
      orderBy: [{ priorityLevel: 'desc' }, { createdAt: 'desc' }],
      include: {
        customer: {
          select: { id: true, firstName: true, lastName: true, phone: true },
        },
        assignedUnit: {
          select: {
            id: true,
            name: true,
            location: true,
            city: true,
            manager: { select: { firstName: true, lastName: true } },
          },
        },
        assignedTailor: {
          select: { id: true, firstName: true, lastName: true },
        },
        product: {
          select: { id: true, name: true, unitId: true },
        },
      },
    }),
  ]);

  return { total, orders };
}

export async function getOrder(orderId: string, scopedUnitId?: string | null) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      customer: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          email: true,
          gender: true,
        },
      },
      assignedUnit: {
        select: {
          id: true,
          name: true,
          location: true,
          city: true,
          maxDailyCapacity: true,
          manager: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true,
            },
          },
        },
      },
      assignedTailor: {
        select: { id: true, firstName: true, lastName: true, phone: true },
      },
      product: {
        select: {
          id: true,
          name: true,
          brand: true,
          unitId: true,
          unit: { select: { id: true, name: true } },
        },
      },
      qcInspector: { select: { id: true, firstName: true, lastName: true } },
      statusHistory: { orderBy: { createdAt: 'desc' } },
      payments: { orderBy: { createdAt: 'desc' } },
      delivery: true,
      feedback: {
        select: {
          id: true,
          overallRating: true,
          fitRating: true,
          comment: true,
          isPublic: true,
          adminResponse: true,
          createdAt: true,
        },
      },
      coupon: {
        select: {
          id: true,
          code: true,
          discountType: true,
          discountValue: true,
        },
      },
    },
  });

  if (!order) throw AppError.notFound('Order not found');
  if (scopedUnitId && !isUnitAssignedToOrder(order, scopedUnitId)) {
    throw AppError.forbidden(
      'This order is not assigned to your tailoring unit.'
    );
  }

  // Super Admin gets linked sibling orders when part of a multi-suit checkout batch
  const meta = (order.metadata || {}) as Record<string, unknown>;
  const batchId = typeof meta.batchId === 'string' ? meta.batchId : null;
  let batchOrders: Array<{
    id: string;
    orderNumber: string;
    status: OrderStatus;
    totalAmount: Prisma.Decimal;
    garmentType: string;
    styleSnapshot: Prisma.JsonValue;
  }> = [];

  if (!scopedUnitId && batchId) {
    batchOrders = await prisma.order.findMany({
      where: {
        deletedAt: null,
        metadata: { path: ['batchId'], equals: batchId },
      },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        totalAmount: true,
        garmentType: true,
        styleSnapshot: true,
      },
    });
  }

  return { ...order, batchOrders };
}

export async function assignOrderToUnit(
  orderId: string,
  unitId: string,
  superAdminId: string,
  reason?: string,
  suitIndex?: number
) {
  const order = await getOrder(orderId);

  if (order.status === 'pending_payment') {
    throw AppError.badRequest(
      'Confirm customer payment first before assigning this order to a tailoring unit.'
    );
  }
  if (order.status === 'cancelled' || order.status === 'refunded') {
    throw AppError.badRequest(
      'Cannot assign a cancelled or refunded order to a tailoring unit.'
    );
  }

  const unit = await prisma.tailoringUnit.findFirst({
    where: { id: unitId, isActive: true },
    include: {
      manager: { select: { id: true, firstName: true, lastName: true } },
    },
  });
  if (!unit) {
    throw AppError.badRequest(
      'Selected tailoring unit does not exist or is inactive.'
    );
  }

  const multiSuits = getOrderSuits(order);
  const existingMeta =
    order.metadata && typeof order.metadata === 'object'
      ? { ...(order.metadata as Record<string, unknown>) }
      : {};

  if (multiSuits) {
    const hasSpecificSuit =
      typeof suitIndex === 'number' && Number.isInteger(suitIndex);
    if (hasSpecificSuit && !multiSuits.some((s) => s.index === suitIndex)) {
      throw AppError.badRequest(
        `Suit #${suitIndex} was not found in this order.`
      );
    }

    const clearedTailorIds = new Set<string>();
    let targetSuitTitle = '';

    const updatedItems: OrderSuitItem[] = multiSuits.map((s) => {
      if (hasSpecificSuit && s.index !== suitIndex) return s;
      if (hasSpecificSuit) targetSuitTitle = s.title;
      const prevUnit = s.assignedUnitId ?? order.assignedUnitId;
      const unitChanged = Boolean(prevUnit && prevUnit !== unit.id);
      if (unitChanged && s.assignedTailorId) {
        clearedTailorIds.add(s.assignedTailorId);
      }
      return {
        ...s,
        assignedUnitId: unit.id,
        assignedUnitName: unit.name,
        ...(unitChanged
          ? { assignedTailorId: null, assignedTailorName: null }
          : {}),
      };
    });

    const stillAssignedTailors = new Set(
      updatedItems
        .map((s) => s.assignedTailorId)
        .filter((id): id is string => Boolean(id))
    );
    const tailorsToDecrement = Array.from(clearedTailorIds).filter(
      (id) => !stillAssignedTailors.has(id)
    );

    const assignedUnitIds = Array.from(
      new Set(
        updatedItems
          .map((s) => s.assignedUnitId)
          .filter((id): id is string => Boolean(id))
      )
    );

    const primaryUnitId =
      updatedItems.find((s) => s.assignedUnitId)?.assignedUnitId ?? unit.id;
    const primaryTailorId =
      updatedItems.find((s) => s.assignedTailorId)?.assignedTailorId ?? null;
    const nextStatus: OrderStatus =
      !primaryTailorId && order.status === 'in_stitching'
        ? 'payment_confirmed'
        : order.status;

    const nextMeta = {
      ...existingMeta,
      items: updatedItems,
      assignedUnitIds,
    };

    const historyNote = hasSpecificSuit
      ? `Suit #${suitIndex} (${targetSuitTitle}) assigned to unit: ${unit.name} (${unit.location}) — Manager: ${unit.manager.firstName} ${unit.manager.lastName || ''}`.trim()
      : `All ${updatedItems.length} suits assigned to unit: ${unit.name} (${unit.location}) — Manager: ${unit.manager.firstName} ${unit.manager.lastName || ''}`.trim();

    const updatedOrder = await prisma.$transaction(async (tx) => {
      for (const tid of tailorsToDecrement) {
        await tx.tailorProfile.updateMany({
          where: { userId: tid, currentActiveOrders: { gt: 0 } },
          data: { currentActiveOrders: { decrement: 1 } },
        });
      }

      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          assignedUnitId: primaryUnitId,
          assignedUnitAt: new Date(),
          assignedTailorId: primaryTailorId,
          ...(primaryTailorId ? {} : { assignedAt: null }),
          assignmentReason:
            reason?.trim() ||
            (hasSpecificSuit
              ? `Suit #${suitIndex} assigned to unit: ${unit.name} (${unit.location})`
              : `Assigned to unit: ${unit.name} (${unit.location})`),
          status: nextStatus,
          metadata: nextMeta as unknown as Prisma.InputJsonValue,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus: order.status,
          toStatus: nextStatus,
          changedById: superAdminId,
          notes: historyNote,
        },
      });

      return updated;
    });

    await emitOrderEvent(orderId, 'unit_assigned', {
      unitId: unit.id,
      suitIndex: hasSpecificSuit ? suitIndex : null,
    });
    await NotificationsService.notifyUnitOrderAssigned({
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.orderNumber,
      managerUserId: unit.manager.id,
      unitName: unit.name,
      garmentType: hasSpecificSuit ? targetSuitTitle : updatedOrder.garmentType,
    });
    await notifyOrderAssignedToUnit(orderId, unit.id);
    return updatedOrder;
  }

  const switchingUnit = order.assignedUnitId && order.assignedUnitId !== unitId;
  const previousTailorId = switchingUnit ? order.assignedTailorId : null;

  // Assigning a tailoring unit never invents an extra "assigned" status;
  // status only advances to In Stitching once a tailor is assigned, and resets
  // to Payment Verified if unit reassignment clears the assigned tailor.
  const nextStatus: OrderStatus =
    switchingUnit && order.status === 'in_stitching'
      ? 'payment_confirmed'
      : order.status;

  const updatedOrder = await prisma.$transaction(async (tx) => {
    if (previousTailorId) {
      await tx.tailorProfile.updateMany({
        where: { userId: previousTailorId, currentActiveOrders: { gt: 0 } },
        data: { currentActiveOrders: { decrement: 1 } },
      });
    }

    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        assignedUnitId: unit.id,
        assignedUnitAt: new Date(),
        ...(switchingUnit ? { assignedTailorId: null, assignedAt: null } : {}),
        assignmentReason:
          reason?.trim() || `Assigned to unit: ${unit.name} (${unit.location})`,
        status: nextStatus,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: order.status,
        toStatus: nextStatus,
        changedById: superAdminId,
        notes:
          `Assigned to unit: ${unit.name} (${unit.location}) — Manager: ${unit.manager.firstName} ${unit.manager.lastName || ''}`.trim(),
      },
    });

    return updated;
  });

  await emitOrderEvent(orderId, 'unit_assigned', { unitId: unit.id });
  await NotificationsService.notifyUnitOrderAssigned({
    orderId: updatedOrder.id,
    orderNumber: updatedOrder.orderNumber,
    managerUserId: unit.manager.id,
    unitName: unit.name,
    garmentType: updatedOrder.garmentType,
  });
  await notifyOrderAssignedToUnit(orderId, unit.id);
  return updatedOrder;
}

export async function assignTailor(
  orderId: string,
  tailorId: string,
  adminId: string,
  scopedUnitId?: string | null,
  suitIndex?: number
) {
  const order = await getOrder(orderId, scopedUnitId);

  if (order.status === 'pending_payment') {
    throw AppError.badRequest(
      'Confirm payment first before assigning a tailor.'
    );
  }
  if (
    ['dispatched', 'delivered', 'cancelled', 'refunded', 'returned'].includes(
      order.status
    )
  ) {
    throw AppError.badRequest(
      'Cannot assign a tailor after the order has been dispatched or closed.'
    );
  }

  const tailor = await prisma.user.findFirst({
    where: { id: tailorId, role: 'tailor', isActive: true },
    include: {
      tailorProfile: {
        include: { unit: { select: { id: true, name: true } } },
      },
    },
  });
  if (!tailor) throw AppError.badRequest('Invalid or inactive tailor');

  if (scopedUnitId && tailor.tailorProfile?.unitId !== scopedUnitId) {
    throw AppError.forbidden(
      'You can only assign orders to tailors belonging to your own unit.'
    );
  }

  const tailorFullName = `${tailor.firstName} ${tailor.lastName || ''}`.trim();
  const multiSuits = getOrderSuits(order);

  if (multiSuits) {
    const hasSpecificSuit =
      typeof suitIndex === 'number' && Number.isInteger(suitIndex);
    if (hasSpecificSuit && !multiSuits.some((s) => s.index === suitIndex)) {
      throw AppError.badRequest(
        `Suit #${suitIndex} was not found in this order.`
      );
    }

    if (hasSpecificSuit && scopedUnitId) {
      const target = multiSuits.find((s) => s.index === suitIndex)!;
      const targetUnit = target.assignedUnitId ?? order.assignedUnitId;
      if (targetUnit !== scopedUnitId) {
        throw AppError.forbidden(
          `Suit #${suitIndex} is not assigned to your tailoring unit.`
        );
      }
    }

    const prevTailorsBefore = new Set(getAllOrderTailorIds(order));
    let targetSuitTitle = '';

    const updatedItems: OrderSuitItem[] = multiSuits.map((s) => {
      const effectiveUnit = s.assignedUnitId ?? order.assignedUnitId;
      const shouldUpdate = hasSpecificSuit
        ? s.index === suitIndex
        : scopedUnitId
          ? effectiveUnit === scopedUnitId
          : true;
      if (!shouldUpdate) return s;
      if (hasSpecificSuit) targetSuitTitle = s.title;

      // Auto-link suit to tailor's unit if suit had no unit yet
      const nextUnitId =
        s.assignedUnitId ??
        tailor.tailorProfile?.unitId ??
        order.assignedUnitId ??
        null;
      const nextUnitName =
        s.assignedUnitName ??
        (nextUnitId === tailor.tailorProfile?.unit?.id
          ? (tailor.tailorProfile?.unit?.name ?? null)
          : order.assignedUnit?.id === nextUnitId
            ? (order.assignedUnit?.name ?? null)
            : null);

      return {
        ...s,
        assignedUnitId: nextUnitId,
        assignedUnitName: nextUnitName,
        assignedTailorId: tailor.id,
        assignedTailorName: tailorFullName,
      };
    });

    const assignedUnitIds = Array.from(
      new Set(
        updatedItems
          .map((s) => s.assignedUnitId)
          .filter((id): id is string => Boolean(id))
      )
    );
    const tailorsAfter = new Set(
      updatedItems
        .map((s) => s.assignedTailorId)
        .filter((id): id is string => Boolean(id))
    );

    const tailorsToDecrement = Array.from(prevTailorsBefore).filter(
      (id) => !tailorsAfter.has(id)
    );
    const shouldIncrementNewTailor = !prevTailorsBefore.has(tailor.id);

    const existingMeta =
      order.metadata && typeof order.metadata === 'object'
        ? { ...(order.metadata as Record<string, unknown>) }
        : {};
    const nextMeta = {
      ...existingMeta,
      items: updatedItems,
      assignedUnitIds,
    };

    const primaryUnitId =
      order.assignedUnitId ??
      assignedUnitIds[0] ??
      tailor.tailorProfile?.unitId ??
      null;
    const primaryTailorId =
      updatedItems.find((s) => s.assignedTailorId)?.assignedTailorId ??
      tailor.id;

    const historyNote = hasSpecificSuit
      ? `Suit #${suitIndex} (${targetSuitTitle}) assigned to tailor: ${tailorFullName}`
      : `Assigned to tailor: ${tailorFullName}`;

    const updatedOrder = await prisma.$transaction(async (tx) => {
      for (const oldTid of tailorsToDecrement) {
        await tx.tailorProfile.updateMany({
          where: { userId: oldTid, currentActiveOrders: { gt: 0 } },
          data: { currentActiveOrders: { decrement: 1 } },
        });
      }
      if (shouldIncrementNewTailor) {
        await tx.tailorProfile.updateMany({
          where: { userId: tailor.id },
          data: { currentActiveOrders: { increment: 1 } },
        });
      }

      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          assignedTailorId: primaryTailorId,
          assignedAt: new Date(),
          ...(primaryUnitId && !order.assignedUnitId
            ? { assignedUnitId: primaryUnitId, assignedUnitAt: new Date() }
            : {}),
          status: 'in_stitching',
          metadata: nextMeta as unknown as Prisma.InputJsonValue,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus: order.status,
          toStatus: 'in_stitching',
          changedById: adminId,
          notes: historyNote,
        },
      });

      return updated;
    });

    await emitOrderEvent(orderId, 'assigned', {
      tailorId,
      suitIndex: hasSpecificSuit ? suitIndex : null,
    });

    if (order.status !== 'in_stitching') {
      await NotificationsService.notifyCustomerOrderStatus({
        customerId: updatedOrder.customerId,
        orderId: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        status: 'in_stitching',
      });
      await notifyOrderStatusChanged(orderId, 'in_stitching');
    }

    return updatedOrder;
  }

  const previousTailorId =
    order.assignedTailorId && order.assignedTailorId !== tailorId
      ? order.assignedTailorId
      : null;

  const [updatedOrder] = await prisma.$transaction([
    prisma.order.update({
      where: { id: orderId },
      data: {
        assignedTailorId: tailorId,
        assignedAt: new Date(),
        // Ensure order is linked to the tailor's unit if not already assigned
        ...(!order.assignedUnitId && tailor.tailorProfile?.unitId
          ? {
              assignedUnitId: tailor.tailorProfile.unitId,
              assignedUnitAt: new Date(),
            }
          : {}),
        status: 'in_stitching',
      },
    }),
    prisma.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: order.status,
        toStatus: 'in_stitching',
        changedById: adminId,
        notes: `Assigned to tailor: ${tailorFullName}`,
      },
    }),
    ...(previousTailorId
      ? [
          prisma.tailorProfile.updateMany({
            where: { userId: previousTailorId, currentActiveOrders: { gt: 0 } },
            data: { currentActiveOrders: { decrement: 1 } },
          }),
        ]
      : []),
    ...(order.assignedTailorId !== tailorId
      ? [
          prisma.tailorProfile.updateMany({
            where: { userId: tailorId },
            data: { currentActiveOrders: { increment: 1 } },
          }),
        ]
      : []),
  ]);

  await emitOrderEvent(orderId, 'assigned', { tailorId });

  if (order.status !== 'in_stitching') {
    await NotificationsService.notifyCustomerOrderStatus({
      customerId: updatedOrder.customerId,
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.orderNumber,
      status: 'in_stitching',
    });
    await notifyOrderStatusChanged(orderId, 'in_stitching');
  }

  return updatedOrder;
}

export async function updateOrderPriority(
  orderId: string,
  priorityLevel: number,
  scopedUnitId?: string | null
) {
  await getOrder(orderId, scopedUnitId);
  return prisma.order.update({
    where: { id: orderId },
    data: { priorityLevel },
  });
}

export async function addAdminNote(
  orderId: string,
  note: string,
  scopedUnitId?: string | null
) {
  const order = await getOrder(orderId, scopedUnitId);
  const existingNotes = order.adminNotes ? order.adminNotes + '\n' : '';

  return prisma.order.update({
    where: { id: orderId },
    data: { adminNotes: existingNotes + note },
  });
}

const ALLOWED_WORKFLOW_STATUSES = new Set<OrderStatus>(
  WORKFLOW_ORDER_STATUSES as readonly OrderStatus[]
);

export async function overrideOrderStatus(
  orderId: string,
  status: OrderStatus,
  adminId: string,
  options?: {
    scopedUnitId?: string | null;
    isSuperAdmin?: boolean;
    canDispatch?: boolean;
  }
) {
  if (
    !isWorkflowOrderStatus(status) ||
    !ALLOWED_WORKFLOW_STATUSES.has(status)
  ) {
    throw AppError.badRequest(
      'Status must be Payment Verification, Payment Verified, In Stitching, or Dispatched.'
    );
  }

  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      status: true,
      assignedUnitId: true,
      assignedTailorId: true,
      metadata: true,
    },
  });
  if (!existing) throw AppError.notFound('Order not found');

  if (!options?.isSuperAdmin) {
    if (
      !options?.scopedUnitId ||
      !isUnitAssignedToOrder(existing, options.scopedUnitId)
    ) {
      throw AppError.forbidden('This order is not assigned to your unit.');
    }
    if (status === 'payment_confirmed') {
      throw AppError.forbidden(
        'Only Super Admin can verify HQ bank transfer payments.'
      );
    }
    if (status === 'dispatched' && isOrderSplitAcrossUnits(existing)) {
      throw AppError.forbidden(
        'This order is split across multiple tailoring units. Only Super Admin can mark it as Dispatched.'
      );
    }
    if (status === 'dispatched' && !options?.canDispatch) {
      throw AppError.forbidden(
        'Only Super Admin or stock-enabled tailoring units can mark orders as Dispatched.'
      );
    }
  }

  const allTailorIds = getAllOrderTailorIds(existing);
  const transition = validateWorkflowStatusTransition(
    existing.status,
    status,
    allTailorIds.length > 0
  );
  if (!transition.allowed) {
    throw AppError.badRequest(
      transition.reason || 'Invalid order status transition.'
    );
  }

  const completedNow =
    status === 'dispatched' &&
    existing.status === 'in_stitching' &&
    allTailorIds.length > 0;

  const actorLabel = options?.isSuperAdmin ? 'Super Admin' : 'Admin';
  const statusNote =
    status === 'payment_confirmed'
      ? `Payment verified by ${actorLabel}`
      : status === 'dispatched'
        ? `Order marked as Dispatched by ${actorLabel}`
        : `Status updated to ${formatWorkflowOrderStatus(status)} by ${actorLabel}`;

  const [updatedOrder] = await prisma.$transaction([
    prisma.order.update({
      where: { id: orderId },
      data: { status },
    }),
    prisma.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: existing.status,
        toStatus: status,
        changedById: adminId,
        notes: statusNote,
      },
    }),
    ...(status === 'payment_confirmed'
      ? [
          prisma.payment.updateMany({
            where: {
              orderId,
              status: { in: ['pending', 'processing'] },
            },
            data: {
              status: 'completed',
              paidAt: new Date(),
            },
          }),
        ]
      : []),
    ...(completedNow
      ? allTailorIds.map((tid) =>
          prisma.tailorProfile.updateMany({
            where: {
              userId: tid,
              currentActiveOrders: { gt: 0 },
            },
            data: {
              currentActiveOrders: { decrement: 1 },
              totalOrdersCompleted: { increment: 1 },
            },
          })
        )
      : []),
  ]);

  await emitOrderEvent(orderId, 'status_override', { status });
  if (status !== existing.status) {
    await NotificationsService.notifyCustomerOrderStatus({
      customerId: updatedOrder.customerId,
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.orderNumber,
      status,
    });
    await notifyOrderStatusChanged(orderId, status);
  }
  return updatedOrder;
}

export async function cancelOrder(
  orderId: string,
  reason: string,
  adminId: string
) {
  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      status: true,
      productId: true,
      assignedTailorId: true,
      metadata: true,
    },
  });
  if (!existing) throw AppError.notFound('Order not found');

  const terminal: OrderStatus[] = [
    'delivered',
    'cancelled',
    'refunded',
    'returned',
  ];
  if (terminal.includes(existing.status)) {
    throw AppError.badRequest(
      `Cannot cancel an order that is already ${existing.status}`
    );
  }

  const updatedOrder = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancellationReason: reason,
        cancelledById: adminId,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: existing.status,
        toStatus: 'cancelled',
        changedById: adminId,
        notes: reason ? `Cancelled: ${reason}` : 'Cancelled by admin',
      },
    });

    await restoreOrderInHouseStock(tx, existing);

    const allCancelTailors = getAllOrderTailorIds(existing);
    if (
      allCancelTailors.length > 0 &&
      ['assigned', 'in_stitching'].includes(existing.status)
    ) {
      await tx.tailorProfile.updateMany({
        where: {
          userId: { in: allCancelTailors },
          currentActiveOrders: { gt: 0 },
        },
        data: { currentActiveOrders: { decrement: 1 } },
      });
    }

    return updated;
  });

  await emitOrderEvent(orderId, 'cancelled', { reason });
  await NotificationsService.notifyCustomerOrderStatus({
    customerId: updatedOrder.customerId,
    orderId: updatedOrder.id,
    orderNumber: updatedOrder.orderNumber,
    status: 'cancelled',
    reason,
  });
  await notifyOrderCancelled(orderId, reason, 'admin');
  return updatedOrder;
}

// ---------------------------------------------------------------------------
// Tailors
// ---------------------------------------------------------------------------

interface TailorFilters {
  isActive?: boolean;
  search?: string | null;
  unitId?: string | null;
}

const tailorProfileSelect = {
  id: true,
  unitId: true,
  unit: {
    select: {
      id: true,
      name: true,
      location: true,
      city: true,
    },
  },
  employeeId: true,
  skillLevel: true,
  maxDailyCapacity: true,
  currentActiveOrders: true,
  totalOrdersCompleted: true,
  totalOrdersRejectedQc: true,
  qualityScore: true,
  onTimeRate: true,
  isAvailable: true,
} as const;

function normalizeProfile<
  T extends { qualityScore: Prisma.Decimal; onTimeRate: Prisma.Decimal },
>(profile: T | null) {
  if (!profile) return null;
  return {
    ...profile,
    qualityScore: Number(profile.qualityScore),
    onTimeRate: Number(profile.onTimeRate),
  };
}

export async function listTailors(filters: TailorFilters = {}) {
  const where: Prisma.UserWhereInput = { role: 'tailor' };
  if (filters.isActive !== undefined) where.isActive = filters.isActive;
  if (filters.unitId === 'unassigned') {
    where.tailorProfile = { is: { unitId: null } };
  } else if (filters.unitId) {
    where.tailorProfile = { is: { unitId: filters.unitId } };
  }
  if (filters.search) {
    where.OR = [
      { firstName: { contains: filters.search, mode: 'insensitive' } },
      { lastName: { contains: filters.search, mode: 'insensitive' } },
      { phone: { contains: filters.search } },
    ];
  }

  const tailors = await prisma.user.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      email: true,
      isActive: true,
      createdAt: true,
      tailorProfile: { select: tailorProfileSelect },
      ordersAsTailor: {
        where: {
          deletedAt: null,
          status: {
            in: [
              'assigned',
              'in_stitching',
              'stitching_complete',
              'qc_pending',
              'qc_rejected',
            ],
          },
        },
        orderBy: { assignedAt: 'desc' },
        take: 10,
        select: {
          id: true,
          orderNumber: true,
          garmentType: true,
          status: true,
          customer: { select: { firstName: true, lastName: true } },
        },
      },
    },
  });

  return tailors.map((t) => ({
    ...t,
    tailorProfile: normalizeProfile(t.tailorProfile),
  }));
}

export async function getTailor(
  tailorId: string,
  scopedUnitId?: string | null
) {
  const tailor = await prisma.user.findFirst({
    where: { id: tailorId, role: 'tailor' },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      email: true,
      isActive: true,
      createdAt: true,
      tailorProfile: { select: tailorProfileSelect },
      ordersAsTailor: {
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          id: true,
          orderNumber: true,
          garmentType: true,
          status: true,
          assignedAt: true,
          customer: { select: { firstName: true, lastName: true } },
        },
      },
    },
  });
  if (!tailor) throw AppError.notFound('Tailor not found');
  if (scopedUnitId && tailor.tailorProfile?.unitId !== scopedUnitId) {
    throw AppError.forbidden('This tailor does not belong to your unit.');
  }
  return { ...tailor, tailorProfile: normalizeProfile(tailor.tailorProfile) };
}

interface CreateTailorInput {
  phone: string;
  firstName: string;
  lastName?: string;
  email?: string;
  password?: string;
  skillLevel?: string;
  maxDailyCapacity?: number;
  employeeId?: string;
  unitId?: string | null;
}

export async function createTailor(
  input: CreateTailorInput,
  scopedUnitId?: string | null
) {
  const existing = await prisma.user.findUnique({
    where: { phone: input.phone },
  });
  if (existing)
    throw AppError.badRequest('A user with this phone already exists');

  if (input.email) {
    const existingEmail = await prisma.user.findUnique({
      where: { email: input.email },
    });
    if (existingEmail)
      throw AppError.badRequest('A user with this email already exists');
  }

  const resolvedUnitId = scopedUnitId ?? input.unitId ?? null;

  const tailor = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        phone: input.phone,
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        role: 'tailor',
        isActive: true,
      },
    });

    await tx.tailorProfile.create({
      data: {
        userId: user.id,
        unitId: resolvedUnitId,
        employeeId: input.employeeId,
        skillLevel:
          (input.skillLevel as Prisma.TailorProfileCreateInput['skillLevel']) ??
          'junior',
        maxDailyCapacity: input.maxDailyCapacity ?? 3,
      },
    });

    return user;
  });

  return getTailor(tailor.id);
}

interface UpdateTailorInput {
  firstName?: string;
  lastName?: string;
  email?: string;
  skillLevel?: string;
  maxDailyCapacity?: number;
  employeeId?: string;
  unitId?: string | null;
}

export async function updateTailor(
  tailorId: string,
  input: UpdateTailorInput,
  scopedUnitId?: string | null
) {
  const tailor = await prisma.user.findFirst({
    where: { id: tailorId, role: 'tailor' },
    include: { tailorProfile: true },
  });
  if (!tailor) throw AppError.notFound('Tailor not found');
  if (scopedUnitId && tailor.tailorProfile?.unitId !== scopedUnitId) {
    throw AppError.forbidden('You can only edit tailors in your own unit.');
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: tailorId },
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
      },
    });

    const profileData: Prisma.TailorProfileUpdateInput = {
      skillLevel:
        input.skillLevel as Prisma.TailorProfileUpdateInput['skillLevel'],
      maxDailyCapacity: input.maxDailyCapacity,
      employeeId: input.employeeId,
      // Only Super Admin (no scopedUnitId) can reassign a tailor to another unit
      ...(!scopedUnitId && input.unitId !== undefined
        ? {
            unit: input.unitId
              ? { connect: { id: input.unitId } }
              : { disconnect: true },
          }
        : {}),
    };

    await tx.tailorProfile.upsert({
      where: { userId: tailorId },
      update: profileData,
      create: {
        userId: tailorId,
        unitId: scopedUnitId ?? input.unitId ?? null,
        skillLevel:
          (input.skillLevel as Prisma.TailorProfileCreateInput['skillLevel']) ??
          'junior',
        maxDailyCapacity: input.maxDailyCapacity ?? 3,
        employeeId: input.employeeId,
      },
    });
  });

  return getTailor(tailorId);
}

export async function setTailorAvailability(
  tailorId: string,
  isAvailable: boolean,
  scopedUnitId?: string | null
) {
  const tailor = await prisma.user.findFirst({
    where: { id: tailorId, role: 'tailor' },
    include: { tailorProfile: true },
  });
  if (!tailor) throw AppError.notFound('Tailor not found');
  if (scopedUnitId && tailor.tailorProfile?.unitId !== scopedUnitId) {
    throw AppError.forbidden('You can only update tailors in your own unit.');
  }

  await prisma.tailorProfile.upsert({
    where: { userId: tailorId },
    update: { isAvailable },
    create: { userId: tailorId, unitId: scopedUnitId ?? null, isAvailable },
  });

  return getTailor(tailorId);
}

// ---------------------------------------------------------------------------
// Dashboard & analytics
// ---------------------------------------------------------------------------

export async function getDashboardStats(scopedUnitId?: string | null) {
  if (scopedUnitId) {
    const unitScope = buildUnitScopeWhere(scopedUnitId);
    const [
      totalOrders,
      awaitingTailor,
      inStitching,
      activeTailors,
      completedOrders,
      pendingStock,
    ] = await Promise.all([
      prisma.order.count({
        where: { deletedAt: null, AND: [unitScope] },
      }),
      prisma.order.count({
        where: {
          deletedAt: null,
          AND: [unitScope],
          assignedTailorId: null,
          status: { notIn: ['cancelled', 'refunded', 'delivered', 'returned'] },
        },
      }),
      prisma.order.count({
        where: {
          deletedAt: null,
          AND: [unitScope],
          status: 'in_stitching',
        },
      }),
      prisma.user.count({
        where: {
          role: 'tailor',
          isActive: true,
          tailorProfile: { is: { unitId: scopedUnitId } },
        },
      }),
      prisma.order.count({
        where: {
          deletedAt: null,
          AND: [unitScope],
          status: {
            in: ['dispatched', 'delivered'],
          },
        },
      }),
      prisma.product.count({
        where: {
          parseSource: 'in_house',
          unitId: scopedUnitId,
          approvalStatus: 'pending',
        },
      }),
    ]);

    return {
      scope: 'unit' as const,
      totalOrders,
      activeTailors,
      pendingQC: awaitingTailor,
      totalCustomers: inStitching,
      totalRevenue: completedOrders,
      awaitingTailor,
      inStitching,
      completedOrders,
      pendingStockApprovals: pendingStock,
      totalUnits: 1,
      unassignedOrders: awaitingTailor,
    };
  }

  const [
    totalOrders,
    activeTailors,
    pendingQC,
    totalCustomers,
    revenueAgg,
    totalUnits,
    unassignedOrders,
    pendingStockApprovals,
  ] = await Promise.all([
    prisma.order.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { role: 'tailor', isActive: true } }),
    prisma.order.count({
      where: { deletedAt: null, status: 'pending_payment' },
    }),
    prisma.user.count({ where: { role: 'customer' } }),
    prisma.order.aggregate({
      _sum: { totalAmount: true },
      where: {
        deletedAt: null,
        status: {
          in: ['payment_confirmed', 'in_stitching', 'dispatched', 'delivered'],
        },
      },
    }),
    prisma.tailoringUnit.count({ where: { isActive: true } }),
    prisma.order.count({
      where: {
        deletedAt: null,
        assignedUnitId: null,
        status: {
          notIn: [
            'dispatched',
            'cancelled',
            'refunded',
            'delivered',
            'returned',
          ],
        },
      },
    }),
    prisma.product.count({
      where: { parseSource: 'in_house', approvalStatus: 'pending' },
    }),
  ]);

  return {
    scope: 'hq' as const,
    totalOrders,
    activeTailors,
    pendingQC,
    totalCustomers,
    totalRevenue: Number(revenueAgg._sum.totalAmount ?? 0),
    totalUnits,
    unassignedOrders,
    pendingStockApprovals,
  };
}

export async function getRevenueByDay(scopedUnitId?: string | null) {
  const rows = scopedUnitId
    ? await prisma.$queryRaw<Array<{ date: Date | string; revenue: number }>>`
        SELECT date_trunc('day', created_at)::date AS date,
               COALESCE(SUM(total_amount), 0)::float8 AS revenue
        FROM orders
        WHERE deleted_at IS NULL
          AND assigned_unit_id = ${scopedUnitId}::uuid
          AND status NOT IN ('pending_payment', 'cancelled', 'refunded')
          AND created_at >= (CURRENT_DATE - INTERVAL '13 days')
        GROUP BY 1
        ORDER BY 1
      `
    : await prisma.$queryRaw<Array<{ date: Date | string; revenue: number }>>`
        SELECT date_trunc('day', created_at)::date AS date,
               COALESCE(SUM(total_amount), 0)::float8 AS revenue
        FROM orders
        WHERE deleted_at IS NULL
          AND status NOT IN ('pending_payment', 'cancelled', 'refunded')
          AND created_at >= (CURRENT_DATE - INTERVAL '13 days')
        GROUP BY 1
        ORDER BY 1
      `;

  const toKey = (d: Date | string) =>
    (typeof d === 'string' ? new Date(d) : d).toISOString().slice(0, 10);
  const map = new Map(rows.map((r) => [toKey(r.date), Number(r.revenue)]));

  // Fill the 14-day window so the chart has no gaps.
  const result: Array<{ date: string; revenue: number }> = [];
  const today = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    result.push({ date: key, revenue: map.get(key) ?? 0 });
  }
  return result;
}

export async function getOrdersByStatus(scopedUnitId?: string | null) {
  const grouped = await prisma.order.groupBy({
    by: ['status'],
    _count: { _all: true },
    where: {
      deletedAt: null,
      ...(scopedUnitId ? { AND: [buildUnitScopeWhere(scopedUnitId)] } : {}),
    },
  });
  const totals = new Map<OrderStatus, number>();
  for (const g of grouped) {
    const key: OrderStatus =
      g.status === 'cancelled' || g.status === 'refunded'
        ? g.status
        : normalizeToWorkflowStatus(g.status);
    totals.set(key, (totals.get(key) ?? 0) + g._count._all);
  }
  return Array.from(totals.entries()).map(([status, count]) => ({
    status,
    count,
  }));
}

export async function getTailorPerformance(scopedUnitId?: string | null) {
  const profiles = await prisma.tailorProfile.findMany({
    where: scopedUnitId ? { unitId: scopedUnitId } : undefined,
    include: {
      user: {
        select: { id: true, firstName: true, lastName: true, isActive: true },
      },
    },
    orderBy: { totalOrdersCompleted: 'desc' },
  });

  return profiles.map((p) => ({
    tailorId: p.userId,
    name: `${p.user.firstName}${p.user.lastName ? ' ' + p.user.lastName : ''}`,
    skillLevel: p.skillLevel,
    isActive: p.user.isActive,
    isAvailable: p.isAvailable,
    currentActiveOrders: p.currentActiveOrders,
    completedOrders: p.totalOrdersCompleted,
    rejectedQc: p.totalOrdersRejectedQc,
    qualityScore: Number(p.qualityScore),
    onTimeRate: Number(p.onTimeRate),
    avgCompletionHours:
      p.avgCompletionHours != null ? Number(p.avgCompletionHours) : null,
  }));
}

// ---------------------------------------------------------------------------
// Customer Reviews / Order Feedback
// ---------------------------------------------------------------------------

export interface ReviewFilters {
  rating?: number | null;
  search?: string | null;
  unitId?: string | null;
}

export async function listReviews(
  filters: ReviewFilters,
  pagination: Pagination
) {
  const skip = (pagination.page - 1) * pagination.limit;
  const baseOrderWhere: Prisma.OrderWhereInput = { deletedAt: null };
  if (filters.unitId) {
    baseOrderWhere.assignedUnitId = filters.unitId;
  }

  const statsWhere: Prisma.OrderFeedbackWhereInput = {
    order: baseOrderWhere,
  };

  const where: Prisma.OrderFeedbackWhereInput = {
    order: baseOrderWhere,
  };

  if (
    typeof filters.rating === 'number' &&
    filters.rating >= 1 &&
    filters.rating <= 5
  ) {
    where.overallRating = filters.rating;
  }

  if (filters.search?.trim()) {
    const q = filters.search.trim();
    where.OR = [
      { comment: { contains: q, mode: 'insensitive' } },
      { order: { orderNumber: { contains: q, mode: 'insensitive' } } },
      { customer: { firstName: { contains: q, mode: 'insensitive' } } },
      { customer: { lastName: { contains: q, mode: 'insensitive' } } },
      { customer: { phone: { contains: q } } },
    ];
  }

  const [total, reviews, agg, fiveStarCount] = await Promise.all([
    prisma.orderFeedback.count({ where }),
    prisma.orderFeedback.findMany({
      where,
      skip,
      take: pagination.limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderId: true,
        overallRating: true,
        fitRating: true,
        comment: true,
        isPublic: true,
        adminResponse: true,
        createdAt: true,
        customer: {
          select: { id: true, firstName: true, lastName: true, phone: true },
        },
        order: {
          select: {
            id: true,
            orderNumber: true,
            garmentType: true,
            styleSnapshot: true,
            assignedUnit: { select: { id: true, name: true } },
            assignedTailor: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
        },
      },
    }),
    prisma.orderFeedback.aggregate({
      where: statsWhere,
      _avg: { overallRating: true, fitRating: true },
      _count: { _all: true },
    }),
    prisma.orderFeedback.count({
      where: { ...statsWhere, overallRating: 5 },
    }),
  ]);

  return {
    total,
    reviews,
    stats: {
      totalReviews: agg._count._all,
      avgOverall: Number((agg._avg.overallRating ?? 0).toFixed(1)),
      avgFit: Number((agg._avg.fitRating ?? 0).toFixed(1)),
      fiveStarCount,
    },
  };
}

export async function confirmBatchPayment(batchId: string, adminId: string) {
  if (!batchId || typeof batchId !== 'string') {
    throw AppError.badRequest('Batch ID is required.');
  }

  const pendingOrders = await prisma.order.findMany({
    where: {
      deletedAt: null,
      status: 'pending_payment',
      metadata: { path: ['batchId'], equals: batchId },
    },
    select: {
      id: true,
      orderNumber: true,
      customerId: true,
      status: true,
    },
  });

  if (pendingOrders.length === 0) {
    throw AppError.badRequest('No pending-payment orders found in this batch.');
  }

  const orderIds = pendingOrders.map((o) => o.id);

  await prisma.$transaction(async (tx) => {
    await tx.order.updateMany({
      where: { id: { in: orderIds } },
      data: { status: 'payment_confirmed' },
    });

    await tx.orderStatusHistory.createMany({
      data: pendingOrders.map((o) => ({
        orderId: o.id,
        fromStatus: o.status,
        toStatus: 'payment_confirmed' as OrderStatus,
        changedById: adminId,
        notes: `Batch payment verified (${batchId})`,
      })),
    });

    await tx.payment.updateMany({
      where: { orderId: { in: orderIds }, status: { not: 'completed' } },
      data: { status: 'completed', paidAt: new Date() },
    });
  });

  await Promise.allSettled(
    pendingOrders.map(async (o) => {
      await emitOrderEvent(o.id, 'status_changed', {
        status: 'payment_confirmed',
      });
      await NotificationsService.notifyCustomerOrderStatus({
        customerId: o.customerId,
        orderId: o.id,
        orderNumber: o.orderNumber,
        status: 'payment_confirmed',
      });
      await notifyOrderStatusChanged(o.id, 'payment_confirmed');
    })
  );

  return { confirmedCount: pendingOrders.length, orderIds };
}
