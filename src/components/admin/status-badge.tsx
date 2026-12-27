import { Badge } from '@/components/ui/badge';
import { formatStatus, statusVariant } from '@/lib/admin/format';
import {
  hasOrderPaymentProof,
  type OrderPaymentContext,
} from '@/lib/constants/order-statuses';

export function StatusBadge({
  status,
  order,
}: {
  status: string;
  order?: OrderPaymentContext | null;
}) {
  const label =
    status === 'pending_payment' && order && !hasOrderPaymentProof(order)
      ? 'Payment Pending'
      : formatStatus(status);
  return <Badge variant={statusVariant(status)}>{label}</Badge>;
}
