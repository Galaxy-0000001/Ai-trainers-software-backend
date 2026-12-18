/**
 * Checks req.body against a zod schema and replaces it with the parsed
 * (trimmed, typed) value. Errors are turned into a 400 by errorHandler.
 */
function validate(schema) {
  return (req, res, next) => {
    req.body = schema.parse(req.body);
    next();
  };
}

module.exports = validate;
