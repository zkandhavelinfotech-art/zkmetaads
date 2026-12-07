const crypto = require('crypto');
const db = require('../db');
const runtime = require('./runtime');

const localBuckets = new Map();
let pruneAt = 0;

function localHit(key, windowStart) {
  const now = Date.now();
  if (now > pruneAt || localBuckets.size > 50000) {
    for (const [bucket, value] of localBuckets) if (value.expiresAt <= now) localBuckets.delete(bucket);
    pruneAt = now + 60000;
  }
  let entry = localBuckets.get(key);
  if (!entry || entry.windowStart !== windowStart) entry = { windowStart, count: 0, expiresAt: now + 3600000 };
  entry.count += 1; localBuckets.set(key, entry);
  return entry.count;
}

async function sharedHit(key, windowStart, now) {
  if (db.client === 'mysql') {
    await db.query(`INSERT INTO rate_limit_buckets (bucket_key, window_start, request_count, updated_at) VALUES ($1,$2,1,NOW())
      ON DUPLICATE KEY UPDATE request_count=IF(window_start=VALUES(window_start),request_count+1,1), window_start=VALUES(window_start), updated_at=NOW()`, [key, windowStart]);
  } else {
    await db.query(`INSERT INTO rate_limit_buckets (bucket_key, window_start, request_count, updated_at) VALUES ($1,$2,1,NOW())
      ON CONFLICT (bucket_key) DO UPDATE SET request_count=CASE WHEN rate_limit_buckets.window_start=EXCLUDED.window_start THEN rate_limit_buckets.request_count+1 ELSE 1 END,
        window_start=EXCLUDED.window_start, updated_at=NOW()`, [key, windowStart]);
  }
  const result = await db.query('SELECT request_count FROM rate_limit_buckets WHERE bucket_key=$1 LIMIT 1', [key]);
  if (now % 257 < 2) await db.query('DELETE FROM rate_limit_buckets WHERE updated_at < $1', [new Date(now - 86400000)]).catch(() => {});
  return Number(result.rows?.[0]?.request_count || 0);
}

function limiter({ limit, windowMs, name }) {
  return async (req, res, next) => {
    const now = Date.now();
    const windowStart = Math.floor(now / windowMs);
    const identity = String(req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 100);
    const identityHash = crypto.createHash('sha256').update(identity).digest('hex').slice(0, 40);
    const key = `${name}:${identityHash}`;
    let count;
    try { count = await sharedHit(key, windowStart, now); }
    catch (error) {
      if (runtime.isProduction()) {
        console.error('Shared API rate-limit store failed:', error.message);
        return res.status(503).json({ error: 'Request protection is temporarily unavailable.', code: 'RATE_LIMIT_STORE_UNAVAILABLE' });
      }
      count = localHit(key, windowStart);
    }
    const resetAt = (windowStart + 1) * windowMs;
    res.setHeader('RateLimit-Limit', String(limit));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, limit - count)));
    res.setHeader('RateLimit-Reset', String(Math.ceil(resetAt / 1000)));
    if (count > limit) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((resetAt - now) / 1000))));
      return res.status(429).json({ error: 'Too many requests. Try again after the rate limit resets.', code: 'API_RATE_LIMITED' });
    }
    return next();
  };
}

module.exports = {
  generalApiLimiter: limiter({ name: 'api', limit: 300, windowMs: 5 * 60 * 1000 }),
  loginApiLimiter: limiter({ name: 'login', limit: 10, windowMs: 15 * 60 * 1000 }),
  deploymentMode: 'SHARED_DATABASE',
};
