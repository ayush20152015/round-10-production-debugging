'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { openDatabase } = require('../src/db/database');

const PASSWORD = 'test-password';
const ADMIN = { name: 'Admin', email: 'admin@test.example', password: PASSWORD };

/**
 * Starts the app with an administrator, a staff member and two customers (Asha and Ravi).
 * Products: lamp (50000, 20 in stock), cable (2000, 100 in stock), chair (120000, 3 in stock).
 */
async function setup() {
  const db = openDatabase(':memory:');
  const payments = { charge: jest.fn(async () => ({ approved: true })), refund: jest.fn(async () => {}) };
  const mailer = { send: jest.fn(async () => {}) };
  const clock = { now: () => Date.parse('2025-06-01T10:00:00.000Z') };
  const api = request(createApp({ db, payments, mailer, clock, config: { admin: ADMIN } }));

  /** Sends a request and resolves to the response. */
  const send = (token, method, path, body) => {
    const pending = api[method](`/api${path}`);
    if (token) pending.set('Authorization', `Bearer ${token}`);
    return pending.send(body).then((response) => response);
  };
  const login = async (email) => (await send(null, 'post', '/auth/login', { email, password: PASSWORD })).body.token;
  const register = async (name) => {
    const email = `${name.toLowerCase()}@test.example`;
    const { body } = await send(null, 'post', '/auth/register', { name, email, password: PASSWORD });
    return { id: body.id, email, token: await login(email) };
  };

  const admin = { token: await login(ADMIN.email) };
  const staff = await register('Sam');
  await send(admin.token, 'patch', `/users/${staff.id}/role`, { role: 'staff' });
  staff.token = await login(staff.email);
  const asha = await register('Asha');
  const ravi = await register('Ravi');

  const addProduct = async (fields, onHand) => {
    const { body } = await send(staff.token, 'post', '/products', fields);
    await send(staff.token, 'put', `/products/${body.id}/inventory`, { onHand });
    return body.id;
  };
  const lamp = await addProduct({ name: 'Desk lamp', category: 'lighting', price: 50000 }, 20);
  const cable = await addProduct({ name: 'Cable', description: 'For any lamp', category: 'parts', price: 2000 }, 100);
  const chair = await addProduct({ name: 'Chair', category: 'furniture', price: 120000 }, 3);

  /** order(asha, [[lamp, 2]]) places an order for two lamps. */
  const order = (user, items, extra = {}) =>
    send(user.token, 'post', '/orders', { items: items.map(([productId, quantity]) => ({ productId, quantity })), ...extra });
  const act = (user, id, action, body) => send(user.token, 'post', `/orders/${id}/${action}`, body);
  const pay = (user, id) => act(user, id, 'pay', { paymentToken: 'card' });
  const inventory = async (productId) => (await send(staff.token, 'get', `/products/${productId}/inventory`)).body;

  return { db, api, send, payments, mailer, admin, staff, asha, ravi, lamp, cable, chair, addProduct, order, act, pay, inventory };
}

module.exports = { setup };
