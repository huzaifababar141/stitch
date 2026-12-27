/**
 * Canonical 4-stage Sui Dhagaa order workflow.
 *
 * Maps directly onto existing Prisma `OrderStatus` enum values so live
 * PostgreSQL rows never require a destructive enum migration while all UIs,
 * filters, APIs, and emails expose ONLY these 4 clean statuses:
 *   1. pending_payment   -> Payment Verification (auto on order + slip submit)
 *   2. payment_confirmed -> Payment Verified     (admin/super admin confirms)
 *   3. in_stitching      -> In Stitching         (auto when tailor assigned)
 *   4. dispatched        -> Dispatched           (admin/super admin manually)
 */

export const WORKFLOW_ORDER_STATUSES = [
  'pending_payment',
  'payment_confirmed',
  'in_stitching',
  'dispatched',
] as const;

export type WorkflowOrderStatus = (typeof WORKFLOW_ORDER_STATUSES)[number];

export interface WorkflowStepMeta {
  value: WorkflowOrderStatus;
  label: string;
  description: string;
  progress: number;
  hex: string;
}

export const WORKFLOW_ORDER_STEPS: readonly WorkflowStepMeta[] = [
  {
    value: 'pending_payment',
    label: 'Payment Verification',
    description: 'Payment slip submitted and awaiting verification',
    progress: 25,
    hex: '#f59e0b',
  },
  {
    value: 'payment_confirmed',
    label: 'Payment Verified',
    description: 'Payment confirmed and ready for tailor assignment',
    progress: 50,
    hex: '#6366f1',
  },
  {
    value: 'in_stitching',
    label: 'In Stitching',
    description: 'Tailor assigned and custom stitching is underway',
    progress: 75,
    hex: '#7E153A',
  },
  {
    value: 'dispatched',
    label: 'Dispatched',
    description: 'Your tailored outfit has been dispatched',
    progress: 100,
    hex: '#10b981',
  },
] as const;

export function isWorkflowOrderStatus(
  value: unknown
): value is WorkflowOrderStatus {
  return (
    typeof value === 'string' &&
    (WORKFLOW_ORDER_STATUSES as readonly string[]).includes(value)
  );
}

/**
 * Normalizes any legacy Prisma OrderStatus value into one of the 4 workflow stages.
 */
export function normalizeToWorkflowStatus(status: string): WorkflowOrderStatus {
  switch (status) {
    case 'pending_payment':
      return 'pending_payment';
    case 'payment_confirmed':
    case 'assigned':
      return 'payment_confirmed';
    case 'in_stitching':
    case 'stitching_complete':
    case 'qc_pending':
    case 'qc_approved':
    case 'qc_rejected':
      return 'in_stitching';
    case 'dispatched':
    case 'in_transit':
    case 'out_for_delivery':
    case 'delivered':
    case 'return_requested':
    case 'returned':
      return 'dispatched';
    default:
      return 'pending_payment';
  }
}

export function getWorkflowStepIndex(status: string): 0 | 1 | 2 | 3 {
  const normalized = normalizeToWorkflowStatus(status);
  const idx = WORKFLOW_ORDER_STATUSES.indexOf(normalized);
  return (idx >= 0 ? idx : 0) as 0 | 1 | 2 | 3;
}

export interface OrderPaymentContext {
  metadata?: unknown;
  payments?: Array<{
    method?: string | null;
    gatewayResponse?: unknown;
  }> | null;
}

/**
 * Returns true when a bank transfer receipt image has been submitted for the order.
 * Distinguishes unpaid/abandoned online orders ("Payment Pending") from bank
 * transfer orders with an uploaded slip awaiting review ("Payment Verification").
 */
export function hasOrderPaymentProof(
  order?: OrderPaymentContext | null
): boolean {
  if (!order) return false;
  const meta =
    order.metadata && typeof order.metadata === 'object'
      ? (order.metadata as Record<string, unknown>)
      : null;
  if (
    typeof meta?.paymentProofUrl === 'string' &&
    meta.paymentProofUrl.trim().length > 0
  ) {
    return true;
  }
  if (Array.isArray(order.payments)) {
    return order.payments.some((p) => {
      const gw =
        p?.gatewayResponse && typeof p.gatewayResponse === 'object'
          ? (p.gatewayResponse as Record<string, unknown>)
          : null;
      return typeof gw?.proofUrl === 'string' && gw.proofUrl.trim().length > 0;
    });
  }
  return false;
}

export function formatWorkflowOrderStatus(
  status: string,
  order?: OrderPaymentContext | null
): string {
  if (status === 'cancelled' || status === 'refunded') {
    return status === 'cancelled' ? 'Cancelled' : 'Refunded';
  }
  const normalized = normalizeToWorkflowStatus(status);
  if (
    normalized === 'pending_payment' &&
    order &&
    !hasOrderPaymentProof(order)
  ) {
    return 'Payment Pending';
  }
  const meta = WORKFLOW_ORDER_STEPS.find((s) => s.value === normalized);
  return meta?.label ?? 'Payment Verification';
}

export function validateWorkflowStatusTransition(
  currentStatus: string,
  nextStatus: WorkflowOrderStatus,
  hasTailor: boolean
): { allowed: boolean; reason?: string; shortReason?: string } {
  if (
    (nextStatus === 'in_stitching' || nextStatus === 'dispatched') &&
    !hasTailor
  ) {
    return {
      allowed: false,
      reason:
        'Assign a tailor first before moving this order to In Stitching or Dispatched.',
      shortReason: 'Assign a tailor first',
    };
  }

  const currentIdx = getWorkflowStepIndex(currentStatus);
  const nextIdx = getWorkflowStepIndex(nextStatus);

  if (nextIdx > currentIdx + 1) {
    return {
      allowed: false,
      reason:
        'Orders must progress in sequence: Payment Verification -> Payment Verified -> In Stitching -> Dispatched.',
      shortReason: 'Follow status sequence',
    };
  }

  return { allowed: true };
}
