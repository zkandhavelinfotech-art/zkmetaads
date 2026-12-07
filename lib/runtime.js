// Central runtime policy. Production must never silently behave like a demo.
const mode = String(process.env.APP_ENV || process.env.NODE_ENV || 'development').toLowerCase();

const isProduction = () => mode === 'production';
const isSandbox = () => mode === 'sandbox' || mode === 'test';
const allowsSimulation = () => !isProduction() && (isSandbox() || String(process.env.ALLOW_SIMULATION || 'true').toLowerCase() === 'true');

function requireProductionConfiguration() {
  if (!isProduction()) return;
  const required = ['JWT_SECRET', 'CREDENTIAL_ENCRYPTION_KEY', 'META_WEBHOOK_VERIFY_TOKEN', 'META_APP_ID', 'META_APP_SECRET'];
  const missing = required.filter((key) => !String(process.env[key] || '').trim());
  if (missing.length) {
    throw new Error(`Production configuration missing required values: ${missing.join(', ')}`);
  }
}

function requireLiveOrThrow(integration, configured) {
  if (configured) return;
  const err = new Error(`${integration} is not configured for this tenant. No remote object was created.`);
  err.status = 412;
  err.code = 'INTEGRATION_NOT_READY';
  throw err;
}

module.exports = { mode, isProduction, isSandbox, allowsSimulation, requireProductionConfiguration, requireLiveOrThrow };
