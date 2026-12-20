/**
 * SQL for `projects` and its weekly entries (`project_updates`).
 * Each entry holds one week's numbers; the project's totals are their sum.
 */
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

/** { tasksCompleted, tasksPaid, amountInr, amountUsd, amountCurrency } in column order */
const totalValues = (totals) => [
  totals.tasksCompleted,
  totals.tasksPaid,
  totals.amountInr,
  totals.amountUsd,
  totals.amountCurrency,
];

async function create(trainerId, project) {
  const [result] = await pool.query(
    `INSERT INTO projects (trainer_id, project_name, platform, status, started_on, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [trainerId, project.projectName, project.platform, project.status, project.startedOn, project.notes],
  );
  return result.insertId;
}

async function update(projectId, project) {
  await pool.query(
    'UPDATE projects SET project_name = ?, platform = ?, status = ?, started_on = ?, notes = ? WHERE id = ?',
    [project.projectName, project.platform, project.status, project.startedOn, project.notes, projectId],
  );
}

/** Sets the project's totals to the sum of all its weeks. */
async function syncTotals(projectId) {
  await pool.query(
    `UPDATE projects p
     LEFT JOIN (
       SELECT project_id,
              SUM(tasks_completed) AS completed,
              SUM(tasks_paid)      AS paid,
              SUM(amount_inr)      AS inr,
              SUM(amount_usd)      AS usd
       FROM project_updates WHERE project_id = ? GROUP BY project_id
     ) w ON w.project_id = p.id
     SET p.tasks_completed = GREATEST(COALESCE(w.completed, 0), 0),
         p.tasks_paid      = GREATEST(COALESCE(w.paid, 0), 0),
         p.amount_received = COALESCE(w.inr, 0),
         p.amount_received_usd = COALESCE(w.usd, 0)
     WHERE p.id = ?`,
    [projectId, projectId],
  );
}

/** Adds one week entry. `week`: { tasksCompleted, tasksPaid, amountInr, amountUsd, amountCurrency } */
async function addUpdate(projectId, week, rate, updatedBy) {
  const [result] = await pool.query(
    `INSERT INTO project_updates
       (project_id, tasks_completed, tasks_paid, amount_inr, amount_usd, amount_currency, exchange_rate, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [projectId, ...totalValues(week), rate, updatedBy],
  );
  return result.insertId;
}

async function findUpdate(projectId, updateId) {
  const [rows] = await pool.query('SELECT * FROM project_updates WHERE id = ? AND project_id = ?', [updateId, projectId]);
  return rows[0] ? toUpdate(rows[0]) : null;
}

async function editUpdate(updateId, week, rate) {
  await pool.query(
    `UPDATE project_updates SET
       tasks_completed = ?, tasks_paid = ?, amount_inr = ?, amount_usd = ?, amount_currency = ?, exchange_rate = ?
     WHERE id = ?`,
    [...totalValues(week), rate, updateId],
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
  create,
  update,
  syncTotals,
  addUpdate,
  editUpdate,
  removeUpdate,
  remove,
};
