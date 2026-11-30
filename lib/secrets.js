// Tenant credential envelope encryption. The application never returns plaintext secrets.
const crypto = require('crypto');
const runtime = require('./runtime');

function key() {
  const raw = String(process.env.CREDENTIAL_ENCRYPTION_KEY || '');
  if (!raw) {
    if (runtime.isProduction()) throw new Error('CREDENTIAL_ENCRYPTION_KEY is required in production.');
    return null;
  }
  return crypto.createHash('sha256').update(raw).digest();
}

function encrypt(value) {
  if (value === undefined || value === null || value === '') return null;
  const encryptionKey = key();
  if (!encryptionKey) return `dev:${Buffer.from(String(value), 'utf8').toString('base64')}`;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey, iv);
  const ciphertext = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64url')}:${tag.toString('base64url')}:${ciphertext.toString('base64url')}`;
}

function decrypt(payload) {
  if (!payload) return null;
  if (payload.startsWith('dev:')) return Buffer.from(payload.slice(4), 'base64').toString('utf8');
  const parts = payload.split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') throw new Error('Unsupported encrypted credential format.');
  const encryptionKey = key();
  const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey, Buffer.from(parts[1], 'base64url'));
  decipher.setAuthTag(Buffer.from(parts[2], 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(parts[3], 'base64url')), decipher.final()]).toString('utf8');
}

function redact(value) {
  const text = String(value || '');
  return text ? `${text.slice(0, 4)}…${text.slice(-4)}` : null;
}

module.exports = { encrypt, decrypt, redact };
