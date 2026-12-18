/**
 * An error we expect and want to show to the user, with an HTTP status.
 * Anything that is not an AppError is treated as a 500.
 */
class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }

  static badRequest(message) {
    return new AppError(400, message);
  }

  static unauthorized(message = 'Please log in') {
    return new AppError(401, message);
  }

  static forbidden(message = 'You do not have access to this') {
    return new AppError(403, message);
  }

  static notFound(message = 'Not found') {
    return new AppError(404, message);
  }
}

module.exports = AppError;
