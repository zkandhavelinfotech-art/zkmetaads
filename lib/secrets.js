// Tenant credential envelope encryption. The application never returns plaintext secrets.
const crypto = require('crypto');
const runtime = require('./runtime');

function derive(raw) {
  return crypto.createHash('sha256').update(raw).digest();
}

function keySet() {
  const activeRaw = String(process.env.CREDENTIAL_ENCRYPTION_KEY || '');
  const previous = String(process.env.CREDENTIAL_ENCRYPTION_KEY_PREVIOUS || '').split(',').map(value => value.trim()).filter(Boolean);
  const values = [activeRaw, ...previous].filter(Boolean);
  return values.map((raw, index) => ({
    id: crypto.createHash('sha256').update(raw).digest('hex').slice(0, 12),
    key: derive(raw),
    active: index === 0,
  }));
}

function key() {
  const raw = String(process.env.CREDENTIAL_ENCRYPTION_KEY || '');
  if (!raw) {
    if (runtime.isProduction()) throw new Error('CREDENTIAL_ENCRYPTION_KEY is required in production.');
    return null;
  }
  return derive(raw);
}

function encrypt(value) {
  if (value === undefined || value === null || value === '') return null;
  const encryptionKey = key();
  if (!encryptionKey) return `dev:${Buffer.from(String(value), 'utf8').toString('base64')}`;
  const active = keySet()[0];
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey, iv);
  const ciphertext = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v2:${active.id}:${iv.toString('base64url')}:${tag.toString('base64url')}:${ciphertext.toString('base64url')}`;
}

function decrypt(payload) {
  if (!payload) return null;
  const stored = String(payload);
  if (stored.startsWith('dev:')) return Buffer.from(stored.slice(4), 'base64').toString('utf8');
  if (stored.startsWith('v2:')) {
    const parts = stored.split(':');
    if (parts.length !== 5) throw new Error('Unsupported encrypted credential format.');
    const candidate = keySet().find(item => item.id === parts[1]);
    if (!candidate) throw new Error('No configured credential key can decrypt this credential. Add its previous key temporarily to CREDENTIAL_ENCRYPTION_KEY_PREVIOUS.');
    const decipher = crypto.createDecipheriv('aes-256-gcm', candidate.key, Buffer.from(parts[2], 'base64url'));
    decipher.setAuthTag(Buffer.from(parts[3], 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(parts[4], 'base64url')), decipher.final()]).toString('utf8');
  }
  const parts = stored.split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') throw new Error('Unsupported encrypted credential format.');
  let lastError = null;
  for (const candidate of keySet()) {
    try {
      const decipher = crypto.createDecipheriv('aes-256-gcm', candidate.key, Buffer.from(parts[1], 'base64url'));
      decipher.setAuthTag(Buffer.from(parts[2], 'base64url'));
      return Buffer.concat([decipher.update(Buffer.from(parts[3], 'base64url')), decipher.final()]).toString('utf8');
    } catch (error) { lastError = error; }
  }
  if (!keySet().length && !runtime.isProduction()) throw new Error('CREDENTIAL_ENCRYPTION_KEY is required to decrypt this credential.');
  throw lastError || new Error('Credential decryption failed.');
}

function needsRotation(payload) {
  if (!payload || String(payload).startsWith('dev:')) return true;
  const stored = String(payload);
  const activeId = keySet()[0]?.id;
  if (!activeId) return false;
  if (stored.startsWith('v2:')) return stored.split(':')[1] !== activeId;
  return true;
}

function rotate(payload) {
  if (!payload) return payload;
  if (!needsRotation(payload)) return payload;
  return encrypt(decrypt(payload));
}

function redact(value) {
  const text = String(value || '');
  return text ? `${text.slice(0, 4)}…${text.slice(-4)}` : null;
}

module.exports = { encrypt, decrypt, redact, needsRotation, rotate };
