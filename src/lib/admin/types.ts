export type OrderStatus =
  | 'pending_payment'
  | 'payment_confirmed'
  | 'assigned'
  | 'in_stitching'
  | 'stitching_complete'
  | 'qc_pending'
  | 'qc_approved'
  | 'qc_rejected'
  | 'dispatched'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'return_requested'
  | 'returned'
  | 'cancelled'
  | 'refunded';

export type UserRole = 'customer' | 'admin' | 'tailor' | 'super_admin';

export type TailorSkillLevel = 'junior' | 'mid' | 'master';
export type CouponType = 'percentage' | 'fixed_amount' | 'free_delivery';
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';
export type PaymentMethod = 'bank_transfer' | 'card';
export type DeliveryStatus =
  'assigned' | 'in_transit' | 'delivered' | 'failed' | 'returned';
export type Gender = 'male' | 'female' | 'other';
export type GarmentType =
  'full_suit' | 'shirt_only' | 'trouser_only' | 'dupatta_only';
export type QcResult = 'pass' | 'fail' | 'rework';

/**
 * DTOs for the admin panel — the JSON-serialized shapes returned by the
 * `/api/admin/*` routes. Prisma `Decimal` columns serialize to strings, and
 * `DateTime` columns to ISO strings; money fields are typed as `string`
 * accordingly (services that pre-normalize Decimals to numbers are noted).
 */

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// --- Dashboard & analytics -------------------------------------------------

export interface DashboardStats {
  scope?: 'hq' | 'unit';
  totalOrders: number;
  activeTailors: number;
  pendingQC: number;
  totalCustomers: number;
  totalRevenue: number;
  totalUnits?: number;
  unassignedOrders?: number;
  pendingStockApprovals?: number;
  awaitingTailor?: number;
  inStitching?: number;
  completedOrders?: number;
}

export interface RevenuePoint {
  date: string;
  revenue: number;
}

export interface StatusCount {
  status: OrderStatus;
  count: number;
}

export interface TailorPerformance {
  tailorId: string;
  name: string;
  skillLevel: TailorSkillLevel;
  isActive: boolean;
  isAvailable: boolean;
  currentActiveOrders: number;
  completedOrders: number;
  rejectedQc: number;
  qualityScore: number;
  onTimeRate: number;
  avgCompletionHours: number | null;
}

// --- Shared refs -----------------------------------------------------------

export interface CustomerRef {
  id: string;
  firstName: string;
  lastName: string | null;
  phone: string;
}

export interface TailorRef {
  id: string;
  firstName: string;
  lastName: string | null;
  phone?: string;
}

export interface UnitRef {
  id: string;
  name: string;
  location: string;
  city: string;
  maxDailyCapacity?: number;
  manager?: {
    id?: string;
    firstName: string;
    lastName: string | null;
    phone?: string;
    email?: string | null;
  };
}

export interface UnitSummary {
  id: string;
  name: string;
  location: string;
  city: string;
  maxDailyCapacity: number;
  tailorsDailyCapacity: number;
  hasStockAccess: boolean;
  isActive: boolean;
  notes: string | null;
  createdAt: string;
  manager: {
    id: string;
    firstName: string;
    lastName: string | null;
    email: string | null;
    phone: string;
    isActive: boolean;
  };
  tailorCount: number;
  totalTailorCount: number;
  totalOrdersCount: number;
  activeOrdersCount: number;
  productsCount: number;
  pendingStockCount: number;
  tailors: Array<{
    id: string;
    firstName: string;
    lastName: string | null;
    phone: string;
    skillLevel: string;
    currentActiveOrders: number;
    maxDailyCapacity: number;
    isAvailable: boolean;
  }>;
}

export interface AdminActorDTO {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'super_admin';
  isSuperAdmin: boolean;
  unit: {
    id: string;
    name: string;
    location: string;
    city: string;
    maxDailyCapacity: number;
    hasStockAccess: boolean;
    isActive: boolean;
  } | null;
}

// --- Orders ----------------------------------------------------------------

export interface OrderListItem {
  id: string;
  metadata?: Record<string, unknown> | null;
  orderNumber: string;
  status: OrderStatus;
  priorityLevel: number;
  garmentType: GarmentType;
  totalAmount: string;
  createdAt: string;
  customer: CustomerRef;
  assignedUnit: UnitRef | null;
  assignedTailor: TailorRef | null;
  product?: { id: string; name: string | null; unitId: string | null } | null;
}

export interface OrdersListResponse {
  orders: OrderListItem[];
  pagination: Pagination;
}

export interface OrderStatusHistoryItem {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  changedById: string | null;
  notes: string | null;
  createdAt: string;
}

export interface PaymentItem {
  id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: string;
  currency: string;
  paidAt: string | null;
  createdAt: string;
}

export interface DeliveryItem {
  id: string;
  courierName: string;
  trackingNumber: string | null;
  trackingUrl: string | null;
  status: DeliveryStatus;
  estimatedDelivery: string | null;
  deliveredAt: string | null;
}

export interface OrderCouponRef {
  id: string;
  code: string;
  discountType: CouponType;
  discountValue: string;
}

export interface OrderCustomerFull extends CustomerRef {
  email: string | null;
  gender: Gender | null;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  priorityLevel: number;
  garmentType: GarmentType;
  currency: string;
  stitchingFee: string;
  deliveryFee: string;
  addonFee: string;
  discountAmount: string;
  totalAmount: string;
  isCod: boolean;
  qcResult: QcResult | null;
  qcNotes: string | null;
  adminNotes: string | null;
  internalNotes: string | null;
  assignmentReason: string | null;
  cancellationReason: string | null;
  cancelledAt: string | null;
  assignedAt: string | null;
  stitchingDeadline: string | null;
  estimatedDeliveryDate: string | null;
  createdAt: string;
  updatedAt: string;
  measurementSnapshot: Record<string, unknown> | null;
  styleSnapshot: Record<string, unknown> | null;
  productSnapshot: Record<string, unknown> | null;
  deliveryAddressSnapshot: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
  customer: OrderCustomerFull;
  assignedUnitId?: string | null;
  assignedUnitAt?: string | null;
  assignedUnit: UnitRef | null;
  assignedTailor: TailorRef | null;
  product?: {
    id: string;
    name: string | null;
    brand: string | null;
    unitId: string | null;
    unit: { id: string; name: string } | null;
  } | null;
  qcInspector: {
    id: string;
    firstName: string;
    lastName: string | null;
  } | null;
  statusHistory: OrderStatusHistoryItem[];
  payments: PaymentItem[];
  delivery: DeliveryItem | null;
  coupon: OrderCouponRef | null;
  feedback?: OrderFeedbackItem | null;
  batchOrders?: BatchSiblingRef[];
}

export interface BatchSiblingRef {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: string;
  garmentType: string;
  styleSnapshot: Record<string, unknown> | null;
}

export interface OrderFeedbackItem {
  id: string;
  overallRating: number | null;
  fitRating: number | null;
  comment: string | null;
  isPublic: boolean;
  adminResponse: string | null;
  createdAt: string;
}

export interface AdminReviewItem extends OrderFeedbackItem {
  orderId: string;
  order: {
    id: string;
    orderNumber: string;
    garmentType: string;
    styleSnapshot: Record<string, unknown> | null;
    assignedUnit: { id: string; name: string } | null;
    assignedTailor: {
      id: string;
      firstName: string;
      lastName: string | null;
    } | null;
  };
  customer: CustomerRef;
}

export interface AdminReviewsResponse {
  reviews: AdminReviewItem[];
  stats: {
    totalReviews: number;
    avgOverall: number;
    avgFit: number;
    fiveStarCount: number;
  };
  pagination: Pagination;
}

// --- Tailors ---------------------------------------------------------------

export interface TailorProfileDTO {
  id: string;
  unitId?: string | null;
  unit?: {
    id: string;
    name: string;
    location: string;
    city: string;
  } | null;
  employeeId: string | null;
  skillLevel: TailorSkillLevel;
  maxDailyCapacity: number;
  currentActiveOrders: number;
  totalOrdersCompleted: number;
  totalOrdersRejectedQc: number;
  qualityScore: number;
  onTimeRate: number;
  isAvailable: boolean;
}

export interface TailorAssignedOrderRef {
  id: string;
  orderNumber: string;
  garmentType: string;
  status: OrderStatus;
  assignedAt?: string | null;
  customer: {
    firstName: string;
    lastName: string | null;
  };
}

export interface TailorRow {
  id: string;
  firstName: string;
  lastName: string | null;
  phone: string;
  email: string | null;
  isActive: boolean;
  createdAt: string;
  tailorProfile: TailorProfileDTO | null;
  ordersAsTailor?: TailorAssignedOrderRef[];
}

// --- Users -----------------------------------------------------------------

export interface AdminUser {
  id: string;
  email: string | null;
  phone: string;
  role: UserRole;
  firstName: string;
  lastName: string | null;
  gender: Gender | null;
  isActive: boolean;
  isBlocked: boolean;
  blockReason: string | null;
  blockedAt: string | null;
  phoneVerified: boolean;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface UsersListResponse {
  users: AdminUser[];
  pagination: Pagination;
}

// --- Coupons ---------------------------------------------------------------

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discountType: CouponType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  usageLimit: number | null;
  usedCount: number;
  perUserLimit: number;
  validFrom: string;
  validUntil: string | null;
  isActive: boolean;
  createdAt: string;
}
