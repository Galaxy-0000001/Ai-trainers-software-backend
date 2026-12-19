/**
 * Projects and their weekly entries.
 * Each entry is one week: tasks completed, tasks paid and amount paid THAT week.
 * The project's totals are the sum of its weeks (kept in the projects row by syncTotals).
 */
const AppError = require('../../utils/AppError');
const projectRepository = require('./project.repository');

/** Projects, each with its totals, unpaid tasks and weeks. */
async function listProjects(trainerId) {
  const projects = await projectRepository.findByTrainer(trainerId);
  const updates = await projectRepository.findUpdates(projects.map((project) => project.id));
  const result = projects.map((project) => withWeeks(project, updates.filter((u) => u.projectId === project.id)));

  // Stored totals that no longer match the weeks (older data) are corrected, so the dashboard agrees too
  const stale = result.filter((project, index) => {
    const stored = projects[index];
    return (
      stored.tasksCompleted !== project.tasksCompleted ||
      stored.tasksPaid !== project.tasksPaid ||
      stored.amountReceived !== project.amountReceived
    );
  });
  await Promise.all(stale.map((project) => projectRepository.syncTotals(project.id)));
  return result;
}

/**
 * history: newest first. Each week has its number (1 = first week), its own
 * numbers, and the running totals up to and including that week.
 */
function withWeeks(project, updates) {
  const running = { tasksCompleted: 0, tasksPaid: 0, amountInr: 0, amountUsd: 0 };
  const history = updates.map((week, index) => {
    running.tasksCompleted += week.tasksCompleted;
    running.tasksPaid += week.tasksPaid;
    running.amountInr = round2(running.amountInr + week.amountInr);
    running.amountUsd = round2(running.amountUsd + (week.amountUsd ?? 0));
    return {
      ...week,
      number: index + 1,
      totals: { ...running, unpaidTasks: Math.max(0, running.tasksCompleted - running.tasksPaid) },
    };
  });

  // Project totals = the sum of every week entered
  return {
    ...project,
    tasksCompleted: running.tasksCompleted,
    tasksPaid: running.tasksPaid,
    amountReceived: running.amountInr,
    amountReceivedUsd: running.amountUsd,
    unpaidTasks: Math.max(0, running.tasksCompleted - running.tasksPaid),
    history: history.reverse(),
  };
}

const round2 = (value) => Math.round(value * 100) / 100;

/** One week's input -> the row to store. Both amounts are typed in. */
function toWeek(input) {
  return {
    tasksCompleted: input.tasksCompleted,
    tasksPaid: input.tasksPaid,
    amountInr: input.amountInr,
    amountUsd: input.amountUsd,
    amountCurrency: 'USD',
  };
}

/** The rate the two amounts imply (INR per 1 USD), kept for reference. */
const rateOf = (input) => (input.amountUsd > 0 ? Math.round((input.amountInr / input.amountUsd) * 10000) / 10000 : null);

const hasNumbers = (input) =>
  input.tasksCompleted > 0 || input.tasksPaid > 0 || input.amountUsd > 0 || input.amountInr > 0;

/**
 * Paid tasks can never be more than completed tasks over the whole project.
 * Checked before saving: the project's totals with `removed` taken out and `added` put in.
 */
function checkTotals(project, { removed, added }) {
  const completed = project.tasksCompleted - (removed?.tasksCompleted ?? 0) + (added?.tasksCompleted ?? 0);
  const paid = project.tasksPaid - (removed?.tasksPaid ?? 0) + (added?.tasksPaid ?? 0);
  if (paid > completed) {
    throw AppError.badRequest(
      `Paid tasks (${paid}) would be more than completed tasks (${completed}) for this project`,
    );
  }
}

/** New project. If week numbers are given they become its 1st week. */
async function addProject(trainerId, input, user) {
  if (input.tasksPaid > input.tasksCompleted) {
    throw AppError.badRequest('Paid tasks cannot be more than completed tasks');
  }
  const projectId = await projectRepository.create(trainerId, input);
  if (hasNumbers(input)) {
    await projectRepository.addUpdate(projectId, toWeek(input), rateOf(input), user.role);
    await projectRepository.syncTotals(projectId);
  }
  return findWithWeeks(trainerId, projectId);
}

/** Admin: name, platform, status, start date, notes. */
async function updateProject(trainerId, projectId, input) {
  await findOrFail(trainerId, projectId);
  await projectRepository.update(projectId, input);
  return findWithWeeks(trainerId, projectId);
}

/** Admin or trainer: add the next week. */
async function addWeek(trainerId, projectId, input, user) {
  const project = await findOrFail(trainerId, projectId);
  if (!hasNumbers(input)) throw AppError.badRequest('Enter at least one number for this week');
  checkTotals(project, { added: input });

  await projectRepository.addUpdate(projectId, toWeek(input), rateOf(input), user.role);
  await projectRepository.syncTotals(projectId);
  return findWithWeeks(trainerId, projectId);
}

/** Admin: correct one week. */
async function updateWeek(trainerId, projectId, weekId, input) {
  const project = await findOrFail(trainerId, projectId);
  const week = await findWeekOrFail(projectId, weekId);
  checkTotals(project, { removed: week, added: input });

  await projectRepository.editUpdate(weekId, toWeek(input), rateOf(input));
  await projectRepository.syncTotals(projectId);
  return findWithWeeks(trainerId, projectId);
}

/** Admin: remove one week; the totals drop by its numbers. */
async function deleteWeek(trainerId, projectId, weekId) {
  const project = await findOrFail(trainerId, projectId);
  const week = await findWeekOrFail(projectId, weekId);
  checkTotals(project, { removed: week });

  await projectRepository.removeUpdate(weekId);
  await projectRepository.syncTotals(projectId);
  return findWithWeeks(trainerId, projectId);
}

async function deleteProject(trainerId, projectId) {
  await findOrFail(trainerId, projectId);
  await projectRepository.remove(projectId);
}

async function findWithWeeks(trainerId, projectId) {
  const project = await projectRepository.findById(trainerId, projectId);
  return withWeeks(project, await projectRepository.findUpdates([projectId]));
}

async function findWeekOrFail(projectId, weekId) {
  const week = await projectRepository.findUpdate(projectId, weekId);
  if (!week) throw AppError.notFound('Week entry not found');
  return week;
}

async function findOrFail(trainerId, projectId) {
  const project = await projectRepository.findById(trainerId, projectId);
  if (!project) throw AppError.notFound('Project not found');
  return project;
}

module.exports = {
  listProjects,
  addProject,
  updateProject,
  addWeek,
  updateWeek,
  deleteWeek,
  deleteProject,
};
