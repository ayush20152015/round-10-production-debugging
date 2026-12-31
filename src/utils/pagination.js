'use strict';

const { badRequest } = require('./errors');

const MAX_LIMIT = 100;

function parsePositive(value, name, fallback) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value) || Number(value) < 1) throw badRequest(`${name} must be a whole number of at least 1`);
  return Number(value);
}

function parsePage(query) {
  const page = parsePositive(query.page, 'page', 1);
  const limit = Math.min(parsePositive(query.limit, 'limit', 20), MAX_LIMIT);
  return { page, limit, offset: (page - 1) * limit };
}

function toPage(rows, total, { page, limit }) {
  return { data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

module.exports = { parsePage, toPage };
