const fs = require('fs');
const s = fs.readFileSync('public/ads.js', 'utf8');
const lines = s.split('\n');
lines.forEach((l, i) => {
  if (l.includes('#ads-plan')) {
    console.log(`${i+1}: ${l.trim()}`);
  }
});
