const db = require('../db');
const subscriptions = require('./saas-subscriptions');
const apiRateLimiter = require('./api-rate-limiter');
const operations = require('./operations');

const configured = (...names) => names.every((name) => Boolean(String(process.env[name] || '').trim()));

async function scalar(sql) {
  const result = await db.query(sql);
  return Number(result.rows?.[0]?.value || 0);
}

async function platformOverview() {
  const [tenantCount, userCount, activeUserCount, accountCount, databasePing] = await Promise.all([
    scalar('SELECT COUNT(*) AS value FROM tenants'),
    scalar('SELECT COUNT(*) AS value FROM admin_users'),
    scalar("SELECT COUNT(*) AS value FROM admin_users WHERE status='ACTIVE'"),
    scalar('SELECT COUNT(*) AS value FROM meta_ad_accounts'),
    db.query('SELECT 1 AS value').then(() => ({ status: 'CONNECTED', client: db.client })).catch(() => ({ status: 'ERROR', client: db.client })),
  ]);
  const plans = await subscriptions.listPlans({ includeInactive: true });
  const subscriptionRows = await subscriptions.listSubscriptions();
  const planMap = new Map(plans.map((plan) => [plan.code, plan]));
  const activeSubs = subscriptionRows.filter((row) => row.status === 'ACTIVE' || row.status === 'TRIALING');
  const mrr = subscriptionRows.filter((row) => row.status === 'ACTIVE').reduce((sum, row) => {
    const plan = planMap.get(row.planCode);
    return sum + (plan ? (row.billingInterval === 'annual' ? plan.annualPrice / 12 : plan.monthlyPrice) : 0);
  }, 0);
  const byStatus = subscriptionRows.reduce((counts, row) => { counts[row.status] = (counts[row.status] || 0) + 1; return counts; }, {});
  const [syncTotals, recentFailures, recentActivity, recentErrors] = await Promise.all([
    db.query(`SELECT COUNT(*) AS total, SUM(CASE WHEN status IN ('FAILED','ERROR') THEN 1 ELSE 0 END) AS failed
      FROM meta_sync_runs`).catch(() => ({ rows: [{}] })),
    db.query(`SELECT r.tenant_id, t.name AS tenant_name, r.run_type, r.status, r.started_at, r.completed_at, r.error_json
      FROM meta_sync_runs r LEFT JOIN tenants t ON t.id=r.tenant_id WHERE r.status IN ('FAILED','ERROR')
      ORDER BY r.started_at DESC LIMIT 10`).catch(() => ({ rows: [] })),
    db.query(`SELECT a.tenant_id, t.name AS tenant_name, a.actor_id, u.email AS actor_email, a.action, a.entity_type, a.outcome, a.created_at
      FROM meta_action_audits a LEFT JOIN tenants t ON t.id=a.tenant_id LEFT JOIN admin_users u ON CAST(u.id AS TEXT)=a.actor_id
      ORDER BY a.created_at DESC LIMIT 10`).catch(async () => {
      if (db.client !== 'mysql') return { rows: [] };
      return db.query(`SELECT a.tenant_id, t.name AS tenant_name, a.actor_id, u.email AS actor_email, a.action, a.entity_type, a.outcome, a.created_at
        FROM meta_action_audits a LEFT JOIN tenants t ON t.id=a.tenant_id LEFT JOIN admin_users u ON CAST(u.id AS CHAR)=a.actor_id
        ORDER BY a.created_at DESC LIMIT 10`).catch(() => ({ rows: [] }));
    }),
    operations.listErrors({ limit: 10 }).catch(() => []),
  ]);
  const integrations = [
    { id: 'meta', name: 'Meta Marketing API', configured: configured('META_APP_ID', 'META_APP_SECRET'), detail: 'Meta OAuth app credentials' },
    { id: 'google_oauth', name: 'Google OAuth 2.0', configured: configured('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'), detail: 'Google client credentials' },
    { id: 'google_ads', name: 'Google Ads API', configured: configured('GOOGLE_ADS_DEVELOPER_TOKEN', 'GOOGLE_ADS_CLIENT_ID', 'GOOGLE_ADS_CLIENT_SECRET', 'GOOGLE_ADS_REFRESH_TOKEN'), detail: 'Developer token and OAuth refresh credentials' },
    { id: 'razorpay', name: 'Razorpay Billing', configured: configured('RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'), detail: 'Checkout and webhook credentials' },
    { id: 'credential_encryption', name: 'Credential encryption', configured: configured('CREDENTIAL_ENCRYPTION_KEY'), detail: 'AES-256-GCM key configured' },
    { id: 'session_signing', name: 'Secure session signing', configured: configured('JWT_SECRET') || configured('ADMIN_TOKEN'), detail: 'Application session signing secret' },
    { id: 'email', name: 'Email delivery', configured: configured('SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD') || configured('SENDGRID_API_KEY'), detail: 'SMTP or SendGrid credentials' },
  ].map((item) => ({ ...item, status: item.configured ? 'CONFIGURED' : 'NEEDS_CONFIGURATION' }));
  return {
    generatedAt: new Date().toISOString(),
    usage: { workspaces: tenantCount, registeredUsers: userCount, activeUsers: activeUserCount, connectedAdAccounts: accountCount },
    subscriptions: { total: subscriptionRows.length, activeOrTrial: activeSubs.length, monthlyRecurringRevenueEstimate: Math.round(mrr * 100) / 100, byStatus },
    database: databasePing,
    integrations,
    security: [
      { id: 'tenant_isolation', name: 'Tenant data isolation', status: 'ENFORCED', detail: 'Authenticated API routes bind non-superadmin requests to their session workspace.' },
      { id: 'rbac', name: 'Role-based access', status: 'ENFORCED', detail: 'Super Admin routes require the SUPERADMIN role; client APIs apply role checks.' },
      { id: 'token_storage', name: 'OAuth token encryption', status: process.env.CREDENTIAL_ENCRYPTION_KEY ? 'KEY_CONFIGURED' : 'DEVELOPMENT_ONLY', detail: 'Meta OAuth tokens use AES-256-GCM when the production encryption key is set.' },
      { id: 'api_rate_limit', name: 'API rate limiting', status: apiRateLimiter.deploymentMode, detail: 'API and login requests use a shared database counter across application instances.' },
    ],
    sync: { totalRuns: Number(syncTotals.rows?.[0]?.total || 0), failedRuns: Number(syncTotals.rows?.[0]?.failed || 0), recentFailures: recentFailures.rows || [] },
    activity: recentActivity.rows || [],
    errors: recentErrors,
  };
}

module.exports = { platformOverview };
