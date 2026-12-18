/** Small zod building blocks reused by every module's schema. Empty form values become null. */
const { z } = require('zod');

const isEmpty = (value) => value === undefined || value === null || value === '';

const optionalText = (max) =>
  z.preprocess((value) => (isEmpty(value) ? null : value), z.string().trim().max(max).nullable());

const amount = (label) =>
  z.coerce.number({ error: `${label} must be a number` }).nonnegative(`${label} cannot be negative`);

const optionalAmount = (label) =>
  z.preprocess((value) => (isEmpty(value) ? null : value), amount(label).nullable());

const count = (label) =>
  z.coerce.number({ error: `${label} must be a number` }).int(`${label} must be a whole number`).nonnegative(`${label} cannot be negative`);

const email = () => z.string().trim().toLowerCase().max(150).pipe(z.email('Enter a valid email'));

const date = (label) => z.iso.date(`${label} must be a valid date`);

const optionalDate = (label) =>
  z.preprocess((value) => (isEmpty(value) ? null : value), date(label).nullable());

module.exports = { email, optionalText, amount, optionalAmount, count, date, optionalDate };
