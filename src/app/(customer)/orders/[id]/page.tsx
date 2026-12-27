'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Truck,
  Scissors,
  Sparkles,
  ShieldCheck,
  MapPin,
  Phone,
  FileText,
  MessageCircle,
  User,
  Copy,
  ExternalLink,
  Loader2,
  AlertCircle,
  XCircle,
  CreditCard,
  Landmark,
  Upload,
  Star,
  X,
} from 'lucide-react';
import { BANK_TRANSFER_DETAILS } from '@/lib/constants/contact';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useOrderRealtime } from '@/hooks/useOrderRealtime';
import { useAuth } from '@/hooks/useAuth';
import { confirmDialog } from '@/components/ui/confirm-dialog';
import {
  formatGarmentDisplay,
  formatStitchingTierDisplay,
  formatStyleSnapshotEntries,
  getOrderFabricFee,
  getOrderSuits,
} from '@/lib/utils/order-display';
import {
  formatWorkflowOrderStatus,
  getWorkflowStepIndex,
  hasOrderPaymentProof,
} from '@/lib/constants/order-statuses';
import {
  groupMeasurementSnapshot,
  splitMeasurementSnapshotKey,
} from '@/lib/constants/measurement-labels';

// ─── Status Steps Configuration (4 Clean Stages) ─────────────────────────────

const STATUS_STEPS = [
  {
    id: 'pending_payment',
    label: 'Payment Verification',
    desc: 'Payment slip submitted & under review',
    icon: Clock,
  },
  {
    id: 'payment_confirmed',
    label: 'Payment Verified',
    desc: 'Payment confirmed by our team',
    icon: ShieldCheck,
  },
  {
    id: 'in_stitching',
    label: 'In Stitching',
    desc: 'Tailor assigned & stitching underway',
    icon: Scissors,
  },
  {
    id: 'dispatched',
    label: 'Dispatched',
    desc: 'Order completed & dispatched to you',
    icon: Truck,
  },
];

export default function OrderTrackingPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();

  const orderId = (params?.id as string) || '';

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const ONLINE_PAYMENT_ENABLED =
    process.env.NEXT_PUBLIC_ENABLE_ONLINE_PAYMENT === 'true';
  const [payingSafepay, setPayingSafepay] = useState(false);
  const [selectedPayTab, setSelectedPayTab] = useState<
    'online' | 'bank_transfer'
  >(ONLINE_PAYMENT_ENABLED ? 'online' : 'bank_transfer');
  const [bankProofFile, setBankProofFile] = useState<File | null>(null);
  const [bankProofPreview, setBankProofPreview] = useState<string | null>(null);
  const [submittingBankProof, setSubmittingBankProof] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Tick every minute so the 5-hour cancellation window disables automatically
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const [snapshotUnit, setSnapshotUnit] = useState<'inches' | 'cm'>('inches');

  // Feedback Modal State
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [overallRating, setOverallRating] = useState(5);
  const [fitRating, setFitRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Connect to Supabase Realtime for live updates
  const { orderStatus: realtimeStatus } = useOrderRealtime(orderId);

  useEffect(() => {
    async function fetchOrderDetail() {
      if (!orderId) return;
      try {
        const res = await fetch(`/api/orders/${orderId}`);
        if (res.ok) {
          const json = await res.json();
          setOrder(json.data || json);
        } else {
          toast({
            title: 'Order Not Found',
            description: 'Could not find the requested order in the database.',
            variant: 'destructive',
          });
        }
      } catch (err) {
        console.error('Failed to load order:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchOrderDetail();
  }, [orderId, toast]);

  // Handle Safepay return redirect (?safepay=success&tracker=...&sig=... or ?safepay=cancelled)
  useEffect(() => {
    const spStatus = searchParams.get('safepay');
    if (!spStatus || !orderId) return;

    if (spStatus === 'cancelled') {
      toast({
        title: 'Online Checkout Cancelled',
        description:
          'Your order is saved. Click "Pay Now Online" anytime to complete payment.',
      });
      router.replace(`/orders/${orderId}`);
      return;
    }

    if (spStatus === 'success') {
      const tracker =
        searchParams.get('tracker') || searchParams.get('beacon') || '';
      const sig = searchParams.get('sig') || '';
      const reference = searchParams.get('reference') || undefined;

      fetch('/api/payments/safepay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, tracker, sig, reference }),
      })
        .then(async (res) => {
          if (res.ok) {
            setOrder((prev: any) =>
              prev ? { ...prev, status: 'payment_confirmed' } : prev
            );
            toast({
              title: 'Payment Verified!',
              description:
                'Your payment has been confirmed and your order is ready for tailoring.',
            });
          }
        })
        .catch(() => {})
        .finally(() => {
          router.replace(`/orders/${orderId}`);
        });
    }
  }, [orderId, searchParams, router, toast]);

  const handlePayWithSafepay = async () => {
    if (!orderId || payingSafepay) return;
    setPayingSafepay(true);
    try {
      const res = await fetch('/api/payments/safepay/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      const json = await res.json().catch(() => ({}));
      const checkoutUrl = json?.data?.checkoutUrl;
      if (res.ok && checkoutUrl) {
        window.location.assign(checkoutUrl);
        return;
      }
      toast({
        title: 'Could Not Start Online Checkout',
        description: json?.error?.message || 'Please try again shortly.',
        variant: 'destructive',
      });
    } catch {
      toast({
        title: 'Network Error',
        description: 'Could not reach online checkout. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setPayingSafepay(false);
    }
  };

  const handleSubmitBankTransfer = async () => {
    if (!orderId || !bankProofFile || submittingBankProof) return;
    setSubmittingBankProof(true);
    try {
      const formData = new FormData();
      formData.append('file', bankProofFile);
      const uploadRes = await fetch('/api/upload/payment-proof', {
        method: 'POST',
        body: formData,
      });
      const uploadJson = await uploadRes.json().catch(() => ({}));
      const proofUrl = uploadJson?.data?.url || uploadJson?.url;
      if (!uploadRes.ok || !proofUrl) {
        toast({
          title: 'Receipt Upload Failed',
          description:
            uploadJson?.error?.message ||
            'Could not upload receipt image. Please try again.',
          variant: 'destructive',
        });
        return;
      }

      const saveRes = await fetch(`/api/orders/${orderId}/bank-transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentProofUrl: proofUrl }),
      });
      const saveJson = await saveRes.json().catch(() => ({}));
      if (!saveRes.ok) {
        toast({
          title: 'Submission Failed',
          description:
            saveJson?.error?.message || 'Could not save bank transfer receipt.',
          variant: 'destructive',
        });
        return;
      }

      setOrder((prev: any) =>
        prev
          ? {
              ...prev,
              metadata: {
                ...(prev.metadata || {}),
                paymentMethod: 'bank_transfer',
                paymentProofUrl: proofUrl,
              },
            }
          : prev
      );
      setBankProofFile(null);
      setBankProofPreview(null);
      toast({
        title: 'Receipt Submitted!',
        description:
          'Your bank transfer receipt has been received for verification.',
      });
    } catch {
      toast({
        title: 'Network Error',
        description: 'Could not submit bank transfer receipt. Please retry.',
        variant: 'destructive',
      });
    } finally {
      setSubmittingBankProof(false);
    }
  };

  const activeStatus = realtimeStatus || order?.status || 'pending_payment';
  const CANCEL_WINDOW_MS = 5 * 60 * 60 * 1000;
  const isCancelWindowExpired = order?.createdAt
    ? nowMs - new Date(order.createdAt).getTime() >= CANCEL_WINDOW_MS
    : false;
  const hasUploadedBankReceipt = hasOrderPaymentProof(order);
  const displayStatusSteps = STATUS_STEPS.map((s) =>
    s.id === 'pending_payment' &&
    activeStatus === 'pending_payment' &&
    !hasUploadedBankReceipt
      ? {
          ...s,
          label: 'Payment Pending',
          desc: 'Complete online payment or upload receipt',
        }
      : s
  );

  const currentStepIdx = getWorkflowStepIndex(activeStatus);

  const handleCancelOrder = async () => {
    const ok = await confirmDialog({
      title: 'Cancel this order?',
      message: 'This action cannot be undone once your order is cancelled.',
      confirmText: 'Cancel Order',
      cancelText: 'Keep Order',
      variant: 'destructive',
      icon: 'alert',
    });
    if (!ok) return;

    try {
      setCancelling(true);
      const res = await fetch(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Customer cancelled from portal' }),
      });

      if (res.ok) {
        toast({
          title: 'Order Cancelled',
          description: 'Your order has been cancelled successfully.',
        });
        setOrder((prev: any) => ({ ...prev, status: 'cancelled' }));
      } else {
        const err = await res.json();
        toast({
          title: 'Cancellation Failed',
          description: err.error?.message || 'Could not cancel the order.',
          variant: 'destructive',
        });
      }
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to reach server.',
        variant: 'destructive',
      });
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmittingFeedback(true);
      const res = await fetch(`/api/orders/${orderId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          overallRating,
          fitRating,
          qualityRating: overallRating,
          deliveryRating: 5,
          comment: feedbackComment,
        }),
      });

      if (res.ok) {
        toast({
          title: 'Review Submitted!',
          description: 'Thank you for rating your custom tailored suit.',
        });
        setIsFeedbackModalOpen(false);
      } else {
        const err = await res.json();
        toast({
          title: 'Submission Failed',
          description: err.error?.message || 'Could not submit feedback.',
          variant: 'destructive',
        });
      }
    } catch (err) {
      toast({
        title: 'Network Error',
        description: 'Failed to submit feedback.',
        variant: 'destructive',
      });
    } finally {
      setSubmittingFeedback(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="max-w-5xl mx-auto flex flex-col items-center justify-center min-h-[400px] text-gray-500">
        <Loader2 size={36} className="animate-spin text-[#7E153A] mb-3" />
        <p className="text-sm font-medium">
          Loading real-time order progression...
        </p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-5xl mx-auto bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
        <AlertCircle size={40} className="text-gray-300 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-gray-900 mb-1">
          Order Not Found
        </h2>
        <p className="text-xs text-gray-500 mb-6">
          The order #{orderId} could not be located in our records.
        </p>
        <Link href="/orders">
          <Button className="bg-[#7E153A] text-white text-xs font-bold px-6">
            <ArrowLeft size={16} className="mr-2" /> Back to My Orders
          </Button>
        </Link>
      </div>
    );
  }

  const productSnapshot = order.productSnapshot || {};
  const measurementSnapshot = order.measurementSnapshot || {};
  const styleSnapshot = order.styleSnapshot || {};
  const addressSnapshot = order.deliveryAddressSnapshot || {};

  const placedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-PK', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Recently';

  const isAlterationOrder = styleSnapshot.serviceType === 'alteration';
  const isSherwaniOrder =
    !isAlterationOrder &&
    (styleSnapshot.garmentSubtype === 'sherwani' ||
      styleSnapshot.waistcoatStyle === 'sherwani');
  const isPantCoat2Piece =
    !isAlterationOrder &&
    styleSnapshot.garmentSubtype === 'pant_coat' &&
    (!styleSnapshot.pantCoatPieces ||
      styleSnapshot.pantCoatPieces === '2_piece');
  const tierFallbackDays = isAlterationOrder
    ? styleSnapshot.stitchingTier === 'basic'
      ? '6 - 7 Days'
      : styleSnapshot.stitchingTier === 'luxury'
        ? '3 - 4 Days'
        : '5 - 6 Days'
    : isPantCoat2Piece
      ? styleSnapshot.stitchingTier === 'basic'
        ? '9 - 10 Days'
        : styleSnapshot.stitchingTier === 'luxury'
          ? '4 - 6 Days'
          : '7 - 8 Days'
      : styleSnapshot.stitchingTier === 'basic'
        ? isSherwaniOrder
          ? '9 - 10 Days'
          : '7 - 10 Days'
        : styleSnapshot.stitchingTier === 'luxury'
          ? '5 Days'
          : isSherwaniOrder
            ? '7 - 8 Days'
            : '6 - 8 Days';

  const estDeliveryDate = order.estimatedDeliveryDate
    ? new Date(order.estimatedDeliveryDate).toLocaleDateString('en-PK', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : tierFallbackDays;

  return (
    <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6 py-1 sm:py-2 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Link
              href="/orders"
              className="text-gray-400 hover:text-gray-900 transition-colors mr-1 p-1 -ml-1"
              aria-label="Back to orders"
            >
              <ArrowLeft size={18} />
            </Link>
            <h1 className="text-base sm:text-xl font-extrabold text-gray-900 font-mono tracking-tight">
              {order.orderNumber || order.id.substring(0, 12).toUpperCase()}
            </h1>
            <span
              className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                activeStatus === 'pending_payment' && !hasUploadedBankReceipt
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-red-50 text-[#7E153A]'
              }`}
            >
              {formatWorkflowOrderStatus(activeStatus, order)}
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-gray-500 pl-0 sm:pl-7">
            Placed on {placedDate} · Est. Delivery:{' '}
            <span className="font-semibold text-gray-800">
              {estDeliveryDate}
            </span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
          {activeStatus === 'pending_payment' && (
            <Button
              onClick={handleCancelOrder}
              disabled={cancelling || isCancelWindowExpired}
              title={
                isCancelWindowExpired
                  ? 'Orders can only be cancelled within 5 hours of placement.'
                  : undefined
              }
              variant="outline"
              className="w-full sm:w-auto h-9 sm:h-10 text-xs font-semibold text-red-600 border-red-200 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {cancelling ? (
                <Loader2 size={14} className="animate-spin mr-1" />
              ) : (
                <XCircle size={14} className="mr-1" />
              )}
              {isCancelWindowExpired ? 'Cancel Window Closed' : 'Cancel Order'}
            </Button>
          )}

          {(activeStatus === 'dispatched' || activeStatus === 'delivered') && (
            <Button
              onClick={() => setIsFeedbackModalOpen(true)}
              className="w-full sm:w-auto h-9 sm:h-10 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
            >
              <Star size={14} className="mr-1.5 fill-current" /> Rate Fit
            </Button>
          )}

          <a
            href={`https://wa.me/923210225522?text=Hi%2C%20I%20have%20an%20inquiry%20regarding%20my%20Sui%20Dhagaa%20Order%20${order.orderNumber || order.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto"
          >
            <Button className="w-full sm:w-auto bg-[#7E153A] hover:bg-[#630f2d] text-white text-xs font-bold h-9 sm:h-10 px-3.5 sm:px-4 shadow-sm shadow-[#7E153A]/20 cursor-pointer">
              <MessageCircle size={15} className="mr-1.5" /> WhatsApp Support
            </Button>
          </a>
        </div>
      </div>

      {/* Payment Action Panel for Pending Payment Orders */}
      {activeStatus === 'pending_payment' &&
        (ONLINE_PAYMENT_ENABLED || !hasUploadedBankReceipt) && (
          <div className="bg-white rounded-2xl border border-[#7E153A]/20 p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-gray-900">
                  Complete Your Payment
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {ONLINE_PAYMENT_ENABLED
                    ? hasUploadedBankReceipt
                      ? 'Your bank transfer receipt is under verification, or you can pay online for instant confirmation.'
                      : 'Choose Online Payment or Direct Bank Transfer to confirm your order.'
                    : 'Transfer the order total to our Meezan Bank account and upload your receipt screenshot.'}
                </p>
              </div>
              <span className="text-sm font-extrabold font-mono text-[#7E153A]">
                PKR {Number(order.totalAmount || 0).toLocaleString()}
              </span>
            </div>

            {ONLINE_PAYMENT_ENABLED && (
              <div className="grid grid-cols-2 gap-2.5 max-w-md">
                <button
                  type="button"
                  onClick={() => setSelectedPayTab('online')}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                    selectedPayTab === 'online'
                      ? 'border-[#7E153A] bg-[#FFF8FA] ring-2 ring-[#7E153A]/15 shadow-xs'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      selectedPayTab === 'online'
                        ? 'bg-[#7E153A] text-white'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    <CreditCard size={14} />
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-extrabold leading-tight ${
                        selectedPayTab === 'online'
                          ? 'text-[#7E153A]'
                          : 'text-gray-900'
                      }`}
                    >
                      Online Payment
                    </p>
                    <p className="text-[10px] text-gray-500 leading-tight">
                      Card / Instant
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedPayTab('bank_transfer')}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                    selectedPayTab === 'bank_transfer'
                      ? 'border-[#7E153A] bg-[#FFF8FA] ring-2 ring-[#7E153A]/15 shadow-xs'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      selectedPayTab === 'bank_transfer'
                        ? 'bg-[#7E153A] text-white'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    <Landmark size={14} />
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-extrabold leading-tight ${
                        selectedPayTab === 'bank_transfer'
                          ? 'text-[#7E153A]'
                          : 'text-gray-900'
                      }`}
                    >
                      Bank Transfer
                    </p>
                    <p className="text-[10px] text-gray-500 leading-tight">
                      Meezan Bank
                    </p>
                  </div>
                </button>
              </div>
            )}

            {ONLINE_PAYMENT_ENABLED && selectedPayTab === 'online' ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5">
                <p className="text-xs text-gray-700 leading-relaxed">
                  Pay online with your Debit/Credit Card. Your order moves to{' '}
                  <strong className="text-gray-900">Payment Verified</strong>{' '}
                  automatically.
                </p>
                <Button
                  onClick={handlePayWithSafepay}
                  disabled={payingSafepay}
                  className="w-full sm:w-auto h-10 px-5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer shrink-0"
                >
                  {payingSafepay ? (
                    <Loader2 size={14} className="animate-spin mr-1.5" />
                  ) : (
                    <CreditCard size={14} className="mr-1.5" />
                  )}
                  Pay PKR {Number(order.totalAmount || 0).toLocaleString()}{' '}
                  Online
                </Button>
              </div>
            ) : (
              <div className="rounded-xl border border-red-100 bg-red-50/30 p-3.5 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="flex justify-between sm:flex-col gap-0.5">
                    <span className="text-gray-500">Bank Name</span>
                    <span className="font-bold text-[#7E153A]">
                      {BANK_TRANSFER_DETAILS.bankName}
                    </span>
                  </div>
                  <div className="flex justify-between sm:flex-col gap-0.5">
                    <span className="text-gray-500">Account Title</span>
                    <span className="font-bold text-gray-900">
                      {BANK_TRANSFER_DETAILS.accountTitle}
                    </span>
                  </div>
                  <div className="flex items-center justify-between sm:justify-start gap-2">
                    <div>
                      <span className="text-gray-500 block">
                        Account Number
                      </span>
                      <span className="font-mono font-bold text-gray-900">
                        {BANK_TRANSFER_DETAILS.accountNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          BANK_TRANSFER_DETAILS.accountNumber
                        );
                        toast({ title: 'Account number copied!' });
                      }}
                      className="p-1.5 rounded-lg bg-white border border-gray-200 text-gray-600 hover:text-[#7E153A] cursor-pointer"
                      title="Copy Account Number"
                    >
                      <Copy size={12} />
                    </button>
                  </div>
                </div>

                {hasUploadedBankReceipt && !bankProofFile && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] font-semibold text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 size={13} className="shrink-0" />
                    Receipt already uploaded and awaiting admin verification.
                    You may upload a new receipt below if needed.
                  </div>
                )}

                <div className="pt-2 border-t border-red-100/80 flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <label className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#7E153A]/40 bg-white px-3 py-2.5 text-xs font-semibold text-[#7E153A] hover:bg-red-50/40 cursor-pointer">
                    <Upload size={14} />
                    <span className="truncate">
                      {bankProofFile
                        ? bankProofFile.name
                        : 'Upload Payment Receipt Screenshot'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        setBankProofFile(f);
                        if (f) {
                          setBankProofPreview(URL.createObjectURL(f));
                        } else {
                          setBankProofPreview(null);
                        }
                      }}
                    />
                  </label>
                  <Button
                    type="button"
                    disabled={!bankProofFile || submittingBankProof}
                    onClick={handleSubmitBankTransfer}
                    className="h-10 px-5 text-xs font-bold bg-[#7E153A] hover:bg-[#630f2d] text-white rounded-xl cursor-pointer shrink-0"
                  >
                    {submittingBankProof ? (
                      <Loader2 size={14} className="animate-spin mr-1.5" />
                    ) : (
                      <CheckCircle2 size={14} className="mr-1.5" />
                    )}
                    Submit Receipt
                  </Button>
                </div>
                {bankProofPreview && (
                  <img
                    src={bankProofPreview}
                    alt="Payment receipt preview"
                    className="max-h-36 rounded-lg border border-gray-200 object-contain bg-white"
                  />
                )}
              </div>
            )}
          </div>
        )}

      {/* Real-time Order Timeline */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 lg:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3 sm:pb-4 mb-5 sm:mb-8">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-gray-900">
              Live Tailoring & Delivery Progression
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Connected to live platform order updates
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] sm:text-xs font-bold text-emerald-600">
              Live Realtime Active
            </span>
          </div>
        </div>

        {/* Stepper */}
        <div className="relative">
          {/* Desktop Horizontal Stepper */}
          <div className="hidden lg:flex items-start justify-between relative">
            <div className="absolute top-5 left-8 right-8 h-1 bg-gray-100 -z-0">
              <div
                className="h-full bg-[#7E153A] transition-all duration-700 rounded-full"
                style={{
                  width: `${(currentStepIdx / (STATUS_STEPS.length - 1)) * 100}%`,
                }}
              />
            </div>

            {displayStatusSteps.map((step, idx) => {
              const isCompleted = idx < currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              const StepIcon = step.icon;

              return (
                <div
                  key={step.id}
                  className="flex flex-col items-center text-center relative z-10 w-32"
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-sm ${
                      isCompleted
                        ? 'bg-[#7E153A] text-white'
                        : isCurrent
                          ? 'bg-white border-2 border-[#7E153A] text-[#7E153A] ring-4 ring-red-50'
                          : 'bg-white border border-gray-200 text-gray-400'
                    }`}
                  >
                    <StepIcon size={18} />
                  </div>

                  <span
                    className={`text-xs font-bold mt-3 leading-tight ${
                      isCurrent
                        ? 'text-[#7E153A]'
                        : isCompleted
                          ? 'text-gray-900'
                          : 'text-gray-400'
                    }`}
                  >
                    {step.label}
                  </span>
                  <span className="text-[10px] text-gray-400 mt-1 max-w-[110px] leading-relaxed">
                    {step.desc}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Mobile Vertical Connected Stepper */}
          <div className="lg:hidden flex flex-col relative pl-2">
            {displayStatusSteps.map((step, idx) => {
              const isCompleted = idx < currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              const StepIcon = step.icon;
              const isLast = idx === STATUS_STEPS.length - 1;

              return (
                <div
                  key={step.id}
                  className="flex gap-3.5 items-start relative pb-5"
                >
                  {/* Vertical connecting line */}
                  {!isLast && (
                    <div
                      className={`absolute left-4 top-8 bottom-0 w-0.5 -translate-x-1/2 ${
                        isCompleted ? 'bg-[#7E153A]' : 'bg-gray-200'
                      }`}
                    />
                  )}

                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold z-10 shadow-xs ${
                      isCompleted
                        ? 'bg-[#7E153A] text-white'
                        : isCurrent
                          ? 'bg-white border-2 border-[#7E153A] text-[#7E153A] ring-3 ring-red-50'
                          : 'bg-white border border-gray-200 text-gray-400'
                    }`}
                  >
                    <StepIcon size={14} />
                  </div>

                  <div className="flex-1 min-w-0 pt-0.5">
                    <h4
                      className={`text-xs font-bold ${
                        isCurrent
                          ? 'text-[#7E153A]'
                          : isCompleted
                            ? 'text-gray-900'
                            : 'text-gray-400'
                      }`}
                    >
                      {step.label}
                    </h4>
                    <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grid: Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Left 2 Cols: Product & Tailoring Specs */}
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          {/* Suit Spec Card(s) */}
          {(() => {
            const multiSuits = getOrderSuits(order);
            if (!multiSuits) return null;
            return (
              <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm text-gray-900">
                    Suits in This Order ({multiSuits.length})
                  </h3>
                  <span className="text-[11px] font-bold text-[#7E153A] bg-red-50 px-2.5 py-0.5 rounded-full">
                    Single Order · {multiSuits.length} Suits
                  </span>
                </div>
                <div className="space-y-4">
                  {multiSuits.map((suit) => {
                    const sProd = (suit.productSnapshot || {}) as Record<
                      string,
                      any
                    >;
                    const sStyle = (suit.styleSnapshot || {}) as Record<
                      string,
                      any
                    >;
                    const sEntries = formatStyleSnapshotEntries(sStyle, {
                      includeSpecialInstructions: true,
                    });
                    const sImg =
                      sProd.images?.[0] ||
                      sStyle.referenceImages?.[0] ||
                      '/login_bg.jpg';

                    return (
                      <div
                        key={`suit-${suit.index}`}
                        className="rounded-2xl border border-gray-100 bg-gray-50/60 p-3.5 sm:p-4 space-y-3"
                      >
                        <div className="flex gap-3 sm:gap-4 items-start">
                          <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                            <img
                              src={sImg}
                              alt={suit.title}
                              className="object-cover w-full h-full"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7E153A]">
                                Suit #{suit.index}
                                {suit.brand ? ` · ${suit.brand}` : ''}
                              </span>
                              <span className="text-xs font-mono font-extrabold text-gray-900">
                                PKR{' '}
                                {Number(suit.subtotal || 0).toLocaleString()}
                              </span>
                            </div>
                            <h4 className="font-bold text-gray-900 text-sm leading-tight mt-0.5">
                              {suit.title}
                            </h4>
                            <p className="text-[11px] text-gray-500 mt-0.5">
                              {formatGarmentDisplay(
                                suit.garmentSubtype,
                                suit.garmentType,
                                suit.gender
                              )}
                              {formatStitchingTierDisplay(
                                suit.stitchingTier,
                                suit.serviceType ?? sStyle?.serviceType
                              )
                                ? ` · ${formatStitchingTierDisplay(
                                    suit.stitchingTier,
                                    suit.serviceType ?? sStyle?.serviceType
                                  )}`
                                : ''}
                            </p>

                            {sEntries.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {sEntries.map((entry) => (
                                  <span
                                    key={`${entry.label}-${entry.value}`}
                                    className="text-[10px] font-semibold bg-white border border-gray-200 text-gray-700 px-2 py-0.5 rounded-md"
                                  >
                                    {entry.label}: {entry.value}
                                  </span>
                                ))}
                              </div>
                            )}

                            {Array.isArray(sStyle.referenceImages) &&
                              sStyle.referenceImages.length > 0 && (
                                <div className="mt-2.5 flex flex-wrap gap-1.5">
                                  {sStyle.referenceImages.map(
                                    (u: string, i: number) => (
                                      <a
                                        key={`${u}-${i}`}
                                        href={u}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-12 h-14 rounded-lg overflow-hidden border border-gray-200 bg-white block shrink-0"
                                      >
                                        <img
                                          src={u}
                                          alt={`Suit ${suit.index} ref ${i + 1}`}
                                          className="w-full h-full object-cover"
                                        />
                                      </a>
                                    )
                                  )}
                                </div>
                              )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {!getOrderSuits(order) && (
            <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-xs">
              <h3 className="font-extrabold text-sm text-gray-900 mb-3 sm:mb-4">
                Garment & Product Details
              </h3>

              <div className="flex flex-col sm:flex-row gap-3.5 sm:gap-4 items-start">
                <div className="w-20 h-28 sm:w-24 sm:h-32 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100 relative">
                  <img
                    src={
                      productSnapshot.images?.[0] ||
                      styleSnapshot?.referenceImages?.[0] ||
                      '/login_bg.jpg'
                    }
                    alt={productSnapshot.name || 'Suit'}
                    className="object-cover w-full h-full"
                    onError={(e: any) => {
                      e.currentTarget.src =
                        'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=300&auto=format&fit=crop&q=60';
                    }}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7E153A]">
                    {productSnapshot.brand || 'Designer Brand'}
                  </span>
                  <h4 className="font-bold text-gray-900 text-sm sm:text-base leading-tight mt-0.5">
                    {productSnapshot.name ||
                      `${order.garmentType?.replace(/_/g, ' ') || 'Custom'} Tailored Suit`}
                  </h4>
                  <p className="text-xs text-gray-500 mt-1 capitalize">
                    Garment Type: {order.garmentType?.replace(/_/g, ' ')}
                  </p>

                  {styleSnapshot?.stitchMode === 'same_as_image' ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="text-[10px] font-semibold bg-red-50 text-[#7E153A] px-2.5 py-0.5 rounded-md border border-red-100">
                        Style: Same as Product Image
                      </span>
                    </div>
                  ) : (
                    (() => {
                      const styleEntries = formatStyleSnapshotEntries(
                        styleSnapshot as Record<string, unknown>,
                        { includeSpecialInstructions: false }
                      );
                      if (styleEntries.length === 0) return null;
                      return (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {styleEntries.map((entry) => (
                            <span
                              key={`${entry.label}-${entry.value}`}
                              className="text-[10px] font-semibold bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md"
                            >
                              {entry.label}: {entry.value}
                            </span>
                          ))}
                        </div>
                      );
                    })()
                  )}

                  {Array.isArray(styleSnapshot?.referenceImages) &&
                    styleSnapshot.referenceImages.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                          Uploaded Reference Photos
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {styleSnapshot.referenceImages.map(
                            (imgUrl: string, idx: number) => (
                              <a
                                key={`${imgUrl}-${idx}`}
                                href={imgUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-14 h-16 rounded-xl overflow-hidden border border-gray-200 hover:border-[#7E153A] bg-gray-50 block shrink-0 transition-colors"
                              >
                                <img
                                  src={imgUrl}
                                  alt={`Design reference ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </a>
                            )
                          )}
                        </div>
                      </div>
                    )}

                  {productSnapshot.source_url && (
                    <a
                      href={productSnapshot.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#7E153A] font-semibold mt-3 hover:underline"
                    >
                      <ExternalLink size={13} /> View Original Brand Link
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Measurements Snapshot Card */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 sm:mb-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-extrabold text-sm text-gray-900">
                  Measurement Snapshot (
                  {snapshotUnit === 'inches' ? 'Inches' : 'Centimeters'})
                </h3>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full border border-emerald-100">
                  Locked for Production
                </span>
              </div>

              {/* Interactive Unit Toggle */}
              <div className="flex bg-gray-100 p-0.5 rounded-xl border border-gray-200 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setSnapshotUnit('inches')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                    snapshotUnit === 'inches'
                      ? 'bg-white text-[#7E153A] shadow-xs'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Inches (&quot;)
                </button>
                <button
                  type="button"
                  onClick={() => setSnapshotUnit('cm')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                    snapshotUnit === 'cm'
                      ? 'bg-white text-[#7E153A] shadow-xs'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Centimeters (cm)
                </button>
              </div>
            </div>

            {(() => {
              const renderMeasurementGrid = (
                snap: Record<string, unknown> | null | undefined,
                garmentHint?: string | null
              ) => {
                const { groups } = groupMeasurementSnapshot(snap, garmentHint);
                const numericGroups = groups
                  .map((group) => ({
                    ...group,
                    entries: group.entries.filter(
                      ({ value }) =>
                        typeof value === 'number' ||
                        (typeof value === 'string' &&
                          value.trim() !== '' &&
                          !isNaN(Number(value)))
                    ),
                  }))
                  .filter((group) => group.entries.length > 0);

                if (numericGroups.length === 0) {
                  return (
                    <p className="text-xs text-gray-500">
                      Standard tailoring profile applied.
                    </p>
                  );
                }

                return (
                  <div className="space-y-4">
                    {numericGroups.map((group) => (
                      <div key={group.id} className="space-y-2">
                        <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#7E153A] border-b border-gray-100 pb-1">
                          {group.titleEn}
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 text-xs">
                          {group.entries.map(({ key, value }) => {
                            const num = Number(value);
                            const formatted =
                              snapshotUnit === 'cm'
                                ? `${(num * 2.54).toFixed(1)} cm`
                                : `${num}"`;
                            const label =
                              splitMeasurementSnapshotKey(key).english;
                            return (
                              <div
                                key={key}
                                className="p-2.5 bg-gray-50 rounded-xl border border-gray-100 flex flex-col justify-between"
                              >
                                <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider truncate">
                                  {label}
                                </span>
                                <span className="font-extrabold text-gray-900 text-sm mt-1 font-mono">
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
              };

              const multiSuits = getOrderSuits(order);
              if (multiSuits) {
                return (
                  <div className="space-y-5">
                    {multiSuits.map((suit) => {
                      const suitStyle = (suit.styleSnapshot || {}) as Record<
                        string,
                        unknown
                      >;
                      const suitHint =
                        (suitStyle.garmentSubtype as string | undefined) ||
                        suit.garmentSubtype ||
                        suit.garmentType;
                      return (
                        <div
                          key={`cust-meas-${suit.index}`}
                          className="space-y-3 border-t first:border-t-0 border-gray-100 pt-4 first:pt-0"
                        >
                          <div className="text-xs font-extrabold text-gray-900">
                            Suit #{suit.index}: {suit.title}
                          </div>
                          {renderMeasurementGrid(
                            suit.measurementSnapshot,
                            suitHint
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              }

              const singleHint =
                (styleSnapshot.garmentSubtype as string | undefined) ||
                order.garmentType;
              return renderMeasurementGrid(measurementSnapshot, singleHint);
            })()}
          </div>
        </div>

        {/* Right Col: Price Breakdown & Delivery Address */}
        <div className="space-y-4 sm:space-y-6">
          {/* Price Summary */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-xs">
            <h3 className="font-extrabold text-sm text-gray-900 mb-3 sm:mb-4">
              Payment & Price Breakdown
            </h3>

            <div className="space-y-2.5 text-xs">
              {(() => {
                const fabricFee = getOrderFabricFee(order);
                return fabricFee > 0 ? (
                  <div className="flex justify-between text-gray-600">
                    <span>
                      {order.productSnapshot?.isInHouseStock
                        ? 'In-House Suit Fabric'
                        : 'Suit Fabric / Retail'}
                    </span>
                    <span className="font-semibold text-gray-900 font-mono">
                      PKR {fabricFee.toLocaleString()}
                    </span>
                  </div>
                ) : null;
              })()}
              <div className="flex justify-between text-gray-600">
                <span>Custom Stitching Fee</span>
                <span className="font-semibold text-gray-900 font-mono">
                  PKR {Number(order.stitchingFee || 0).toLocaleString()}
                </span>
              </div>
              {Number(order.addonFee || 0) > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>Design Add-Ons</span>
                  <span className="font-semibold text-gray-900 font-mono">
                    PKR {Number(order.addonFee).toLocaleString()}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <span>Doorstep Delivery</span>
                <span className="font-semibold text-gray-900 font-mono">
                  PKR {Number(order.deliveryFee || 0).toLocaleString()}
                </span>
              </div>
              {Number(order.discountAmount || 0) > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Discount</span>
                  <span className="font-mono">
                    - PKR {Number(order.discountAmount).toLocaleString()}
                  </span>
                </div>
              )}
              <div className="border-t border-gray-100 pt-3 flex justify-between text-sm font-extrabold text-[#7E153A]">
                <span>Total Amount</span>
                <span className="font-mono">
                  PKR {Number(order.totalAmount || 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Doorstep Delivery Address */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-xs">
            <h3 className="font-extrabold text-sm text-gray-900 mb-3 flex items-center gap-2">
              <MapPin size={16} className="text-[#7E153A]" /> Delivery Address
            </h3>

            {addressSnapshot.addressLine1 ? (
              <div className="text-xs text-gray-600 space-y-1">
                <p className="font-bold text-gray-900">
                  {addressSnapshot.fullName || user?.user_metadata?.full_name}
                </p>
                <p>{addressSnapshot.addressLine1}</p>
                {addressSnapshot.addressLine2 && (
                  <p>{addressSnapshot.addressLine2}</p>
                )}
                <p>
                  {addressSnapshot.city}, {addressSnapshot.province}
                </p>
                <p className="text-gray-500 pt-1">
                  Phone: {addressSnapshot.phone || user?.phone || 'N/A'}
                </p>
              </div>
            ) : (
              <p className="text-xs text-gray-500">
                Doorstep delivery to your default address on file.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── Rate Fit / Feedback Modal ── */}
      {isFeedbackModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 sm:space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Star size={16} className="fill-current" />
                </div>
                <h3 className="font-extrabold text-gray-900 text-sm sm:text-base">
                  Rate Tailoring Quality & Fit
                </h3>
              </div>
              <button
                onClick={() => setIsFeedbackModalOpen(false)}
                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSubmitFeedback} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-2">
                  Overall Experience:
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setOverallRating(star)}
                      className="p-1 text-amber-400 hover:scale-110 transition-transform cursor-pointer"
                    >
                      <Star
                        size={24}
                        className={
                          star <= overallRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-200'
                        }
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-2">
                  Fitting & Accuracy Rating:
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFitRating(star)}
                      className="p-1 text-amber-400 hover:scale-110 transition-transform cursor-pointer"
                    >
                      <Star
                        size={24}
                        className={
                          star <= fitRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-200'
                        }
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1.5">
                  Review & Comments (Optional):
                </label>
                <Textarea
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  placeholder="How did the suit fit? How was the stitching finishing and piping?"
                  rows={3}
                  className="text-xs rounded-xl"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsFeedbackModalOpen(false)}
                  className="flex-1 text-xs h-10 cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submittingFeedback}
                  className="flex-1 bg-[#7E153A] hover:bg-[#630f2d] text-white text-xs font-bold h-10 cursor-pointer"
                >
                  {submittingFeedback ? (
                    <Loader2 size={14} className="animate-spin mr-1.5" />
                  ) : null}
                  Submit Review
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
