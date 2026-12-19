const leadService = require('./lead.service');
const { LEAD_STATUSES } = require('../../utils/constants');

const CONVERSION = ['open', 'converted'];

async function list(req, res) {
  const { search, status, stage } = req.query;
  const leads = await leadService.listLeads({
    search: search?.trim(),
    status: CONVERSION.includes(status) ? status : undefined,
    stage: LEAD_STATUSES.includes(stage) ? stage : undefined,
  });
  res.json(leads);
}

/** The logged-in lead's own record. */
async function me(req, res) {
  res.json(await leadService.getLead(req.user.id));
}

async function getOne(req, res) {
  res.json(await leadService.getLead(Number(req.params.leadId)));
}

async function create(req, res) {
  res.status(201).json(await leadService.createLead(req.body));
}

async function update(req, res) {
  res.json(await leadService.updateLead(Number(req.params.leadId), req.body));
}

async function remove(req, res) {
  await leadService.deleteLead(Number(req.params.leadId));
  res.status(204).end();
}

async function convert(req, res) {
  const trainer = await leadService.convertLead(Number(req.params.leadId), req.body);
  res.status(201).json(trainer);
}

module.exports = { list, me, getOne, create, update, remove, convert };
