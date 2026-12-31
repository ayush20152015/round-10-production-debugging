'use strict';

const { forbidden } = require('../utils/errors');

/** Must run after authenticate. */
module.exports = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return next(forbidden('You are not allowed to do this'));
  return next();
};
