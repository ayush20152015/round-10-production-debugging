'use strict';

const { unauthorized } = require('../utils/errors');

/** Requires "Authorization: Bearer <token>" and sets req.user and req.token. */
module.exports = (userService) => {
  // Saves two queries on every request.
  const signedIn = new Map();
  return (req, res, next) => {
    const [scheme, token] = (req.get('Authorization') || '').split(' ');
    if (scheme === 'Bearer' && token && !signedIn.has(token)) signedIn.set(token, userService.findByToken(token));
    const user = signedIn.get(token);
    if (!user) return next(unauthorized('Sign in to continue'));
    req.user = user;
    req.token = token;
    return next();
  };
};
