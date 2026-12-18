const { ZodError } = require('zod');
const AppError = require('../utils/AppError');

function notFoundHandler(req, res, next) {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: 'Please check the highlighted fields',
      fields: Object.fromEntries(error.issues.map((issue) => [issue.path.join('.'), issue.message])),
    });
  }

  if (error instanceof AppError) {
    return res.status(error.status).json({ message: error.message });
  }

  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: duplicateMessage(error.sqlMessage) });
  }

  console.error(error);
  return res.status(500).json({ message: 'Something went wrong. Please try again.' });
}

/** Turns MySQL's duplicate-key message into something readable. */
function duplicateMessage(sqlMessage = '') {
  if (sqlMessage.includes('uq_trainers_code')) return 'A trainer with this ID already exists';
  if (sqlMessage.includes('uq_trainers_email')) return 'A trainer with this email already exists';
  if (sqlMessage.includes('uq_leads_email')) return 'A lead with this email already exists';
  if (sqlMessage.includes('uq_platform_email')) return 'This platform email is already used by another trainer';
  return 'This record already exists';
}

module.exports = { notFoundHandler, errorHandler };
