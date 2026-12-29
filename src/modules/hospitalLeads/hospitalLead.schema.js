const { z } = require('zod');
const { HOSPITAL_LEAD_STATUSES } = require('../../utils/constants');
const { optionalText } = require('../../utils/validators');

const optionalEmail = z.preprocess(
  (value) => (value === '' || value === undefined ? null : value),
  z.string().trim().toLowerCase().max(150).pipe(z.email('Enter a valid email')).nullable(),
);

const hospitalLeadSchema = z.object({
  hospitalId: optionalText(50),
  hospitalName: z.string().trim().min(1, 'Hospital name is required').max(150),
  hospitalType: optionalText(50),
  phone: z.string().trim().min(1, 'Phone number is required').max(30),
  doctorName: optionalText(100),
  email: optionalEmail,
  pincode: optionalText(20),
  address: optionalText(500),
  status: z.enum(HOSPITAL_LEAD_STATUSES).default('new'),
});

module.exports = { hospitalLeadSchema };
