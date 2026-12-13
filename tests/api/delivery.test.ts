import { DeliveryService } from '@/lib/services/delivery.service';
import { TcsService } from '@/lib/services/tcs.service';
import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/utils/errors';

jest.mock('@/lib/prisma', () => ({
  prisma: {
    order: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    delivery: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      upsert: jest.fn(),
    },
    $transaction: jest.fn((callback) => callback(prisma)),
    deliveryStatusHistory: {
      create: jest.fn(),
    },
    orderStatusHistory: {
      create: jest.fn(),
    },
    tailorProfile: {
      updateMany: jest.fn(),
    },
    notification: {
      create: jest.fn(),
    },
  },
}));

jest.mock('@/lib/services/tcs.service', () => ({
  TcsService: {
    bookShipment: jest.fn(),
  },
}));

describe('DeliveryService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should successfully dispatch an order and create delivery', async () => {
    const mockOrder = {
      id: 'order-1',
      orderNumber: 'ORD-10001',
      customerId: 'cust-1',
      assignedTailorId: 'tailor-1',
      status: 'in_stitching',
      customer: { firstName: 'Test', lastName: 'User', phone: '123' },
      deliveryAddress: { addressLine1: 'Line 1', city: 'Lahore' },
      totalAmount: { toNumber: () => 1000 },
      delivery: null,
    };

    (prisma.order.findUnique as jest.Mock).mockResolvedValue(mockOrder);
    (TcsService.bookShipment as jest.Mock).mockResolvedValue({
      success: true,
      trackingNumber: 'TCS-123',
      bookingId: 'B-123',
    });
    (prisma.delivery.create as jest.Mock).mockResolvedValue({ id: 'del-1' });
    (prisma.delivery.upsert as jest.Mock).mockResolvedValue({
      id: 'del-1',
      trackingNumber: 'TCS-123',
      courierName: 'Courier Partner',
    });

    const result = await DeliveryService.dispatchOrder('order-1', 'admin-1');

    expect(TcsService.bookShipment).toHaveBeenCalled();
    expect(prisma.delivery.upsert).toHaveBeenCalled();
    expect(prisma.order.update).toHaveBeenCalledWith({
      where: { id: 'order-1' },
      data: { status: 'dispatched' },
    });
    expect(prisma.tailorProfile.updateMany).toHaveBeenCalledWith({
      where: { userId: 'tailor-1', currentActiveOrders: { gt: 0 } },
      data: {
        currentActiveOrders: { decrement: 1 },
        totalOrdersCompleted: { increment: 1 },
      },
    });
    expect(result).toBeDefined();
  });

  it('should fail if order has no assigned tailor even when in_stitching', async () => {
    const mockOrder = {
      id: 'order-1',
      assignedTailorId: null,
      status: 'in_stitching',
    };

    (prisma.order.findUnique as jest.Mock).mockResolvedValue(mockOrder);

    await expect(
      DeliveryService.dispatchOrder('order-1', 'admin-1')
    ).rejects.toThrow(AppError);
  });

  it('should fail if order is not ready for delivery', async () => {
    const mockOrder = {
      id: 'order-1',
      status: 'in_progress', // Not ready
    };

    (prisma.order.findUnique as jest.Mock).mockResolvedValue(mockOrder);

    await expect(
      DeliveryService.dispatchOrder('order-1', 'admin-1')
    ).rejects.toThrow(AppError);
  });

  it('should update delivery status and add history log', async () => {
    const mockDelivery = {
      id: 'del-1',
      orderId: 'order-1',
      order: { customerId: 'cust-1', orderNumber: 'ORD-10001' },
    };
    (prisma.delivery.findUnique as jest.Mock).mockResolvedValue(mockDelivery);

    await DeliveryService.updateStatus(
      'order-1',
      'delivered',
      'agent-1',
      'Left at door'
    );

    expect(prisma.delivery.update).toHaveBeenCalled();
    expect(prisma.deliveryStatusHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'delivered',
          notes: 'Left at door',
          recordedById: 'agent-1',
        }),
      })
    );
    expect(prisma.order.update).toHaveBeenCalledWith({
      where: { id: 'order-1' },
      data: { status: 'delivered' },
    });
  });
});
