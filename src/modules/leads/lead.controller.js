const leadService = require('./lead.service');

const LEAD_STATUSES = ['open', 'converted'];

async function list(req, res) {
  const { search, status } = req.query;
  const leads = await leadService.listLeads({
    search: search?.trim(),
    status: LEAD_STATUSES.includes(status) ? status : undefined,
  });
  res.json(leads);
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

module.exports = { list, getOne, create, update, remove, convert };
