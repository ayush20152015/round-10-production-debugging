'use strict';

const { setup } = require('../helpers');

const names = (response) => response.body.data.map(({ name }) => name);

describe('product list', () => {
  test('searches names and descriptions', async () => {
    const { asha, send } = await setup();
    expect(names(await send(asha.token, 'get', '/products?search=lamp'))).toEqual(['Desk lamp', 'Cable']);
  });

  test('combines search and category', async () => {
    const { asha, send } = await setup();
    expect(names(await send(asha.token, 'get', '/products?search=lamp&category=parts'))).toEqual(['Cable']);
  });

  test('has pages', async () => {
    const { asha, send } = await setup();
    const response = await send(asha.token, 'get', '/products?limit=2&page=2');
    expect(names(response)).toEqual(['Chair']);
    expect(response.body.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });
});

describe('order list', () => {
  test('customers get their own orders, newest first', async () => {
    const { asha, lamp, order, ravi, send } = await setup();
    const first = await order(asha, [[lamp, 1]]);
    await order(ravi, [[lamp, 1]]);
    const second = await order(asha, [[lamp, 1]]);
    const { data, pagination } = (await send(asha.token, 'get', '/orders')).body;
    expect(data.map(({ id }) => id)).toEqual([second.body.id, first.body.id]);
    expect(pagination.total).toBe(2);
  });

  test('an unknown status is refused', async () => {
    const { asha, send } = await setup();
    expect((await send(asha.token, 'get', '/orders?status=lost')).status).toBe(400);
  });
});
