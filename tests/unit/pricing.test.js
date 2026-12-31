'use strict';

const { priceOrder } = require('../../src/utils/pricing');

describe('priceOrder', () => {
  test('adds shipping to a small order', () => {
    expect(priceOrder([{ unitPrice: 2000, quantity: 3 }])).toEqual({ subtotal: 6000, discount: 0, shipping: 9900, total: 15900 });
  });

  test('ten units of a product are 5% cheaper', () => {
    expect(priceOrder([{ unitPrice: 2000, quantity: 10 }])).toMatchObject({ subtotal: 20000, discount: 1000, total: 28900 });
  });

  test('a coupon applies after the bulk discount', () => {
    expect(priceOrder([{ unitPrice: 2000, quantity: 10 }], 10)).toMatchObject({ discount: 2900, total: 27000 });
  });

  test('shipping is free when the discounted goods cost enough', () => {
    expect(priceOrder([{ unitPrice: 50000, quantity: 2 }])).toMatchObject({ shipping: 0, total: 100000 });
    expect(priceOrder([{ unitPrice: 50000, quantity: 2 }], 10)).toMatchObject({ shipping: 9900, total: 99900 });
  });
});
