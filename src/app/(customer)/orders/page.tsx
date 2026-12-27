'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  Truck,
  Scissors,
  Sparkles,
  Eye,
  Plus,
  Loader2,
  AlertCircle,
  Package,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { getOrderSuitCount } from '@/lib/utils/order-display';
import {
  formatWorkflowOrderStatus,
  hasOrderPaymentProof,
  normalizeToWorkflowStatus,
} from '@/lib/constants/order-statuses';

export default function MyOrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<
    | 'all'
    | 'pending_payment'
    | 'payment_confirmed'
    | 'in_stitching'
    | 'dispatched'
  >('all');

  useEffect(() => {
    async function fetchOrders() {
      if (authLoading) return;
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const res = await fetch('/api/orders?limit=50');
        if (res.ok) {
          const json = await res.json();
          const list = Array.isArray(json.data?.orders)
            ? json.data.orders
            : Array.isArray(json.data)
              ? json.data
              : Array.isArray(json.orders)
                ? json.orders
                : [];
          setOrders(list);
        }
      } catch (err) {
        console.error('Failed to fetch customer orders:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchOrders();
  }, [user, authLoading]);

  const getStatusInfo = (status: string, order?: any) => {
    if (status === 'cancelled' || status === 'refunded') {
      return {
        label: formatWorkflowOrderStatus(status),
        color: 'bg-gray-100 text-gray-600 border-gray-200',
      };
    }
    const normalized = normalizeToWorkflowStatus(status);
    switch (normalized) {
      case 'pending_payment': {
        const hasProof = hasOrderPaymentProof(order);
        return {
          label: hasProof ? 'Payment Verification' : 'Payment Pending',
          color: hasProof
            ? 'bg-amber-50 text-amber-700 border-amber-200'
            : 'bg-orange-50 text-orange-700 border-orange-200',
        };
      }
      case 'payment_confirmed':
        return {
          label: 'Payment Verified',
          color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        };
      case 'in_stitching':
        return {
          label: 'In Stitching',
          color: 'bg-red-50 text-[#7E153A] border-red-200',
        };
      case 'dispatched':
        return {
          label: 'Dispatched',
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        };
    }
  };

  const safeOrders = Array.isArray(orders) ? orders : [];

  const matchStage = (orderStatus: string, stage: string) =>
    orderStatus !== 'cancelled' &&
    orderStatus !== 'refunded' &&
    normalizeToWorkflowStatus(orderStatus) === stage;

  const counts = {
    all: safeOrders.length,
    pending_payment: safeOrders.filter((o) =>
      matchStage(o.status, 'pending_payment')
    ).length,
    payment_confirmed: safeOrders.filter((o) =>
      matchStage(o.status, 'payment_confirmed')
    ).length,
    in_stitching: safeOrders.filter((o) => matchStage(o.status, 'in_stitching'))
      .length,
    dispatched: safeOrders.filter((o) => matchStage(o.status, 'dispatched'))
      .length,
  };

  const filteredOrders = safeOrders.filter((o) => {
    if (filterStatus === 'all') return true;
    return matchStage(o.status, filterStatus);
  });

  return (
    <div className="max-w-6xl mx-auto space-y-3.5 sm:space-y-6 py-1 sm:py-2 min-w-0 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-xs min-w-0 w-full">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
            My Tailoring Orders
          </h1>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            Track active stitching progress, order milestones, and past
            completed suits
          </p>
        </div>

        <Link href="/new-order" className="w-full sm:w-auto shrink-0">
          <Button className="w-full sm:w-auto bg-[#7E153A] hover:bg-[#630f2d] text-white text-xs font-bold px-5 h-10 sm:h-11 shadow-md shadow-[#7E153A]/20 cursor-pointer">
            <Plus size={16} className="mr-1.5" /> Place New Order
          </Button>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0 w-full">
        <div className="min-w-0 w-full sm:w-auto overflow-x-auto scrollbar-none pb-1">
          <div className="inline-flex bg-gray-100 p-1 rounded-xl gap-1 shrink-0">
            {[
              { key: 'all', label: 'All Orders', count: counts.all },
              {
                key: 'pending_payment',
                label: 'Payment Verification',
                count: counts.pending_payment,
              },
              {
                key: 'payment_confirmed',
                label: 'Payment Verified',
                count: counts.payment_confirmed,
              },
              {
                key: 'in_stitching',
                label: 'In Stitching',
                count: counts.in_stitching,
              },
              {
                key: 'dispatched',
                label: 'Dispatched',
                count: counts.dispatched,
              },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilterStatus(tab.key as any)}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  filterStatus === tab.key
                    ? 'bg-white text-[#7E153A] shadow-xs'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    filterStatus === tab.key
                      ? 'bg-red-50 text-[#7E153A]'
                      : 'bg-gray-200/70 text-gray-500'
                  }`}
                >
                  {loading || authLoading ? '...' : tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        <span className="text-[11px] sm:text-xs text-gray-400 font-semibold px-1 shrink-0">
          Showing {loading || authLoading ? '...' : filteredOrders.length}{' '}
          {filteredOrders.length === 1 ? 'order' : 'orders'}
        </span>
      </div>

      {loading || authLoading ? (
        <div className="space-y-4 min-w-0 w-full animate-in fade-in duration-200">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-gray-100 p-3.5 sm:p-5 shadow-xs animate-pulse min-w-0 w-full space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-4 w-28 bg-gray-200 rounded" />
                  <div className="h-3 w-20 bg-gray-100 rounded" />
                </div>
                <div className="h-5 w-24 bg-gray-100 rounded-full" />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                  <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-xl bg-gray-100 shrink-0" />
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="h-4 w-48 bg-gray-200 rounded" />
                    <div className="h-3 w-28 bg-gray-100 rounded" />
                    <div className="h-3 w-36 bg-gray-100 rounded" />
                  </div>
                </div>
                <div className="flex sm:flex-col items-end justify-between sm:justify-start gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-50 shrink-0">
                  <div className="h-5 w-20 bg-gray-200 rounded" />
                  <div className="h-8 w-28 bg-gray-100 rounded-xl" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 sm:p-12 flex flex-col items-center justify-center text-center shadow-xs min-w-0 w-full">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-red-50 text-[#7E153A] flex items-center justify-center mb-3 sm:mb-4">
            <Package size={28} className="sm:w-8 sm:h-8" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-gray-900 mb-1">
            {filterStatus === 'all'
              ? 'No orders placed yet'
              : `No ${filterStatus} orders found`}
          </h3>
          <p className="text-xs text-gray-500 max-w-sm mb-5 leading-relaxed">
            Paste any unstitched suit product link from your favourite brand and
            get it custom-tailored with doorstep delivery.
          </p>
          <Link href="/new-order" className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto bg-[#7E153A] hover:bg-[#630f2d] text-white text-xs font-bold px-6 h-10 shadow-xs cursor-pointer">
              <Plus size={16} className="mr-1.5" /> Place Your First Order
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3 sm:space-y-4 min-w-0 w-full">
          {filteredOrders.map((order) => {
            const statusInfo = getStatusInfo(order.status, order);
            const placedDate = order.createdAt
              ? new Date(order.createdAt).toLocaleDateString('en-PK', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Recently';

            const productTitle =
              order.productSnapshot?.name ||
              order.product?.name ||
              `${order.garmentType?.replace(/_/g, ' ') || 'Custom'} Tailored Suit`;

            const brand =
              order.productSnapshot?.brand ||
              order.product?.brand ||
              'Designer Suit';

            const imageUrl =
              order.productSnapshot?.images?.[0] ||
              order.product?.images?.[0] ||
              order.styleSnapshot?.referenceImages?.[0] ||
              '/login_bg.jpg';

            const suitCount = getOrderSuitCount(order);

            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-gray-100 p-3.5 sm:p-5 shadow-xs hover:shadow-md transition-shadow min-w-0 w-full"
              >
                {/* Order Top Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3 mb-3 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs min-w-0">
                    <span className="font-extrabold text-gray-900 font-mono text-[11px] sm:text-xs">
                      {order.orderNumber ||
                        order.id?.substring(0, 12)?.toUpperCase()}
                    </span>
                    {suitCount > 1 && (
                      <span className="inline-flex items-center rounded-full bg-[#FDF2F4] border border-[#7E153A]/25 px-2 py-0.5 text-[10px] font-extrabold text-[#7E153A]">
                        {suitCount} Suits
                      </span>
                    )}
                    <span className="text-gray-300">·</span>
                    <span className="text-gray-500 text-[10px] sm:text-xs">
                      Placed on {placedDate}
                    </span>
                  </div>

                  <span
                    className={`w-fit px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold border shrink-0 ${statusInfo.color}`}
                  >
                    {statusInfo.label}
                  </span>
                </div>

                {/* Main Card Content */}
                <div className="flex gap-3 sm:gap-4 min-w-0">
                  <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100 relative">
                    <img
                      src={imageUrl}
                      alt={productTitle}
                      className="object-cover w-full h-full"
                      onError={(e: any) => {
                        e.currentTarget.src =
                          'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=300&auto=format&fit=crop&q=60';
                      }}
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#7E153A] block truncate">
                        {brand}
                      </span>
                      <h3 className="font-bold text-gray-900 text-xs sm:text-sm truncate">
                        {productTitle}
                      </h3>
                      <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5 capitalize truncate">
                        {order.garmentType?.replace(/_/g, ' ') ||
                          'Custom Stitching'}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t sm:border-t-0 border-gray-50 mt-2 sm:mt-0 min-w-0">
                      <span className="text-xs sm:text-base font-extrabold text-[#7E153A] font-mono shrink-0">
                        PKR {Number(order.totalAmount || 0).toLocaleString()}
                      </span>

                      <Link
                        href={`/orders/${order.id}`}
                        className="w-full sm:w-auto shrink-0"
                      >
                        <Button
                          variant="outline"
                          className="w-full sm:w-auto h-8 sm:h-9 text-xs font-semibold border-red-100 text-[#7E153A] hover:bg-red-50 cursor-pointer"
                        >
                          <Eye size={14} className="mr-1.5" /> View & Track
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
