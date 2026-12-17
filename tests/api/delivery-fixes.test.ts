import { describe, it, expect, jest, beforeEach } from '@jest/globals';

const mockPrisma: any = {
  order: {
    findUnique: jest.fn(),
  },
  tailoringUnit: {
    findUnique: jest.fn(),
  },
};

jest.mock('@/lib/prisma', () => ({
  prisma: mockPrisma,
}));

jest.mock('@/lib/supabase/admin', () => ({
  supabaseAdmin: {},
}));

const mockCheckRateLimit = jest.fn<(...args: any[]) => Promise<any>>();
const mockAuthLimiter = { limit: jest.fn() };
jest.mock('@/lib/utils/rate-limit', () => ({
  authLimiter: mockAuthLimiter,
  apiLimiter: { limit: jest.fn() },
  checkRateLimit: (...args: any[]) => mockCheckRateLimit(...args),
}));

jest.mock('@/lib/email', () => ({
  getSiteUrl: () => 'https://suidhagaa.com',
  isEmailConfigured: () => false,
  passwordResetEmail: jest.fn(),
  sendEmail: jest.fn(),
}));

jest.mock('@/lib/utils/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

import {
  adjustInHouseStock,
  getOrderById,
} from '@/lib/services/orders.service';
import { POST as forgotPasswordPOST } from '@/app/api/auth/forgot-password/route';

describe('Client Delivery Readiness Fixes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getOrderById Unit Admin Scoping', () => {
    it('blocks Unit Admin from reading an unassigned or cross-unit order', async () => {
      mockPrisma.order.findUnique.mockResolvedValueOnce({
        id: 'ord-1',
        deletedAt: null,
        customerId: 'cust-1',
        assignedUnitId: 'unit-other',
        assignedTailorId: null,
        qcInspectorId: null,
      });
      mockPrisma.tailoringUnit.findUnique.mockResolvedValueOnce({
        id: 'unit-mine',
      });

      await expect(getOrderById('ord-1', 'admin-1', 'admin')).rejects.toThrow(
        'Access denied'
      );
    });

    it('allows Unit Admin to read orders assigned to their own unit', async () => {
      const sampleOrder = {
        id: 'ord-2',
        deletedAt: null,
        customerId: 'cust-1',
        assignedUnitId: 'unit-mine',
      };
      mockPrisma.order.findUnique.mockResolvedValueOnce(sampleOrder);
      mockPrisma.tailoringUnit.findUnique.mockResolvedValueOnce({
        id: 'unit-mine',
      });

      const res = await getOrderById('ord-2', 'admin-1', 'admin');
      expect(res.id).toBe('ord-2');
    });

    it('allows Super Admin to read any order', async () => {
      mockPrisma.order.findUnique.mockResolvedValueOnce({
        id: 'ord-3',
        deletedAt: null,
        customerId: 'cust-1',
        assignedUnitId: null,
      });

      const res = await getOrderById('ord-3', 'super-1', 'super_admin');
      expect(res.id).toBe('ord-3');
      expect(mockPrisma.tailoringUnit.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('adjustInHouseStock Atomic Row-Locked Helper', () => {
    it('decrements stock and sets inStock=false when reaching 0', async () => {
      const tx: any = {
        $queryRaw: jest.fn<() => Promise<any[]>>().mockResolvedValueOnce([
          {
            parse_source: 'in_house',
            is_active: true,
            approval_status: 'approved',
            parse_metadata: { stockQuantity: 1, inStock: true },
          },
        ]),
        product: {
          update: jest.fn<() => Promise<any>>().mockResolvedValueOnce({}),
        },
      };

      await adjustInHouseStock(tx, 'prod-1', -1);

      expect(tx.product.update).toHaveBeenCalledWith({
        where: { id: 'prod-1' },
        data: {
          parseMetadata: { stockQuantity: 0, inStock: false },
        },
      });
    });

    it('throws badRequest when decrementing out-of-stock article', async () => {
      const tx: any = {
        $queryRaw: jest.fn<() => Promise<any[]>>().mockResolvedValueOnce([
          {
            parse_source: 'in_house',
            is_active: true,
            approval_status: 'approved',
            parse_metadata: { stockQuantity: 0, inStock: false },
          },
        ]),
        product: { update: jest.fn() },
      };

      await expect(adjustInHouseStock(tx, 'prod-1', -1)).rejects.toThrow(
        'currently out of stock'
      );
      expect(tx.product.update).not.toHaveBeenCalled();
    });

    it('restores stock and sets inStock=true on cancellation (+1)', async () => {
      const tx: any = {
        $queryRaw: jest.fn<() => Promise<any[]>>().mockResolvedValueOnce([
          {
            parse_source: 'in_house',
            is_active: true,
            approval_status: 'approved',
            parse_metadata: { stockQuantity: 0, inStock: false },
          },
        ]),
        product: {
          update: jest.fn<() => Promise<any>>().mockResolvedValueOnce({}),
        },
      };

      await adjustInHouseStock(tx, 'prod-1', 1);

      expect(tx.product.update).toHaveBeenCalledWith({
        where: { id: 'prod-1' },
        data: {
          parseMetadata: { stockQuantity: 1, inStock: true },
        },
      });
    });
  });

  describe('POST /api/auth/forgot-password Rate Limiter', () => {
    it('passes authLimiter instance (not string) and enforces 429 on limit exceeded', async () => {
      mockCheckRateLimit.mockResolvedValueOnce({ success: false });

      const req = new Request('http://localhost/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'x-forwarded-for': '1.2.3.4' },
        body: JSON.stringify({ email: 'test@example.com' }),
      }) as any;

      const res = await forgotPasswordPOST(req);
      expect(mockCheckRateLimit).toHaveBeenCalledWith(
        'forgot-password:1.2.3.4',
        mockAuthLimiter
      );
      expect(res.status).toBe(429);
    });
  });
});
