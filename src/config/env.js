/**
 * Reads and checks environment variables once, so the rest of the code
 * imports plain values instead of touching process.env.
 */
require('dotenv').config({ quiet: true });

const REQUIRED = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET', 'ENCRYPTION_KEY'];

const missing = REQUIRED.filter((name) => !process.env[name]);
if (missing.length > 0) {
  throw new Error(`Missing environment variables: ${missing.join(', ')}. See .env.example`);
}

if (!/^[0-9a-fA-F]{64}$/.test(process.env.ENCRYPTION_KEY)) {
  throw new Error('ENCRYPTION_KEY must be 64 hex characters (32 bytes).');
}

module.exports = {
  port: Number(process.env.PORT) || 5000,
  corsOrigin: [
    ...(process.env.CORS_ORIGIN || '').split(','),
    'https://galaxyscript.me',
    'https://galaxyscript.me/Ai-trainers-software/',
    'http://localhost:5173',
  ].filter(Boolean).join(','),

  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    timezone: process.env.DB_TIMEZONE || '+05:30',
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },

  encryptionKey: Buffer.from(process.env.ENCRYPTION_KEY, 'hex'),

  /** Daily database backup emailed via SMTP (Gmail by default). Optional: skipped if not set. */
  backup: {
    enabled: process.env.BACKUP_ENABLED !== 'false',
    cron: process.env.BACKUP_CRON || '0 2 * * *', // every day at 02:00
    timezone: process.env.BACKUP_TIMEZONE || 'Asia/Kolkata',
    emailTo: process.env.BACKUP_EMAIL_TO,
    smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
    smtpPort: Number(process.env.SMTP_PORT) || 465,
    smtpUser: process.env.SMTP_USER,
    smtpPass: (process.env.SMTP_PASS || '').replace(/\s+/g, ''), // Gmail shows app passwords with spaces
  },
};
