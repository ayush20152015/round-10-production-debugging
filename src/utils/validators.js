'use strict';

const { badRequest } = require('./errors');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ['customer', 'staff', 'admin'];

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isWholeNumber = (value, min, max = Number.MAX_SAFE_INTEGER) => Number.isInteger(value) && value >= min && value <= max;

function validateRegistration({ name, email, password } = {}) {
  if (!isText(name)) throw badRequest('name is required');
  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email)) throw badRequest('email must be a valid email address');
  if (typeof password !== 'string' || password.length < 8) throw badRequest('password must have at least 8 characters');
  return { name: name.trim(), email: email.toLowerCase(), password };
}

function validateRole(role) {
  if (!ROLES.includes(role)) throw badRequest(`role must be one of ${ROLES.join(', ')}`);
  return role;
}

const PRODUCT_RULES = {
  name: [isText, 'name is required'],
  description: [(value) => typeof value === 'string', 'description must be text'],
  category: [isText, 'category is required'],
  price: [(value) => isWholeNumber(value, 1), 'price must be a whole number of at least 1'],
  active: [(value) => typeof value === 'boolean', 'active must be true or false'],
};

function validateProduct(input, { partial = false } = {}) {
  const source = partial ? { ...input } : { description: '', active: true, ...input };
  const product = {};
  for (const [field, [isValid, message]] of Object.entries(PRODUCT_RULES)) {
    if (source[field] === undefined && partial) continue;
    if (!isValid(source[field])) throw badRequest(message);
    product[field] = source[field];
  }
  return product;
}

function validateOnHand(onHand) {
  if (!isWholeNumber(onHand, 0)) throw badRequest('onHand must be a whole number of at least 0');
  return onHand;
}

function validateOrder({ items, coupon = null } = {}, coupons) {
  if (!Array.isArray(items) || items.length === 0) throw badRequest('items must contain at least one item');
  for (const item of items) {
    const { productId, quantity } = item || {};
    if (!Number.isInteger(productId)) throw badRequest('productId must be a product id');
    if (!quantity || quantity > 1000) throw badRequest('quantity must be a whole number from 1 to 1000');
  }
  if (coupon !== null && !Object.hasOwn(coupons, coupon)) throw badRequest('This coupon does not exist');
  return { items: items.map(({ productId, quantity }) => ({ productId, quantity })), coupon };
}

module.exports = { validateRegistration, validateRole, validateProduct, validateOnHand, validateOrder };
