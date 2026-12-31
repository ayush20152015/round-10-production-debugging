'use strict';

const express = require('express');
const defaults = require('./config');
const createMailer = require('./clients/mailer');
const createPaymentClient = require('./clients/paymentClient');
const EventBus = require('./events/eventBus');
const createAuthenticate = require('./middleware/authenticate');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const InventoryRepository = require('./repositories/inventoryRepository');
const NotificationRepository = require('./repositories/notificationRepository');
const OrderRepository = require('./repositories/orderRepository');
const ProductRepository = require('./repositories/productRepository');
const UserRepository = require('./repositories/userRepository');
const createRoutes = require('./routes');
const InventoryService = require('./services/inventoryService');
const NotificationService = require('./services/notificationService');
const OrderService = require('./services/orderService');
const ProductService = require('./services/productService');
const UserService = require('./services/userService');

/**
 * payments: { charge(order, paymentToken), refund(order) }, both async. charge resolves to { approved }.
 * mailer: { send({ to, subject, text }) }, async.
 * Both reject when the service behind them cannot be reached.
 */
function createApp({
  db, payments = createPaymentClient(), mailer = createMailer(), clock = Date, config: overrides = {},
}) {
  const config = { ...defaults, ...overrides };
  const users = new UserRepository(db);
  const products = new ProductRepository(db);
  const inventory = new InventoryRepository(db);
  const orders = new OrderRepository(db, clock);
  const events = new EventBus();

  const userService = new UserService(users);
  const inventoryService = new InventoryService({ inventory, products });
  const notificationService = new NotificationService({
    notifications: new NotificationRepository(db, clock), users, mailer,
  });
  const services = {
    userService,
    inventoryService,
    notificationService,
    productService: new ProductService({ db, products, inventory }),
    orderService: new OrderService({ db, orders, products, inventoryService, payments, events, config }),
  };
  events.subscribe('order.status-changed', (order) => notificationService.orderStatusChanged(order));

  if (config.admin && !users.findByEmail(config.admin.email)) userService.createAdmin(config.admin);

  const app = express();
  app.use(express.json());
  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api', createRoutes(services, createAuthenticate(userService)));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
