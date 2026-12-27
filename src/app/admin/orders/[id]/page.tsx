'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Scissors,
  Truck,
  CreditCard,
  Ticket,
  Clock,
  FileText,
  Flag,
  Ban,
  ShieldAlert,
  UserRound,
  Package,
  Building2,
  MapPin,
  Boxes,
  CheckCircle2,
  Download,
  Star,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog';
import { StatusBadge } from '@/components/admin/status-badge';
import { EmptyState } from '@/components/admin/empty-state';
import { useAdminActor } from '@/components/admin/AdminActorContext';
import { MeasurementLabel } from '@/components/common/MeasurementLabel';
import { groupMeasurementSnapshot } from '@/lib/constants/measurement-labels';
import {
  validateWorkflowStatusTransition,
  type WorkflowOrderStatus,
} from '@/lib/constants/order-statuses';
import {
  formatAddressSnapshotEntries,
  formatGarmentDisplay,
  formatProductSnapshotEntries,
  formatStitchingTierDisplay,
  formatStyleSnapshotEntries,
  getOrderSuits,
  isOrderSplitAcrossUnits,
} from '@/lib/utils/order-display';
import {
  useOrder,
  useAssignUnit,
  useAssignTailor,
  useOverrideStatus,
  useAddNote,
  useSetPriority,
  useCancelOrder,
} from '@/hooks/admin/use-orders';
import { useTailors } from '@/hooks/admin/use-tailors';
import { useUnits } from '@/hooks/admin/use-units';
import {
  formatCurrency,
  formatStatus,
  statusColor,
  formatDate,
  formatDateTime,
  fullName,
  ORDER_STATUSES,
} from '@/lib/admin/format';
import { downloadOrderPdf } from '@/lib/utils/order-pdf';
import { getOrderFabricFee } from '@/lib/utils/order-display';
import type { OrderDetail } from '@/lib/admin/types';

const CLOSED_STATUSES = new Set([
  'cancelled',
  'delivered',
  'refunded',
  'returned',
]);

const PRIORITY_OPTIONS = [
  { value: 0, label: 'Normal' },
  { value: 1, label: 'Elevated' },
  { value: 2, label: 'High' },
  { value: 3, label: 'Urgent' },
];

type ModalKind =
  'assign-unit' | 'assign' | 'priority' | 'note' | 'status' | 'cancel';

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const actor = useAdminActor();
  const isSuperAdmin = actor.isSuperAdmin;

  const { data: order, isLoading, isError } = useOrder(id);
  const updateStatus = useOverrideStatus(id);
  const [modal, setModal] = useState<ModalKind | null>(null);
  const [targetSuitIndex, setTargetSuitIndex] = useState<number | null>(null);
  const [confirmingBatch, setConfirmingBatch] = useState(false);

  if (isLoading) return <OrderDetailSkeleton />;

  if (isError || !order) {
    return (
      <Card className="p-4">
        <EmptyState
          icon={Package}
          title="Order not found"
          description="This order could not be loaded. It may have been removed."
        />
        <div className="flex justify-center pb-4">
          <Link href="/admin/orders">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to orders
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  const isClosed = CLOSED_STATUSES.has(order.status);
  const discount = Number(order.discountAmount);
  const isSplitOrder = isOrderSplitAcrossUnits(order);
  const canDispatch =
    isSuperAdmin || (Boolean(actor.unit?.hasStockAccess) && !isSplitOrder);
  const allOrderSuits = getOrderSuits(order);
  const targetSuit =
    targetSuitIndex != null && allOrderSuits
      ? (allOrderSuits.find((s) => s.index === targetSuitIndex) ?? null)
      : null;

  return (
    <div className="space-y-6">
      {/* Breadcrumb + header */}
      <div>
        <Link
          href="/admin/orders"
          className="inline-flex items-center text-sm text-gray-500 transition-colors hover:text-[#7E153A]"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Orders
        </Link>

        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold text-gray-900">
                {order.orderNumber}
              </h1>
              <StatusBadge status={order.status} order={order} />
              {(() => {
                const multiSuits = getOrderSuits(order);
                return multiSuits ? (
                  <Badge variant="info">{multiSuits.length} Suits</Badge>
                ) : null;
              })()}
              {order.priorityLevel > 0 && (
                <Badge variant="warning">Priority {order.priorityLevel}</Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-gray-500">
              {(() => {
                const multiSuits = getOrderSuits(order);
                if (multiSuits) {
                  return `${multiSuits.length} Suits in Single Order`;
                }
                const styleMeta = order.styleSnapshot as Record<
                  string,
                  unknown
                > | null;
                const tierLabel = formatStitchingTierDisplay(
                  styleMeta?.stitchingTier,
                  styleMeta?.serviceType
                );
                return `${formatGarmentDisplay(
                  styleMeta?.garmentSubtype,
                  order.garmentType,
                  styleMeta?.gender
                )}${tierLabel ? ` · ${tierLabel}` : ''}`;
              })()}{' '}
              · Placed {formatDateTime(order.createdAt)}
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            {isSuperAdmin &&
              order.status === 'pending_payment' &&
              !isClosed && (
                <Button
                  size="sm"
                  disabled={updateStatus.isPending}
                  onClick={() => updateStatus.mutate('payment_confirmed')}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white"
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  {updateStatus.isPending ? 'Verifying…' : 'Confirm Payment'}
                </Button>
              )}
            {isSuperAdmin && !isClosed && order.status !== 'dispatched' && (
              <Button
                size="sm"
                variant="outline"
                disabled={order.status === 'pending_payment'}
                title={
                  order.status === 'pending_payment'
                    ? 'Confirm payment first before assigning a tailoring unit'
                    : undefined
                }
                onClick={() => {
                  setTargetSuitIndex(null);
                  setModal('assign-unit');
                }}
              >
                <Building2 className="mr-2 h-4 w-4" />
                {allOrderSuits
                  ? 'Assign All to Unit'
                  : order.assignedUnit
                    ? 'Reassign Unit'
                    : 'Assign to Unit'}
              </Button>
            )}
            {!isClosed && order.status !== 'dispatched' && (
              <Button
                size="sm"
                className="bg-[#7E153A] hover:bg-[#630f2d] text-white"
                disabled={order.status === 'pending_payment'}
                title={
                  order.status === 'pending_payment'
                    ? 'Confirm payment first before assigning a tailor'
                    : undefined
                }
                onClick={() => {
                  setTargetSuitIndex(null);
                  setModal('assign');
                }}
              >
                <Scissors className="mr-2 h-4 w-4" />
                {allOrderSuits
                  ? 'Assign All to Tailor'
                  : order.assignedTailor
                    ? 'Reassign tailor'
                    : 'Assign tailor'}
              </Button>
            )}
            {canDispatch &&
              order.status === 'in_stitching' &&
              Boolean(order.assignedTailor) &&
              !isClosed && (
                <Button
                  size="sm"
                  disabled={updateStatus.isPending}
                  onClick={() => updateStatus.mutate('dispatched')}
                  className="bg-teal-700 hover:bg-teal-800 text-white"
                >
                  <Truck className="mr-2 h-4 w-4" />
                  {updateStatus.isPending ? 'Updating…' : 'Mark as Dispatched'}
                </Button>
              )}
            {!isClosed && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModal('status')}
              >
                <ShieldAlert className="mr-2 h-4 w-4" />
                Update status
              </Button>
            )}
            {isSuperAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModal('priority')}
              >
                <Flag className="mr-2 h-4 w-4" />
                Priority
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadOrderPdf(order, {
                  role: isSuperAdmin ? 'super_admin' : 'admin',
                  scopedUnitId: isSuperAdmin ? null : (actor.unit?.id ?? null),
                })
              }
            >
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModal('note')}
            >
              <FileText className="mr-2 h-4 w-4" />
              Add note
            </Button>
            {isSuperAdmin && !isClosed && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setModal('cancel')}
              >
                <Ban className="mr-2 h-4 w-4" />
                Cancel
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Multi-Suit Batch Banner (Super Admin only) */}
      {isSuperAdmin &&
        order.batchOrders &&
        order.batchOrders.length > 1 &&
        (() => {
          const meta = (order.metadata || {}) as Record<string, unknown>;
          const batchId = typeof meta.batchId === 'string' ? meta.batchId : '';
          const batchTotal = Number(meta.batchTotal || 0);
          const pendingInBatch = order.batchOrders.filter(
            (b) => b.status === 'pending_payment'
          );

          const handleConfirmBatch = async () => {
            if (!batchId || confirmingBatch) return;
            setConfirmingBatch(true);
            try {
              const res = await fetch('/api/admin/orders/batch-confirm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ batchId }),
              });
              if (res.ok) {
                window.location.reload();
              }
            } finally {
              setConfirmingBatch(false);
            }
          };

          return (
            <div className="rounded-xl border border-[#7E153A]/20 bg-[#FDF2F4]/60 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#7E153A]">
                      Multi-Suit Batch · {batchId}
                    </span>
                    <Badge variant="info">
                      {order.batchOrders.length} Suits
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Paid via single Meezan Bank transfer
                    {batchTotal > 0
                      ? ` · Combined Transfer: ${formatCurrency(batchTotal)}`
                      : ''}
                  </p>
                </div>
                {pendingInBatch.length > 0 && (
                  <Button
                    size="sm"
                    disabled={confirmingBatch}
                    onClick={handleConfirmBatch}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white shrink-0"
                  >
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                    {confirmingBatch
                      ? 'Confirming Batch...'
                      : `Confirm Payment for All ${pendingInBatch.length} Suits`}
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {order.batchOrders.map((sib) => {
                  const isCurrent = sib.id === order.id;
                  return (
                    <Link
                      key={sib.id}
                      href={`/admin/orders/${sib.id}`}
                      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                        isCurrent
                          ? 'border-[#7E153A] bg-[#7E153A] text-white font-bold'
                          : 'border-gray-200 bg-white text-gray-800 hover:border-[#7E153A]'
                      }`}
                    >
                      <span className="font-mono">{sib.orderNumber}</span>
                      <span className="opacity-80">
                        {formatCurrency(sib.totalAmount)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })()}

      {/* Body */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: summary (Super Admin only), snapshots, timeline */}
        <div className="space-y-6 lg:col-span-2">
          {isSuperAdmin && (
            <Card>
              <CardHeader>
                <CardTitle>Order summary</CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const fabricFee = getOrderFabricFee(order);
                  return fabricFee > 0 ? (
                    <FeeRow
                      label={
                        order.productSnapshot?.isInHouseStock
                          ? 'In-House Fabric'
                          : 'Suit Fabric / Retail'
                      }
                      value={String(fabricFee)}
                    />
                  ) : null;
                })()}
                <FeeRow label="Stitching fee" value={order.stitchingFee} />
                <FeeRow label="Delivery fee" value={order.deliveryFee} />
                <FeeRow label="Add-ons" value={order.addonFee} />
                {discount > 0 && (
                  <FeeRow
                    label="Discount"
                    value={`-${formatCurrency(order.discountAmount)}`}
                    raw
                  />
                )}
                <div className="mt-2 flex items-center justify-between border-t border-gray-100 pt-3">
                  <span className="text-sm font-medium text-gray-900">
                    Total
                  </span>
                  <span className="text-lg font-semibold text-[#7E153A]">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}

          {(() => {
            const multiSuits = getOrderSuits(order);
            if (!multiSuits) {
              return (
                <>
                  <SnapshotCard
                    title="Measurements"
                    snapshot={order.measurementSnapshot}
                    isMeasurement
                    garmentHint={
                      ((order.styleSnapshot as Record<string, unknown> | null)
                        ?.garmentSubtype as string | undefined) ||
                      order.garmentType
                    }
                  />
                  <SnapshotCard
                    title="Style details"
                    snapshot={order.styleSnapshot}
                    variant="style"
                  />
                  <SnapshotCard
                    title="Product"
                    snapshot={order.productSnapshot}
                    variant="product"
                    hidePrice={!isSuperAdmin}
                  />
                </>
              );
            }

            const visibleSuits =
              !isSuperAdmin && actor.unit?.id
                ? multiSuits.filter(
                    (s) =>
                      (s.assignedUnitId ?? order.assignedUnit?.id ?? null) ===
                      actor.unit?.id
                  )
                : multiSuits;

            return (
              <>
                {visibleSuits.map((suit, displayIdx) => {
                  const displayNum = isSuperAdmin ? suit.index : displayIdx + 1;
                  const sStyle = (suit.styleSnapshot || {}) as Record<
                    string,
                    unknown
                  >;
                  const garmentLabel = formatGarmentDisplay(
                    suit.garmentSubtype,
                    suit.garmentType,
                    suit.gender
                  );
                  const tierLabel = formatStitchingTierDisplay(
                    suit.stitchingTier,
                    suit.serviceType ?? sStyle?.serviceType
                  );
                  const suitUnitName =
                    suit.assignedUnitName ||
                    (suit.assignedUnitId &&
                    suit.assignedUnitId === order.assignedUnit?.id
                      ? order.assignedUnit.name
                      : !suit.assignedUnitId
                        ? order.assignedUnit?.name
                        : null) ||
                    null;
                  const suitTailorName = suit.assignedTailorName || null;
                  const canAssignSuitNow =
                    !isClosed &&
                    order.status !== 'dispatched' &&
                    order.status !== 'pending_payment';

                  return (
                    <div
                      key={`admin-suit-${suit.index}`}
                      className="space-y-4 rounded-2xl border-2 border-[#7E153A]/15 bg-[#7E153A]/[0.02] p-4"
                    >
                      <div className="space-y-2.5 border-b border-[#7E153A]/10 pb-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#7E153A]">
                              Suit #{displayNum} of {visibleSuits.length}
                            </span>
                            <h3 className="text-base font-semibold text-gray-900">
                              {suit.title}
                            </h3>
                            <p className="text-xs text-gray-500">
                              {garmentLabel}
                              {tierLabel ? ` · ${tierLabel}` : ''}
                            </p>
                          </div>
                          {isSuperAdmin && (
                            <span className="text-sm font-semibold text-[#7E153A]">
                              {formatCurrency(suit.subtotal)}
                            </span>
                          )}
                        </div>

                        {/* Per-Suit Unit & Tailor Assignment Controls */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-gray-200/80 px-3 py-2">
                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <span className="inline-flex items-center gap-1.5 text-gray-700">
                              <Building2 className="h-3.5 w-3.5 text-[#7E153A]" />
                              <span className="text-gray-400">Unit:</span>
                              <strong className="font-semibold text-gray-900">
                                {suitUnitName || 'Unassigned'}
                              </strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-gray-700">
                              <Scissors className="h-3.5 w-3.5 text-[#7E153A]" />
                              <span className="text-gray-400">Tailor:</span>
                              <strong className="font-semibold text-gray-900">
                                {suitTailorName || 'Unassigned'}
                              </strong>
                            </span>
                          </div>
                          {canAssignSuitNow && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {isSuperAdmin && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2.5 text-[11px]"
                                  onClick={() => {
                                    setTargetSuitIndex(suit.index);
                                    setModal('assign-unit');
                                  }}
                                >
                                  <Building2 className="mr-1 h-3 w-3" />
                                  {suitUnitName ? 'Change Unit' : 'Assign Unit'}
                                </Button>
                              )}
                              <Button
                                type="button"
                                size="sm"
                                className="h-7 px-2.5 text-[11px] bg-[#7E153A] hover:bg-[#630f2d] text-white"
                                onClick={() => {
                                  setTargetSuitIndex(suit.index);
                                  setModal('assign');
                                }}
                              >
                                <Scissors className="mr-1 h-3 w-3" />
                                {suitTailorName
                                  ? 'Change Tailor'
                                  : 'Assign Tailor'}
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>

                      <SnapshotCard
                        title={`Suit #${displayNum} — Measurements`}
                        snapshot={suit.measurementSnapshot}
                        isMeasurement
                        garmentHint={
                          (sStyle?.garmentSubtype as string | undefined) ||
                          suit.garmentType
                        }
                      />
                      <SnapshotCard
                        title={`Suit #${displayNum} — Style details`}
                        snapshot={suit.styleSnapshot}
                        variant="style"
                      />
                      <SnapshotCard
                        title={`Suit #${displayNum} — Product`}
                        snapshot={suit.productSnapshot}
                        variant="product"
                        hidePrice={!isSuperAdmin}
                      />
                    </div>
                  );
                })}
              </>
            );
          })()}

          <Timeline order={order} />
        </div>

        {/* Right: people, delivery, payments, notes */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserRound className="h-4 w-4 text-[#7E153A]" />
                Customer
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              <InfoRow
                label="Name"
                value={fullName(
                  order.customer.firstName,
                  order.customer.lastName
                )}
              />
              <InfoRow label="Phone" value={order.customer.phone} />
              {order.customer.email && (
                <InfoRow label="Email" value={order.customer.email} />
              )}
              {order.customer.gender && (
                <InfoRow
                  label="Gender"
                  value={formatStatus(order.customer.gender)}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#7E153A]" />
                Tailoring Unit
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {(() => {
                const stockOwnerUnitName =
                  typeof (
                    order.productSnapshot as Record<string, unknown> | null
                  )?.unitName === 'string'
                    ? ((order.productSnapshot as Record<string, unknown>)
                        .unitName as string)
                    : null;

                return order.assignedUnit ? (
                  <>
                    <InfoRow label="Unit" value={order.assignedUnit.name} />
                    {(order.assignedUnit.location ||
                      order.assignedUnit.city) && (
                      <InfoRow
                        label="Location"
                        value={[
                          order.assignedUnit.location,
                          order.assignedUnit.city,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      />
                    )}
                    {order.assignedUnit.manager && (
                      <InfoRow
                        label="Manager"
                        value={fullName(
                          order.assignedUnit.manager.firstName,
                          order.assignedUnit.manager.lastName
                        )}
                      />
                    )}
                    {order.assignedUnitAt && (
                      <InfoRow
                        label="Assigned"
                        value={formatDateTime(order.assignedUnitAt)}
                      />
                    )}
                    {order.product?.unitId === order.assignedUnit.id ? (
                      <div className="pt-1.5">
                        <Badge variant="info" className="gap-1">
                          <Boxes className="h-3 w-3" /> Unit&apos;s Own Fabric
                          Stock
                        </Badge>
                      </div>
                    ) : (
                      stockOwnerUnitName && (
                        <div className="pt-1.5">
                          <Badge variant="info" className="gap-1">
                            <Boxes className="h-3 w-3" /> Stock Owner:{' '}
                            {stockOwnerUnitName}
                          </Badge>
                        </div>
                      )
                    )}
                  </>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-amber-600 font-medium">
                      Not assigned to a unit yet.
                    </p>
                    {order.status === 'pending_payment' && (
                      <p className="text-xs text-muted-foreground">
                        Confirm payment first, then assign to a unit.
                      </p>
                    )}
                    {stockOwnerUnitName && (
                      <div>
                        <Badge variant="info" className="gap-1">
                          <Boxes className="h-3 w-3" /> Stock Owner:{' '}
                          {stockOwnerUnitName}
                        </Badge>
                      </div>
                    )}
                  </div>
                );
              })()}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Scissors className="h-4 w-4 text-[#7E153A]" />
                Tailor (Darzi)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {order.assignedTailor ? (
                <>
                  <InfoRow
                    label="Name"
                    value={fullName(
                      order.assignedTailor.firstName,
                      order.assignedTailor.lastName
                    )}
                  />
                  {order.assignedTailor.phone && (
                    <InfoRow label="Phone" value={order.assignedTailor.phone} />
                  )}
                  {order.assignedAt && (
                    <InfoRow
                      label="Assigned"
                      value={formatDateTime(order.assignedAt)}
                    />
                  )}
                  {order.stitchingDeadline && (
                    <InfoRow
                      label="Deadline"
                      value={formatDate(order.stitchingDeadline)}
                    />
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-400">
                  No tailor assigned yet. Assigning a tailor moves the order to
                  In Stitching automatically.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#7E153A]" />
                Delivery
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              <InfoRow label="Status" value={formatStatus(order.status)} />
              {order.estimatedDeliveryDate && (
                <InfoRow
                  label="Est. delivery"
                  value={formatDate(order.estimatedDeliveryDate)}
                />
              )}
              {order.delivery?.deliveredAt && (
                <InfoRow
                  label="Delivered"
                  value={formatDateTime(order.delivery.deliveredAt)}
                />
              )}
              {order.deliveryAddressSnapshot && (
                <div className="mt-3 border-t border-gray-100 pt-3">
                  <SnapshotEntries
                    snapshot={order.deliveryAddressSnapshot}
                    columns={1}
                    variant="address"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {isSuperAdmin && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#7E153A]" />
                  Payments
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {order.payments.length === 0 ? (
                  <p className="text-sm text-gray-400">No payments recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {order.payments.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-md border border-gray-100 px-3 py-2 text-sm"
                      >
                        <div>
                          <div className="font-medium text-gray-800">
                            {formatCurrency(p.amount)}
                          </div>
                          <div className="text-xs text-gray-500">
                            {formatStatus(p.method)}
                          </div>
                        </div>
                        <Badge
                          variant={
                            p.status === 'completed' ? 'success' : 'warning'
                          }
                        >
                          {formatStatus(p.status)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}

                {(() => {
                  const rawProofUrl =
                    ((order as any).metadata?.paymentProofUrl as
                      string | undefined) ||
                    ((order.payments?.[0] as any)?.gatewayResponse?.proofUrl as
                      string | undefined);
                  const proofUrl =
                    typeof rawProofUrl === 'string' &&
                    /^(https?:\/\/|\/uploads\/)/i.test(rawProofUrl)
                      ? rawProofUrl
                      : null;
                  if (!proofUrl) return null;
                  return (
                    <div className="space-y-2 border-t border-gray-100 pt-3">
                      <span className="text-xs font-semibold text-gray-500 block">
                        Bank Transfer Receipt
                      </span>
                      <a
                        href={proofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-xl overflow-hidden border border-gray-200 hover:border-[#7E153A] transition-colors bg-gray-50"
                      >
                        <img
                          src={proofUrl}
                          alt="Bank transfer payment receipt"
                          className="w-full max-h-56 object-contain"
                        />
                      </a>
                      {order.status === 'pending_payment' && (
                        <Button
                          size="sm"
                          disabled={updateStatus.isPending}
                          onClick={() =>
                            updateStatus.mutate('payment_confirmed')
                          }
                          className="w-full bg-emerald-700 hover:bg-emerald-800 text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                          {updateStatus.isPending
                            ? 'Verifying...'
                            : 'Confirm Payment (Payment Verified)'}
                        </Button>
                      )}
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          )}

          {order.feedback && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-amber-500 fill-amber-400" />
                  Customer Review
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">Overall Experience</span>
                    <span className="inline-flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < (order.feedback?.overallRating ?? 0)
                              ? 'text-amber-500 fill-amber-400'
                              : 'text-gray-200'
                          }`}
                        />
                      ))}
                      <span className="ml-1 font-semibold text-gray-800">
                        {order.feedback.overallRating ?? '—'}/5
                      </span>
                    </span>
                  </div>
                  {order.feedback.fitRating != null && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500">Fit &amp; Accuracy</span>
                      <span className="inline-flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < (order.feedback?.fitRating ?? 0)
                                ? 'text-amber-500 fill-amber-400'
                                : 'text-gray-200'
                            }`}
                          />
                        ))}
                        <span className="ml-1 font-semibold text-gray-800">
                          {order.feedback.fitRating}/5
                        </span>
                      </span>
                    </div>
                  )}
                </div>
                {order.feedback.comment ? (
                  <p className="rounded-lg bg-gray-50 border border-gray-100 px-3 py-2 text-xs text-gray-700 leading-relaxed whitespace-pre-wrap">
                    &ldquo;{order.feedback.comment}&rdquo;
                  </p>
                ) : (
                  <p className="text-xs italic text-gray-400">
                    No written comment provided.
                  </p>
                )}
                <p className="text-[11px] text-gray-400">
                  Submitted {formatDateTime(order.feedback.createdAt)}
                </p>
              </CardContent>
            </Card>
          )}

          {isSuperAdmin && order.coupon && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Ticket className="h-4 w-4 text-[#7E153A]" />
                  Coupon
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5">
                <InfoRow label="Code" value={order.coupon.code} />
                <InfoRow
                  label="Discount"
                  value={
                    order.coupon.discountType === 'percentage'
                      ? `${order.coupon.discountValue}%`
                      : formatCurrency(order.coupon.discountValue)
                  }
                />
              </CardContent>
            </Card>
          )}

          {(order.adminNotes ||
            order.internalNotes ||
            order.qcNotes ||
            order.cancellationReason) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#7E153A]" />
                  Notes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {order.adminNotes && (
                  <NoteBlock label="Admin notes" text={order.adminNotes} />
                )}
                {order.internalNotes && (
                  <NoteBlock
                    label="Internal notes"
                    text={order.internalNotes}
                  />
                )}
                {order.qcNotes && (
                  <NoteBlock label="QC notes" text={order.qcNotes} />
                )}
                {order.cancellationReason && (
                  <NoteBlock
                    label="Cancellation reason"
                    text={order.cancellationReason}
                  />
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Modals — mounted only while open */}
      {modal === 'assign-unit' && isSuperAdmin && (
        <AssignUnitModal
          orderId={id}
          currentUnitId={
            targetSuit?.assignedUnitId ?? order.assignedUnit?.id ?? ''
          }
          suitIndex={targetSuitIndex}
          suitTitle={targetSuit?.title}
          onClose={() => {
            setModal(null);
            setTargetSuitIndex(null);
          }}
        />
      )}
      {modal === 'assign' && (
        <AssignTailorModal
          orderId={id}
          unitId={
            isSuperAdmin
              ? (targetSuit?.assignedUnitId ?? order.assignedUnit?.id)
              : actor.unit?.id
          }
          currentTailorId={
            targetSuit?.assignedTailorId ?? order.assignedTailor?.id ?? ''
          }
          suitIndex={targetSuitIndex}
          displaySuitNumber={
            targetSuitIndex != null && allOrderSuits
              ? isSuperAdmin
                ? targetSuitIndex
                : allOrderSuits.findIndex((s) => s.index === targetSuitIndex) +
                  1
              : null
          }
          suitTitle={targetSuit?.title}
          onClose={() => {
            setModal(null);
            setTargetSuitIndex(null);
          }}
        />
      )}
      {modal === 'priority' && (
        <PriorityModal
          orderId={id}
          current={order.priorityLevel}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'note' && (
        <NoteModal orderId={id} onClose={() => setModal(null)} />
      )}
      {modal === 'status' && (
        <StatusModal
          orderId={id}
          current={order.status}
          hasTailor={Boolean(order.assignedTailor)}
          isSuperAdmin={isSuperAdmin}
          canDispatch={canDispatch}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'cancel' && (
        <CancelModal
          orderId={id}
          orderNumber={order.orderNumber}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}

/* ---------------------------------- bits --------------------------------- */

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="shrink-0 text-gray-500">{label}</span>
      <span className="min-w-0 break-words text-right font-medium text-gray-800">
        {value}
      </span>
    </div>
  );
}

function FeeRow({
  label,
  value,
  raw = false,
}: {
  label: string;
  value: string;
  raw?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-1 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800">
        {raw ? value : formatCurrency(value)}
      </span>
    </div>
  );
}

function NoteBlock({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
        {label}
      </p>
      <p className="mt-0.5 whitespace-pre-wrap text-sm text-gray-700">{text}</p>
    </div>
  );
}

const HIDDEN_SNAPSHOT_KEYS = new Set([
  'id',
  'userId',
  'unitId',
  'deletedAt',
  'createdAt',
  'updatedAt',
  'previousVersionId',
  'isDefault',
  'aiFlags',
  'aiValidationScore',
  'aiValidatedAt',
  'photoUrls',
  'latitude',
  'longitude',
  'referenceImages',
  'images',
]);

function formatKey(k: string) {
  return k
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_.-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function flatten(
  obj: Record<string, unknown>,
  prefix = ''
): [string, unknown][] {
  const out: [string, unknown][] = [];
  for (const [k, v] of Object.entries(obj)) {
    if (HIDDEN_SNAPSHOT_KEYS.has(k)) continue;
    const key = prefix ? `${prefix} · ${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out.push(...flatten(v as Record<string, unknown>, key));
    } else {
      out.push([key, v]);
    }
  }
  return out;
}

function renderValue(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  if (Array.isArray(v))
    return v.length ? v.map((x) => String(x)).join(', ') : '—';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  return String(v);
}

function SnapshotEntries({
  snapshot,
  columns = 2,
  isMeasurement = false,
  garmentHint,
  variant,
  hidePrice = false,
}: {
  snapshot: Record<string, unknown>;
  columns?: 1 | 2;
  isMeasurement?: boolean;
  garmentHint?: string | null;
  variant?: 'style' | 'product' | 'address';
  hidePrice?: boolean;
}) {
  if (variant) {
    const cleanEntries =
      variant === 'style'
        ? formatStyleSnapshotEntries(snapshot, {
            includeSpecialInstructions: true,
          })
        : variant === 'product'
          ? formatProductSnapshotEntries(snapshot, { hidePrice })
          : formatAddressSnapshotEntries(snapshot);

    if (cleanEntries.length === 0) {
      return <p className="text-sm text-gray-400">—</p>;
    }
    return (
      <div
        className={
          columns === 1
            ? 'grid grid-cols-1 gap-y-2'
            : 'grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2'
        }
      >
        {cleanEntries.map((item) => (
          <div
            key={item.label}
            className="flex items-start justify-between gap-4 border-b border-gray-100/80 pb-1.5 text-sm last:border-b-0"
          >
            <span className="max-w-[55%] text-gray-600">{item.label}</span>
            <span className="min-w-0 break-words text-right font-medium text-gray-900">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (isMeasurement) {
    const { groups, profileLabel } = groupMeasurementSnapshot(
      snapshot,
      garmentHint
    );
    if (groups.length === 0 && !profileLabel) {
      return <p className="text-sm text-gray-400">—</p>;
    }
    return (
      <div className="space-y-4">
        {profileLabel && (
          <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs text-gray-600">
            <span className="font-medium text-gray-500">Profile:</span>
            <span className="font-semibold text-gray-800">{profileLabel}</span>
          </div>
        )}
        {groups.map((group) => (
          <div
            key={group.id}
            className="rounded-xl border border-gray-200/80 bg-gray-50/40 p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-gray-200/70 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-800">
                {group.titleEn}
              </span>
              <span
                dir="rtl"
                lang="ur"
                className="text-sm font-semibold text-[#7E153A] leading-relaxed"
              >
                {group.titleUr}
              </span>
            </div>
            <div
              className={
                columns === 1
                  ? 'grid grid-cols-1 gap-y-2'
                  : 'grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2'
              }
            >
              {group.entries.map((entry) => {
                const rawVal = renderValue(entry.value);
                const isNumeric =
                  typeof entry.value === 'number' ||
                  (typeof entry.value === 'string' &&
                    entry.value.trim() !== '' &&
                    !isNaN(Number(entry.value)));
                const formatted = isNumeric ? `${rawVal}"` : rawVal;
                return (
                  <div
                    key={entry.key}
                    className="flex items-start justify-between gap-4 border-b border-gray-200/50 pb-1.5 text-sm last:border-b-0"
                  >
                    <span className="max-w-[65%] text-gray-600">
                      <MeasurementLabel fromSnapshotKey fieldKey={entry.key} />
                    </span>
                    <span className="min-w-0 break-words text-right font-semibold text-gray-900">
                      {formatted}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const entries = flatten(snapshot).filter(
    ([, v]) =>
      v !== null &&
      v !== undefined &&
      v !== '' &&
      !(Array.isArray(v) && v.length === 0)
  );
  if (entries.length === 0) return <p className="text-sm text-gray-400">—</p>;
  return (
    <div
      className={
        columns === 1
          ? 'grid grid-cols-1 gap-y-2'
          : 'grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2'
      }
    >
      {entries.map(([k, v]) => (
        <div
          key={k}
          className="flex items-start justify-between gap-4 border-b border-gray-100/80 pb-1.5 text-sm last:border-b-0"
        >
          <span className="max-w-[65%] text-gray-600">{formatKey(k)}</span>
          <span className="min-w-0 break-words text-right font-medium text-gray-800">
            {renderValue(v)}
          </span>
        </div>
      ))}
    </div>
  );
}

function SnapshotCard({
  title,
  snapshot,
  isMeasurement = false,
  garmentHint,
  variant,
  hidePrice = false,
}: {
  title: string;
  snapshot: Record<string, unknown> | null;
  isMeasurement?: boolean;
  garmentHint?: string | null;
  variant?: 'style' | 'product' | 'address';
  hidePrice?: boolean;
}) {
  if (!snapshot || Object.keys(snapshot).length === 0) return null;

  const extractUrls = (val: unknown) =>
    Array.isArray(val)
      ? val.filter((u): u is string => typeof u === 'string' && u.length > 0)
      : [];

  const referenceImages = extractUrls(snapshot.referenceImages);
  const productImages = extractUrls(snapshot.images);
  const galleryImages =
    referenceImages.length > 0 ? referenceImages : productImages;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <SnapshotEntries
          snapshot={snapshot}
          isMeasurement={isMeasurement}
          garmentHint={garmentHint}
          variant={variant}
          hidePrice={hidePrice}
        />
        {galleryImages.length > 0 && (
          <div className="space-y-2 border-t border-gray-100 pt-3">
            <span className="text-xs font-semibold text-gray-500 block">
              {referenceImages.length > 0
                ? `Customer Design Reference Photos (${galleryImages.length})`
                : `Product Photos (${galleryImages.length})`}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {galleryImages.map((imgUrl, idx) => (
                <a
                  key={`${imgUrl}-${idx}`}
                  href={imgUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="aspect-[3/4] rounded-xl overflow-hidden border border-gray-200 hover:border-[#7E153A] bg-gray-50 block transition-colors"
                >
                  <img
                    src={imgUrl}
                    alt={`Snapshot photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </a>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Timeline({ order }: { order: OrderDetail }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#7E153A]" />
          Status timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        {order.statusHistory.length === 0 ? (
          <p className="text-sm text-gray-400">
            No status changes recorded yet.
          </p>
        ) : (
          <ol className="relative space-y-5 border-l border-gray-200 pl-6">
            {order.statusHistory.map((h) => (
              <li key={h.id} className="relative">
                <span
                  className="absolute -left-[27px] top-1 h-3 w-3 rounded-full ring-4 ring-white"
                  style={{ backgroundColor: statusColor(h.toStatus) }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={h.toStatus} />
                  {h.fromStatus && (
                    <span className="text-xs text-gray-400">
                      from {formatStatus(h.fromStatus)}
                    </span>
                  )}
                </div>
                {h.notes && (
                  <p className="mt-1 text-sm text-gray-600">{h.notes}</p>
                )}
                <p className="mt-0.5 text-xs text-gray-400">
                  {formatDateTime(h.createdAt)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

function OrderDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-16" />
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    </div>
  );
}

/* --------------------------------- modals -------------------------------- */

function AssignUnitModal({
  orderId,
  currentUnitId,
  suitIndex,
  suitTitle,
  onClose,
}: {
  orderId: string;
  currentUnitId: string;
  suitIndex?: number | null;
  suitTitle?: string;
  onClose: () => void;
}) {
  const { data: units, isLoading } = useUnits(true);
  const assignUnit = useAssignUnit(orderId);
  const [unitId, setUnitId] = useState(currentUnitId);

  const activeUnits = (units ?? []).filter((u) => u.isActive);

  const submit = () => {
    if (!unitId) return;
    assignUnit.mutate(
      { unitId, suitIndex: suitIndex ?? undefined },
      { onSuccess: onClose }
    );
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {suitIndex
              ? `Assign Suit #${suitIndex} to Tailoring Unit`
              : 'Assign Order to Tailoring Unit'}
          </DialogTitle>
          <DialogDescription>
            {suitIndex
              ? `Choose a workshop unit for Suit #${suitIndex}${suitTitle ? ` (${suitTitle})` : ''}. Other suits in this order can be assigned to different units.`
              : 'Choose a workshop unit below. The Unit Manager will receive this order in their dashboard and assign it to one of their tailors.'}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : activeUnits.length === 0 ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              No active tailoring units found. Create a unit first from{' '}
              <Link href="/admin/units" className="font-bold underline">
                Tailoring Units
              </Link>
              .
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {activeUnits.map((u) => {
                const selected = unitId === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setUnitId(u.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      selected
                        ? 'border-[#7E153A] bg-red-50/50 ring-2 ring-[#7E153A]/20'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-gray-900">
                          {u.name}
                        </p>
                        <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3 text-[#7E153A]" />
                          {u.location}, {u.city}
                        </p>
                      </div>
                      <Badge variant={selected ? 'default' : 'secondary'}>
                        {u.activeOrdersCount}/{u.maxDailyCapacity} load
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-600 mt-2 pt-2 border-t border-gray-100">
                      <span>
                        <strong>Manager:</strong>{' '}
                        {fullName(u.manager.firstName, u.manager.lastName)}
                      </span>
                      <span>
                        <strong>Tailors:</strong> {u.tailorCount}
                      </span>
                      <span>
                        <strong>Capacity:</strong> {u.maxDailyCapacity}/day
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={assignUnit.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={!unitId || assignUnit.isPending}
            className="bg-[#7E153A] hover:bg-[#630f2d] text-white"
          >
            {assignUnit.isPending ? 'Assigning…' : 'Assign to Unit'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AssignTailorModal({
  orderId,
  unitId,
  currentTailorId,
  suitIndex,
  displaySuitNumber,
  suitTitle,
  onClose,
}: {
  orderId: string;
  unitId?: string;
  currentTailorId: string;
  suitIndex?: number | null;
  displaySuitNumber?: number | null;
  suitTitle?: string;
  onClose: () => void;
}) {
  const { data: tailors, isLoading } = useTailors({
    isActive: true,
    unitId: unitId || undefined,
  });
  const assign = useAssignTailor(orderId);
  const [tailorId, setTailorId] = useState(currentTailorId);

  const submit = () => {
    if (!tailorId) return;
    assign.mutate(suitIndex ? { tailorId, suitIndex } : tailorId, {
      onSuccess: onClose,
    });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {suitIndex
              ? `Assign Tailor — Suit #${displaySuitNumber ?? suitIndex}`
              : 'Assign tailor'}
          </DialogTitle>
          <DialogDescription>
            {suitIndex
              ? `Assign a tailor for Suit #${displaySuitNumber ?? suitIndex}${suitTitle ? ` (${suitTitle})` : ''}. Assigning moves the order into stitching.`
              : 'Assigning moves the order into stitching and notifies the tailor.'}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Label htmlFor="tailor">Tailor</Label>
          <Select
            id="tailor"
            className="mt-1.5"
            value={tailorId}
            disabled={isLoading}
            onChange={(e) => setTailorId(e.target.value)}
          >
            <option value="">
              {isLoading ? 'Loading tailors…' : 'Select a tailor'}
            </option>
            {tailors?.map((t) => {
              const p = t.tailorProfile;
              const load = p
                ? ` — ${p.currentActiveOrders}/${p.maxDailyCapacity} active`
                : '';
              const avail = p && !p.isAvailable ? ' (unavailable)' : '';
              return (
                <option key={t.id} value={t.id}>
                  {fullName(t.firstName, t.lastName)}
                  {load}
                  {avail}
                </option>
              );
            })}
          </Select>
          {!isLoading && (tailors?.length ?? 0) === 0 && (
            <p className="mt-2 text-sm text-gray-400">
              No active tailors. Create one from the Tailors panel first.
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={assign.isPending}
          >
            Cancel
          </Button>
          <Button onClick={submit} disabled={!tailorId || assign.isPending}>
            {assign.isPending ? 'Assigning…' : 'Assign tailor'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PriorityModal({
  orderId,
  current,
  onClose,
}: {
  orderId: string;
  current: number;
  onClose: () => void;
}) {
  const setPriority = useSetPriority(orderId);
  const [level, setLevel] = useState(String(current));

  const submit = () =>
    setPriority.mutate(Number(level), { onSuccess: onClose });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Set priority</DialogTitle>
          <DialogDescription>
            Higher priority orders surface first for tailors.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Label htmlFor="priority">Priority level</Label>
          <Select
            id="priority"
            className="mt-1.5"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            {PRIORITY_OPTIONS.map((o) => (
              <option key={o.value} value={String(o.value)}>
                {o.label} ({o.value})
              </option>
            ))}
          </Select>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={setPriority.isPending}
          >
            Cancel
          </Button>
          <Button onClick={submit} disabled={setPriority.isPending}>
            {setPriority.isPending ? 'Saving…' : 'Save priority'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NoteModal({
  orderId,
  onClose,
}: {
  orderId: string;
  onClose: () => void;
}) {
  const addNote = useAddNote(orderId);
  const [note, setNote] = useState('');

  const submit = () => {
    if (!note.trim()) return;
    addNote.mutate(note.trim(), { onSuccess: onClose });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add note</DialogTitle>
          <DialogDescription>
            Notes are appended to the order&apos;s admin log.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Label htmlFor="note">Note</Label>
          <Textarea
            id="note"
            className="mt-1.5"
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Write an internal note about this order…"
          />
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={addNote.isPending}
          >
            Cancel
          </Button>
          <Button onClick={submit} disabled={!note.trim() || addNote.isPending}>
            {addNote.isPending ? 'Adding…' : 'Add note'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StatusModal({
  orderId,
  current,
  hasTailor,
  isSuperAdmin,
  canDispatch,
  onClose,
}: {
  orderId: string;
  current: string;
  hasTailor: boolean;
  isSuperAdmin?: boolean;
  canDispatch?: boolean;
  onClose: () => void;
}) {
  const override = useOverrideStatus(orderId);
  const allowedStatuses = ORDER_STATUSES;
  const initialStatus =
    current === 'in_stitching' && !hasTailor
      ? isSuperAdmin
        ? 'payment_confirmed'
        : current
      : (allowedStatuses as readonly string[]).includes(current)
        ? current
        : allowedStatuses[0];
  const [status, setStatus] = useState<string>(initialStatus);
  const selectedCheck = validateWorkflowStatusTransition(
    current,
    status as WorkflowOrderStatus,
    hasTailor
  );
  const isBlockedForRole =
    (!isSuperAdmin && status === 'payment_confirmed') ||
    (!canDispatch && status === 'dispatched');

  const submit = () => {
    if (!selectedCheck.allowed || isBlockedForRole) return;
    if (status === current) return onClose();
    override.mutate(status, { onSuccess: onClose });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update order status</DialogTitle>
          <DialogDescription>
            Choose one of the 4 workflow statuses: Payment Verification, Payment
            Verified, In Stitching, or Dispatched.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Label htmlFor="status">New status</Label>
          <Select
            id="status"
            className="mt-1.5"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {allowedStatuses.map((s) => {
              const check = validateWorkflowStatusTransition(
                current,
                s as WorkflowOrderStatus,
                hasTailor
              );
              const superAdminOnlyBlocked =
                !isSuperAdmin && s === 'payment_confirmed';
              const dispatchBlocked = !canDispatch && s === 'dispatched';
              const disabled =
                !check.allowed || superAdminOnlyBlocked || dispatchBlocked;
              return (
                <option key={s} value={s} disabled={disabled}>
                  {formatStatus(s)}
                  {superAdminOnlyBlocked
                    ? ' (Super Admin only)'
                    : dispatchBlocked
                      ? ' (HQ / Stock units only)'
                      : !check.allowed && check.shortReason
                        ? ` (${check.shortReason})`
                        : ''}
                </option>
              );
            })}
          </Select>
          <p className="mt-2 text-xs text-gray-500">
            Statuses progress in sequence. Assign a tailor to move to In
            Stitching and unlock Dispatched.
          </p>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={override.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={
              override.isPending || !selectedCheck.allowed || isBlockedForRole
            }
          >
            {override.isPending ? 'Updating…' : 'Update status'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CancelModal({
  orderId,
  orderNumber,
  onClose,
}: {
  orderId: string;
  orderNumber: string;
  onClose: () => void;
}) {
  const cancel = useCancelOrder(orderId);
  const [reason, setReason] = useState('');

  const submit = () => cancel.mutate(reason.trim(), { onSuccess: onClose });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel order {orderNumber}?</DialogTitle>
          <DialogDescription>
            This marks the order as cancelled. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Label htmlFor="reason">Reason (optional)</Label>
          <Textarea
            id="reason"
            className="mt-1.5"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why is this order being cancelled?"
          />
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={cancel.isPending}
          >
            Keep order
          </Button>
          <Button
            variant="destructive"
            onClick={submit}
            disabled={cancel.isPending}
          >
            {cancel.isPending ? 'Cancelling…' : 'Cancel order'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
