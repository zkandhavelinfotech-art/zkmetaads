function csvCell(value) {
  let text = value == null ? '' : String(value);
  if (/^[\s]*[=+@\-]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function reportRows(report) {
  const headings = ['Client', 'Campaign', 'Platform', 'Currency', 'Spend', 'Impressions', 'Reach', 'Clicks', 'CTR (%)', 'Conversions', 'Conversion value', 'ROAS', 'CRM leads', 'CRM qualified', 'CRM won', 'CRM revenue'];
  const campaigns = (report.campaigns || []).map(row => [
    row.clientName, row.campaignName, row.placementPlatform || 'Meta', row.currency, row.spend,
    row.impressions, row.reach, row.clicks, row.ctr, row.conversions, row.conversionValue,
    row.roas, row.crmLeads, row.crmQualified, row.crmWon, row.crmActualRevenue,
  ]);
  return [headings, ...campaigns];
}

function csv(report) {
  return `\uFEFF${reportRows(report).map(row => row.map(csvCell).join(',')).join('\r\n')}`;
}

function xmlEscape(value) {
  return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function excelXml(report) {
  const rows = reportRows(report).map((row, rowIndex) => `<Row>${row.map(value => {
    const numeric = rowIndex > 0 && typeof value === 'number' && Number.isFinite(value);
    return `<Cell><Data ss:Type="${numeric ? 'Number' : 'String'}">${xmlEscape(value)}</Data></Cell>`;
  }).join('')}</Row>`).join('');
  return `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Campaign report"><Table>${rows}</Table></Worksheet></Workbook>`;
}

function pdfText(value) {
  return String(value == null ? '' : value).normalize('NFKD').replace(/[^\x20-\x7E]/g, ' ').replace(/([\\()])/g, '\\$1');
}

function pdf(report) {
  const summary = report.summary || {};
  const currencies = Object.entries(summary.spendByCurrency || {}).map(([code, amount]) => `${code} ${Number(amount || 0).toFixed(2)}`).join(' | ') || 'No spend data';
  const rows = (report.campaigns || []).map(row => `${row.clientName || ''} | ${row.campaignName || ''} | ${row.currency || ''} ${Number(row.spend || 0).toFixed(2)} | ${Number(row.impressions || 0)} imp | ${Number(row.clicks || 0)} clicks | ${Number(row.conversions || 0)} conv`);
  const lines = [
    'ZKAds advertising performance report',
    `Platform: ${report.platform || 'Meta'} | Source: ${report.source || 'Provider report'}`,
    `Date range: ${report.from || ''} to ${report.to || ''}`,
    `Generated: ${report.generatedAt || new Date().toISOString()}`,
    `Spend: ${currencies}`,
    `Impressions: ${Number(summary.impressions || 0)} | Reach: ${Number(summary.reach || 0)} | Clicks: ${Number(summary.clicks || 0)} | Conversions: ${Number(summary.conversions || 0)}`,
    '', 'Campaign | Client | Currency spend | Impressions | Clicks | Conversions',
    ...rows,
  ].map(pdfText);
  const pages = [];
  for (let i = 0; i < lines.length; i += 48) pages.push(lines.slice(i, i + 48));
  if (!pages.length) pages.push(['ZKAds advertising performance report']);
  const objects = [];
  const addObject = value => { objects.push(value); return objects.length; };
  const catalogId = addObject('');
  const pagesId = addObject('');
  const fontId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const pageIds = [];
  for (const pageLines of pages) {
    const stream = ['BT', '/F1 9 Tf', '40 790 Td', '12 TL', ...pageLines.flatMap((line, index) => index ? ['T*', `(${line.slice(0, 130)}) Tj`] : [`(${line.slice(0, 130)}) Tj`]), 'ET'].join('\n');
    const contentId = addObject(`<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}\nendstream`);
    const pageId = addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    pageIds.push(pageId);
  }
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
  let body = '%PDF-1.4\n';
  const offsets = [0];
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(Buffer.byteLength(body, 'ascii'));
    body += `${index + 1} 0 obj\n${objects[index]}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(body, 'ascii');
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) body += `${String(offset).padStart(10, '0')} 00000 n \n`;
  body += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(body, 'ascii');
}

function build(report, format) {
  const normalized = String(format || '').toLowerCase();
  if (normalized === 'csv') return { body: Buffer.from(csv(report), 'utf8'), contentType: 'text/csv; charset=utf-8', extension: 'csv' };
  if (normalized === 'excel' || normalized === 'xls') return { body: Buffer.from(excelXml(report), 'utf8'), contentType: 'application/vnd.ms-excel; charset=utf-8', extension: 'xls' };
  if (normalized === 'pdf') return { body: pdf(report), contentType: 'application/pdf', extension: 'pdf' };
  throw Object.assign(new Error('Choose CSV, Excel, or PDF report format.'), { status: 400 });
}

module.exports = { build, csv, excelXml, pdf, reportRows };
