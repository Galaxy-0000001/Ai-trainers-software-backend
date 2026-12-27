const { pool } = require('../../config/db');

function toNote(row) {
  return {
    id: row.id,
    adminId: row.admin_id,
    content: row.content,
    noteDate: row.note_date,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function list(adminId, { date, status } = {}) {
  const conditions = ['admin_id = ?'];
  const values = [adminId];
  if (date) {
    conditions.push('note_date = ?');
    values.push(date);
  }
  if (status === 'pending' || status === 'done') {
    conditions.push('status = ?');
    values.push(status);
  }

  const [rows] = await pool.query(
    `SELECT * FROM admin_notes
     WHERE ${conditions.join(' AND ')}
     ORDER BY note_date DESC, status ASC, updated_at DESC, id DESC`,
    values,
  );
  return rows.map(toNote);
}

async function findById(adminId, noteId) {
  const [rows] = await pool.query(
    'SELECT * FROM admin_notes WHERE id = ? AND admin_id = ?',
    [noteId, adminId],
  );
  return rows[0] ? toNote(rows[0]) : null;
}

async function create(adminId, note) {
  const [result] = await pool.query(
    `INSERT INTO admin_notes (admin_id, content, note_date, status)
     VALUES (?, ?, ?, ?)`,
    [adminId, note.content, note.noteDate, note.status],
  );
  return result.insertId;
}

async function update(adminId, noteId, note) {
  const [result] = await pool.query(
    `UPDATE admin_notes
     SET content = ?, note_date = ?, status = ?
     WHERE id = ? AND admin_id = ?`,
    [note.content, note.noteDate, note.status, noteId, adminId],
  );
  return result.affectedRows > 0;
}

async function setStatus(adminId, noteId, status) {
  const [result] = await pool.query(
    'UPDATE admin_notes SET status = ? WHERE id = ? AND admin_id = ?',
    [status, noteId, adminId],
  );
  return result.affectedRows > 0;
}

async function remove(adminId, noteId) {
  const [result] = await pool.query(
    'DELETE FROM admin_notes WHERE id = ? AND admin_id = ?',
    [noteId, adminId],
  );
  return result.affectedRows > 0;
}

module.exports = { list, findById, create, update, setStatus, remove };
