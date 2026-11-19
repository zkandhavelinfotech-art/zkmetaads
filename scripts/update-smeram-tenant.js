const db = require('../db');

async function main() {
  await db.query(`
    UPDATE tenants SET
      name = 'Smeram Naturals',
      contact_person = 'Smeram Industries',
      email = 'smeramindustries@gmail.com',
      phone = '+917539972026',
      facebook_page = 'Smeram Naturals',
      instagram_handle = '@smeram_naturals',
      brand_logo_url = '/img/smeram/smeram-logo.jpg',
      brand_company_name = 'Smeram Industries',
      brand_tagline = 'Nature''s Goodness, Tradition''s Touch.',
      custom_domain = 'smeram-naturals.in',
      cname_verified = true,
      brand_primary_color = '#15803d',
      upi_id = 'smeramindustries@icici',
      upi_payee_name = 'Smeram Industries',
      updated_at = NOW()
    WHERE id = 'smeram'
  `);
  const r = await db.query("SELECT id, name, contact_person, email, phone, brand_logo_url, brand_company_name, brand_tagline FROM tenants WHERE id = 'smeram'");
  console.log('Successfully updated smeram tenant in DB:');
  console.log(r.rows[0]);
  process.exit(0);
}

main().catch(e => {
  console.error('Update failed:', e);
  process.exit(1);
});
