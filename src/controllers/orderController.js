'use strict';

const asyncHandler = require('../utils/asyncHandler');

module.exports = (orderService) => ({
  place: asyncHandler(async (req, res) => {
    res.status(201).json(await orderService.place(req.body, req.user));
  }),

  list(req, res) {
    res.json(orderService.list(req.query, req.user));
  },

  get(req, res) {
    res.json(orderService.get(req.params.id, req.user));
  },

  history(req, res) {
    res.json({ data: orderService.history(req.params.id, req.user) });
  },

  pay: asyncHandler(async (req, res) => {
    res.json(await orderService.pay(req.params.id, req.body, req.user));
  }),

  cancel: asyncHandler(async (req, res) => {
    res.json(await orderService.cancel(req.params.id, req.user));
  }),

  ship: asyncHandler(async (req, res) => {
    res.json(await orderService.ship(req.params.id, req.user));
  }),

  deliver: asyncHandler(async (req, res) => {
    res.json(await orderService.deliver(req.params.id, req.user));
  }),
});
