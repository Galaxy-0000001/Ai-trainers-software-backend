const AppError = require('../../utils/AppError');
const { ROLES } = require('../../utils/constants');
const paymentRepository = require('./payment.repository');

/** Full payment history (newest first, each with its number: 1 = first payment) plus totals. */
async function getPaymentHistory(trainerId) {
  const [payments, summary] = await Promise.all([
    paymentRepository.findByTrainer(trainerId),
    paymentRepository.summarizeByTrainer(trainerId),
  ]);
  const numbered = payments.map((payment, index) => ({ ...payment, number: payments.length - index }));
  return { payments: numbered, summary };
}

/** Both amounts are typed in; the rate they imply (INR per 1 USD) is kept for reference. */
function withAmounts(input) {
  const rate = input.withdrawalAmountUsd > 0 ? input.withdrawalAmountInr / input.withdrawalAmountUsd : null;
  return {
    ...input,
    withdrawalCurrency: 'USD',
    exchangeRate: rate === null ? null : Math.round(rate * 10000) / 10000,
  };
}

/**
 * Form sections 2-4 (Greenlite amount, bank receipt, commission & notes) are filled by admins only.
 * `source` gives the values a trainer's request gets for them: the saved payment, or empty for a new one.
 */
const ADMIN_ONLY_FIELDS = [
  'withdrawalAmount',
  'withdrawalAmountUsd',
  'exchangeRate',
  'tasksPaid',
  'withdrawalDate',
  'receivedAmount',
  'receivedDate',
  'commissionPaid',
  'commissionPercent',
  'commissionAmount',
  'commissionPaidDate',
  'notes',
];

const isAdmin = (user) => user?.role === ROLES.ADMIN;

function withoutAdminOnlyFields(input, source) {
  const kept = Object.fromEntries(
    ADMIN_ONLY_FIELDS.map((key) => [key, source ? source[key] : key === 'commissionPaid' ? false : null]),
  );
  return { ...input, ...kept };
}

function requireWithdrawalAmount(input) {
  if (input.withdrawalAmount === null || input.withdrawalAmount === undefined) {
    throw AppError.badRequest('Enter the INR withdrawal amount');
  }
}

async function addPayment(trainerId, input, user) {
  let payment = withAmounts(input);
  if (isAdmin(user)) requireWithdrawalAmount(payment);
  else payment = withoutAdminOnlyFields(payment, null);
  const paymentId = await paymentRepository.create(trainerId, payment);
  return findNumbered(trainerId, paymentId);
}

async function updatePayment(trainerId, paymentId, input, user) {
  const current = await findOrFail(trainerId, paymentId);
  let update = input;
  if (isAdmin(user)) requireWithdrawalAmount(update);
  else update = withoutAdminOnlyFields(input, current);
  await paymentRepository.update(paymentId, update);
  return paymentRepository.findById(trainerId, paymentId);
}

async function updateCommission(trainerId, paymentId, input) {
  await findOrFail(trainerId, paymentId);
  await paymentRepository.updateCommission(paymentId, input);
  return findNumbered(trainerId, paymentId);
}

async function getPaymentAttachment(trainerId, paymentId) {
  await findOrFail(trainerId, paymentId);
  return paymentRepository.findAttachment(paymentId);
}

async function deletePayment(trainerId, paymentId) {
  await findOrFail(trainerId, paymentId);
  await paymentRepository.remove(paymentId);
}

/** findById already includes the payment's number (1 = first payment entered). */
function findNumbered(trainerId, paymentId) {
  return paymentRepository.findById(trainerId, paymentId);
}

async function findOrFail(trainerId, paymentId) {
  const payment = await paymentRepository.findById(trainerId, paymentId);
  if (!payment) throw AppError.notFound('Payment not found');
  return payment;
}

module.exports = { getPaymentHistory, addPayment, updatePayment, updateCommission, getPaymentAttachment, deletePayment };
