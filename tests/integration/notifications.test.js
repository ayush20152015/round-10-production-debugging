'use strict';

const { setup } = require('../helpers');

describe('notifications', () => {
  test('the customer is told about a new order', async () => {
    const { asha, lamp, mailer, order, send } = await setup();
    const { body } = await order(asha, [[lamp, 1]]);
    const { data } = (await send(asha.token, 'get', '/notifications')).body;
    expect(data).toMatchObject([{ userId: asha.id, orderId: body.id, email: 'sent', read: false }]);
    expect(mailer.send).toHaveBeenCalledWith(expect.objectContaining({ to: asha.email }));
  });

  test('a mail problem does not affect the order', async () => {
    const { asha, lamp, mailer, order, send } = await setup();
    mailer.send.mockRejectedValueOnce(new Error('mail server is down'));
    expect((await order(asha, [[lamp, 1]])).status).toBe(201);
    expect((await send(asha.token, 'get', '/notifications')).body.data).toMatchObject([{ email: 'failed' }]);
  });

  test('read notifications can be left out', async () => {
    const { asha, lamp, order, send } = await setup();
    await order(asha, [[lamp, 1]]);
    await order(asha, [[lamp, 1]]);
    const { data } = (await send(asha.token, 'get', '/notifications')).body;
    await send(asha.token, 'post', `/notifications/${data[0].id}/read`);
    const unread = (await send(asha.token, 'get', '/notifications?unread=true')).body.data;
    expect(unread.map(({ id }) => id)).toEqual([data[1].id]);
  });
});
