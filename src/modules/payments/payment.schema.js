const { z } = require('zod');
const { optionalAmount, optionalDate, optionalText, count } = require('../../utils/validators');

const optionalCount = (label) =>
  z.preprocess((value) => (value === undefined || value === null || value === '' ? null : value), count(label).nullable());

const WORK_STATUSES = ['this_week', 'not_done', 'work_done', 'greenlight'];

/**
 * Commission fields. "Paid" needs an amount; "not paid" clears amount and date
 * but keeps the %, so the commission due can still be worked out.
 */
const commissionFields = {
  commissionPaid: z.boolean().default(false),
  commissionPercent: optionalAmount('Commission percent'),
  commissionAmount: optionalAmount('Commission amount'),
  commissionPaidDate: optionalDate('Commission date'),
};

function checkCommission(payment, ctx) {
  if (payment.workStatus === 'work_done' && payment.commissionPaid && payment.commissionAmount === null) {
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

function checkWeekRange(payment, ctx) {
  if (payment.weekStartDate && payment.weekEndDate && payment.weekEndDate < payment.weekStartDate) {
    ctx.addIssue({ code: 'custom', path: ['weekEndDate'], message: 'Week end date must be on or after the start date' });
    return;
  }
  if (payment.workStatus !== 'work_done') return;

  if (payment.weekStartDate && !payment.weekEndDate) {
    ctx.addIssue({ code: 'custom', path: ['weekEndDate'], message: 'Enter the week end date' });
  }
  if (!payment.weekStartDate && payment.weekEndDate) {
    ctx.addIssue({ code: 'custom', path: ['weekStartDate'], message: 'Enter the week start date' });
  }
}

function checkPaymentFields(payment, ctx) {
  if (payment.commissionPercent !== null && payment.commissionPercent > 100) {
    ctx.addIssue({ code: 'custom', path: ['commissionPercent'], message: 'Commission percent cannot exceed 100' });
  }
}

function normalizePayment(payment) {
  return {
    ...payment,
    withdrawalAmount: payment.withdrawalAmountInr ?? payment.withdrawalAmount,
    exchangeRate: payment.dollarPrice ?? payment.exchangeRate,
  };
}

const attachmentData = z.preprocess(
  (value) => (value === '' || value === undefined ? null : value),
  z
    .string()
    .max(7_000_000, 'Image must be 5 MB or smaller')
    .regex(/^data:image\/(?:jpeg|png|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/, 'Choose a supported image file')
    .nullable(),
);

const paymentSchema = z
  .object({
    withdrawalAmount: optionalAmount('Withdrawal amount'),
    withdrawalAmountInr: optionalAmount('INR withdrawal amount'),
    withdrawalAmountUsd: optionalAmount('USD withdrawal amount'),
    dollarPrice: optionalAmount('Dollar price'),
    exchangeRate: optionalAmount('Exchange rate'),
    tasksPaid: optionalCount('Paid tasks'),
    workStatus: z.enum(WORK_STATUSES).default('work_done'),
    withdrawalDate: optionalDate('Withdrawal date'),
    weekStartDate: optionalDate('Week start date'),
    weekEndDate: optionalDate('Week end date'),
    approvedDate: optionalDate('Approved date'),
    approvedAmountUsd: optionalAmount('Approved amount in USD'),
    approvedExchangeRate: optionalAmount('Approved exchange rate'),
    approvedAmount: optionalAmount('Approved amount'),
    approvedTasks: optionalCount('Total approved tasks'),
    attachmentData,
    removeAttachment: z.boolean().optional().default(false),
    receivedAmount: optionalAmount('Received amount'),
    receivedDate: optionalDate('Received date'),
    notes: optionalText(255),
    ...commissionFields,
  })
  .superRefine(checkCommission)
  .superRefine(checkWeekRange)
  .superRefine(checkPaymentFields)
  .transform(clearUnpaidCommission)
  .transform(normalizePayment);

const commissionSchema = z
  .object(commissionFields)
  .superRefine(checkCommission)
  .superRefine(checkPaymentFields)
  .transform(clearUnpaidCommission);

module.exports = { paymentSchema, commissionSchema };
