'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Truck,
  Package,
  CheckCircle2,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/admin/status-badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useOrders } from '@/hooks/admin/use-orders';
import { adminKeys } from '@/hooks/admin/keys';
import { useToast } from '@/hooks/use-toast';
import { fullName, formatCurrency } from '@/lib/admin/format';

export default function AdminDeliveryPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  const ready = useOrders({ status: 'stitching_complete', page: 1, limit: 30 });
  const dispatched = useOrders({ status: 'dispatched', page: 1, limit: 30 });

  const handleDispatch = async (orderId: string, orderNumber: string) => {
    setDispatchingId(orderId);
    try {
      const res = await fetch(`/api/delivery/dispatch/${orderId}`, {
        method: 'POST',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error?.message || 'Could not dispatch order');
      }
      toast({
        title: 'Dispatched to Courier',
        description: `Order ${orderNumber} booked for courier delivery.`,
        variant: 'success',
      });
      qc.invalidateQueries({ queryKey: adminKeys.ordersAll });
    } catch (err: any) {
      toast({
        title: 'Dispatch Failed',
        description: err?.message || 'Courier dispatch failed.',
        variant: 'destructive',
      });
    } finally {
      setDispatchingId(null);
    }
  };

  const readyOrders = ready.data?.orders ?? [];
  const dispatchedOrders = dispatched.data?.orders ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Courier Delivery Sync
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Dispatch stitched orders to courier logistics (TCS) and monitor active
          consignments.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[#7E153A]" />
              Ready for Courier Dispatch ({readyOrders.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {ready.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : readyOrders.length === 0 ? (
              <p className="text-sm text-gray-500 py-4 text-center">
                No stitched orders awaiting courier dispatch.
              </p>
            ) : (
              readyOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="font-mono text-xs font-bold text-[#7E153A] hover:underline"
                      >
                        {o.orderNumber}
                      </Link>
                      <StatusBadge status={o.status} />
                    </div>
                    <p className="text-xs text-gray-700 font-medium truncate">
                      {fullName(o.customer.firstName, o.customer.lastName)} ·{' '}
                      {formatCurrency(o.totalAmount)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleDispatch(o.id, o.orderNumber)}
                    disabled={dispatchingId === o.id}
                    className="bg-[#7E153A] hover:bg-[#630f2d] text-white shrink-0"
                  >
                    {dispatchingId === o.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    ) : (
                      <Truck className="h-3.5 w-3.5 mr-1.5" />
                    )}
                    Dispatch
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Recently Dispatched ({dispatchedOrders.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {dispatched.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : dispatchedOrders.length === 0 ? (
              <p className="text-sm text-gray-500 py-4 text-center">
                No orders currently in dispatched status.
              </p>
            ) : (
              dispatchedOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-gray-900">
                        {o.orderNumber}
                      </span>
                      <StatusBadge status={o.status} />
                    </div>
                    <p className="text-xs text-gray-600 truncate">
                      {fullName(o.customer.firstName, o.customer.lastName)}
                    </p>
                  </div>
                  <Link
                    href={`/admin/orders/${o.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#7E153A] hover:underline shrink-0"
                  >
                    Details <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
