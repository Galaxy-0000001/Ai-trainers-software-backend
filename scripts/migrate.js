/**
 * Applies the numbered files in database/migrations, in order, once each.
 * Applied files are recorded in the `schema_migrations` table.
 *   npm run db:migrate
 *
 * To change the database: add a new file (e.g. 003_add_something.sql).
 * Never edit a file that has already been applied.
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { db } = require('../src/config/env');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'database', 'migrations');

async function migrate() {
  const connection = await mysql.createConnection({ ...db, multipleStatements: true });

  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name        VARCHAR(255) NOT NULL PRIMARY KEY,
        applied_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`);

    const [rows] = await connection.query('SELECT name FROM schema_migrations');
    const applied = new Set(rows.map((row) => row.name));

    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((file) => file.endsWith('.sql'))
      .sort();

    const pending = files.filter((file) => !applied.has(file));
    if (pending.length === 0) {
      console.log('Database is up to date.');
      return;
    }

    for (const file of pending) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      await connection.query(sql);
      await connection.query('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
      console.log(`Applied ${file}`);
    }
  } finally {
    await connection.end();
  }
}

migrate().catch((error) => {
  console.error(`Migration failed: ${error.message}`);
  process.exit(1);
});
