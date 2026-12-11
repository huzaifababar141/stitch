import {
  WORKFLOW_ORDER_STATUSES,
  normalizeToWorkflowStatus,
} from '@/lib/constants/order-statuses';

type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'destructive'
  | 'info'
  | 'outline';

const STATUS_META: Record<string, { label: string; variant: BadgeVariant }> = {
  pending_payment: { label: 'Payment Verification', variant: 'warning' },
  payment_confirmed: { label: 'Payment Verified', variant: 'info' },
  in_stitching: { label: 'In Stitching', variant: 'default' },
  dispatched: { label: 'Dispatched', variant: 'success' },
  // Non-order entity statuses (payments, delivery, legacy cancelled/refunded)
  pending: { label: 'Pending', variant: 'warning' },
  processing: { label: 'Processing', variant: 'warning' },
  completed: { label: 'Completed', variant: 'success' },
  failed: { label: 'Failed', variant: 'destructive' },
  cancelled: { label: 'Cancelled', variant: 'destructive' },
  refunded: { label: 'Refunded', variant: 'secondary' },
};

function titleCase(s: string) {
  return s
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

const LEGACY_ORDER_STATUSES = new Set([
  'assigned',
  'stitching_complete',
  'qc_pending',
  'qc_approved',
  'qc_rejected',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'return_requested',
  'returned',
]);

export function formatStatus(status: string): string {
  const key = LEGACY_ORDER_STATUSES.has(status)
    ? normalizeToWorkflowStatus(status)
    : status;
  return STATUS_META[key]?.label ?? titleCase(key);
}

export function statusVariant(status: string): BadgeVariant {
  const key = LEGACY_ORDER_STATUSES.has(status)
    ? normalizeToWorkflowStatus(status)
    : status;
  return STATUS_META[key]?.variant ?? 'secondary';
}

export const ORDER_STATUSES = WORKFLOW_ORDER_STATUSES;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Distinct, on-brand hues per workflow status for charts and timelines. */
const STATUS_HEX: Record<string, string> = {
  pending_payment: '#f59e0b',
  payment_confirmed: '#6366f1',
  in_stitching: '#7E153A',
  dispatched: '#10b981',
  cancelled: '#dc2626',
  refunded: '#71717a',
};

export function statusColor(status: string): string {
  const key = LEGACY_ORDER_STATUSES.has(status)
    ? normalizeToWorkflowStatus(status)
    : status;
  return STATUS_HEX[key] ?? '#9ca3af';
}

const ROLE_META: Record<string, { label: string; variant: BadgeVariant }> = {
  customer: { label: 'Customer', variant: 'secondary' },
  admin: { label: 'Admin', variant: 'default' },
  tailor: { label: 'Tailor', variant: 'info' },
  qc_inspector: { label: 'QC Inspector', variant: 'warning' },
  delivery_agent: { label: 'Delivery Agent', variant: 'info' },
  super_admin: { label: 'Super Admin', variant: 'default' },
};

export function formatRole(role: string): string {
  return ROLE_META[role]?.label ?? titleCase(role);
}

export function roleVariant(role: string): BadgeVariant {
  return ROLE_META[role]?.variant ?? 'secondary';
}

export const USER_ROLES = [
  'customer',
  'admin',
  'tailor',
  'delivery_agent',
  'super_admin',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

const currencyFmt = new Intl.NumberFormat('en-PK', {
  maximumFractionDigits: 0,
});

export function formatCurrency(
  value: number | string | null | undefined
): string {
  const n = Number(value ?? 0);
  return `Rs ${currencyFmt.format(Number.isFinite(n) ? n : 0)}`;
}

/** Compact currency for chart axes, e.g. Rs 12.5k */
export function formatCurrencyShort(value: number): string {
  if (value >= 1_000_000) return `Rs ${(value / 1_000_000).toFixed(1)}m`;
  if (value >= 1_000) return `Rs ${(value / 1_000).toFixed(1)}k`;
  return `Rs ${Math.round(value)}`;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(
  value: string | Date | null | undefined
): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function fullName(first?: string | null, last?: string | null): string {
  return [first, last].filter(Boolean).join(' ') || '—';
}
