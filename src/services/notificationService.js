'use strict';

const { notFound } = require('../utils/errors');

const MESSAGES = {
  placed: 'We have received your order',
  paid: 'Your payment has arrived',
  shipped: 'Your order is on its way',
  delivered: 'Your order was delivered',
  cancelled: 'Your order was cancelled',
};

class NotificationService {
  constructor({ notifications, users, mailer }) {
    this.notifications = notifications;
    this.users = users;
    this.mailer = mailer;
  }

  async orderStatusChanged(order) {
    const message = `${MESSAGES[order.status]} (order ${order.id}).`;
    const { email } = this.users.findById(order.userId);
    await this.mailer.send({ to: email, subject: `Order ${order.id}`, text: message });
    this.notifications.insert({ userId: order.userId, orderId: order.id, message, email: 'sent' });
  }

  list(user) {
    return this.notifications.findByUser(user.id, { unreadOnly: false });
  }

  markRead(id, user) {
    const notification = this.notifications.findById(id);
    if (!notification) throw notFound(`Notification ${id} does not exist`);
    return this.notifications.markRead(notification.id, user.id);
  }
}

module.exports = NotificationService;
