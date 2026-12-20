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

async function addPayment(trainerId, input) {
  const paymentId = await paymentRepository.create(trainerId, withAmounts(input));
  return findNumbered(trainerId, paymentId);
}

async function updatePayment(trainerId, paymentId, input, user) {
  const current = await findOrFail(trainerId, paymentId);
  let update = input;
  if (user?.role === ROLES.TRAINER) {
    update = {
      ...input,
      withdrawalAmount: current.withdrawalAmount,
      withdrawalAmountUsd: current.withdrawalAmountUsd,
      exchangeRate: current.exchangeRate,
      tasksPaid: current.tasksPaid,
      withdrawalDate: current.withdrawalDate,
      receivedAmount: current.receivedAmount,
      receivedDate: current.receivedDate,
    };
  }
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

async function findNumbered(trainerId, paymentId) {
  const [payment, number] = await Promise.all([
    paymentRepository.findById(trainerId, paymentId),
    paymentRepository.positionOf(trainerId, paymentId),
  ]);
  return { ...payment, number };
}

async function findOrFail(trainerId, paymentId) {
  const payment = await paymentRepository.findById(trainerId, paymentId);
  if (!payment) throw AppError.notFound('Payment not found');
  return payment;
}

module.exports = { getPaymentHistory, addPayment, updatePayment, updateCommission, getPaymentAttachment, deletePayment };
