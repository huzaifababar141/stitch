import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/utils/auth';
import { apiSuccess } from '@/lib/utils/response';
import { handleApiError } from '@/lib/utils/errors';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();

    // 1. Fetch payments linked directly or via orders
    const payments = await prisma.payment.findMany({
      where: { customerId: user.id },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            totalAmount: true,
            deliveryFee: true,
            stitchingFee: true,
            addonFee: true,
            status: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 2. Also fetch orders that do not have a separate payment record yet
    const orders = await prisma.order.findMany({
      where: {
        customerId: user.id,
        deletedAt: null,
      },
      select: {
        id: true,
        orderNumber: true,
        totalAmount: true,
        deliveryFee: true,
        stitchingFee: true,
        addonFee: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const isPaidOrderStatus = (status: string) =>
      ['payment_confirmed', 'in_stitching', 'dispatched', 'delivered'].includes(
        status
      );

    // Merge transactions
    const transactionList = [
      ...payments.map((p) => ({
        id: p.id,
        orderId: p.orderId,
        orderNumber: p.order?.orderNumber || 'ORD-PENDING',
        amount: Number(p.amount),
        deliveryFee: Number(p.order?.deliveryFee ?? 150),
        currency: p.currency || 'PKR',
        method: p.method,
        status:
          p.status === 'completed' || isPaidOrderStatus(p.order?.status || '')
            ? 'completed'
            : p.status,
        date: p.paidAt || p.createdAt,
        gatewayTxId: p.gatewayTransactionId || null,
      })),
      ...orders
        .filter((o) => !payments.some((p) => p.orderId === o.id))
        .map((o) => ({
          id: `ord_${o.id}`,
          orderId: o.id,
          orderNumber: o.orderNumber,
          amount: Number(o.totalAmount),
          deliveryFee: Number(o.deliveryFee ?? 150),
          currency: 'PKR',
          method: 'bank_transfer',
          status: isPaidOrderStatus(o.status) ? 'completed' : 'pending',
          date: o.createdAt,
          gatewayTxId: null,
        })),
    ];

    // Sort by date descending
    transactionList.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    return apiSuccess({
      transactions: transactionList,
      totalSpent: transactionList
        .filter((t) => t.status === 'completed')
        .reduce((sum, t) => sum + t.amount, 0),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
