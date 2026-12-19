const { z } = require('zod');
const { CURRENCIES } = require('../../utils/constants');
const { amount, optionalAmount, optionalDate, optionalText, count } = require('../../utils/validators');

/** Commission fields. "Paid" needs an amount; "not paid" clears amount and date. */
const commissionFields = {
  commissionPaid: z.boolean().default(false),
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

/**
 * withdrawalAmount is the Greenlite amount in withdrawalCurrency.
 * The server converts it with today's rate and stores both INR and USD.
 */
const paymentSchema = z
  .object({
    withdrawalAmount: amount('Greenlite amount'),
    withdrawalCurrency: z.enum(CURRENCIES).default('USD'),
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
