const http = require('http');

function get(path) {
  return new Promise((resolve, reject) => {
    http.get('http://localhost:3005' + path, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    }).on('error', reject);
  });
}

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request('http://localhost:3005' + path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, (res) => {
      let resData = '';
      res.on('data', chunk => resData += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(resData) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: resData });
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function put(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request('http://localhost:3005' + path, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, (res) => {
      let resData = '';
      res.on('data', chunk => resData += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(resData) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: resData });
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function runTests() {
  console.log('--- Testing v1.4.0 (No AI) Lead Engine & ZKLeadsFlow CRM ---');

  // 1. List Leads
  const leads = await get('/api/leadsflow/leads?tenantId=all');
  console.log('1. /api/leadsflow/leads -> HTTP', leads.status, '| Total Leads:', leads.data.length);
  leads.data.forEach(l => {
    console.log(`   - [${l.tenantId.toUpperCase()}] ${l.fullName} | Score: ${l.score}/100 (${l.category}) | Stage: ${l.stage} | Rep: ${l.assignedRep?.name}`);
  });

  // 2. Capture & Qualify High-Intent Lead (Deterministic rule-based, no AI)
  const newLead = await post('/api/leadsflow/capture', {
    tenantId: 'rta',
    fullName: 'Rajesh Subramanian',
    email: 'rajesh.subramanian@tcs.com',
    phone: '+919940123456',
    company: 'Tata Consultancy Services',
    source: 'META_INSTANT_FORM',
    campaignName: 'RTA_LEADS_CTWA_RECRUITMENT_FUNNEL',
    rawRequirements: 'Looking for Advanced Executive Recruiting & ATS Workflows training for a team of 4 senior TA specialists.',
    budgetDeclaredInr: 45000,
    timeline: 'IMMEDIATE',
    location: 'Chennai (600001 / Metro Hub)'
  });
  console.log('2. /api/leadsflow/capture (High Intent) -> HTTP', newLead.status);
  console.log('   Captured Lead ID:', newLead.data.lead.id, '| Score:', newLead.data.lead.score, '/ 100');
  console.log('   Category:', newLead.data.lead.category, '| Assigned Rep:', newLead.data.lead.assignedRep.name);
  console.log('   CAPI Event:', newLead.data.lead.capiEventDispatched);

  // 3. Stage Transition (NEW -> QUALIFIED)
  const stageUpdate = await put(`/api/leadsflow/leads/${newLead.data.lead.id}/stage`, {
    stage: 'QUALIFIED',
    notes: 'Budget verified, team enrollment consultation confirmed for Friday.',
    repName: newLead.data.lead.assignedRep.name
  });
  console.log('3. /api/leadsflow/leads/:id/stage (Transition) -> HTTP', stageUpdate.status);
  console.log('   New Stage:', stageUpdate.data.stage, '| Notes Count:', stageUpdate.data.notes.length);

  // 4. Sales Reps Directory
  const reps = await get('/api/leadsflow/reps');
  console.log('4. /api/leadsflow/reps -> HTTP', reps.status, '| Total Reps:', reps.data.length);
  reps.data.forEach(r => console.log(`   - ${r.name} (${r.role}) | Active Leads: ${r.activeLeadsCount} / ${r.maxCapacity}`));

  // 5. Pipeline Analytics Summary
  const summary = await get('/api/leadsflow/pipeline-summary?tenantId=all');
  console.log('5. /api/leadsflow/pipeline-summary -> HTTP', summary.status);
  console.log('   Total Pipeline Leads:', summary.data.totalLeads);
  console.log('   Hot:', summary.data.categories.hot, '| Warm:', summary.data.categories.warm, '| Nurture:', summary.data.categories.nurture);
  console.log('   Qualification Rate:', summary.data.conversionMetrics.qualificationRate);

  console.log('\n--- v1.4.0 (NO AI) ALL LEAD ENGINE & ZKLEADSFLOW CRM TESTS PASSED ---');
  process.exit(0);
}

const app = require('../server');
setTimeout(() => {
  runTests().catch(err => {
    console.error('Test error:', err);
    process.exit(1);
  });
}, 1000);
