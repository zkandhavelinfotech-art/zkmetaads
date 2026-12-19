const crypto = require('crypto');
const db = require('../db');
const secrets = require('./secrets');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function encodeBase32(buffer) {
  let bits = 0; let value = 0; let output = '';
  for (const byte of buffer) {
    value = (value << 8) | byte; bits += 8;
    while (bits >= 5) { output += ALPHABET[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) output += ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

function decodeBase32(text) {
  let bits = 0; let value = 0; const output = [];
  for (const char of String(text || '').toUpperCase().replace(/=+$/, '')) {
    const index = ALPHABET.indexOf(char);
    if (index < 0) throw new Error('Invalid MFA secret.');
    value = (value << 5) | index; bits += 5;
    if (bits >= 8) { output.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(output);
}

function totp(secret, time = Date.now()) {
  const counter = Math.floor(time / 30000);
  const bytes = Buffer.alloc(8); bytes.writeBigUInt64BE(BigInt(counter));
  const digest = crypto.createHmac('sha1', decodeBase32(secret)).update(bytes).digest();
  const offset = digest[digest.length - 1] & 15;
  const number = (digest.readUInt32BE(offset) & 0x7fffffff) % 1000000;
  return String(number).padStart(6, '0');
}

function verifyCode(secret, code, now = Date.now()) {
  return matchingCounter(secret, code, now) !== null;
}

function matchingCounter(secret, code, now = Date.now()) {
  const clean = String(code || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(clean)) return null;
  const counter = Math.floor(now / 30000);
  for (const window of [-1, 0, 1]) {
    if (counter + window < 0) continue;
    const matched = counter + window;
    const expected = totp(secret, matched * 30000);
    const a = Buffer.from(expected); const b = Buffer.from(clean);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return matched;
  }
  return null;
}

function tenantCondition(parameterIndex = 2) { return `COALESCE(tenant_id,'')=COALESCE($${parameterIndex},'')`; }

async function userMfa(user) {
  const result = await db.query(`SELECT id,mfa_secret,mfa_enabled FROM admin_users WHERE id=$1 AND ${tenantCondition()} LIMIT 1`, [String(user.id), user.tenantId || null]);
  return result.rows?.[0] || null;
}

async function status(user) {
  const row = await userMfa(user);
  if (!row) throw Object.assign(new Error('Signed-in account was not found.'), { status: 404 });
  const enabled = row.mfa_enabled === true || row.mfa_enabled === 1 || row.mfa_enabled === '1';
  const setupPending = Boolean(row.mfa_secret) && !enabled;
  return { enabled, setupPending, ...(setupPending ? { setupSecret: secrets.decrypt(row.mfa_secret) } : {}) };
}

async function setup(user, password) {
  const currentResult = await db.query(`SELECT id,password_hash,mfa_secret,mfa_enabled FROM admin_users WHERE id=$1 AND ${tenantCondition()} LIMIT 1`, [String(user.id), user.tenantId || null]);
  const current = currentResult.rows?.[0];
  if (!current) throw Object.assign(new Error('Signed-in account was not found.'), { status: 404 });
  if (!require('./auth').verifyPassword(password, current.password_hash)) throw Object.assign(new Error('Enter your current password to set up MFA.'), { status: 401 });
  if (current.mfa_enabled === true || current.mfa_enabled === 1 || current.mfa_enabled === '1') throw Object.assign(new Error('Multi-factor authentication is already enabled.'), { status: 409 });
  const secret = encodeBase32(crypto.randomBytes(20));
  await db.query(`UPDATE admin_users SET mfa_secret=$1,mfa_enabled=FALSE WHERE id=$2 AND ${tenantCondition(3)}`, [secrets.encrypt(secret), String(user.id), user.tenantId || null]);
  const issuer = 'ZKAds';
  const account = encodeURIComponent(String(user.email || user.id));
  const otpauthUrl = `otpauth://totp/${issuer}:${account}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
  return { secret, otpauthUrl, algorithm: 'SHA1', digits: 6, periodSeconds: 30 };
}

async function confirmSetup(user, code) {
  const row = await userMfa(user);
  if (!row?.mfa_secret) throw Object.assign(new Error('Start MFA setup before confirming it.'), { status: 409 });
  const secret = secrets.decrypt(row.mfa_secret);
  const counter = secret ? matchingCounter(secret, code) : null;
  if (counter === null) throw Object.assign(new Error('That verification code is invalid or expired.'), { status: 400, code: 'MFA_CODE_INVALID' });
  await db.query(`UPDATE admin_users SET mfa_enabled=TRUE,mfa_enrolled_at=NOW(),mfa_last_counter=$1 WHERE id=$2 AND ${tenantCondition(3)} AND mfa_enabled=FALSE`, [counter, String(user.id), user.tenantId || null]);
  await db.query('DELETE FROM user_mfa_recovery_codes WHERE user_id=$1', [String(user.id)]);
  const recoveryCodes = Array.from({ length: 10 }, () => crypto.randomBytes(6).toString('hex').toUpperCase());
  for (const recoveryCode of recoveryCodes) {
    const digest = crypto.createHash('sha256').update(recoveryCode).digest('hex');
    await db.query('INSERT INTO user_mfa_recovery_codes (id,user_id,code_hash,created_at) VALUES ($1,$2,$3,NOW())', [crypto.randomUUID(), String(user.id), digest]);
  }
  return { enabled: true, enrolledAt: new Date().toISOString(), recoveryCodes };
}

async function consumeRecoveryCode(user, code) {
  const value = String(code || '').trim().toUpperCase();
  if (!/^[A-F0-9]{12}$/.test(value)) return false;
  const digest = crypto.createHash('sha256').update(value).digest('hex');
  const result = await db.query('UPDATE user_mfa_recovery_codes SET used_at=NOW() WHERE user_id=$1 AND code_hash=$2 AND used_at IS NULL', [String(user.id), digest]);
  return Boolean(result.rowCount);
}

async function disable(user, { password, code } = {}) {
  const row = await db.query(`SELECT id,password_hash,mfa_secret,mfa_enabled FROM admin_users WHERE id=$1 AND ${tenantCondition()} LIMIT 1`, [String(user.id), user.tenantId || null]);
  const current = row.rows?.[0];
  if (!current || !require('./auth').verifyPassword(password, current.password_hash)) throw Object.assign(new Error('Enter your current password to disable MFA.'), { status: 401 });
  if (!(current.mfa_enabled === true || current.mfa_enabled === 1 || current.mfa_enabled === '1') || matchingCounter(secrets.decrypt(current.mfa_secret), code) === null) throw Object.assign(new Error('Enter a valid current MFA code.'), { status: 400, code: 'MFA_CODE_INVALID' });
  await db.query(`UPDATE admin_users SET mfa_secret=NULL,mfa_enabled=FALSE,mfa_enrolled_at=NULL WHERE id=$1 AND ${tenantCondition(2)}`, [String(user.id), user.tenantId || null]);
  await db.query('DELETE FROM user_mfa_recovery_codes WHERE user_id=$1', [String(user.id)]);
  return { enabled: false };
}

module.exports = { encodeBase32, decodeBase32, totp, verifyCode, matchingCounter, userMfa, status, setup, confirmSetup, consumeRecoveryCode, disable };
