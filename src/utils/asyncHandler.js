'use strict';

/** Express 4 does not catch rejected promises, so route handlers are wrapped with this. */
const asyncHandler = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

module.exports = asyncHandler;
