const service = require('./note.service');

async function list(req, res) {
  res.json(await service.list(req.user.id, {
    date: req.query.date,
    status: req.query.status,
  }));
}

async function create(req, res) {
  res.status(201).json(await service.create(req.user.id, req.body));
}

async function update(req, res) {
  res.json(await service.update(req.user.id, Number(req.params.noteId), req.body));
}

async function setStatus(req, res) {
  res.json(await service.setStatus(
    req.user.id,
    Number(req.params.noteId),
    req.body.status,
  ));
}

async function remove(req, res) {
  await service.remove(req.user.id, Number(req.params.noteId));
  res.status(204).end();
}

module.exports = { list, create, update, setStatus, remove };
