/**
 * Daily database backup, emailed as a plain .sql attachment (gzipped only if too big for email). Nothing is kept on the server:
 * the file is written to the OS temp folder, sent, then deleted.
 *
 * Settings come from .env (see .env.example, "Daily backup"). If they are missing the
 * backup is skipped with a warning; the API keeps running.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const cron = require('node-cron');
const zlib = require('zlib');
const { pipeline } = require('stream/promises');
const nodemailer = require('nodemailer');
const { db, backup } = require('../config/env');
const { dumpDatabase } = require('./dumpDatabase');

// Gmail rejects messages over 25 MB; base64 encoding adds about a third, so stay under ~18 MB.
const MAX_ATTACHMENT_BYTES = 18 * 1024 * 1024;

function missingSettings() {
  return ['smtpUser', 'smtpPass', 'emailTo'].filter((key) => !backup[key]);
}

function createTransport() {
  return nodemailer.createTransport({
    host: backup.smtpHost,
    port: backup.smtpPort,
    secure: backup.smtpPort === 465,
    auth: { user: backup.smtpUser, pass: backup.smtpPass },
  });
}

/** "2026-12-21_02-00" in India time, for the file name and subject. */
function stamp(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: backup.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}_${parts.hour}-${parts.minute}`;
}

const megabytes = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

/** Makes one backup and emails it. Throws if anything fails (after emailing the error when possible). */
async function runBackup() {
  const missing = missingSettings();
  if (missing.length > 0) throw new Error(`Backup email settings missing in .env: ${missing.join(', ')}`);

  const sqlName = `${db.database}_${stamp()}.sql`;
  const sqlPath = path.join(os.tmpdir(), sqlName);
  let fileName = sqlName;
  let filePath = sqlPath;
  const transport = createTransport();
  const from = `"Database backup" <${backup.smtpUser}>`;

  try {
    await dumpDatabase(sqlPath);
    let size = fs.statSync(sqlPath).size;

    // Plain .sql is easiest to open and import; only compress when it would not fit in an email.
    if (size > MAX_ATTACHMENT_BYTES) {
      fileName = `${sqlName}.gz`;
      filePath = `${sqlPath}.gz`;
      await pipeline(fs.createReadStream(sqlPath), zlib.createGzip({ level: 9 }), fs.createWriteStream(filePath));
      size = fs.statSync(filePath).size;
    }
    const compressed = filePath !== sqlPath;

    if (size > MAX_ATTACHMENT_BYTES) {
      throw new Error(`Backup is ${megabytes(size)}, too large to send by email (limit ${megabytes(MAX_ATTACHMENT_BYTES)}).`);
    }

    await transport.sendMail({
      from,
      to: backup.emailTo,
      subject: `DB backup ${db.database} – ${stamp().replace('_', ' ').replace(/-(\d\d)$/, ':$1')}`,
      text: [
        `Daily backup of the whole "${db.database}" database is attached (${megabytes(size)}${compressed ? ', gzipped because it was too big to email as plain .sql' : ''}).`,
        '',
        'To restore it: import the .sql file in MySQL Workbench (Server > Data Import) or phpMyAdmin (Import tab),',
        `or run:  mysql -h HOST -u USER -p DATABASE_NAME < ${sqlName}`,
        'It recreates every table and its data, replacing what is there.',
        ...(compressed ? ['', `Unzip ${fileName} first (7-Zip / WinRAR) to get the .sql file.`] : []),
      ].join('\n'),
      attachments: [{ filename: fileName, path: filePath, contentType: compressed ? 'application/gzip' : 'application/sql' }],
    });

    console.log(`[backup] Sent ${fileName} (${megabytes(size)}) to ${backup.emailTo}`);
  } catch (error) {
    console.error(`[backup] Failed: ${error.message}`);
    await transport
      .sendMail({
        from,
        to: backup.emailTo,
        subject: `DB backup FAILED – ${db.database}`,
        text: `Today's database backup did not complete.\n\nError: ${error.message}`,
      })
      .catch((mailError) => console.error(`[backup] Could not email the failure: ${mailError.message}`));
    throw error;
  } finally {
    fs.rm(sqlPath, { force: true }, () => {});
    fs.rm(`${sqlPath}.gz`, { force: true }, () => {});
  }
}

/** Called once at server start. */
function scheduleBackup() {
  if (!backup.enabled) return;
  const missing = missingSettings();
  if (missing.length > 0) {
    console.warn(`[backup] Daily backup is off: set ${missing.join(', ')} in .env`);
    return;
  }
  cron.schedule(backup.cron, () => runBackup().catch(() => {}), { timezone: backup.timezone, noOverlap: true });
  console.log(`[backup] Daily backup scheduled (${backup.cron}, ${backup.timezone}) → ${backup.emailTo}`);
}

module.exports = { runBackup, scheduleBackup };
