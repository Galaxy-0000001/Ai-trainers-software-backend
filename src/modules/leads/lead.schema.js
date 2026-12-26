const { z } = require('zod');
const { LEAD_STATUSES } = require('../../utils/constants');
const { email, optionalText } = require('../../utils/validators');

const optionalPassword = z.preprocess(
  (value) => (value === '' || value === undefined ? null : value),
  z.string().min(6, 'Password must be at least 6 characters').max(100).nullable(),
);

/** password: sets the lead's login password; empty keeps the current one (or none). */
const leadSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: email(),
  phone: optionalText(20),
  linkedinId: optionalText(255),
  referralName: optionalText(100),
  status: z.preprocess((value) => value || null, z.enum(LEAD_STATUSES, { error: 'Choose a status from the list' }).nullable()),
  password: optionalPassword,
});

const leadRegistrationSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: email(),
  phone: optionalText(20),
  linkedinId: optionalText(255),
  referralName: optionalText(100),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

module.exports = { leadSchema, leadRegistrationSchema };
