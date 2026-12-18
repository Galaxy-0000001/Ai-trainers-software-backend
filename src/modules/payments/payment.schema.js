const { z } = require('zod');
const { amount, optionalAmount, date, optionalDate, optionalText } = require('../../utils/validators');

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

const paymentSchema = z
  .object({
    withdrawalAmount: amount('Withdrawal amount'),
    withdrawalDate: date('Withdrawal date'),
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
