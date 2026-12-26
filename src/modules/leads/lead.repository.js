/** SQL for the `leads` table. */
const { pool } = require('../../config/db');

function toLead(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    linkedinId: row.linkedin_id,
    referralName: row.referral_name,
    status: row.status,
    canLogin: Boolean(row.password_hash),
    convertedTrainerId: row.converted_trainer_id,
    convertedAt: row.converted_at,
    isConverted: row.converted_at !== null,
    createdAt: row.created_at,
  };
}

/**
 * status: 'open' (not converted yet) | 'converted' | undefined (all)
 * stage:  one onboarding status, e.g. 'slack_joined'
 */
async function findAll({ search, status, stage } = {}) {
  const conditions = [];
  const params = [];

  if (search) {
    const like = `%${search}%`;
    conditions.push('(name LIKE ? OR email LIKE ? OR phone LIKE ? OR linkedin_id LIKE ? OR referral_name LIKE ?)');
    params.push(like, like, like, like, like);
  }
  if (status === 'open') conditions.push('converted_at IS NULL');
  if (status === 'converted') conditions.push('converted_at IS NOT NULL');
  if (stage) {
    conditions.push('status = ?');
    params.push(stage);
  }

  const where = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(`SELECT * FROM leads${where} ORDER BY created_at DESC`, params);
  return rows.map(toLead);
}

/** Pass `forUpdate` inside a transaction to lock the row (stops a double convert). */
async function findById(id, db = pool, { forUpdate = false } = {}) {
  const [rows] = await db.query(`SELECT * FROM leads WHERE id = ?${forUpdate ? ' FOR UPDATE' : ''}`, [id]);
  return rows[0] ? toLead(rows[0]) : null;
}

/** The row with its password hash, for logging in. */
async function findForLogin(email) {
  const [rows] = await pool.query('SELECT * FROM leads WHERE email = ?', [email]);
  return rows[0] ? { ...toLead(rows[0]), passwordHash: rows[0].password_hash } : null;
}

async function findByEmail(email) {
  const [rows] = await pool.query('SELECT id FROM leads WHERE email = ?', [email]);
  return rows[0] || null;
}

async function create(lead, passwordHash) {
  const [result] = await pool.query(
    'INSERT INTO leads (name, email, phone, linkedin_id, referral_name, status, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [lead.name, lead.email, lead.phone, lead.linkedinId, lead.referralName, lead.status, passwordHash],
  );
  return result.insertId;
}

/** passwordHash undefined = keep the current password. */
async function update(id, lead, passwordHash) {
  await pool.query(
    `UPDATE leads SET name = ?, email = ?, phone = ?, linkedin_id = ?, referral_name = ?, status = ?,
       password_hash = COALESCE(?, password_hash)
     WHERE id = ?`,
    [lead.name, lead.email, lead.phone, lead.linkedinId, lead.referralName, lead.status, passwordHash ?? null, id],
  );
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

module.exports = { findAll, findById, findForLogin, findByEmail, create, update, markConverted, remove };
