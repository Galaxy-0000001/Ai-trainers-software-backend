const projectService = require('./project.service');

const ids = (req) => [Number(req.params.trainerId), Number(req.params.projectId)];
const weekIds = (req) => [...ids(req), Number(req.params.entryId)];

async function list(req, res) {
  res.json(await projectService.listProjects(Number(req.params.trainerId)));
}

async function create(req, res) {
  const project = await projectService.addProject(Number(req.params.trainerId), req.body, req.user);
  res.status(201).json(project);
}

async function update(req, res) {
  res.json(await projectService.updateProject(...ids(req), req.body));
}

async function addWeek(req, res) {
  res.status(201).json(await projectService.addWeek(...ids(req), req.body, req.user));
}

async function updateWeek(req, res) {
  res.json(await projectService.updateWeek(...weekIds(req), req.body));
}

async function removeWeek(req, res) {
  res.json(await projectService.deleteWeek(...weekIds(req)));
}

async function remove(req, res) {
  await projectService.deleteProject(...ids(req));
  res.status(204).end();
}

module.exports = { list, create, update, addWeek, updateWeek, removeWeek, remove };
