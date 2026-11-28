const { Client } = require('pg');

async function inspect() {
  const client = new Client({ connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev' });
  await client.connect();
  const orgId = 'cmvo20bjh0003swv9gl8v6ozf';

  console.log('=== CHECKING ZKWACONNECT DATABASE FOR SMERAM (cmvo20bjh0003swv9gl8v6ozf) ===\n');

  // 1. Workflows
  const wf = await client.query('SELECT id, name, "triggerType", "triggerValue", status FROM workflows WHERE "organizationId" = $1', [orgId]);
  console.log('1. WORKFLOWS COUNT:', wf.rowCount);
  wf.rows.forEach(r => console.log('   - Workflow:', r.name, '| Trigger:', r.triggerType, r.triggerValue, '| Status:', r.status));

  // 2. Templates
  const tpl = await client.query('SELECT id, name, language, category, status FROM templates WHERE "organizationId" = $1', [orgId]);
  console.log('\n2. TEMPLATES COUNT:', tpl.rowCount);
  tpl.rows.forEach(r => console.log('   - Template:', r.name, `(${r.language})`, '| Category:', r.category, '| Status:', r.status));

  // 3. Contacts Tags & Attributes (metadata)
  const contacts = await client.query('SELECT id, phone, name, tags, metadata FROM contacts WHERE "organizationId" = $1', [orgId]);
  console.log('\n3. CONTACTS (TAGS & ATTRIBUTES) COUNT:', contacts.rowCount);
  contacts.rows.forEach(c => console.log('   - Contact:', c.name, `(${c.phone})`, '\n     Tags:', JSON.stringify(c.tags), '\n     Attributes (Metadata):', JSON.stringify(c.metadata)));

  // 4. Quick Replies
  const qr = await client.query('SELECT shortcut, title FROM quick_replies WHERE "organizationId" = $1', [orgId]);
  console.log('\n4. QUICK REPLIES COUNT:', qr.rowCount);
  qr.rows.forEach(r => console.log('   - Quick Reply:', r.shortcut, '->', r.title));

  // 5. Segments
  const seg = await client.query('SELECT name FROM segments WHERE "organizationId" = $1', [orgId]);
  console.log('\n5. SEGMENTS COUNT:', seg.rowCount);
  seg.rows.forEach(r => console.log('   - Segment:', r.name));

  await client.end();
}

inspect().catch(console.error);
