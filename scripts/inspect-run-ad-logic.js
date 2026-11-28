const fs = require('fs');

const ads = fs.readFileSync('public/ads.js', 'utf8');

// Find all buttons or handlers related to run, deploy, launch, publish
const lines = ads.split('\n');
lines.forEach((line, idx) => {
  const l = line.toLowerCase();
  if (l.includes('run ad') || l.includes('deploy') || l.includes('syncsmeram') || l.includes('btn-sync-smeram')) {
    console.log(`${idx + 1}: ${line.trim()}`);
  }
});
