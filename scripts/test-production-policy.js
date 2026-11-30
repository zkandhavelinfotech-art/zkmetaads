const assert = require('assert');

process.env.APP_ENV = 'production';
process.env.ALLOW_SIMULATION = 'false';
process.env.META_LIVE = 'false';
process.env.META_ACCESS_TOKEN = '';
process.env.META_AD_ACCOUNT_ID = '';

const meta = require('../lib/meta');

(async () => {
  let rejected = false;
  try {
    await meta.deployCampaignAd({ name: 'Must not simulate in production' }, { tenantId: 'production-test' });
  } catch (error) {
    rejected = error.status === 412 && error.code === 'INTEGRATION_NOT_READY';
  }
  assert(rejected, 'Production must reject an unconfigured Meta publish instead of simulating success.');
  console.log('PASS: production Meta publish rejects simulation fallback.');
})().catch((error) => { console.error(error); process.exitCode = 1; });
