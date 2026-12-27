import { sanitizeOrderForUnitAdmin } from '@/lib/services/admin.service';
import {
  getOrderSuitCount,
  getOrderSuits,
  isOrderSplitAcrossUnits,
} from '@/lib/utils/order-display';

describe('sanitizeOrderForUnitAdmin multi-suit isolation', () => {
  const baseSplitOrder = {
    id: 'ord-1',
    orderNumber: 'STK-261226-0001',
    garmentType: 'full_suit',
    totalAmount: '15000',
    stitchingFee: '6000',
    deliveryFee: '150',
    addonFee: '500',
    discountAmount: '0',
    internalNotes: 'Suit #1: Note A | Suit #2: Note B',
    assignedUnitId: 'unit-a',
    assignedUnit: {
      id: 'unit-a',
      name: 'Alfalah',
      location: 'Gulberg',
      city: 'Lahore',
    },
    assignedTailorId: 'tailor-a',
    assignedTailor: {
      id: 'tailor-a',
      firstName: 'Hamza',
      lastName: 'Imtiaz',
      phone: '03001112222',
    },
    productSnapshot: { name: 'Suit A', priceOriginal: 5000 },
    styleSnapshot: { garmentSubtype: 'full_suit' },
    measurementSnapshot: { chest: 40 },
    payments: [{ id: 'pay-1', amount: '15000' }],
    coupon: { code: 'SAVE10' },
    statusHistory: [
      {
        id: 'h1',
        toStatus: 'payment_confirmed',
        notes: 'Suit #1 (Suit A) assigned to unit: Alfalah (Gulberg)',
      },
      {
        id: 'h2',
        toStatus: 'payment_confirmed',
        notes: 'Suit #2 (Suit B) assigned to unit: Workshop B (DHA)',
      },
      {
        id: 'h3',
        toStatus: 'in_stitching',
        notes: 'Suit #1 (Suit A) assigned to tailor: Hamza Imtiaz',
      },
    ],
    metadata: {
      suitCount: 2,
      assignedUnitIds: ['unit-a', 'unit-b'],
      items: [
        {
          index: 1,
          title: 'Suit A',
          garmentType: 'full_suit',
          productSnapshot: { name: 'Suit A', priceOriginal: 5000 },
          styleSnapshot: { garmentSubtype: 'full_suit' },
          measurementSnapshot: { chest: 40 },
          internalNotes: 'Note A',
          assignedUnitId: 'unit-a',
          assignedUnitName: 'Alfalah',
          assignedTailorId: 'tailor-a',
          assignedTailorName: 'Hamza Imtiaz',
          subtotal: 7500,
        },
        {
          index: 2,
          title: 'Suit B',
          garmentType: 'kameez_only',
          productSnapshot: { name: 'Suit B', priceOriginal: 4000 },
          styleSnapshot: { garmentSubtype: 'kameez_only' },
          measurementSnapshot: { chest: 38 },
          internalNotes: 'Note B',
          assignedUnitId: 'unit-b',
          assignedUnitName: 'Workshop B',
          assignedTailorId: null,
          assignedTailorName: null,
          subtotal: 7500,
        },
      ],
    },
  };

  it('normalizes a 1-of-2 assigned suit to a plain single-suit order with zero multi-suit hints', () => {
    const res = sanitizeOrderForUnitAdmin(baseSplitOrder, 'unit-b', {
      id: 'unit-b',
      name: 'Workshop B',
      location: 'DHA',
      city: 'Lahore',
    });

    expect(getOrderSuits(res)).toBeNull();
    expect(getOrderSuitCount(res)).toBe(1);
    expect(isOrderSplitAcrossUnits(res)).toBe(true); // dispatch guard still active
    expect(res.garmentType).toBe('kameez_only');
    expect(res.productSnapshot).toEqual({ name: 'Suit B' });
    expect(res.internalNotes).toBe('Note B');
    expect(res.assignedUnit?.name).toBe('Workshop B');
    expect(res.assignedTailor).toBeNull();
    expect(res.statusHistory).toHaveLength(1);
    expect(res.statusHistory[0].notes).toBe(
      'Assigned to unit: Workshop B (DHA)'
    );
    expect(res.totalAmount).toBe('0');
    expect(res.payments).toEqual([]);
  });

  it('strips sibling units and keeps only the unit suits when 2 of 3 suits belong to the unit', () => {
    const threeSuitOrder = {
      ...baseSplitOrder,
      metadata: {
        ...baseSplitOrder.metadata,
        suitCount: 3,
        items: [
          ...baseSplitOrder.metadata.items,
          {
            ...baseSplitOrder.metadata.items[0],
            index: 3,
            title: 'Suit C',
            assignedUnitId: 'unit-a',
            assignedUnitName: 'Alfalah',
          },
        ],
      },
    };

    const res = sanitizeOrderForUnitAdmin(threeSuitOrder, 'unit-a');
    expect(getOrderSuits(res)).toHaveLength(2);
    expect(getOrderSuitCount(res)).toBe(2);
    expect(getOrderSuits(res)?.map((s) => s.title)).toEqual([
      'Suit A',
      'Suit C',
    ]);
  });
});
