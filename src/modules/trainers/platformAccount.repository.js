/** SQL for `trainer_platform_accounts` (a trainer's Greenlite / Hirepower login). */
const { pool } = require('../../config/db');

function toAccount(row) {
  return {
    trainerId: row.trainer_id,
    platform: row.platform,
    email: row.email,
    passwordEncrypted: row.password_encrypted,
  };
}

async function findByTrainerId(trainerId, db = pool) {
  const [rows] = await db.query(
    'SELECT * FROM trainer_platform_accounts WHERE trainer_id = ?',
    [trainerId],
  );
  return rows.map(toAccount);
}

async function findByPlatformEmail(platform, email) {
  const [rows] = await pool.query(
    'SELECT * FROM trainer_platform_accounts WHERE platform = ? AND email = ?',
    [platform, email],
  );
  return rows[0] ? toAccount(rows[0]) : null;
}

/** Creates the account, or replaces email + password if it exists. */
async function upsert(db, { trainerId, platform, email, passwordEncrypted }) {
  await db.query(
    `INSERT INTO trainer_platform_accounts (trainer_id, platform, email, password_encrypted)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE email = VALUES(email), password_encrypted = VALUES(password_encrypted)`,
    [trainerId, platform, email, passwordEncrypted],
  );
}

async function updateEmail(db, { trainerId, platform, email }) {
  await db.query(
    'UPDATE trainer_platform_accounts SET email = ? WHERE trainer_id = ? AND platform = ?',
    [email, trainerId, platform],
  );
}

async function updatePassword(db, { trainerId, platform, passwordEncrypted }) {
  await db.query(
    'UPDATE trainer_platform_accounts SET password_encrypted = ? WHERE trainer_id = ? AND platform = ?',
    [passwordEncrypted, trainerId, platform],
  );
}

async function remove(db, { trainerId, platform }) {
  await db.query(
    'DELETE FROM trainer_platform_accounts WHERE trainer_id = ? AND platform = ?',
    [trainerId, platform],
  );
}

module.exports = { findByTrainerId, findByPlatformEmail, upsert, updateEmail, updatePassword, remove };
