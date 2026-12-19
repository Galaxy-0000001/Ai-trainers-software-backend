const AppError = require('../../utils/AppError');
const { ROLES } = require('../../utils/constants');
const { toBothCurrencies, updateRunningTotal } = require('../../utils/currency');
const { getUsdInrRate } = require('../rates/rate.service');
const projectRepository = require('./project.repository');

const EMPTY = { tasksCompleted: 0, tasksPaid: 0, amountReceived: 0, amountReceivedUsd: 0 };

/** Projects, each with its totals, unpaid tasks and full update history. */
async function listProjects(trainerId) {
  const projects = await projectRepository.findByTrainer(trainerId);
  const updates = await projectRepository.findUpdates(projects.map((project) => project.id));
  return projects.map((project) => withHistory(project, updates.filter((u) => u.projectId === project.id)));
}

/**
 * history: newest first. Each entry has its number (1 = first entry) and how
 * much it added compared to the entry before it (+50 tasks, +₹50,000 ...).
 */
function withHistory(project, updates) {
  const history = updates.map((update, index) => {
    const before = updates[index - 1];
    const change = (key) => {
      if (!before) return update[key];
      if (update[key] === null || before[key] === null) return null;
      return Math.round((update[key] - before[key]) * 100) / 100;
    };
    return {
      ...update,
      number: index + 1,
      unpaidTasks: Math.max(0, update.tasksCompleted - update.tasksPaid),
      change: {
        tasksCompleted: change('tasksCompleted'),
        tasksPaid: change('tasksPaid'),
        amountInr: change('amountInr'),
        amountUsd: change('amountUsd'),
      },
    };
  });

  return {
    ...project,
    unpaidTasks: Math.max(0, project.tasksCompleted - project.tasksPaid),
    history: history.reverse(),
  };
}

/** The new totals in INR + USD. Only the amount added since `previous` is converted at today's rate. */
function newTotals(previous, input, rate) {
  const { inr, usd } = updateRunningTotal(
    { inr: previous.amountReceived, usd: previous.amountReceivedUsd },
    input.amountReceived,
    input.amountCurrency,
    rate,
  );
  return {
    tasksCompleted: input.tasksCompleted,
    tasksPaid: input.tasksPaid,
    amountInr: inr,
    amountUsd: usd,
    amountCurrency: input.amountCurrency,
  };
}

function numbersChanged(project, totals) {
  return (
    project.tasksCompleted !== totals.tasksCompleted ||
    project.tasksPaid !== totals.tasksPaid ||
    project.amountReceived !== totals.amountInr ||
    project.amountReceivedUsd !== totals.amountUsd
  );
}

async function addProject(trainerId, input, user) {
  const { usdInr } = await getUsdInrRate();
  const totals = newTotals(EMPTY, input, usdInr);
  const projectId = await projectRepository.create(trainerId, input, totals);
  await projectRepository.addUpdate(projectId, totals, usdInr, user.role);
  return findWithHistory(trainerId, projectId);
}

async function updateProject(trainerId, projectId, input, user) {
  const project = await findOrFail(trainerId, projectId);
  const { usdInr } = await getUsdInrRate();
  const totals = newTotals(project, input, usdInr);
  await projectRepository.update(projectId, input, totals);
  if (numbersChanged(project, totals)) await projectRepository.addUpdate(projectId, totals, usdInr, user.role);
  return findWithHistory(trainerId, projectId);
}

/**
 * Sets new totals for tasks and amount, and records them as a new history row.
 * Rule: a trainer can only increase them. Lowering a number needs an admin.
 */
async function updateProgress(trainerId, projectId, input, user) {
  const project = await findOrFail(trainerId, projectId);

  if (user.role === ROLES.TRAINER) {
    const currentAmount = input.amountCurrency === 'USD' ? project.amountReceivedUsd : project.amountReceived;
    const checks = [
      ['Tasks completed', input.tasksCompleted, project.tasksCompleted],
      ['Paid tasks', input.tasksPaid, project.tasksPaid],
      ['Total paid amount', input.amountReceived, currentAmount ?? 0],
    ];
    for (const [label, next, current] of checks) {
      if (next < current) {
        throw AppError.forbidden(
          `${label} cannot go down (currently ${current}). Please contact the admin to lower it.`,
        );
      }
    }
  }

  const { usdInr } = await getUsdInrRate();
  const totals = newTotals(project, input, usdInr);
  if (!numbersChanged(project, totals)) throw AppError.badRequest('Nothing changed. Enter the new totals.');

  await projectRepository.updateProgress(projectId, totals);
  await projectRepository.addUpdate(projectId, totals, usdInr, user.role);
  return findWithHistory(trainerId, projectId);
}

/**
 * Admin: correct one entry in a project's history. The entry keeps the rate it
 * was saved with. The project's totals always follow its newest entry.
 */
async function updateEntry(trainerId, projectId, entryId, input) {
  await findOrFail(trainerId, projectId);
  const entry = await findEntryOrFail(projectId, entryId);
  const rate = entry.exchangeRate ?? (await getUsdInrRate()).usdInr;
  const { inr, usd } = toBothCurrencies(input.amountReceived, input.amountCurrency, rate);
  await projectRepository.editUpdate(
    entryId,
    {
      tasksCompleted: input.tasksCompleted,
      tasksPaid: input.tasksPaid,
      amountInr: inr,
      amountUsd: usd,
      amountCurrency: input.amountCurrency,
    },
    rate,
  );
  await syncTotalsWithLatestEntry(projectId);
  return findWithHistory(trainerId, projectId);
}

/** Admin: remove one entry. The project's totals go back to the entry before it. */
async function deleteEntry(trainerId, projectId, entryId) {
  await findOrFail(trainerId, projectId);
  await findEntryOrFail(projectId, entryId);
  await projectRepository.removeUpdate(entryId);
  await syncTotalsWithLatestEntry(projectId);
  return findWithHistory(trainerId, projectId);
}

async function syncTotalsWithLatestEntry(projectId) {
  const latest = await projectRepository.latestUpdate(projectId);
  await projectRepository.updateProgress(projectId, {
    tasksCompleted: latest?.tasksCompleted ?? 0,
    tasksPaid: latest?.tasksPaid ?? 0,
    amountInr: latest?.amountInr ?? 0,
    amountUsd: latest ? latest.amountUsd : 0,
    amountCurrency: latest?.amountCurrency ?? 'INR',
  });
}

async function findEntryOrFail(projectId, entryId) {
  const entry = await projectRepository.findUpdate(projectId, entryId);
  if (!entry) throw AppError.notFound('Entry not found');
  return entry;
}

async function deleteProject(trainerId, projectId) {
  await findOrFail(trainerId, projectId);
  await projectRepository.remove(projectId);
}

async function findWithHistory(trainerId, projectId) {
  const project = await projectRepository.findById(trainerId, projectId);
  return withHistory(project, await projectRepository.findUpdates([projectId]));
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
  updateProgress,
  updateEntry,
  deleteEntry,
  deleteProject,
};
