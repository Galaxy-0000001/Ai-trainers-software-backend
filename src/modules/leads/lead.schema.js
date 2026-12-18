const { z } = require('zod');
const { email, optionalText } = require('../../utils/validators');

const leadSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: email(),
  phone: optionalText(20),
  linkedinId: optionalText(255),
});

module.exports = { leadSchema };
