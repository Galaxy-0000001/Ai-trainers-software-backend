const service = require('./hospitalLead.service');
const { HOSPITAL_LEAD_STATUSES } = require('../../utils/constants');

async function list(req, res) {
  const { search, status } = req.query;
  res.json(await service.list(
    typeof search === 'string' ? search.trim() : undefined,
    HOSPITAL_LEAD_STATUSES.includes(status) ? status : undefined,
  ));
}

async function create(req, res) {
  res.status(201).json(await service.create(req.body));
}

async function update(req, res) {
  res.json(await service.update(Number(req.params.hospitalLeadId), req.body));
}

async function remove(req, res) {
  await service.remove(Number(req.params.hospitalLeadId));
  res.status(204).end();
}

module.exports = { list, create, update, remove };
