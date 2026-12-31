'use strict';

const { Router } = require('express');
const createNotificationController = require('../controllers/notificationController');
const createOrderController = require('../controllers/orderController');
const createProductController = require('../controllers/productController');
const createUserController = require('../controllers/userController');
const requireRole = require('../middleware/requireRole');

function createRoutes(services, authenticate) {
  const router = Router();
  const users = createUserController(services.userService);
  const products = createProductController(services);
  const orders = createOrderController(services.orderService);
  const notifications = createNotificationController(services.notificationService);
  const staffOnly = requireRole('staff', 'admin');
  const adminOnly = requireRole('admin');

  router.post('/auth/register', users.register);
  router.post('/auth/login', users.login);

  router.use(authenticate);
  router.post('/auth/logout', users.logout);
  router.get('/auth/me', users.me);
  router.patch('/users/:id/role', adminOnly, users.changeRole);

  router.get('/products', products.list);
  router.post('/products', staffOnly, products.create);
  router.get('/products/:id', products.get);
  router.patch('/products/:id', staffOnly, products.update);
  router.get('/products/:id/inventory', staffOnly, products.inventory);
  router.put('/products/:id/inventory', staffOnly, products.setInventory);

  router.post('/orders', orders.place);
  router.get('/orders', orders.list);
  router.get('/orders/:id', orders.get);
  router.get('/orders/:id/history', orders.history);
  router.post('/orders/:id/pay', orders.pay);
  router.post('/orders/:id/cancel', orders.cancel);
  router.post('/orders/:id/ship', staffOnly, orders.ship);
  router.post('/orders/:id/deliver', staffOnly, orders.deliver);

  router.get('/notifications', notifications.list);
  router.post('/notifications/:id/read', notifications.markRead);
  return router;
}

module.exports = createRoutes;
