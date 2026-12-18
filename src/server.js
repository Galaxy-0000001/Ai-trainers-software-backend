const app = require('./app');
const { port } = require('./config/env');
const { pool } = require('./config/db');

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('Connected to MySQL');
  } catch (error) {
    console.error(`Could not connect to MySQL: ${error.message}`);
    process.exit(1);
  }

  app.listen(port, () => console.log(`API running on http://localhost:${port}/api`));
}

start();
