'use strict';

const SELECT_ORDER = `
  SELECT id, user_id AS userId, status, coupon, subtotal, discount, shipping, total, created_at AS createdAt
  FROM orders`;

class OrderRepository {
  constructor(db, clock) {
    this.db = db;
    this.clock = clock;
  }

  timestamp() {
    return new Date(this.clock.now()).toISOString();
  }

  insert({ userId, coupon, items, subtotal, discount, shipping, total }) {
    const { lastInsertRowid: id } = this.db
      .prepare(`INSERT INTO orders (user_id, status, coupon, subtotal, discount, shipping, total, created_at)
                VALUES (?, 'placed', ?, ?, ?, ?, ?, ?)`)
      .run(userId, coupon, subtotal, discount, shipping, total, this.timestamp());
    const item = this.db.prepare(
      'INSERT INTO order_items (order_id, product_id, name, unit_price, quantity) VALUES (?, ?, ?, ?, ?)',
    );
    items.forEach(({ productId, name, unitPrice, quantity }) => item.run(id, productId, name, unitPrice, quantity));
    this.addEvent(id, 'placed', userId);
    return this.findById(id);
  }

  findById(id) {
    const order = this.db.prepare(`${SELECT_ORDER} WHERE id = ?`).get(id);
    return order && { ...order, items: this.findItems(order.id) };
  }

  findItems(orderId) {
    return this.db
      .prepare(`SELECT oi.product_id AS productId, p.name, p.price AS unitPrice, oi.quantity
                FROM order_items oi JOIN products p ON p.id = oi.product_id
                WHERE oi.order_id = ? ORDER BY oi.rowid`)
      .all(orderId);
  }

  /** Newest first. Without a userId, the orders of all customers. */
  search({ userId, status }, { limit, offset }) {
    const conditions = [];
    const params = [];
    if (userId !== undefined) {
      conditions.push('user_id = ?');
      params.push(userId);
    }
    if (status !== undefined) {
      conditions.push('status = ?');
      params.push(status);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { total } = this.db.prepare('SELECT COUNT(*) AS total FROM orders').get();
    const rows = this.db.prepare(`${SELECT_ORDER} ${where} ORDER BY id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    return { rows: rows.map((order) => ({ ...order, items: this.findItems(order.id) })), total };
  }

  setStatus(id, status, actorId) {
    this.db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
    this.addEvent(id, status, actorId);
    return this.findById(id);
  }

  addEvent(orderId, status, actorId) {
    this.db
      .prepare('INSERT INTO order_events (order_id, status, actor_id, at) VALUES (?, ?, ?, ?)')
      .run(orderId, status, actorId, this.timestamp());
  }

  findEvents(orderId) {
    return this.db
      .prepare('SELECT status, actor_id AS actorId, at FROM order_events WHERE order_id = ? ORDER BY id')
      .all(orderId);
  }
}

module.exports = OrderRepository;
