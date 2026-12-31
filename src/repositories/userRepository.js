'use strict';

const SELECT_USER = 'SELECT u.id, u.name, u.email, u.role, u.password_hash AS passwordHash FROM users u';

class UserRepository {
  constructor(db) {
    this.db = db;
  }

  insert({ name, email, passwordHash, role }) {
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, role);
    return this.findById(lastInsertRowid);
  }

  findById(id) {
    return this.db.prepare(`${SELECT_USER} WHERE u.id = ?`).get(id);
  }

  findByEmail(email) {
    return this.db.prepare(`${SELECT_USER} WHERE u.email = ?`).get(email);
  }

  setRole(id, role) {
    this.db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
    return this.findById(id);
  }

  createSession(token, userId) {
    this.db.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)').run(token, userId);
  }

  findBySession(token) {
    return this.db.prepare(`${SELECT_USER} JOIN sessions s ON s.user_id = u.id WHERE s.token = ?`).get(token);
  }

  removeSession(token) {
    this.db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  }
}

module.exports = UserRepository;
