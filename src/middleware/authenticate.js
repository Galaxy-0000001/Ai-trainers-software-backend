const jwt = require('jsonwebtoken');
const { jwt: jwtConfig } = require('../config/env');
const AppError = require('../utils/AppError');

/**
 * Reads "Authorization: Bearer <token>" and puts the logged-in user on req.user:
 *   { id, role: 'admin' | 'trainer' | 'lead' }
 */
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(AppError.unauthorized());
  }

  try {
    const payload = jwt.verify(token, jwtConfig.secret);
    req.user = { id: Number(payload.sub), role: payload.role };
    return next();
  } catch {
    return next(AppError.unauthorized('Your session has expired. Please log in again.'));
  }
}

module.exports = authenticate;
