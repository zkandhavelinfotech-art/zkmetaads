const test = require('node:test');
const assert = require('node:assert/strict');

function responseStub() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test('tenant middleware denies a cross-workspace request before the handler runs', () => {
  const auth = require('../lib/auth');
  const res = responseStub();
  let nextCalled = false;
  const req = {
    method: 'GET', path: '/api/client/ads/report', originalUrl: '/api/client/ads/report?tenant=other',
    query: { tenant: 'other' }, headers: {}, body: {},
    user: { role: 'CLIENT_ADMIN', tenantId: 'client-a' },
  };
  auth.enforceTenantScope(req, res, () => { nextCalled = true; });
  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
  assert.match(res.body.error, /another client workspace/i);
});

test('account-level Meta reads deny a user when the account is not assigned to their workspace', async () => {
  const db = require('../db');
  const access = require('../lib/access-control');
  const originalQuery = db.query;
  let receivedTenantId;
  db.query = async (_sql, params) => { receivedTenantId = params[0]; return { rows: [] }; };
  try {
    await assert.rejects(
      access.assertAdAccountAccess({ tenantId: 'client-b', user: { id: 7, role: 'CAMPAIGN_MANAGER' }, adAccountId: 'act_123456' }),
      error => error.status === 403 && error.code === 'AD_ACCOUNT_NOT_ASSIGNED',
    );
    assert.equal(receivedTenantId, 'client-b');
  } finally { db.query = originalQuery; }
});

test('team invitation revocation is tenant-scoped and only affects a pending invite', async () => {
  const db = require('../db');
  const invitations = require('../lib/team-invitations');
  const originalQuery = db.query;
  const calls = [];
  db.query = async (sql, params) => {
    calls.push({ sql, params });
    return calls.length === 1
      ? { rows: [], rowCount: 1 }
      : { rows: [{ id: 'invite-a', email: 'person@example.com', role: 'CLIENT_ANALYST', status: 'REVOKED' }], rowCount: 1 };
  };
  try {
    const result = await invitations.revoke({ tenantId: 'client-a', invitationId: 'invite-a', revokedBy: 'admin-a' });
    assert.equal(result.status, 'REVOKED');
    assert.equal(result.revokedBy, 'admin-a');
    assert.match(calls[0].sql, /tenant_id=\$1 AND id=\$2 AND status='PENDING'/);
    assert.deepEqual(calls[0].params, ['client-a', 'invite-a']);
  } finally { db.query = originalQuery; }
});

test('Google campaign cache hides live campaigns belonging to another selected customer', async () => {
  const settings = require('../lib/settings');
  const metalogin = require('../lib/metalogin');
  const googleAds = require('../lib/google-ads');
  const originalGetValue = settings.getValue;
  const originalMetaStatus = metalogin.getStatus;
  settings.getValue = async key => key === 'google_ads_config_client-a'
    ? { customerId: '1111111111', verifiedCustomerId: '1111111111', hasAdwordsScope: true }
    : [
      { id: 'gads_123', googleCampaignId: '123', customerId: '1111111111', resourceName: 'customers/1111111111/campaigns/123', mode: 'LIVE_GOOGLE_ADS_API' },
      { id: 'gads_123', googleCampaignId: '123', customerId: '2222222222', resourceName: 'customers/2222222222/campaigns/123', mode: 'LIVE_GOOGLE_ADS_API' },
      { id: 'draft-1', mode: 'DRAFT' },
    ];
  metalogin.getStatus = async () => ({});
  try {
    const campaigns = await googleAds.listGoogleCampaigns('client-a');
    assert.deepEqual(campaigns.map(item => item.id), ['gads_123', 'draft-1']);
    assert.equal(campaigns[0].customerId, '1111111111');
  } finally {
    settings.getValue = originalGetValue;
    metalogin.getStatus = originalMetaStatus;
  }
});

test('report exports produce downloadable PDF, Excel XML, and CSV file content', () => {
  const files = require('../lib/report-files');
  const report = {
    platform: 'META', source: 'META_MARKETING_API', from: '2026-12-01', to: '2026-12-07',
    summary: { spendByCurrency: { INR: 1200 }, impressions: 100, reach: 90, clicks: 4, conversions: 1 },
    campaigns: [{ clientName: 'Client A', campaignName: 'Launch', currency: 'INR', spend: 1200, impressions: 100, reach: 90, clicks: 4, ctr: 4, conversions: 1, conversionValue: 3500, roas: 2.9, crmLeads: 3, crmQualified: 1, crmWon: 1, crmActualRevenue: 3500 }],
  };
  const pdf = files.build(report, 'pdf');
  const excel = files.build(report, 'excel');
  const csv = files.build(report, 'csv');
  assert.equal(pdf.body.subarray(0, 8).toString('ascii'), '%PDF-1.4');
  assert.equal(pdf.contentType, 'application/pdf');
  assert.match(excel.body.toString('utf8'), /urn:schemas-microsoft-com:office:spreadsheet/);
  assert.equal(excel.extension, 'xls');
  assert.match(csv.body.toString('utf8'), /Campaign/);
  assert.match(csv.body.toString('utf8'), /Client A/);
});

test('TOTP MFA codes validate within the clock window and reject malformed codes', () => {
  const mfa = require('../lib/mfa');
  const secret = mfa.encodeBase32(Buffer.from('12345678901234567890'));
  const now = 1_700_000_000_000;
  const code = mfa.totp(secret, now);
  const matchedCounter = mfa.matchingCounter(secret, code, now);
  assert.equal(code.length, 6);
  assert.equal(matchedCounter, Math.floor(now / 30000));
  assert.equal(mfa.verifyCode(secret, code, now), true);
  assert.equal(mfa.matchingCounter(secret, code, now + 30000), matchedCounter);
  assert.equal(mfa.verifyCode(secret, 'not-code', now), false);
  assert.equal(mfa.verifyCode(secret, '000000', now + 120_000), false);
});

test('billing webhooks are deduplicated and processed events cannot be reclaimed', async () => {
  const db = require('../db');
  const ledger = require('../lib/billing-webhook-events');
  const originalQuery = db.query;
  const originalIsDuplicate = db.isDuplicateError;
  const store = new Map();
  db.isDuplicateError = error => error?.code === '23505';
  db.query = async (sql, params) => {
    if (sql.startsWith('INSERT INTO billing_webhook_events')) {
      const [eventId, eventType, digest] = params;
      if (store.has(eventId)) throw Object.assign(new Error('duplicate'), { code: '23505' });
      store.set(eventId, { event_type: eventType, payload_sha256: digest, status: 'PROCESSING', attempts: 1, updated_at: new Date() });
      return { rows: [], rowCount: 1 };
    }
    if (sql.startsWith('SELECT event_type')) return { rows: [store.get(params[0])], rowCount: 1 };
    if (sql.includes("SET status='PROCESSED'")) { store.get(params[0]).status = 'PROCESSED'; return { rows: [], rowCount: 1 }; }
    if (sql.includes("SET status='PROCESSING'")) return { rows: [], rowCount: 0 };
    throw new Error(`Unexpected ledger SQL: ${sql}`);
  };
  try {
    const rawBody = Buffer.from('{"event":"subscription.charged"}');
    const first = await ledger.claim({ eventId: 'evt-1', eventType: 'subscription.charged', rawBody });
    assert.equal(first.claimed, true);
    const busy = await ledger.claim({ eventId: 'evt-1', eventType: 'subscription.charged', rawBody });
    assert.equal(busy.processing, true);
    await ledger.finish('evt-1');
    const duplicate = await ledger.claim({ eventId: 'evt-1', eventType: 'subscription.charged', rawBody });
    assert.equal(duplicate.processed, true);
  } finally { db.query = originalQuery; db.isDuplicateError = originalIsDuplicate; }
});

test('credential envelopes can be rotated while retaining the prior key temporarily', () => {
  const original = {
    active: process.env.CREDENTIAL_ENCRYPTION_KEY,
    previous: process.env.CREDENTIAL_ENCRYPTION_KEY_PREVIOUS,
    appEnv: process.env.APP_ENV,
  };
  process.env.APP_ENV = 'test';
  process.env.CREDENTIAL_ENCRYPTION_KEY = 'old-test-key';
  delete process.env.CREDENTIAL_ENCRYPTION_KEY_PREVIOUS;
  const secrets = require('../lib/secrets');
  const envelope = secrets.encrypt('provider-refresh-token');
  process.env.CREDENTIAL_ENCRYPTION_KEY = 'new-test-key';
  process.env.CREDENTIAL_ENCRYPTION_KEY_PREVIOUS = 'old-test-key';
  try {
    assert.equal(secrets.decrypt(envelope), 'provider-refresh-token');
    const migrated = secrets.rotate(envelope);
    assert.match(migrated, /^v2:/);
    assert.notEqual(migrated, envelope);
    assert.equal(secrets.decrypt(migrated), 'provider-refresh-token');
    assert.equal(secrets.needsRotation(migrated), false);
  } finally {
    if (original.active === undefined) delete process.env.CREDENTIAL_ENCRYPTION_KEY; else process.env.CREDENTIAL_ENCRYPTION_KEY = original.active;
    if (original.previous === undefined) delete process.env.CREDENTIAL_ENCRYPTION_KEY_PREVIOUS; else process.env.CREDENTIAL_ENCRYPTION_KEY_PREVIOUS = original.previous;
    if (original.appEnv === undefined) delete process.env.APP_ENV; else process.env.APP_ENV = original.appEnv;
  }
});
