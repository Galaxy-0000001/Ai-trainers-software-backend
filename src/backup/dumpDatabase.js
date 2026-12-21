/**
 * Writes the whole database as a gzipped .sql file (tables, then their rows),
 * the same kind of file mysqldump makes, without needing mysqldump installed.
 * Restore with:  gunzip -c backup.sql.gz | mysql -u USER -p DB_NAME
 */
const fs = require('fs');
const zlib = require('zlib');
const { pipeline } = require('stream/promises');
const { Readable } = require('stream');
const mysql = require('mysql2/promise');
const { db } = require('../config/env');

const ROWS_PER_PAGE = 200; // rows read per query (keeps memory low with image blobs)
const ROWS_PER_INSERT = 50; // rows per INSERT statement in the file

/** A dedicated connection that returns values exactly as stored (no number/date conversion). */
function openConnection() {
  return mysql.createConnection({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    database: db.database,
    charset: 'utf8mb4',
    dateStrings: true,
    supportBigNumbers: true,
    bigNumberStrings: true,
    decimalNumbers: false,
  });
}

const quoteName = (name) => `\`${String(name).replace(/`/g, '``')}\``;

async function* sqlLines(connection) {
  // TIMESTAMP columns are read and written in UTC so a restore gives the same instants.
  await connection.query("SET time_zone = '+00:00'");
  await connection.query('START TRANSACTION WITH CONSISTENT SNAPSHOT');

  yield `-- Backup of database ${quoteName(db.database)}\n`;
  yield `-- Created ${new Date().toISOString()}\n\n`;
  yield 'SET NAMES utf8mb4;\n';
  yield "SET time_zone = '+00:00';\n";
  yield 'SET FOREIGN_KEY_CHECKS = 0;\n';
  yield "SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';\n\n";

  const [tables] = await connection.query('SHOW FULL TABLES');
  const nameKey = Object.keys(tables[0] ?? {}).find((key) => key !== 'Table_type');
  const baseTables = tables.filter((row) => row.Table_type === 'BASE TABLE').map((row) => row[nameKey]);
  const views = tables.filter((row) => row.Table_type === 'VIEW').map((row) => row[nameKey]);

  for (const table of baseTables) {
    const [[created]] = await connection.query(`SHOW CREATE TABLE ${quoteName(table)}`);
    yield `-- Table ${quoteName(table)}\n`;
    yield `DROP TABLE IF EXISTS ${quoteName(table)};\n`;
    yield `${created['Create Table']};\n\n`;

    const [columns] = await connection.query(`SHOW COLUMNS FROM ${quoteName(table)}`);
    const primaryKey = columns.filter((column) => column.Key === 'PRI').map((column) => quoteName(column.Field));
    const orderBy = primaryKey.length > 0 ? ` ORDER BY ${primaryKey.join(', ')}` : '';
    const columnList = columns.map((column) => quoteName(column.Field)).join(', ');

    for (let offset = 0; ; offset += ROWS_PER_PAGE) {
      const [rows] = await connection.query(
        `SELECT * FROM ${quoteName(table)}${orderBy} LIMIT ${ROWS_PER_PAGE} OFFSET ${offset}`,
      );
      for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
        const values = rows
          .slice(start, start + ROWS_PER_INSERT)
          .map((row) => `(${columns.map((column) => connection.escape(row[column.Field])).join(', ')})`);
        yield `INSERT INTO ${quoteName(table)} (${columnList}) VALUES\n${values.join(',\n')};\n`;
      }
      if (rows.length < ROWS_PER_PAGE) break;
    }
    yield '\n';
  }

  for (const view of views) {
    const [[created]] = await connection.query(`SHOW CREATE VIEW ${quoteName(view)}`);
    yield `DROP VIEW IF EXISTS ${quoteName(view)};\n${created['Create View']};\n\n`;
  }

  yield 'SET FOREIGN_KEY_CHECKS = 1;\n';
  await connection.query('COMMIT');
}

/** Dumps the database into `filePath` (gzipped). */
async function dumpDatabase(filePath) {
  const connection = await openConnection();
  try {
    await pipeline(Readable.from(sqlLines(connection)), zlib.createGzip({ level: 9 }), fs.createWriteStream(filePath));
  } finally {
    await connection.end();
  }
}

module.exports = { dumpDatabase };
