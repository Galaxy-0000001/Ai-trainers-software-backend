/** SQL for the `admins` table. */
const { pool } = require('../../config/db');

async function findByEmail(email) {
  const [rows] = await pool.query('SELECT * FROM admins WHERE email = ?', [email]);
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.query('SELECT id, name, email FROM admins WHERE id = ?', [id]);
  return rows[0] || null;
}

async function create({ name, email, passwordHash }) {
  const [result] = await pool.query(
    'INSERT INTO admins (name, email, password_hash) VALUES (?, ?, ?)',
    [name, email, passwordHash],
  );
  return result.insertId;
}

module.exports = { findByEmail, findById, create };
