/** SQL for the `leads` table. */
const { pool } = require('../../config/db');

function toLead(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    linkedinId: row.linkedin_id,
    convertedTrainerId: row.converted_trainer_id,
    convertedAt: row.converted_at,
    isConverted: row.converted_at !== null,
    createdAt: row.created_at,
  };
}

/** status: 'open' (not converted yet) | 'converted' | undefined (all) */
async function findAll({ search, status } = {}) {
  const conditions = [];
  const params = [];

  if (search) {
    const like = `%${search}%`;
    conditions.push('(name LIKE ? OR email LIKE ? OR phone LIKE ? OR linkedin_id LIKE ?)');
    params.push(like, like, like, like);
  }
  if (status === 'open') conditions.push('converted_at IS NULL');
  if (status === 'converted') conditions.push('converted_at IS NOT NULL');

  const where = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(`SELECT * FROM leads${where} ORDER BY created_at DESC`, params);
  return rows.map(toLead);
}

/** Pass `forUpdate` inside a transaction to lock the row (stops a double convert). */
async function findById(id, db = pool, { forUpdate = false } = {}) {
  const [rows] = await db.query(`SELECT * FROM leads WHERE id = ?${forUpdate ? ' FOR UPDATE' : ''}`, [id]);
  return rows[0] ? toLead(rows[0]) : null;
}

async function create(lead) {
  const [result] = await pool.query(
    'INSERT INTO leads (name, email, phone, linkedin_id) VALUES (?, ?, ?, ?)',
    [lead.name, lead.email, lead.phone, lead.linkedinId],
  );
  return result.insertId;
}

async function update(id, lead) {
  await pool.query('UPDATE leads SET name = ?, email = ?, phone = ?, linkedin_id = ? WHERE id = ?', [
    lead.name,
    lead.email,
    lead.phone,
    lead.linkedinId,
    id,
  ]);
}

async function markConverted(db, id, trainerId) {
  await db.query(
    'UPDATE leads SET converted_trainer_id = ?, converted_at = CURRENT_TIMESTAMP WHERE id = ?',
    [trainerId, id],
  );
}

async function remove(id) {
  await pool.query('DELETE FROM leads WHERE id = ?', [id]);
}

module.exports = { findAll, findById, create, update, markConverted, remove };
