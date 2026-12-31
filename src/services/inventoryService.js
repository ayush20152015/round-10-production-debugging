'use strict';

const { conflict, notFound } = require('../utils/errors');
const { validateOnHand } = require('../utils/validators');

/** items: [{ productId, quantity }]. The methods that change several products expect to run in a transaction. */
class InventoryService {
  constructor({ inventory, products }) {
    this.inventory = inventory;
    this.products = products;
  }

  get(productId) {
    const level = this.inventory.find(productId);
    if (!level) throw notFound(`Product ${productId} does not exist`);
    return level;
  }

  /** Records the result of a stock count. */
  setOnHand(productId, input) {
    const onHand = validateOnHand(input);
    this.get(productId);
    return this.inventory.setOnHand(productId, onHand);
  }

  reserve(items) {
    for (const { productId, quantity } of items) {
      const { available } = this.get(productId);
      if (available < quantity) {
        throw conflict(`Only ${available} units of product ${productId} are available`, 'INSUFFICIENT_STOCK');
      }
      this.inventory.change(productId, { reserved: quantity });
    }
  }

  release(items) {
    items.forEach(({ productId, quantity }) => this.inventory.change(productId, { reserved: -quantity }));
  }

  ship(items) {
    items.forEach(({ productId, quantity }) => {
      this.inventory.change(productId, { onHand: -quantity });
    });
  }
}

module.exports = InventoryService;
