import {
  WORKFLOW_ORDER_STATUSES,
  WORKFLOW_ORDER_STEPS,
  formatWorkflowOrderStatus,
  getWorkflowStepIndex,
  isWorkflowOrderStatus,
  normalizeToWorkflowStatus,
} from '@/lib/constants/order-statuses';
import { ORDER_STATUSES, formatStatus } from '@/lib/admin/format';

describe('4-Stage Order Status Workflow', () => {
  it('exposes exactly the 4 required statuses in order', () => {
    expect(WORKFLOW_ORDER_STATUSES).toEqual([
      'pending_payment',
      'payment_confirmed',
      'in_stitching',
      'dispatched',
    ]);
    expect(ORDER_STATUSES).toEqual(WORKFLOW_ORDER_STATUSES);
    expect(WORKFLOW_ORDER_STEPS.map((s) => s.label)).toEqual([
      'Payment Verification',
      'Payment Verified',
      'In Stitching',
      'Dispatched',
    ]);
  });

  it('accepts only the 4 workflow statuses and rejects legacy clutter statuses', () => {
    for (const valid of [
      'pending_payment',
      'payment_confirmed',
      'in_stitching',
      'dispatched',
    ]) {
      expect(isWorkflowOrderStatus(valid)).toBe(true);
    }

    for (const removed of [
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
      'cancelled',
      'refunded',
    ]) {
      expect(isWorkflowOrderStatus(removed)).toBe(false);
    }
  });

  it('formats all 4 canonical statuses consistently across admin & customer UIs', () => {
    expect(formatWorkflowOrderStatus('pending_payment')).toBe(
      'Payment Verification'
    );
    expect(formatWorkflowOrderStatus('payment_confirmed')).toBe(
      'Payment Verified'
    );
    expect(formatWorkflowOrderStatus('in_stitching')).toBe('In Stitching');
    expect(formatWorkflowOrderStatus('dispatched')).toBe('Dispatched');

    expect(formatStatus('pending_payment')).toBe('Payment Verification');
    expect(formatStatus('payment_confirmed')).toBe('Payment Verified');
    expect(formatStatus('in_stitching')).toBe('In Stitching');
    expect(formatStatus('dispatched')).toBe('Dispatched');
  });

  it('normalizes legacy database statuses gracefully onto the 4-step progression', () => {
    expect(normalizeToWorkflowStatus('assigned')).toBe('payment_confirmed');
    expect(normalizeToWorkflowStatus('stitching_complete')).toBe(
      'in_stitching'
    );
    expect(normalizeToWorkflowStatus('qc_pending')).toBe('in_stitching');
    expect(normalizeToWorkflowStatus('qc_approved')).toBe('in_stitching');
    expect(normalizeToWorkflowStatus('in_transit')).toBe('dispatched');
    expect(normalizeToWorkflowStatus('out_for_delivery')).toBe('dispatched');
    expect(normalizeToWorkflowStatus('delivered')).toBe('dispatched');

    expect(getWorkflowStepIndex('pending_payment')).toBe(0);
    expect(getWorkflowStepIndex('payment_confirmed')).toBe(1);
    expect(getWorkflowStepIndex('in_stitching')).toBe(2);
    expect(getWorkflowStepIndex('dispatched')).toBe(3);
  });
});
