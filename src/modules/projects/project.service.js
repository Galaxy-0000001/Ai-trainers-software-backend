const AppError = require('../../utils/AppError');
const { ROLES } = require('../../utils/constants');
const projectRepository = require('./project.repository');

/** Numbers a trainer may change themselves — but only upwards. */
const PROGRESS_FIELDS = {
  tasksCompleted: 'Tasks completed',
  tasksPaid: 'Paid tasks',
  amountReceived: 'Amount received',
};

async function listProjects(trainerId) {
  return projectRepository.findByTrainer(trainerId);
}

async function addProject(trainerId, input) {
  const projectId = await projectRepository.create(trainerId, input);
  return projectRepository.findById(trainerId, projectId);
}

async function updateProject(trainerId, projectId, input) {
  await findOrFail(trainerId, projectId);
  await projectRepository.update(projectId, input);
  return projectRepository.findById(trainerId, projectId);
}

/**
 * Updates tasks and amount.
 * Rule: a trainer can only increase them. Lowering a number needs an admin.
 */
async function updateProgress(trainerId, projectId, input, user) {
  const project = await findOrFail(trainerId, projectId);

  if (user.role === ROLES.TRAINER) {
    for (const [field, label] of Object.entries(PROGRESS_FIELDS)) {
      if (input[field] < project[field]) {
        throw AppError.forbidden(
          `${label} cannot go down (currently ${project[field]}). Please contact the admin to lower it.`,
        );
      }
    }
  }

  if (input.tasksPaid > input.tasksCompleted) {
    throw AppError.badRequest('Paid tasks cannot be more than completed tasks');
  }

  await projectRepository.updateProgress(projectId, input);
  return projectRepository.findById(trainerId, projectId);
}

async function deleteProject(trainerId, projectId) {
  await findOrFail(trainerId, projectId);
  await projectRepository.remove(projectId);
}

async function findOrFail(trainerId, projectId) {
  const project = await projectRepository.findById(trainerId, projectId);
  if (!project) throw AppError.notFound('Project not found');
  return project;
}

module.exports = { listProjects, addProject, updateProject, updateProgress, deleteProject };
