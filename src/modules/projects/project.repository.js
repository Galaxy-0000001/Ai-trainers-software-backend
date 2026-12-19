/** SQL for the `projects` table and its `project_updates` history. */
const { pool } = require('../../config/db');

const nullableNumber = (value) => (value === null || value === undefined ? null : Number(value));

function toProject(row) {
  return {
    id: row.id,
    trainerId: row.trainer_id,
    projectName: row.project_name,
    platform: row.platform,
    status: row.status,
    tasksCompleted: row.tasks_completed,
    tasksPaid: row.tasks_paid,
    amountReceived: Number(row.amount_received), // INR
    amountReceivedUsd: nullableNumber(row.amount_received_usd),
    amountCurrency: row.amount_currency,
    startedOn: row.started_on,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toUpdate(row) {
  return {
    id: row.id,
    projectId: row.project_id,
    tasksCompleted: row.tasks_completed,
    tasksPaid: row.tasks_paid,
    amountInr: Number(row.amount_inr),
    amountUsd: nullableNumber(row.amount_usd),
    amountCurrency: row.amount_currency,
    exchangeRate: nullableNumber(row.exchange_rate),
    updatedBy: row.updated_by,
    createdAt: row.created_at,
  };
}

async function findByTrainer(trainerId) {
  const [rows] = await pool.query(
    'SELECT * FROM projects WHERE trainer_id = ? ORDER BY created_at DESC, id DESC',
    [trainerId],
  );
  return rows.map(toProject);
}

async function findById(trainerId, projectId) {
  const [rows] = await pool.query('SELECT * FROM projects WHERE id = ? AND trainer_id = ?', [
    projectId,
    trainerId,
  ]);
  return rows[0] ? toProject(rows[0]) : null;
}

/** Every update of the given projects, oldest first. */
async function findUpdates(projectIds) {
  if (projectIds.length === 0) return [];
  const [rows] = await pool.query(
    'SELECT * FROM project_updates WHERE project_id IN (?) ORDER BY project_id, id',
    [projectIds],
  );
  return rows.map(toUpdate);
}

/** `totals`: { tasksCompleted, tasksPaid, amountInr, amountUsd, amountCurrency } */
const totalValues = (totals) => [
  totals.tasksCompleted,
  totals.tasksPaid,
  totals.amountInr,
  totals.amountUsd,
  totals.amountCurrency,
];

async function create(trainerId, project, totals) {
  const [result] = await pool.query(
    `INSERT INTO projects
       (trainer_id, project_name, platform, status, started_on, notes,
        tasks_completed, tasks_paid, amount_received, amount_received_usd, amount_currency)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      trainerId,
      project.projectName,
      project.platform,
      project.status,
      project.startedOn,
      project.notes,
      ...totalValues(totals),
    ],
  );
  return result.insertId;
}

async function update(projectId, project, totals) {
  await pool.query(
    `UPDATE projects SET
       project_name = ?, platform = ?, status = ?, started_on = ?, notes = ?,
       tasks_completed = ?, tasks_paid = ?, amount_received = ?, amount_received_usd = ?, amount_currency = ?
     WHERE id = ?`,
    [project.projectName, project.platform, project.status, project.startedOn, project.notes, ...totalValues(totals), projectId],
  );
}

async function updateProgress(projectId, totals) {
  await pool.query(
    `UPDATE projects SET
       tasks_completed = ?, tasks_paid = ?, amount_received = ?, amount_received_usd = ?, amount_currency = ?
     WHERE id = ?`,
    [...totalValues(totals), projectId],
  );
}

/** Adds one row to the project's history. */
async function addUpdate(projectId, totals, rate, updatedBy) {
  await pool.query(
    `INSERT INTO project_updates
       (project_id, tasks_completed, tasks_paid, amount_inr, amount_usd, amount_currency, exchange_rate, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [projectId, ...totalValues(totals), rate, updatedBy],
  );
}

async function findUpdate(projectId, updateId) {
  const [rows] = await pool.query('SELECT * FROM project_updates WHERE id = ? AND project_id = ?', [updateId, projectId]);
  return rows[0] ? toUpdate(rows[0]) : null;
}

/** The newest history row of a project, or null if it has none. */
async function latestUpdate(projectId) {
  const [rows] = await pool.query('SELECT * FROM project_updates WHERE project_id = ? ORDER BY id DESC LIMIT 1', [
    projectId,
  ]);
  return rows[0] ? toUpdate(rows[0]) : null;
}

async function editUpdate(updateId, totals, rate) {
  await pool.query(
    `UPDATE project_updates SET
       tasks_completed = ?, tasks_paid = ?, amount_inr = ?, amount_usd = ?, amount_currency = ?, exchange_rate = ?
     WHERE id = ?`,
    [...totalValues(totals), rate, updateId],
  );
}

async function removeUpdate(updateId) {
  await pool.query('DELETE FROM project_updates WHERE id = ?', [updateId]);
}

async function remove(projectId) {
  await pool.query('DELETE FROM projects WHERE id = ?', [projectId]);
}

module.exports = {
  findByTrainer,
  findById,
  findUpdates,
  findUpdate,
  latestUpdate,
  create,
  update,
  updateProgress,
  addUpdate,
  editUpdate,
  removeUpdate,
  remove,
};
