const fs = require('fs');
const path = require('path');

const adsPath = path.join(__dirname, '..', 'public', 'ads.js');
let adsCode = fs.readFileSync(adsPath, 'utf8');

adsCode = adsCode.replace('<span>Run Ad (Publish to Meta)</span>', '<span>Save &amp; Run Ad on Meta</span>');
fs.writeFileSync(adsPath, adsCode, 'utf8');
console.log('✓ Adjusted button label to Save & Run Ad on Meta');
