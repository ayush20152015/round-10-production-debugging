'use strict';

class InventoryRepository {
  constructor(db) {
    this.db = db;
  }

  create(productId) {
    this.db.prepare('INSERT INTO inventory (product_id) VALUES (?)').run(productId);
  }

  find(productId) {
    return this.db
      .prepare(`SELECT product_id AS productId, on_hand AS onHand, reserved, on_hand - reserved AS available
                FROM inventory WHERE product_id = ?`)
      .get(productId);
  }

  setOnHand(productId, onHand) {
    this.db.prepare('UPDATE inventory SET on_hand = ? WHERE product_id = ?').run(onHand, productId);
    return this.find(productId);
  }

  /** Adds the given amounts, which can be negative. */
  change(productId, { onHand = 0, reserved = 0 }) {
    this.db
      .prepare('UPDATE inventory SET on_hand = on_hand + ?, reserved = reserved + ? WHERE product_id = ?')
      .run(onHand, reserved, productId);
  }
}

module.exports = InventoryRepository;
