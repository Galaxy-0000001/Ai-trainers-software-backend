const mysql = require('mysql2/promise');
const { db } = require('./env');

const pool = mysql.createPool({
  ...db,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  // Drop idle connections before the MySQL server closes them, so the pool never hands out a dead one.
  maxIdle: 10,
  idleTimeout: 60000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  decimalNumbers: true, // DECIMAL columns come back as numbers, not strings
  dateStrings: true, // DATE columns come back as 'YYYY-MM-DD'
});

/**
 * Runs `work(connection)` inside a transaction.
 * Commits if it finishes, rolls back if it throws.
 */
async function withTransaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { pool, withTransaction };
