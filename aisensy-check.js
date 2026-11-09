// Read-only check of the AiSensy connection: project details, and whether every template the
// engine uses exists, is approved and has the right number of variables. Run: npm run aisensy:check
require('dotenv').config();
const config = require('./config');
const aisensy = require('./lib/aisensy');

(async () => {
  if (!aisensy.hasProjectApi()) {
    console.error('Set AISENSY_PROJECT_ID and AISENSY_PROJECT_API_KEY in .env first.');
    process.exit(1);
  }
  try {
    const { project, templates } = await aisensy.getAccount();
    console.log(`Project: ${project.name} | WhatsApp ${project.wa_number} | plan ${project.active_plan} | status ${project.status}`);
    console.log(`Templates in AiSensy: ${templates.length} (${templates.filter((t) => t.status === 'APPROVED').length} approved)\n`);

    const { rows, ready, coreReady, coreTotal, unused } = aisensy.templateReport(config.CAMPAIGNS, templates);
    const pad = (s, n) => String(s).padEnd(n);
    console.log(pad('WF', 7) + pad('Scope', 7) + pad('Template', 32) + pad('API campaign to create', 32) + 'Status');
    const sorted = [...rows].sort((x, y) => (x.scope === y.scope ? 0 : x.scope === 'core' ? -1 : 1));
    for (const r of sorted) console.log(pad(r.workflow, 7) + pad(r.scope, 7) + pad(r.template, 32) + pad(r.campaign, 32) + r.state + (r.detail ? ` - ${r.detail}` : ''));

    console.log(`\nCore (needed to launch): ${coreReady}/${coreTotal} ready. All: ${ready}/${rows.length}.`);
    console.log('Reminder: each template also needs an API campaign with the name above (Campaigns > +Launch > API Campaign).');
    console.log('API campaigns cannot be listed through the API, so check those in the AiSensy dashboard.');
    if (unused.length) console.log(`\nTemplates in AiSensy not used by the engine: ${unused.join(', ')}`);
  } catch (err) {
    console.error('AiSensy request failed:', err.response?.status, JSON.stringify(err.response?.data || err.message));
    process.exit(1);
  }
})();
