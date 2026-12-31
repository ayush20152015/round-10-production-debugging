'use strict';

const { setup } = require('../helpers');

describe('placing an order', () => {
  test('reserves the products', async () => {
    const { asha, lamp, order, inventory } = await setup();
    const response = await order(asha, [[lamp, 2]]);
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ userId: asha.id, status: 'placed', subtotal: 100000, shipping: 0, total: 100000 });
    expect(await inventory(lamp)).toEqual({ productId: lamp, onHand: 20, reserved: 2, available: 18 });
  });

  test('a refused order reserves nothing', async () => {
    const { asha, chair, lamp, order, inventory } = await setup();
    const response = await order(asha, [[lamp, 2], [chair, 4]]);
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INSUFFICIENT_STOCK');
    expect((await inventory(lamp)).reserved).toBe(0);
  });

  test('quantities must be positive', async () => {
    const { asha, lamp, order } = await setup();
    expect((await order(asha, [[lamp, -2]])).status).toBe(400);
  });

  test('the same product twice becomes one item', async () => {
    const { asha, cable, order } = await setup();
    const { body } = await order(asha, [[cable, 6], [cable, 4]]);
    expect(body.items).toEqual([{ productId: cable, name: 'Cable', unitPrice: 2000, quantity: 10 }]);
    expect(body.discount).toBe(1000);
  });

  test('later price changes do not change the order', async () => {
    const { asha, lamp, order, send, staff } = await setup();
    const { body } = await order(asha, [[lamp, 1]]);
    await send(staff.token, 'patch', `/products/${lamp}`, { price: 70000 });
    expect((await send(asha.token, 'get', `/orders/${body.id}`)).body.items[0].unitPrice).toBe(50000);
  });
});

describe('payment and cancellation', () => {
  test('an approved payment marks the order as paid', async () => {
    const { asha, lamp, order, pay } = await setup();
    const { body } = await order(asha, [[lamp, 1]]);
    expect((await pay(asha, body.id)).body.status).toBe('paid');
  });

  test('a declined payment leaves the order unpaid', async () => {
    const { asha, lamp, order, pay, payments, send } = await setup();
    const { body } = await order(asha, [[lamp, 1]]);
    payments.charge.mockResolvedValueOnce({ approved: false });
    expect((await pay(asha, body.id)).status).toBe(402);
    expect((await send(asha.token, 'get', `/orders/${body.id}`)).body.status).toBe('placed');
  });

  test('cancelling makes the products available again', async () => {
    const { act, asha, lamp, order, inventory } = await setup();
    const { body } = await order(asha, [[lamp, 2]]);
    expect((await act(asha, body.id, 'cancel')).body.status).toBe('cancelled');
    expect(await inventory(lamp)).toMatchObject({ onHand: 20, reserved: 0 });
  });

  test('cancelling a paid order refunds it', async () => {
    const { act, asha, lamp, order, pay, payments } = await setup();
    const { body } = await order(asha, [[lamp, 1]]);
    await pay(asha, body.id);
    await act(asha, body.id, 'cancel');
    expect(payments.refund).toHaveBeenCalledTimes(1);
  });
});

describe('fulfilment', () => {
  test('shipping takes the products out of the inventory', async () => {
    const { act, asha, lamp, order, pay, inventory, staff } = await setup();
    const { body } = await order(asha, [[lamp, 2]]);
    await pay(asha, body.id);
    expect((await act(staff, body.id, 'ship')).body.status).toBe('shipped');
    expect(await inventory(lamp)).toEqual({ productId: lamp, onHand: 18, reserved: 0, available: 18 });
  });

  test('an unpaid order cannot be shipped', async () => {
    const { act, asha, lamp, order, staff } = await setup();
    const { body } = await order(asha, [[lamp, 2]]);
    const response = await act(staff, body.id, 'ship');
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INVALID_STATE');
  });

  test('the history shows every step and who did it', async () => {
    const { act, asha, lamp, order, pay, send, staff } = await setup();
    const { body } = await order(asha, [[lamp, 1]]);
    await pay(asha, body.id);
    await act(staff, body.id, 'ship');
    await act(staff, body.id, 'deliver');
    const { data } = (await send(asha.token, 'get', `/orders/${body.id}/history`)).body;
    expect(data.map(({ status, actorId }) => [status, actorId])).toEqual([
      ['placed', asha.id], ['paid', asha.id], ['shipped', staff.id], ['delivered', staff.id],
    ]);
  });
});
