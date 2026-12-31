'use strict';

const crypto = require('crypto');
const { conflict, notFound, unauthorized } = require('../utils/errors');
const { hashPassword, verifyPassword } = require('../utils/passwords');
const { validateRegistration, validateRole } = require('../utils/validators');

const toPublicUser = ({ id, name, email, role }) => ({ id, name, email, role });

class UserService {
  constructor(userRepository) {
    this.users = userRepository;
  }

  create(input, role) {
    const { name, email, password } = validateRegistration(input);
    if (this.users.findByEmail(email)) throw conflict('This email address is already registered');
    return toPublicUser(this.users.insert({ name, email, passwordHash: hashPassword(password), role }));
  }

  register(input) {
    return this.create(input, 'customer');
  }

  createAdmin(input) {
    return this.create(input, 'admin');
  }

  login({ email, password } = {}) {
    const user = typeof email === 'string' && this.users.findByEmail(email.toLowerCase());
    if (!user || typeof password !== 'string' || !verifyPassword(password, user.passwordHash)) {
      throw unauthorized('Incorrect email or password');
    }
    const token = crypto.randomBytes(24).toString('hex');
    this.users.createSession(token, user.id);
    return { token, user: toPublicUser(user) };
  }

  logout(token) {
    this.users.removeSession(token);
  }

  findByToken(token) {
    const user = this.users.findBySession(token);
    return user ? toPublicUser(user) : null;
  }

  changeRole(id, role) {
    validateRole(role);
    if (!this.users.findById(id)) throw notFound(`User ${id} does not exist`);
    return toPublicUser(this.users.setRole(id, role));
  }
}

module.exports = UserService;
