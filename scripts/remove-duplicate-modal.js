const fs = require('fs');
const path = require('path');

const adsPath = path.join(__dirname, '..', 'public', 'ads.js');
let code = fs.readFileSync(adsPath, 'utf8');

const firstOccurrence = code.indexOf('window.openSmeramEditAdModal = async function(campaignId = null) {');
const secondOccurrence = code.indexOf('window.openSmeramEditAdModal = async function(campaignId = null) {', firstOccurrence + 50);

if (firstOccurrence !== -1 && secondOccurrence !== -1) {
  // Find where the first duplicate starts (right around window.setSmeramCampFilter before firstOccurrence)
  const filterMarker = 'window.setSmeramCampFilter = function(filter) {';
  const firstFilter = code.indexOf(filterMarker);
  const secondFilter = code.indexOf(filterMarker, firstFilter + 50);
  
  if (firstFilter !== -1 && secondFilter !== -1) {
    code = code.substring(0, firstFilter) + code.substring(secondFilter);
    console.log('Successfully removed duplicate openSmeramEditAdModal block!');
    fs.writeFileSync(adsPath, code, 'utf8');
  }
}
