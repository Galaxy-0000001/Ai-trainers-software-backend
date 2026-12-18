/**
 * Creates an admin who can log in to the dashboard.
 *   npm run admin:create -- "Admin Name" admin@example.com "StrongPassword"
 */
const bcrypt = require('bcryptjs');
const { pool } = require('../src/config/db');
const adminRepository = require('../src/modules/auth/admin.repository');

async function createAdmin() {
  const [name, email, password] = process.argv.slice(2);

  if (!name || !email || !password) {
    console.log('Usage: npm run admin:create -- "Admin Name" admin@example.com "StrongPassword"');
    process.exit(1);
  }
  if (password.length < 8) {
    console.log('Password must be at least 8 characters.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const id = await adminRepository.create({ name, email: email.toLowerCase(), passwordHash });
  console.log(`Admin created (id ${id}). Log in with ${email.toLowerCase()}`);
}

createAdmin()
  .catch((error) => {
    const message = error.code === 'ER_DUP_ENTRY' ? 'An admin with this email already exists' : error.message;
    console.error(`Could not create admin: ${message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
