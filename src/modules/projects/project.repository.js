/** SQL for the `projects` table. */
const { pool } = require('../../config/db');

function toProject(row) {
  return {
    id: row.id,
    trainerId: row.trainer_id,
    projectName: row.project_name,
    platform: row.platform,
    status: row.status,
    tasksCompleted: row.tasks_completed,
    tasksPaid: row.tasks_paid,
    amountReceived: row.amount_received,
    startedOn: row.started_on,
    notes: row.notes,
    updatedAt: row.updated_at,
  };
}

async function findByTrainer(trainerId) {
  const [rows] = await pool.query(
    'SELECT * FROM projects WHERE trainer_id = ? ORDER BY created_at DESC',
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

async function create(trainerId, project) {
  const [result] = await pool.query(
    `INSERT INTO projects
       (trainer_id, project_name, platform, status, tasks_completed, tasks_paid,
        amount_received, started_on, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      trainerId,
      project.projectName,
      project.platform,
      project.status,
      project.tasksCompleted,
      project.tasksPaid,
      project.amountReceived,
      project.startedOn,
      project.notes,
    ],
  );
  return result.insertId;
}

async function update(projectId, project) {
  await pool.query(
    `UPDATE projects SET
       project_name = ?, platform = ?, status = ?, tasks_completed = ?, tasks_paid = ?,
       amount_received = ?, started_on = ?, notes = ?
     WHERE id = ?`,
    [
      project.projectName,
      project.platform,
      project.status,
      project.tasksCompleted,
      project.tasksPaid,
      project.amountReceived,
      project.startedOn,
      project.notes,
      projectId,
    ],
  );
}

async function updateProgress(projectId, progress) {
  await pool.query(
    'UPDATE projects SET tasks_completed = ?, tasks_paid = ?, amount_received = ? WHERE id = ?',
    [progress.tasksCompleted, progress.tasksPaid, progress.amountReceived, projectId],
  );
}

async function remove(projectId) {
  await pool.query('DELETE FROM projects WHERE id = ?', [projectId]);
}

module.exports = { findByTrainer, findById, create, update, updateProgress, remove };
