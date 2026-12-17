import {
  describe,
  it,
  expect,
  jest,
  beforeEach,
  afterEach,
} from '@jest/globals';

const mockResendSend = jest.fn<(...args: any[]) => Promise<any>>();

jest.mock('resend', () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: { send: mockResendSend },
  })),
}));

const mockPrisma: any = {
  notification: {
    create: jest
      .fn<(...args: any[]) => Promise<any>>()
      .mockResolvedValue({ id: 'notif-1' }),
    findFirst: jest
      .fn<(...args: any[]) => Promise<any>>()
      .mockResolvedValue(null),
  },
  user: {
    findFirst: jest
      .fn<(...args: any[]) => Promise<any>>()
      .mockResolvedValue({ id: 'admin-1' }),
    findUnique: jest.fn<(...args: any[]) => Promise<any>>(),
  },
  order: {
    findUnique: jest.fn<(...args: any[]) => Promise<any>>(),
  },
  tailoringUnit: {
    findUnique: jest.fn<(...args: any[]) => Promise<any>>(),
  },
  product: {
    findUnique: jest.fn<(...args: any[]) => Promise<any>>(),
  },
};

jest.mock('@/lib/prisma', () => ({
  prisma: mockPrisma,
}));

jest.mock('@/lib/utils/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

import {
  canSendOptionalEmail,
  escapeHtml,
  formatPkr,
  getSenderEmail,
  sendEmail,
  welcomeCustomerEmail,
  orderConfirmationEmail,
  orderMilestoneEmail,
  orderCancelledEmail,
  alterationRequestedEmail,
  hqNewOrderAlertEmail,
  hqOrderExceptionAlertEmail,
  hqStockSubmittedAlertEmail,
  unitWelcomeEmail,
  unitOrderAssignedEmail,
  unitOrderCancelledEmail,
  unitStockDecisionEmail,
  accountStatusEmail,
  adminTestEmail,
  passwordResetEmail,
} from '@/lib/email';
import {
  notifyCustomerWelcome,
  notifyOrderCreated,
  notifyOrderStatusChanged,
  notifyOrderCancelled,
  notifyStockReviewed,
} from '@/lib/email/dispatchers';

describe('Sui Dhagaa Email System', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_SITE_URL = 'https://suidhagaa.com';
    process.env.SUPPORT_EMAIL = 'support@suidhagaa.com';
    process.env.SENDER_EMAIL = 'Sui Dhagaa <no-reply@suidhagaa.com>';
    process.env.ADMIN_ALERT_EMAIL = 'hq@suidhagaa.com';
    delete process.env.RESEND_API_KEY;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe('Utilities & Preference Guards', () => {
    it('escapes HTML special characters safely', () => {
      expect(escapeHtml(`<script>alert("x&'y")</script>`)).toBe(
        '&lt;script&gt;alert(&quot;x&amp;&#39;y&quot;)&lt;/script&gt;'
      );
    });

    it('formats PKR values consistently', () => {
      expect(formatPkr(8450)).toBe('PKR 8,450');
      expect(formatPkr(null)).toBe('PKR 0');
    });

    it('defaults sender identity to no-reply@suidhagaa.com when SENDER_EMAIL is unset', () => {
      delete process.env.SENDER_EMAIL;
      expect(getSenderEmail()).toBe('Sui Dhagaa <no-reply@suidhagaa.com>');
    });

    it('respects customer email notification opt-out flag', () => {
      expect(canSendOptionalEmail(null)).toBe(true);
      expect(canSendOptionalEmail({})).toBe(true);
      expect(canSendOptionalEmail({ notifications: { email: true } })).toBe(
        true
      );
      expect(canSendOptionalEmail({ notifications: { email: false } })).toBe(
        false
      );
    });
  });

  describe('All 15 Editorial Templates (Dark Mode, Dual Logos & XSS Safety)', () => {
    const renderedCases = [
      [
        'welcomeCustomerEmail',
        () => welcomeCustomerEmail({ customerName: 'Ayesha <script>' }),
      ],
      [
        'orderConfirmationEmail',
        () =>
          orderConfirmationEmail({
            orderNumber: 'STK-9F4A2C10',
            customerName: 'Huzaifa Babar',
            garmentLabel: 'Full Suit',
            productName: 'J. Royal Egyptian Cotton Latha Suit',
            styleSummary: 'Tailored Slim · Sherwani Ban Collar',
            stitchingFee: 2500,
            deliveryFee: 150,
            discountAmount: 500,
            totalAmount: 2150,
            deliveryAddress: 'House 12, Block H, Model Town, Lahore',
          }),
      ],
      [
        'orderMilestoneEmail (payment_confirmed)',
        () =>
          orderMilestoneEmail({
            orderNumber: 'STK-9F4A2C10',
            customerName: 'Huzaifa',
            status: 'payment_confirmed',
            garmentLabel: 'Full Suit',
          }),
      ],
      [
        'orderMilestoneEmail (in_stitching)',
        () =>
          orderMilestoneEmail({
            orderNumber: 'STK-9F4A2C10',
            customerName: 'Huzaifa',
            status: 'in_stitching',
            garmentLabel: 'Full Suit',
          }),
      ],
      [
        'orderMilestoneEmail (qc_approved)',
        () =>
          orderMilestoneEmail({
            orderNumber: 'STK-9F4A2C10',
            customerName: 'Huzaifa',
            status: 'qc_approved',
          }),
      ],
      [
        'orderMilestoneEmail (dispatched)',
        () =>
          orderMilestoneEmail({
            orderNumber: 'STK-9F4A2C10',
            customerName: 'Huzaifa',
            status: 'dispatched',
            courierName: 'TCS Express',
            trackingNumber: 'TCS-784512093',
            city: 'Lahore',
          }),
      ],
      [
        'orderMilestoneEmail (delivered)',
        () =>
          orderMilestoneEmail({
            orderNumber: 'STK-9F4A2C10',
            customerName: 'Huzaifa',
            status: 'delivered',
          }),
      ],
      [
        'orderCancelledEmail',
        () =>
          orderCancelledEmail({
            orderNumber: 'ORD-12345678',
            customerName: 'Huzaifa',
            reason: 'Changed fabric choice',
            cancelledBy: 'customer',
          }),
      ],
      [
        'alterationRequestedEmail',
        () =>
          alterationRequestedEmail({
            orderNumber: 'STK-9F4A2C10',
            customerName: 'Huzaifa',
            notes: 'Reduce sleeve length by 0.5 inch',
          }),
      ],
      [
        'hqNewOrderAlertEmail',
        () =>
          hqNewOrderAlertEmail({
            orderId: 'ord-id-1',
            orderNumber: 'STK-9F4A2C10',
            customerName: 'Huzaifa',
            customerPhone: '+923001234567',
            city: 'Lahore',
            garmentLabel: 'Full Suit',
            totalAmount: 2650,
            autoAssignedUnitName: null,
          }),
      ],
      [
        'hqOrderExceptionAlertEmail',
        () =>
          hqOrderExceptionAlertEmail({
            orderId: 'ord-id-1',
            orderNumber: 'STK-9F4A2C10',
            kind: 'alteration',
            customerName: 'Huzaifa',
            assignedUnitName: 'Model Town Stitching Unit',
            details: 'Sleeve hem adjustment',
          }),
      ],
      [
        'hqStockSubmittedAlertEmail',
        () =>
          hqStockSubmittedAlertEmail({
            productName: 'Royal Wash & Wear',
            brand: 'Model Town',
            price: 4950,
            unitName: 'Model Town Stitching Unit',
            unitCity: 'Lahore',
          }),
      ],
      [
        'unitWelcomeEmail',
        () =>
          unitWelcomeEmail({
            managerName: 'Bilal Ahmed',
            managerEmail: 'unit1@suidhagaa.com',
            unitName: 'Model Town Stitching Unit',
            location: 'Block H',
            city: 'Lahore',
            maxDailyCapacity: 12,
            hasStockAccess: true,
          }),
      ],
      [
        'unitOrderAssignedEmail',
        () =>
          unitOrderAssignedEmail({
            managerName: 'Bilal Ahmed',
            unitName: 'Model Town Stitching Unit',
            orderId: 'ord-id-1',
            orderNumber: 'STK-9F4A2C10',
            garmentLabel: 'Full Suit',
            fabricSource: 'Unit Own Stock',
            city: 'Lahore',
            priorityLevel: 1,
          }),
      ],
      [
        'unitOrderCancelledEmail',
        () =>
          unitOrderCancelledEmail({
            managerName: 'Bilal Ahmed',
            unitName: 'Model Town Stitching Unit',
            orderId: 'ord-id-1',
            orderNumber: 'STK-9F4A2C10',
            reason: 'Customer cancelled',
          }),
      ],
      [
        'unitStockDecisionEmail',
        () =>
          unitStockDecisionEmail({
            managerName: 'Bilal Ahmed',
            unitName: 'Model Town Stitching Unit',
            productName: 'Royal Wash & Wear',
            decision: 'rejected',
            rejectionNote: 'Please upload a clearer fabric closeup',
          }),
      ],
      [
        'accountStatusEmail',
        () =>
          accountStatusEmail({
            userName: 'Huzaifa',
            isBlocked: true,
            reason: 'Policy review',
          }),
      ],
      [
        'adminTestEmail',
        () =>
          adminTestEmail({
            recipientEmail: 'admin@suidhagaa.com',
            triggeredBy: 'Super Admin',
          }),
      ],
      [
        'passwordResetEmail',
        () =>
          passwordResetEmail({
            recipientEmail: 'huzaifababar141@gmail.com',
            resetUrl:
              'https://suidhagaa.com/reset-password?token_hash=sample&type=recovery',
            customerName: 'Huzaifa Babar',
          }),
      ],
    ] as const;

    it.each(renderedCases)(
      '%s renders valid dark-mode HTML, dual logos, plain text, and zero leaks',
      (_name, builder) => {
        const out = builder();
        expect(out.subject.length).toBeGreaterThan(5);
        expect(out.text.length).toBeGreaterThan(15);
        expect(out.html).toContain(
          'meta name="color-scheme" content="light dark"'
        );
        expect(out.html).toContain('@media (prefers-color-scheme: dark)');
        expect(out.html).toContain('[data-ogsc]');
        expect(out.html).toContain(
          'https://suidhagaa.com/images/logo/sui-dhagaa-text.png'
        );
        expect(out.html).toContain(
          'https://suidhagaa.com/images/logo/sui-dhagaa-text-light.png'
        );
        expect(out.html).toContain('Cormorant Garamond');
        expect(out.html).toContain('support@suidhagaa.com');
        expect(out.html).not.toContain('<script>');
        expect(out.html).not.toContain('undefined');
        expect(out.html).not.toContain('NaN');
      }
    );
  });

  describe('sendEmail() Core Dispatcher', () => {
    it('safely simulates and records pending audit row when RESEND_API_KEY is missing', async () => {
      const res = await sendEmail({
        to: 'user@example.com',
        subject: 'Test Subject',
        html: '<p>Hello</p>',
        text: 'Hello',
        audit: {
          userId: 'u-1',
          orderId: 'o-1',
          templateKey: 'ORDER_CONFIRMED',
        },
      });

      expect(res.success).toBe(false);
      expect(res.simulated).toBe(true);
      expect(mockResendSend).not.toHaveBeenCalled();
      expect(mockPrisma.notification.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: 'u-1',
            orderId: 'o-1',
            channel: 'email',
            status: 'pending',
            templateKey: 'ORDER_CONFIRMED',
          }),
        })
      );
    });

    it('sends via Resend and logs sent audit row when RESEND_API_KEY is set', async () => {
      process.env.RESEND_API_KEY = 're_test_key_123';
      mockResendSend.mockResolvedValueOnce({
        data: { id: 're_msg_99' },
        error: null,
      });

      const res = await sendEmail({
        to: 'user@example.com',
        subject: 'Live Subject',
        html: '<p>Hi</p>',
        text: 'Hi',
        audit: { userId: 'u-1', templateKey: 'CUSTOMER_WELCOME' },
      });

      expect(res).toEqual({ success: true, id: 're_msg_99' });
      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          from: 'Sui Dhagaa <no-reply@suidhagaa.com>',
          to: 'user@example.com',
          replyTo: 'support@suidhagaa.com',
          subject: 'Live Subject',
        })
      );
      expect(mockPrisma.notification.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'sent' }),
        })
      );
    });

    it('never throws when Resend returns an API error and logs failed audit row', async () => {
      process.env.RESEND_API_KEY = 're_test_key_123';
      mockResendSend.mockResolvedValueOnce({
        data: null,
        error: { message: 'Domain not verified' },
      });

      const res = await sendEmail({
        to: 'user@example.com',
        subject: 'Failing Subject',
        html: '<p>Hi</p>',
        audit: { userId: 'u-1', templateKey: 'ORDER_CONFIRMED' },
      });

      expect(res.success).toBe(false);
      expect(res.error).toBe('Domain not verified');
      expect(mockPrisma.notification.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: 'failed',
            failureReason: 'Domain not verified',
          }),
        })
      );
    });
  });

  describe('Domain Dispatchers', () => {
    beforeEach(() => {
      process.env.RESEND_API_KEY = 're_live_mock';
      mockResendSend.mockResolvedValue({ data: { id: 're_ok' }, error: null });
    });

    it('notifyCustomerWelcome is idempotent when already sent', async () => {
      mockPrisma.user.findUnique.mockResolvedValueOnce({
        id: 'u-1',
        email: 'cust@example.com',
        firstName: 'Ali',
        lastName: 'Raza',
      });
      mockPrisma.notification.findFirst.mockResolvedValueOnce({
        id: 'existing',
      });

      const sent = await notifyCustomerWelcome('u-1');
      expect(sent).toBe(false);
      expect(mockResendSend).not.toHaveBeenCalled();
    });

    it('notifyOrderCreated sends customer receipt, HQ alert, and auto-routed unit alert', async () => {
      mockPrisma.order.findUnique.mockResolvedValueOnce({
        id: 'ord-1',
        orderNumber: 'STK-AABBCCDD',
        garmentType: 'full_suit',
        stitchingFee: 2500,
        deliveryFee: 150,
        discountAmount: 0,
        totalAmount: 2650,
        isCod: false,
        priorityLevel: 0,
        styleSnapshot: { fitType: 'Tailored Slim' },
        customer: {
          id: 'cust-1',
          email: 'cust@example.com',
          phone: '+923001234567',
          firstName: 'Huzaifa',
          lastName: 'Babar',
        },
        product: { id: 'prod-1', name: 'Model Town Suit', unitId: 'unit-1' },
        deliveryAddress: {
          addressLine1: 'Block H',
          city: 'Lahore',
          province: 'Punjab',
        },
        assignedUnit: {
          id: 'unit-1',
          name: 'Model Town Stitching Unit',
          manager: {
            id: 'mgr-1',
            email: 'unit1@suidhagaa.com',
            firstName: 'Bilal',
            lastName: 'Ahmed',
          },
        },
      });

      await notifyOrderCreated('ord-1');

      const recipients = mockResendSend.mock.calls.map((c: any[]) => c[0].to);
      expect(recipients).toEqual(
        expect.arrayContaining([
          'cust@example.com',
          'hq@suidhagaa.com',
          'unit1@suidhagaa.com',
        ])
      );
      expect(mockResendSend).toHaveBeenCalledTimes(3);
    });

    it('notifyOrderCreated uses styleSnapshot for Sherwani garment name & 9-10 day turnaround', async () => {
      mockPrisma.order.findUnique.mockResolvedValueOnce({
        id: 'ord-sh-1',
        orderNumber: 'ORD-SHERWANI',
        garmentType: 'other',
        stitchingFee: 12000,
        deliveryFee: 150,
        discountAmount: 0,
        totalAmount: 12150,
        isCod: false,
        priorityLevel: 0,
        styleSnapshot: {
          gender: 'male',
          garmentSubtype: 'waistcoat',
          waistcoatStyle: 'sherwani',
          stitchingTier: 'basic',
        },
        customer: {
          id: 'cust-1',
          email: 'cust@example.com',
          phone: '+923001234567',
          firstName: 'Ali',
          lastName: 'Raza',
        },
        product: null,
        deliveryAddress: {
          addressLine1: 'Gulberg III',
          city: 'Lahore',
          province: 'Punjab',
        },
        assignedUnit: null,
      });

      await notifyOrderCreated('ord-sh-1');

      const custCall = mockResendSend.mock.calls.find(
        (c: any[]) => c[0].to === 'cust@example.com'
      );
      expect(custCall).toBeDefined();
      expect(custCall?.[0].html).toContain('Men&#39;s Sherwani');
      expect(custCall?.[0].html).toContain('9–10 working days');
    });

    it('notifyOrderStatusChanged skips non-milestone statuses and respects email opt-out', async () => {
      // Non-milestone status should not even query DB
      await notifyOrderStatusChanged('ord-1', 'assigned');
      expect(mockPrisma.order.findUnique).not.toHaveBeenCalled();

      // Opted-out customer should not receive milestone email
      mockPrisma.order.findUnique.mockResolvedValueOnce({
        id: 'ord-1',
        orderNumber: 'ORD-11112222',
        garmentType: 'full_suit',
        isCod: true,
        totalAmount: 2650,
        customer: {
          id: 'cust-1',
          email: 'cust@example.com',
          firstName: 'Huzaifa',
          lastName: null,
          metadata: { notifications: { email: false } },
        },
        delivery: null,
        deliveryAddress: { city: 'Lahore' },
      });
      await notifyOrderStatusChanged('ord-1', 'in_stitching');
      expect(mockResendSend).not.toHaveBeenCalled();
    });

    it('notifyOrderCancelled sends customer + HQ + assigned unit stop-work emails', async () => {
      mockPrisma.order.findUnique.mockResolvedValueOnce({
        id: 'ord-1',
        orderNumber: 'ORD-11112222',
        customer: {
          id: 'cust-1',
          email: 'cust@example.com',
          firstName: 'Huzaifa',
          lastName: 'Babar',
        },
        assignedUnit: {
          id: 'unit-1',
          name: 'Model Town Stitching Unit',
          manager: {
            id: 'mgr-1',
            email: 'unit1@suidhagaa.com',
            firstName: 'Bilal',
            lastName: 'Ahmed',
          },
        },
      });

      await notifyOrderCancelled('ord-1', 'Wrong size selected', 'customer');

      const recipients = mockResendSend.mock.calls.map((c: any[]) => c[0].to);
      expect(recipients).toEqual(
        expect.arrayContaining([
          'cust@example.com',
          'hq@suidhagaa.com',
          'unit1@suidhagaa.com',
        ])
      );
      expect(mockResendSend).toHaveBeenCalledTimes(3);
    });

    it('notifyStockReviewed notifies the owning unit manager of approval or rejection', async () => {
      mockPrisma.product.findUnique.mockResolvedValueOnce({
        id: 'prod-1',
        name: 'Model Town Lawn',
        unit: {
          id: 'unit-1',
          name: 'Model Town Stitching Unit',
          manager: {
            id: 'mgr-1',
            email: 'unit1@suidhagaa.com',
            firstName: 'Bilal',
            lastName: 'Ahmed',
          },
        },
      });

      await notifyStockReviewed('prod-1', 'approved');
      expect(mockResendSend).toHaveBeenCalledTimes(1);
      expect(mockResendSend.mock.calls[0][0].to).toBe('unit1@suidhagaa.com');
      expect(mockResendSend.mock.calls[0][0].subject).toContain('Published');
    });
  });
});
