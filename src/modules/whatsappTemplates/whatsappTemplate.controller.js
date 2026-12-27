const service = require('./whatsappTemplate.service');

async function list(req, res) {
  res.json(await service.list(req.user.id));
}

async function create(req, res) {
  res.status(201).json(await service.create(req.user.id, req.body));
}

async function update(req, res) {
  res.json(await service.update(req.user.id, Number(req.params.templateId), req.body));
}

async function remove(req, res) {
  await service.remove(req.user.id, Number(req.params.templateId));
  res.status(204).end();
}

module.exports = { list, create, update, remove };
