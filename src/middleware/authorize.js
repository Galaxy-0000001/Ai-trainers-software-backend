const AppError = require('../utils/AppError');
const { ROLES } = require('../utils/constants');

/** Allows only the given roles, e.g. requireRole(ROLES.ADMIN). */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return next(AppError.forbidden());
    }
    return next();
  };
}

/**
 * For routes with :trainerId — admins can open any trainer,
 * a trainer can open only their own record.
 */
function requireTrainerAccess(req, res, next) {
  const trainerId = Number(req.params.trainerId);
  const { id, role } = req.user;

  if (role === ROLES.ADMIN) return next();
  if (role === ROLES.TRAINER && id === trainerId) return next();

  return next(AppError.forbidden());
}

module.exports = { requireRole, requireTrainerAccess };
