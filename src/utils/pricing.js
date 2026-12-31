'use strict';

const BULK_QUANTITY = 10;
const BULK_PERCENT = 5;
const FREE_SHIPPING_FROM = 100000;
const SHIPPING_FEE = 9900;

const percentOf = (amount, percent) => Math.round((amount * percent) / 100);

/** items: [{ unitPrice, quantity }]. The coupon applies to what is left after bulk discounts. */
function priceOrder(items, couponPercent = 0) {
  const lines = items.map(({ unitPrice, quantity }) => ({ amount: unitPrice * quantity, quantity }));
  const subtotal = lines.reduce((sum, { amount }) => sum + amount, 0);
  const bulkDiscount = lines
    .filter(({ quantity }) => quantity >= BULK_QUANTITY)
    .reduce((sum, { amount }) => sum + percentOf(amount, BULK_PERCENT), 0);
  const discount = bulkDiscount + percentOf(subtotal, couponPercent);
  const goods = subtotal - discount;
  const shipping = subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
  return { subtotal, discount, shipping, total: goods + shipping };
}

module.exports = { priceOrder };
