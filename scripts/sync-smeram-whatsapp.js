/**
 * Smeram Campaign & WhatsApp Sync Script
 * 
 * Synchronizes Smeram Naturals Meta Ads campaigns & WhatsApp templates
 * with the ZKWAConnect Developer API.
 * 
 * Usage:
 *   node scripts/sync-smeram-whatsapp.js
 *   node scripts/sync-smeram-whatsapp.js --dev
 *   node scripts/sync-smeram-whatsapp.js --live
 */

require('dotenv').config();
const smeramCampaigns = require('../lib/smeram-campaigns');
const zkwaconnect = require('../lib/zkwaconnect');

async function main() {
  const args = process.argv.slice(2);
  const useDev = args.includes('--dev');
  
  // Extract selected campaign ID if provided (e.g. --id smeram_camp_01, --campaign smeram_camp_01, or smeram_camp_01)
  let selectedCampId = 'all';
  const idIdx = args.indexOf('--id');
  const campIdx = args.indexOf('--campaign');
  if (idIdx !== -1 && args[idIdx + 1]) {
    selectedCampId = args[idIdx + 1];
  } else if (campIdx !== -1 && args[campIdx + 1]) {
    selectedCampId = args[campIdx + 1];
  } else {
    const positional = args.find(a => !a.startsWith('--'));
    if (positional) selectedCampId = positional;
  }
  
  const liveUrl = 'https://api.zkwaconnect.in/api/v1';
  const devUrl = 'http://localhost:3002/api/v1';
  const targetUrl = useDev ? devUrl : (process.env.ZKWA_API_URL || liveUrl);

  console.log('===============================================================');
  console.log('  SMERAM CAMPAIGN & ZKWACONNECT WHATSAPP DEVELOPER API SYNC');
  console.log('===============================================================');
  console.log(`Client Brand:      Smeram_Industries`);
  console.log(`Selected Campaign: ${selectedCampId === 'all' ? 'All Smeram Campaigns' : selectedCampId}`);
  console.log(`Target Endpoint:   ${targetUrl}`);
  console.log(`Provider:          zkwaconnect`);
  console.log(`Phone Number ID:   ${process.env.ZKWA_PHONE_NUMBER_ID || '1169391638991834'}`);
  console.log('---------------------------------------------------------------\n');

  console.log(`Initiating synchronization for ${selectedCampId === 'all' ? 'all campaigns' : 'selected campaign only: ' + selectedCampId}...`);
  const result = await smeramCampaigns.syncWithWhatsApp(selectedCampId, {
    client: 'Smeram_Industries',
    apiUrl: targetUrl,
  });

  if (result.success) {
    console.log('\n✅ SYNCHRONIZATION SUCCESSFUL!');
    console.log(`Mode:              ${result.mode}`);
    console.log(`API URL:           ${result.apiUrl}`);
    console.log(`Campaigns Synced:  ${result.campaigns.length}`);
    result.campaigns.forEach((c, idx) => {
      console.log(`   ${idx + 1}. [${c.id}] ${c.campaignName} (₹${c.budget})`);
    });
    console.log(`\nWhatsApp Templates Registered (${result.templates.length}):`);
    result.templates.forEach((t, idx) => {
      console.log(`   ${idx + 1}. [${t.workflowCode}] ${t.name} (${t.category})`);
    });
    console.log('\nAll campaign records updated with ZKWAConnect WhatsApp metadata.');
  } else {
    console.error('❌ Sync failed:', result);
    process.exit(1);
  }
}

main().catch(err => {
  console.error('❌ Unexpected error during sync:', err);
  process.exit(1);
});
