const { z } = require('zod');
const { amount, optionalAmount, optionalDate, optionalText, count } = require('../../utils/validators');

/**
 * Commission fields. "Paid" needs an amount; "not paid" clears amount and date
 * but keeps the %, so the commission due can still be worked out.
 */
const commissionFields = {
  commissionPaid: z.boolean().default(false),
  commissionPercent: z.preprocess(
    (value) => (value === '' || value === undefined ? null : value),
    amount('Commission %').max(100, 'Commission % cannot be more than 100').nullable(),
  ),
  commissionAmount: optionalAmount('Commission amount'),
  commissionPaidDate: optionalDate('Commission date'),
};

function checkCommission(payment, ctx) {
  if (payment.commissionPaid && payment.commissionAmount === null) {
    ctx.addIssue({
      code: 'custom',
      path: ['commissionAmount'],
      message: 'Enter the commission amount that was paid',
    });
  }
}

function clearUnpaidCommission(payment) {
  if (payment.commissionPaid) return payment;
  return { ...payment, commissionAmount: null, commissionPaidDate: null };
}

const optionalCount = (label) =>
  z.preprocess((value) => (value === '' || value === undefined ? null : value), count(label).nullable());

/** An amount that must be filled in (an empty box is not 0). */
const requiredAmount = (label) =>
  z.preprocess(
    (value) => (value === '' || value === null ? undefined : value),
    z.union([z.undefined(), z.any()]).refine((value) => value !== undefined, `Enter the ${label}`).pipe(amount(label)),
  );

/** The Greenlite amount: both the USD and the INR figure are typed in by the admin. */
const paymentSchema = z
  .object({
    withdrawalAmountUsd: requiredAmount('Greenlite amount in USD'),
    withdrawalAmountInr: requiredAmount('Greenlite amount in INR'),
    tasksPaid: optionalCount('Total tasks paid'),
    receivedAmount: optionalAmount('Received amount'),
    receivedDate: optionalDate('Received date'),
    notes: optionalText(255),
    ...commissionFields,
  })
  .superRefine(checkCommission)
  .transform(clearUnpaidCommission);

const commissionSchema = z
  .object(commissionFields)
  .superRefine(checkCommission)
  .transform(clearUnpaidCommission);

module.exports = { paymentSchema, commissionSchema };
