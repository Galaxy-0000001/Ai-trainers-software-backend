/**
 * Makes a backup right now and emails it (the same as the 2:00 AM daily job).
 *   npm run db:backup
 */
const { runBackup } = require('../src/backup/backupJob');

runBackup()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
