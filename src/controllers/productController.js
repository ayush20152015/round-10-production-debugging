'use strict';

module.exports = ({ productService, inventoryService }) => ({
  list(req, res) {
    res.json(productService.list(req.query, req.user));
  },

  get(req, res) {
    res.json(productService.get(req.params.id, req.user));
  },

  create(req, res) {
    res.status(201).json(productService.create(req.body));
  },

  update(req, res) {
    res.json(productService.update(req.params.id, req.body, req.user));
  },

  inventory(req, res) {
    res.json(inventoryService.get(req.params.id));
  },

  setInventory(req, res) {
    res.json(inventoryService.setOnHand(req.params.id, req.body.onHand));
  },
});
