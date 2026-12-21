/**
 * Daily database backup, emailed as a .sql.gz attachment. Nothing is kept on the server:
 * the file is written to the OS temp folder, sent, then deleted.
 *
 * Settings come from .env (see .env.example, "Daily backup"). If they are missing the
 * backup is skipped with a warning; the API keeps running.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const cron = require('node-cron');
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

  const fileName = `${db.database}_${stamp()}.sql.gz`;
  const filePath = path.join(os.tmpdir(), fileName);
  const transport = createTransport();
  const from = `"Database backup" <${backup.smtpUser}>`;

  try {
    await dumpDatabase(filePath);
    const { size } = fs.statSync(filePath);

    if (size > MAX_ATTACHMENT_BYTES) {
      throw new Error(`Backup is ${megabytes(size)}, too large to send by email (limit ${megabytes(MAX_ATTACHMENT_BYTES)}).`);
    }

    await transport.sendMail({
      from,
      to: backup.emailTo,
      subject: `DB backup ${db.database} – ${stamp().replace('_', ' ').replace(/-(\d\d)$/, ':$1')}`,
      text: [
        `Daily backup of the "${db.database}" database is attached (${megabytes(size)}, gzipped SQL).`,
        '',
        'To restore it into a MySQL database:',
        `  gunzip -c ${fileName} | mysql -h HOST -u USER -p DATABASE_NAME`,
        'Or unzip it to a .sql file and import that with MySQL Workbench / phpMyAdmin.',
      ].join('\n'),
      attachments: [{ filename: fileName, path: filePath, contentType: 'application/gzip' }],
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
    fs.rm(filePath, { force: true }, () => {});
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
