'use strict';

const SELECT_NOTIFICATION = `
  SELECT id, user_id AS userId, order_id AS orderId, message, email, read, created_at AS createdAt
  FROM notifications`;

const toNotification = (row) => row && { ...row, read: row.read === 1 };

class NotificationRepository {
  constructor(db, clock) {
    this.db = db;
    this.clock = clock;
  }

  insert({ userId, orderId, message, email }) {
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO notifications (user_id, order_id, message, email, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(userId, orderId, message, email, new Date(this.clock.now()).toISOString());
    return this.findById(lastInsertRowid);
  }

  findById(id) {
    return toNotification(this.db.prepare(`${SELECT_NOTIFICATION} WHERE id = ?`).get(id));
  }

  /** Newest first. */
  findByUser(userId, { unreadOnly }) {
    return this.db
      .prepare(`${SELECT_NOTIFICATION} WHERE user_id = ? ${unreadOnly ? 'AND read = 0' : ''} ORDER BY id DESC`)
      .all(userId)
      .map(toNotification);
  }

  setEmailStatus(id, email) {
    this.db.prepare('UPDATE notifications SET email = ? WHERE id = ?').run(email, id);
  }

  markRead(id) {
    this.db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(id);
    return this.findById(id);
  }
}

module.exports = NotificationRepository;
