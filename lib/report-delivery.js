const reportFiles = require('./report-files');

function isConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.REPORTS_FROM_EMAIL);
}

async function sendScheduledReport({ to, report, idempotencyKey } = {}) {
  const recipient = String(to || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) throw Object.assign(new Error('Enter a valid report recipient email.'), { status: 400, code: 'REPORT_EMAIL_INVALID' });
  if (!isConfigured()) throw Object.assign(new Error('Scheduled email delivery needs RESEND_API_KEY and REPORTS_FROM_EMAIL configured.'), { status: 503, code: 'REPORT_EMAIL_NOT_CONFIGURED' });
  const file = reportFiles.build(report, 'pdf');
  const filename = `zkads-report-${report.from || 'start'}-${report.to || 'end'}.pdf`;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': String(idempotencyKey || `${report.from}:${report.to}:${recipient}`).slice(0, 256),
    },
    body: JSON.stringify({
      from: process.env.REPORTS_FROM_EMAIL,
      to: [recipient],
      subject: `ZKAds performance report · ${report.from} to ${report.to}`,
      text: `Your scheduled advertising report for ${report.from} through ${report.to} is attached. The report contains workspace-authorized Meta campaign data.`,
      attachments: [{ filename, content: file.body.toString('base64') }],
    }),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(result.message || `Email provider rejected the report (HTTP ${response.status}).`), { status: response.status >= 500 ? 502 : 422, code: 'REPORT_EMAIL_SEND_FAILED' });
  return { delivered: true, provider: 'RESEND', providerId: result.id || null, deliveredAt: new Date().toISOString(), recipient };
}

module.exports = { isConfigured, sendScheduledReport };
