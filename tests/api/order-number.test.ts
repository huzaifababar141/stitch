import { describe, it, expect } from '@jest/globals';
import { genOrderNum } from '@/lib/services/orders.service';

describe('Order Number Prefix Generation', () => {
  it('uses STK- prefix for in-house stock fabric orders', () => {
    const num = genOrderNum(true);
    expect(num).toMatch(/^STK-[A-F0-9]{8}$/);
  });

  it('uses ORD- prefix for standard external-link or custom orders', () => {
    expect(genOrderNum(false)).toMatch(/^ORD-[A-F0-9]{8}$/);
    expect(genOrderNum()).toMatch(/^ORD-[A-F0-9]{8}$/);
  });
});
