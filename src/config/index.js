'use strict';

require('dotenv').config({ quiet: true });

module.exports = {
  port: Number(process.env.PORT) || 3010,
  databaseFile: process.env.DATABASE_FILE || 'fulfilment.db',
  // Creates the first administrator of an empty local database.
  admin: {
    name: 'Admin',
    email: process.env.ADMIN_EMAIL || 'admin@example.com',
    password: process.env.ADMIN_PASSWORD || 'admin-password',
  },
  coupons: { WELCOME10: 10, STAFF25: 25 },
};
