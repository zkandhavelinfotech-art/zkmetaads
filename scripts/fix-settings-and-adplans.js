const fs = require('fs');

// 1. Patch lib/settings.js for resilient offline handling with inMemorySettingsCache
let settingsCode = fs.readFileSync('lib/settings.js', 'utf8');

const oldSettingsBlock = `// Small JSON key/value store in app_settings (editor overrides, go-live checks, webhook heartbeat).
async function getValue(key, fallback = null) {
  const res = await db.query('SELECT setting_value FROM app_settings WHERE setting_key = $1', [key]);
  return res.rows[0] ? JSON.parse(res.rows[0].setting_value) : fallback;
}

async function setValue(key, data) {
  const value = JSON.stringify(data ?? null);
  const updated = await db.query('UPDATE app_settings SET setting_value = $1, updated_at = $2 WHERE setting_key = $3', [value, new Date(), key]);
  if (updated.rowCount) return;
  try {
    await db.query('INSERT INTO app_settings (setting_key, setting_value, updated_at) VALUES ($1, $2, $3)', [key, value, new Date()]);
  } catch (err) {
    if (!db.isDuplicateError(err)) throw err;
    await db.query('UPDATE app_settings SET setting_value = $1, updated_at = $2 WHERE setting_key = $3', [value, new Date(), key]);
  }
}`;

const newSettingsBlock = `// Small JSON key/value store in app_settings with resilient in-memory cache
const inMemorySettingsCache = {};

async function getValue(key, fallback = null) {
  try {
    const res = await db.query('SELECT setting_value FROM app_settings WHERE setting_key = $1', [key]);
    return res.rows[0] ? JSON.parse(res.rows[0].setting_value) : (key in inMemorySettingsCache ? inMemorySettingsCache[key] : fallback);
  } catch (err) {
    return (key in inMemorySettingsCache) ? inMemorySettingsCache[key] : fallback;
  }
}

async function setValue(key, data) {
  inMemorySettingsCache[key] = data;
  try {
    const value = JSON.stringify(data ?? null);
    const updated = await db.query('UPDATE app_settings SET setting_value = $1, updated_at = $2 WHERE setting_key = $3', [value, new Date(), key]);
    if (updated.rowCount) return;
    try {
      await db.query('INSERT INTO app_settings (setting_key, setting_value, updated_at) VALUES ($1, $2, $3)', [key, value, new Date()]);
    } catch (err) {
      if (!db.isDuplicateError(err)) throw err;
      await db.query('UPDATE app_settings SET setting_value = $1, updated_at = $2 WHERE setting_key = $3', [value, new Date(), key]);
    }
  } catch (err) {}
}`;

const normOldSettings = oldSettingsBlock.replace(/\r\n/g, '\n');
const normSettingsCode = settingsCode.replace(/\r\n/g, '\n');
if (normSettingsCode.includes(normOldSettings)) {
  settingsCode = normSettingsCode.replace(normOldSettings, newSettingsBlock.replace(/\r\n/g, '\n'));
  fs.writeFileSync('lib/settings.js', settingsCode, 'utf8');
  console.log('Successfully patched lib/settings.js with offline inMemorySettingsCache');
} else {
  console.log('Could not find oldSettingsBlock in lib/settings.js');
}

// 2. Patch loadAdPlans in server.js
let serverCode = fs.readFileSync('server.js', 'utf8');

const oldLoadAdPlans = `async function loadAdPlans(tenantId = 'rta') {
  const isMetaOnly = (tenantId === 'smeram');
  const key = \`ad_plans_\${tenantId}\`;
  const saved = (await settings.getValue(key, null)) || (tenantId === 'rta' ? (await settings.getValue('ad_plans', {})) : {});
  const tenantDefaults = ads.getTenantPlans(tenantId);
  const streamOrder = isMetaOnly ? ['HAIR_OIL', 'ORTHO_OIL', 'FACE_PACK', 'HEALTH_MIX'] : config.STREAM_ORDER;
  const result = Object.fromEntries(streamOrder.map((code) => [code, { ...tenantDefaults[code], ...(saved[code] || {}) }]));

  if (isMetaOnly) {
    const hairOilDefaultIcebreakers = [
      { text: 'Order Now - Smeram Traditional Hair Oil (₹349)', workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' },
    ];

    for (const code of streamOrder) {
      const p = result[code];
      const hasRtaIce = (p.icebreakers || []).some((ib) => String(ib.workflowTemplate || '').startsWith('WF-') || String(ib.text || '').toLowerCase().includes('webinar'));
      if (!p.icebreakers || !p.icebreakers.length || hasRtaIce || code === 'HAIR_OIL') {
        p.icebreakers = (code === 'HAIR_OIL') ? hairOilDefaultIcebreakers : [
          { text: \`Order Now - Smeram \${p.name || code} (₹\${p.price || 349})\`, workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' },
        ];
      }
      p.greeting = 'Hi! 🙏 Thank you for visiting Smeram Naturals store. Handcrafted authentic Ayurvedic formulations. Tap below to order our Traditional Hair Oil (₹349) with Free Delivery & COD.';
      if (code === 'HAIR_OIL') {
        p.dailyBudget = 1000;
        p.durationDays = 1;
      }
    }
  }

  return result;
}`;

const newLoadAdPlans = `async function loadAdPlans(tenantId = 'rta') {
  const isMetaOnly = (tenantId === 'smeram');
  const key = \`ad_plans_\${tenantId}\`;
  let saved = {};
  try {
    saved = (await settings.getValue(key, null)) || (tenantId === 'rta' ? (await settings.getValue('ad_plans', {})) : {}) || {};
  } catch (e) {
    saved = {};
  }
  const tenantDefaults = ads.getTenantPlans(tenantId);
  const streamOrder = isMetaOnly
    ? ['HAIR_OIL_AI_VIDEO', 'HAIR_OIL_POST', 'VIRALI_THAILAM', 'AYURGOLD_FACE_PACK', 'HEALTH_MIX_NUTS']
    : config.STREAM_ORDER;
  const result = Object.fromEntries(streamOrder.map((code) => [code, { ...tenantDefaults[code], ...(saved[code] || {}) }]));

  if (isMetaOnly) {
    const hairOilDefaultIcebreakers = [
      { text: 'Order Now - Smeram Traditional Hair Oil (₹349)', workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' },
    ];

    for (const code of streamOrder) {
      const p = result[code];
      if (!p) continue;
      const hasRtaIce = (p.icebreakers || []).some((ib) => String(ib.workflowTemplate || '').startsWith('WF-') || String(ib.text || '').toLowerCase().includes('webinar'));
      if (!p.icebreakers || !p.icebreakers.length || hasRtaIce || code.startsWith('HAIR_OIL')) {
        p.icebreakers = code.startsWith('HAIR_OIL') ? hairOilDefaultIcebreakers : [
          { text: \`Order Now - Smeram \${p.name || code} (₹\${p.price || 349})\`, workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' },
        ];
      }
      p.greeting = 'Hi! 🙏 Thank you for visiting Smeram Naturals store. Handcrafted authentic Ayurvedic formulations. Tap below to order our Traditional Hair Oil (₹349) with Free Delivery & COD.';
      if (code === 'HAIR_OIL_AI_VIDEO' || code === 'HAIR_OIL') {
        p.dailyBudget = 999.99;
        p.durationDays = 1;
      }
    }
    // Backward-compatible aliases
    result.HAIR_OIL = result.HAIR_OIL_AI_VIDEO;
    result.ORTHO_OIL = result.VIRALI_THAILAM;
    result.FACE_PACK = result.AYURGOLD_FACE_PACK;
    result.HEALTH_MIX = result.HEALTH_MIX_NUTS;
  }

  return result;
}`;

const normOldServer = oldLoadAdPlans.replace(/\r\n/g, '\n');
const normServerCode = serverCode.replace(/\r\n/g, '\n');
if (normServerCode.includes(normOldServer)) {
  serverCode = normServerCode.replace(normOldServer, newLoadAdPlans.replace(/\r\n/g, '\n'));
  fs.writeFileSync('server.js', serverCode, 'utf8');
  console.log('Successfully patched loadAdPlans in server.js');
} else {
  console.log('Could not find oldLoadAdPlans in server.js');
}

// 3. Patch public/ads.js adsRender with full defensive safeguards
let adsFrontCode = fs.readFileSync('public/ads.js', 'utf8');

const oldAdsRenderTop = `  const code = ADS.stream;
  const p = (ADS.plans && ADS.plans[code]) || (ADS.data?.plans && ADS.data.plans[code]) || (ADS.data?.defaults && ADS.data.defaults[code]) || (ADS.plans && Object.values(ADS.plans)[0]) || { dailyBudget: 1000, durationDays: 1, primaryText: '', headline: '', campaignName: '', objective: 'Traffic', performanceGoal: 'Maximise number of link clicks', audienceType: 'Public', locations: 'India', gender: 'All', ageMin: 18, ageMax: 65, daypartingSchedule: [], icebreakers: [] };
  const s = (ADS.data?.streams && ADS.data.streams[code]) || (ADS.data?.streams && Object.values(ADS.data.streams)[0]) || { name: code, program: code, prefilledMessage: '', nextWebinar: '-' };
  const o = ADS.data?.options || { objectives: ['Traffic', 'Engagement', 'Sales'], goals: ['Maximise number of link clicks', 'Maximise number of conversations'], platforms: ['Instagram', 'Facebook'] };`;

const newAdsRenderTop = `  const code = ADS.stream || (isSmeram ? 'HAIR_OIL_AI_VIDEO' : 'FRESHER');
  const p = (ADS.plans && ADS.plans[code]) || (ADS.data?.plans && ADS.data.plans[code]) || (ADS.data?.defaults && ADS.data.defaults[code]) || (ADS.plans && Object.values(ADS.plans)[0]) || {};
  if (!p.dailyBudget) p.dailyBudget = 1000;
  if (!p.durationDays) p.durationDays = 1;
  if (!Array.isArray(p.platforms)) p.platforms = ['Instagram', 'Facebook'];
  if (typeof p.greeting !== 'string') p.greeting = 'Hi! 🙏 Thank you for visiting our store.';
  if (!Array.isArray(p.icebreakers)) p.icebreakers = [{ text: 'Order Now', workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' }];
  if (!Array.isArray(p.daypartingSchedule)) p.daypartingSchedule = [];
  if (typeof p.primaryText !== 'string') p.primaryText = '';
  if (typeof p.headline !== 'string') p.headline = '';
  if (typeof p.campaignName !== 'string') p.campaignName = '';
  if (typeof p.objective !== 'string') p.objective = 'Traffic';
  if (typeof p.performanceGoal !== 'string') p.performanceGoal = 'Maximise number of link clicks';
  if (typeof p.audienceType !== 'string') p.audienceType = 'Public';
  if (typeof p.locations !== 'string') p.locations = 'India';
  if (typeof p.gender !== 'string') p.gender = 'All';
  if (typeof p.ageMin !== 'number') p.ageMin = 18;
  if (typeof p.ageMax !== 'number') p.ageMax = 65;
  if (typeof p.icebreakerName !== 'string') p.icebreakerName = '';
  if (typeof p.interests !== 'string') p.interests = '';
  if (typeof p.demographics !== 'string') p.demographics = '';
  if (typeof p.behaviors !== 'string') p.behaviors = '';

  const s = (ADS.data?.streams && ADS.data.streams[code]) || (ADS.data?.streams && Object.values(ADS.data.streams)[0]) || { name: code, program: code, prefilledMessage: '', nextWebinar: '-' };
  const o = ADS.data?.options || { objectives: ['Traffic', 'Engagement', 'Sales'], goals: ['Maximise number of link clicks', 'Maximise number of conversations'], platforms: ['Instagram', 'Facebook'] };`;

const normOldAdsRender = oldAdsRenderTop.replace(/\r\n/g, '\n');
const normAdsFront = adsFrontCode.replace(/\r\n/g, '\n');
if (normAdsFront.includes(normOldAdsRender)) {
  adsFrontCode = normAdsFront.replace(normOldAdsRender, newAdsRenderTop.replace(/\r\n/g, '\n'));
  fs.writeFileSync('public/ads.js', adsFrontCode, 'utf8');
  console.log('Successfully patched adsRender safeguards in public/ads.js');
} else {
  console.log('Could not find oldAdsRenderTop in public/ads.js');
}
