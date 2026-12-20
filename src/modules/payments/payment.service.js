const AppError = require('../../utils/AppError');
const paymentRepository = require('./payment.repository');

/** Full payment history plus totals. */
async function getPaymentHistory(trainerId) {
  const [payments, summary] = await Promise.all([
    paymentRepository.findByTrainer(trainerId),
    paymentRepository.summarizeByTrainer(trainerId),
  ]);
  return { payments, summary };
}

async function addPayment(trainerId, input) {
  const paymentId = await paymentRepository.create(trainerId, input);
  return paymentRepository.findById(trainerId, paymentId);
}

async function updatePayment(trainerId, paymentId, input) {
  await findOrFail(trainerId, paymentId);
  await paymentRepository.update(paymentId, input);
  return paymentRepository.findById(trainerId, paymentId);
}

async function updateCommission(trainerId, paymentId, input) {
  await findOrFail(trainerId, paymentId);
  await paymentRepository.updateCommission(paymentId, input);
  return paymentRepository.findById(trainerId, paymentId);
}

async function getPaymentAttachment(trainerId, paymentId) {
  await findOrFail(trainerId, paymentId);
  return paymentRepository.findAttachment(paymentId);
}

async function deletePayment(trainerId, paymentId) {
  await findOrFail(trainerId, paymentId);
  await paymentRepository.remove(paymentId);
}

async function findOrFail(trainerId, paymentId) {
  const payment = await paymentRepository.findById(trainerId, paymentId);
  if (!payment) throw AppError.notFound('Payment not found');
  return payment;
}

module.exports = { getPaymentHistory, addPayment, updatePayment, updateCommission, getPaymentAttachment, deletePayment };
