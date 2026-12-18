const { z } = require('zod');
const { email } = require('../../utils/validators');

const loginSchema = z.object({
  email: email(),
  password: z.string().min(1, 'Password is required'),
});

module.exports = { loginSchema };
