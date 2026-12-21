const app = require('./app');
const { port } = require('./config/env');
const { pool } = require('./config/db');
const { scheduleBackup } = require('./backup/backupJob');

// Bind the port first so the host (e.g. Render) sees the service come up,
// then verify the database. A DB outage is logged instead of blocking startup;
// the pool reconnects on the next query.
app.listen(port, '0.0.0.0', async () => {
  console.log(`API listening on port ${port} (/api)`);

  try {
    await pool.query('SELECT 1');
    console.log('Connected to MySQL');
  } catch (error) {
    console.error(`Could not connect to MySQL: ${error.message}`);
  }

  scheduleBackup();
});
