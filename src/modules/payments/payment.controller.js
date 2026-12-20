const paymentService = require('./payment.service');

const ids = (req) => [Number(req.params.trainerId), Number(req.params.paymentId)];

async function list(req, res) {
  res.json(await paymentService.getPaymentHistory(Number(req.params.trainerId)));
}

async function create(req, res) {
  const payment = await paymentService.addPayment(Number(req.params.trainerId), req.body, req.user);
  res.status(201).json(payment);
}

async function update(req, res) {
  res.json(await paymentService.updatePayment(...ids(req), req.body, req.user));
}

async function updateCommission(req, res) {
  res.json(await paymentService.updateCommission(...ids(req), req.body));
}

async function getAttachment(req, res) {
  const attachment = await paymentService.getPaymentAttachment(...ids(req));
  if (!attachment) return res.status(404).json({ message: 'No image attached to this payment' });
  res.json({ dataUrl: `data:${attachment.mimeType};base64,${attachment.imageData.toString('base64')}` });
}

async function remove(req, res) {
  await paymentService.deletePayment(...ids(req));
  res.status(204).end();
}

module.exports = { list, create, update, updateCommission, getAttachment, remove };
