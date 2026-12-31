'use strict';

const config = require('./config');
const { createApp } = require('./app');
const { openDatabase } = require('./db/database');

createApp({ db: openDatabase(config.databaseFile) }).listen(config.port, () => {
  console.log(`Fulfilment API listening on http://localhost:${config.port}`);
});
