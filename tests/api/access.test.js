'use strict';

const { setup } = require('../helpers');

describe('accounts', () => {
  test('nobody can register as staff', async () => {
    const { send } = await setup();
    const response = await send(null, 'post', '/auth/register', {
      name: 'Eve', email: 'eve@test.example', password: 'long-enough', role: 'admin',
    });
    expect(response.status).toBe(201);
    expect(response.body.role).toBe('customer');
    expect(response.body).not.toHaveProperty('passwordHash');
  });

  test('a request without a session is refused', async () => {
    expect((await (await setup()).send(null, 'get', '/orders')).status).toBe(401);
  });

  test('a session ends when signing out', async () => {
    const { asha, send } = await setup();
    expect((await send(asha.token, 'get', '/auth/me')).status).toBe(200);
    expect((await send(asha.token, 'post', '/auth/logout')).status).toBe(204);
    expect((await send(asha.token, 'get', '/auth/me')).status).toBe(401);
  });
});

describe('permissions', () => {
  test('customers cannot change products', async () => {
    const { asha, lamp, send } = await setup();
    expect((await send(asha.token, 'patch', `/products/${lamp}`, { price: 1 })).status).toBe(403);
  });

  test('customers cannot see the orders of others', async () => {
    const { asha, lamp, order, ravi, send } = await setup();
    const { body } = await order(asha, [[lamp, 1]]);
    expect((await send(ravi.token, 'get', `/orders/${body.id}`)).status).toBe(403);
  });

  test('customers cannot cancel the orders of others', async () => {
    const { act, asha, lamp, order, ravi } = await setup();
    const { body } = await order(asha, [[lamp, 1]]);
    expect((await act(ravi, body.id, 'cancel')).status).toBe(403);
  });
});
