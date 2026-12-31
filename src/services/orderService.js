'use strict';

const { AppError, badRequest, conflict, forbidden, notFound } = require('../utils/errors');
const { STATUSES, canTransition } = require('../utils/orderStatus');
const { parsePage, toPage } = require('../utils/pagination');
const { priceOrder } = require('../utils/pricing');
const { validateOrder } = require('../utils/validators');

const isStaff = (user) => user.role !== 'customer';

class OrderService {
  constructor({ db, orders, products, inventoryService, payments, events, config }) {
    this.db = db;
    this.orders = orders;
    this.products = products;
    this.inventoryService = inventoryService;
    this.payments = payments;
    this.events = events;
    this.config = config;
    this.busy = new Set();
  }

  /** Runs one payment operation per order at a time. A second one is refused instead of waiting. */
  async exclusive(orderId, task) {
    if (this.busy.has(orderId)) throw conflict('Another operation on this order is still running', 'ORDER_BUSY');
    this.busy.add(orderId);
    try {
      return await task();
    } finally {
      this.busy.delete(orderId);
    }
  }

  async place(input, user) {
    const { items, coupon } = validateOrder(input, this.config.coupons);
    const priced = items.map(({ productId, quantity }) => {
      const product = this.products.findById(productId);
      if (!product || !product.active) throw badRequest(`Product ${productId} is not for sale`);
      return { productId, name: product.name, unitPrice: product.price, quantity };
    });
    this.inventoryService.reserve(priced);
    const order = this.db.transaction(() => {
      const totals = priceOrder(priced, coupon ? this.config.coupons[coupon] : 0);
      return this.orders.insert({ userId: user.id, coupon, items: priced, ...totals });
    })();
    await this.events.publish('order.status-changed', order);
    return order;
  }

  /** Customers reach their own orders, staff reach all of them. */
  get(id, user) {
    const order = this.orders.findById(id);
    if (!order) throw notFound(`Order ${id} does not exist`);
    if (order.userId !== user.id && !isStaff(user)) throw forbidden('This order belongs to somebody else');
    return order;
  }

  list(query, user) {
    const { status } = query;
    if (status !== undefined && !STATUSES.includes(status)) throw badRequest(`status must be one of ${STATUSES.join(', ')}`);
    const page = parsePage(query);
    const { rows, total } = this.orders.search({ userId: isStaff(user) ? undefined : user.id, status }, page);
    return toPage(rows, total, page);
  }

  history(id, user) {
    this.get(id, user);
    return this.orders.findEvents(id);
  }

  requireTransition(order, status) {
    if (!canTransition(order.status, status)) {
      throw conflict(`A ${order.status} order cannot become ${status}`, 'INVALID_STATE');
    }
  }

  /** Stores a new status together with its effect on the inventory, then tells the other modules. */
  async advance(order, status, user, updateInventory = () => {}) {
    const updated = this.db.transaction(() => {
      updateInventory(order.items);
      return this.orders.setStatus(order.id, status, user.id);
    })();
    await this.events.publish('order.status-changed', updated);
    return updated;
  }

  async pay(id, { paymentToken } = {}, user) {
    if (typeof paymentToken !== 'string' || paymentToken === '') throw badRequest('paymentToken is required');
    const { id: orderId } = this.get(id, user);
    return this.exclusive(orderId, async () => {
      const order = this.get(orderId, user);
      this.requireTransition(order, 'paid');
      const { approved } = this.payments.charge(order, paymentToken);
      if (approved === false) throw new AppError(402, 'PAYMENT_DECLINED', 'The payment was declined');
      return this.advance(order, 'paid', user);
    });
  }

  async cancel(id, user) {
    const order = this.orders.findById(id);
    if (!order) throw notFound(`Order ${id} does not exist`);
    this.requireTransition(order, 'cancelled');
    return this.advance(order, 'cancelled', user, (items) => this.inventoryService.release(items));
  }

  async ship(id, user) {
    const { id: orderId } = this.get(id, user);
    return this.exclusive(orderId, async () => {
      const order = this.get(orderId, user);
      this.requireTransition(order, 'shipped');
      return this.advance(order, 'shipped', user, (items) => this.inventoryService.ship(items));
    });
  }

  async deliver(id, user) {
    const order = this.get(id, user);
    this.requireTransition(order, 'delivered');
    return this.advance(order, 'delivered', user);
  }
}

module.exports = OrderService;
