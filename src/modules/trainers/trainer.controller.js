/** HTTP layer: reads the request, calls the service, sends the response. */
const trainerService = require('./trainer.service');
const { TRAINER_STATUSES } = require('../../utils/constants');

async function list(req, res) {
  const { search, status, paymentStatus, weekCovered, weekStart, weekEnd } = req.query;
  const trainers = await trainerService.listTrainers({
    search: search?.trim(),
    status: TRAINER_STATUSES.includes(status) ? status : undefined,
    paymentStatus: ['waiting', 'received', 'no_payment'].includes(paymentStatus) ? paymentStatus : undefined,
    weekCovered: ['covered', 'not_covered'].includes(weekCovered) ? weekCovered : undefined,
    weekStart: typeof weekStart === 'string' ? weekStart : undefined,
    weekEnd: typeof weekEnd === 'string' ? weekEnd : undefined,
  });
  res.json(trainers);
}

async function nextCode(req, res) {
  res.json({ code: await trainerService.getNextTrainerCode() });
}

async function getOne(req, res) {
  const trainer = await trainerService.getTrainer(Number(req.params.trainerId));
  res.json(trainer);
}

async function create(req, res) {
  const trainer = await trainerService.createTrainer(req.body);
  res.status(201).json(trainer);
}

async function update(req, res) {
  const trainer = await trainerService.updateTrainer(Number(req.params.trainerId), req.body, req.user);
  res.json(trainer);
}

async function updateCheckIn(req, res) {
  const trainer = await trainerService.updateTrainerCheckIn(Number(req.params.trainerId), req.body);
  res.json(trainer);
}

async function remove(req, res) {
  await trainerService.deleteTrainer(Number(req.params.trainerId));
  res.status(204).end();
}

module.exports = { list, nextCode, getOne, create, update, updateCheckIn, remove };
