'use strict';

const { notFound } = require('../utils/errors');
const { parsePage, toPage } = require('../utils/pagination');
const { validateProduct } = require('../utils/validators');

const isStaff = (user) => user.role !== 'customer';

class ProductService {
  constructor({ db, products, inventory }) {
    this.db = db;
    this.products = products;
    this.inventory = inventory;
  }

  create(input) {
    const fields = validateProduct(input);
    return this.db.transaction(() => {
      const id = this.products.insert(fields);
      this.inventory.create(id);
      return this.products.findById(id);
    })();
  }

  /** Customers cannot see products that are no longer sold. */
  get(id, user) {
    const product = this.products.findById(id);
    if (!product || (!product.active && !isStaff(user))) throw notFound(`Product ${id} does not exist`);
    return product;
  }

  list(query, user) {
    const page = parsePage(query);
    const { rows, total } = this.products.search({
      search: query.search,
      category: query.category,
      includeInactive: isStaff(user) && query.includeInactive === 'true',
    }, page);
    return toPage(rows, total, page);
  }

  update(id, input, user) {
    this.get(id, user);
    return this.products.update(id, validateProduct(input, { partial: true }));
  }
}

module.exports = ProductService;
