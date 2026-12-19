const AppError = require('../../utils/AppError');
const { toBothCurrencies } = require('../../utils/currency');
const { getUsdInrRate } = require('../rates/rate.service');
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

/** Converts the typed Greenlite amount into INR + USD at `rate`. */
function withBothAmounts(input, rate) {
  const { inr, usd } = toBothCurrencies(input.withdrawalAmount, input.withdrawalCurrency, rate);
  return { ...input, withdrawalAmountInr: inr, withdrawalAmountUsd: usd, exchangeRate: rate };
}

async function addPayment(trainerId, input) {
  const { usdInr } = await getUsdInrRate();
  const paymentId = await paymentRepository.create(trainerId, withBothAmounts(input, usdInr));
  return findNumbered(trainerId, paymentId);
}

/** Editing keeps the rate the payment was first saved with, so its value does not drift. */
async function updatePayment(trainerId, paymentId, input) {
  const existing = await findOrFail(trainerId, paymentId);
  const rate = existing.exchangeRate ?? (await getUsdInrRate()).usdInr;
  await paymentRepository.update(paymentId, withBothAmounts(input, rate));
  return findNumbered(trainerId, paymentId);
}

async function updateCommission(trainerId, paymentId, input) {
  await findOrFail(trainerId, paymentId);
  await paymentRepository.updateCommission(paymentId, input);
  return findNumbered(trainerId, paymentId);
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

module.exports = { getPaymentHistory, addPayment, updatePayment, updateCommission, deletePayment };
