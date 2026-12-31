'use strict';

const SELECT_PRODUCT = `
  SELECT p.id, p.name, p.description, p.category, p.price, p.active, i.on_hand - i.reserved AS available
  FROM products p
  JOIN inventory i ON i.product_id = p.id`;

const toProduct = (row) => row && { ...row, active: row.active === 1 };

class ProductRepository {
  constructor(db) {
    this.db = db;
  }

  insert({ name, description, category, price, active }) {
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO products (name, description, category, price, active) VALUES (?, ?, ?, ?, ?)')
      .run(name, description, category, price, active ? 1 : 0);
    return lastInsertRowid;
  }

  update(id, changes) {
    const { name, description, category, price, active } = { ...this.findById(id), ...changes };
    this.db
      .prepare('UPDATE products SET name = ?, description = ?, category = ?, price = ?, active = ? WHERE id = ?')
      .run(name, description, category, price, active ? 1 : 0, id);
    return this.findById(id);
  }

  findById(id) {
    return toProduct(this.db.prepare(`${SELECT_PRODUCT} WHERE p.id = ?`).get(id));
  }

  search({ search, category, includeInactive }, { limit, offset }) {
    const conditions = [];
    const params = [];
    if (!includeInactive) conditions.push('p.active = 1');
    if (category) {
      conditions.push('p.category = ?');
      params.push(category);
    }
    if (search) {
      conditions.push('p.description LIKE ? OR p.name LIKE ?');
      params.push(`%${search}%`, `%${search}%`);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { total } = this.db.prepare(`SELECT COUNT(*) AS total FROM products p ${where}`).get(params);
    const rows = this.db.prepare(`${SELECT_PRODUCT} ${where} ORDER BY p.id LIMIT ? OFFSET ?`).all(...params, limit, offset);
    return { rows: rows.map(toProduct), total };
  }
}

module.exports = ProductRepository;
