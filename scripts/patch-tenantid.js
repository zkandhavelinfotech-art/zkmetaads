const fs = require('fs');
let s = fs.readFileSync('public/admin.js', 'utf8');
s = s.replace(/function getCurrentTenantId\(\) {[\s\S]*?return 'smeram';\r?\n}/, `function getCurrentTenantId() {
  if (typeof window !== 'undefined' && window.currentTenant) {
    return String(window.currentTenant).toLowerCase();
  }
  if (typeof currentTenant !== 'undefined' && currentTenant) {
    return String(currentTenant).toLowerCase();
  }
  if (typeof window !== 'undefined') {
    const p = new URLSearchParams(window.location.search || '');
    const t = p.get('tenant');
    if (t) return t.toLowerCase();
  }
  try {
    const stored = (typeof localStorage !== 'undefined') ? (localStorage.getItem('tenantId') || localStorage.getItem('activeTenant')) : null;
    if (stored) return String(stored).toLowerCase();
  } catch (e) {}
  return 'smeram';
}`.replace(/\n/g, '\r\n'));
fs.writeFileSync('public/admin.js', s, 'utf8');
console.log('Updated getCurrentTenantId in admin.js');
