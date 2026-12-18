const projectService = require('./project.service');

const ids = (req) => [Number(req.params.trainerId), Number(req.params.projectId)];

async function list(req, res) {
  res.json(await projectService.listProjects(Number(req.params.trainerId)));
}

async function create(req, res) {
  const project = await projectService.addProject(Number(req.params.trainerId), req.body);
  res.status(201).json(project);
}

async function update(req, res) {
  res.json(await projectService.updateProject(...ids(req), req.body));
}

async function updateProgress(req, res) {
  res.json(await projectService.updateProgress(...ids(req), req.body, req.user));
}

async function remove(req, res) {
  await projectService.deleteProject(...ids(req));
  res.status(204).end();
}

module.exports = { list, create, update, updateProgress, remove };
