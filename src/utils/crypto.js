/**
 * Two-way encryption for platform passwords (Greenlite, Hirepower).
 * They must be readable again (admin views them, trainer logs in with the
 * Greenlite one), so they are encrypted with AES-256-GCM, not hashed.
 *
 * Stored format: "<iv>:<authTag>:<cipherText>", each part base64.
 */
const crypto = require('crypto');
const { encryptionKey } = require('../config/env');

const ALGORITHM = 'aes-256-gcm';

function encrypt(plainText) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, encryptionKey, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [iv, authTag, encrypted].map((part) => part.toString('base64')).join(':');
}

function decrypt(stored) {
  const [iv, authTag, encrypted] = stored.split(':').map((part) => Buffer.from(part, 'base64'));
  const decipher = crypto.createDecipheriv(ALGORITHM, encryptionKey, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}

/** Compares two strings in constant time (avoids timing attacks on login). */
function safeEqual(a, b) {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  return bufferA.length === bufferB.length && crypto.timingSafeEqual(bufferA, bufferB);
}

module.exports = { encrypt, decrypt, safeEqual };
