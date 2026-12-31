'use strict';

const crypto = require('crypto');

const KEY_LENGTH = 32;
const OPTIONS = { N: 1024 };

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(password, salt, KEY_LENGTH, OPTIONS).toString('hex')}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), crypto.scryptSync(password, salt, KEY_LENGTH, OPTIONS));
}

module.exports = { hashPassword, verifyPassword };
