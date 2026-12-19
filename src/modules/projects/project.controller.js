const projectService = require('./project.service');

const ids = (req) => [Number(req.params.trainerId), Number(req.params.projectId)];

async function list(req, res) {
  res.json(await projectService.listProjects(Number(req.params.trainerId)));
}

async function create(req, res) {
  const project = await projectService.addProject(Number(req.params.trainerId), req.body, req.user);
  res.status(201).json(project);
}

async function update(req, res) {
  res.json(await projectService.updateProject(...ids(req), req.body, req.user));
}

async function updateProgress(req, res) {
  res.json(await projectService.updateProgress(...ids(req), req.body, req.user));
}

const entryIds = (req) => [...ids(req), Number(req.params.entryId)];

async function updateEntry(req, res) {
  res.json(await projectService.updateEntry(...entryIds(req), req.body));
}

async function removeEntry(req, res) {
  res.json(await projectService.deleteEntry(...entryIds(req)));
}

async function remove(req, res) {
  await projectService.deleteProject(...ids(req));
  res.status(204).end();
}

module.exports = { list, create, update, updateProgress, updateEntry, removeEntry, remove };
