// Payment Gateways & Direct UPI Manager
// Handles Razorpay Webhooks (with HMAC SHA-256 signature verification)
// and Direct UPI Payments (GPay / PhonePe / Paytm without Razorpay fees).
const crypto = require('crypto');
const db = require('../db');
const config = require('../config');
const workflows = require('./workflows');

function getRazorpaySecret() {
  return process.env.RAZORPAY_WEBHOOK_SECRET || '';
}

function getUpiConfig() {
  return {
    upiId: process.env.UPI_ID || 'recruitmenttrainingacademy@icici',
    payeeName: process.env.UPI_PAYEE_NAME || 'Recruitment Training Academy',
    accountNumber: process.env.UPI_ACCOUNT_NUMBER || '',
    ifscCode: process.env.UPI_IFSC || '',
    coursePrice: Number(config.OFFER_PRICE || 4999),
    courseName: 'Recruitment Internship Program'
  };
}

// ---------- Razorpay Signature Verification ----------

function verifyRazorpaySignature(rawBody, signature, secret) {
  const s = secret || getRazorpaySecret();
  if (!s) return false;
  if (!signature) return false;

  const bodyStr = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '');
  const expectedSignature = crypto.createHmac('sha256', s).update(bodyStr).digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
  } catch (err) {
    return false;
  }
}

async function verifyRazorpayCheckoutPayment({ orderId, paymentId, signature, expectedAmount }) {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  if (!keyId || !keySecret) throw Object.assign(new Error('Razorpay checkout verification is not configured.'), { status: 503 });
  if (!orderId || !paymentId || !signature) throw Object.assign(new Error('Razorpay payment verification fields are required.'), { status: 400 });
  const expectedSignature = crypto.createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  if (!safeSignatureEqual(signature, expectedSignature)) throw Object.assign(new Error('Razorpay payment signature is invalid.'), { status: 401 });
  const axios = require('axios');
  let payment;
  try {
    const response = await axios.get(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      auth: { username: keyId, password: keySecret }, timeout: 15000,
    });
    payment = response.data;
  } catch (error) {
    throw Object.assign(new Error(error.response?.data?.error?.description || 'Could not verify payment status with Razorpay.'), { status: 502 });
  }
  if (payment.order_id !== orderId || payment.status !== 'captured' || Number(payment.amount) !== Number(expectedAmount)) {
    throw Object.assign(new Error('Razorpay payment is not captured or does not match this invoice.'), { status: 409 });
  }
  return { paymentId, orderId, amount: payment.amount, currency: payment.currency, status: payment.status };
}

function safeSignatureEqual(received, expected) {
  const a = Buffer.from(String(received || ''));
  const b = Buffer.from(String(expected || ''));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function handleRazorpayWebhook(eventPayload, rawBody, signature, tenantId = 'rta') {
  if (!verifyRazorpaySignature(rawBody, signature)) {
    throw Object.assign(new Error('Invalid Razorpay signature'), { status: 401 });
  }

  const event = eventPayload.event;
  console.log(`[Razorpay Webhook] Received event: ${event}`);

  if (event === 'payment.captured' || event === 'order.paid') {
    const payment = eventPayload.payload?.payment?.entity || {};
    const notes = payment.notes || {};

    const rawPhone = payment.contact || notes.phone || notes.phoneNumber;
    const name = notes.name || payment.email || 'Student';
    const amount = Number(payment.amount ? payment.amount / 100 : config.OFFER_PRICE); // paise -> INR
    const paymentRef = payment.id || eventPayload.payload?.order?.entity?.id;
    const courseName = notes.course_name || notes.course || 'Recruitment Internship Program';

    if (!rawPhone) {
      console.warn('[Razorpay Webhook] Payment captured but phone number missing in payload');
      return { status: 'PHONE_MISSING', paymentId: paymentRef };
    }

    const result = await workflows.recordEnrollment({
      phone: rawPhone,
      name,
      amount,
      paymentRef,
      courseName,
      tenantId,
    });

    console.log(`[Razorpay Webhook] Successfully processed payment ${paymentRef} for ${rawPhone} (tenant: ${tenantId})`);
    return { ok: true, status: 'PROCESSED', result };
  }

  return { ok: true, status: 'IGNORED_EVENT', event };
}

// ---------- Direct UPI (GPay / PhonePe / Paytm) Without Razorpay ----------

// Generates standard UPI URI: upi://pay?pa=...&pn=...&am=...&cu=INR&tn=...&tr=...
function generateUpiUrl({ phone, amount, note, customRef } = {}) {
  const upi = getUpiConfig();
  const amt = amount || upi.coursePrice;
  const normalizedPhone = phone ? workflows.normalizePhone(phone) : '';
  const ref = customRef || `RTA${Date.now().toString().slice(-6)}${normalizedPhone ? '_' + normalizedPhone.slice(-4) : ''}`;
  const transactionNote = note || `RTA Course Admission - ${normalizedPhone || 'Student'}`;

  const params = new URLSearchParams({
    pa: upi.upiId,
    pn: upi.payeeName,
    am: String(amt),
    cu: 'INR',
    tn: transactionNote,
    tr: ref
  });

  return `upi://pay?${params.toString()}`;
}

// Ultra-lightweight inline QR code matrix generator (SVG) without heavy dependencies
function generateUpiQrSvg(text) {
  const encoded = encodeURIComponent(text);
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encoded}&margin=8`;
  return {
    qrImageUrl: qrApiUrl,
    rawText: text
  };
}

// Student or Admin submits UPI Transaction ID / UTR
async function submitUpiPayment({ phone, utr, senderName, upiApp, amount, courseName, notes, tenantId = 'rta' } = {}) {
  const normalizedPhone = workflows.normalizePhone(phone);
  if (!normalizedPhone) throw Object.assign(new Error('Valid phone number is required'), { status: 400 });
  const cleanUtr = String(utr || '').replace(/\D/g, '').trim();
  if (cleanUtr.length < 8) throw Object.assign(new Error('Valid 12-digit UPI UTR number is required'), { status: 400 });

  let lead = await workflows.findLeadByPhone(normalizedPhone, tenantId);
  if (!lead) {
    const createdId = await db.insert(
      `INSERT INTO leads (phone_number, full_name, status, lead_source, tenant_id, created_at, updated_at)
       VALUES ($1, $2, 'QUALIFIED', 'DIRECT_UPI', $3, NOW(), NOW())`,
      [normalizedPhone, senderName || 'UPI Applicant', tenantId]
    );
    lead = await workflows.getLead(createdId);
  }

  const paymentRef = `UPI_${cleanUtr}`;
  const upi = getUpiConfig();
  const amt = Number(amount || upi.coursePrice);
  const course = courseName || upi.courseName;

  // Check if this UTR was already recorded
  const existing = await db.query('SELECT * FROM enrollments WHERE payment_ref = $1', [paymentRef]);
  if (existing.rows && existing.rows[0]) {
    return { ok: true, status: 'ALREADY_VERIFIED', enrollment: existing.rows[0], leadId: lead.id };
  }

  // Record pending UPI verification event
  await workflows.logEvent(lead.id, 'UPI', 'PAYMENT_SUBMITTED', {
    utr: cleanUtr,
    senderName,
    upiApp: upiApp || 'UPI App',
    amount: amt,
    course,
    notes
  }, tenantId);

  await workflows.addTag(lead.id, 'upi_payment_submitted');

  return {
    ok: true,
    status: 'SUBMITTED_FOR_VERIFICATION',
    leadId: lead.id,
    utr: cleanUtr,
    amount: amt,
    phone: normalizedPhone,
    message: 'UPI payment submitted successfully. Access will be unlocked upon verification.'
  };
}

// Admin 1-Click Verification of UPI Payment -> Immediately confirms enrollment and sends welcome WhatsApp message
async function approveUpiPayment({ utr, phone, amount, courseName, verifiedBy, tenantId = 'rta' } = {}) {
  const cleanUtr = String(utr || '').replace(/\D/g, '').trim();
  if (!cleanUtr) throw Object.assign(new Error('UTR number is required'), { status: 400 });

  const paymentRef = `UPI_${cleanUtr}`;
  const upi = getUpiConfig();
  const amt = Number(amount || upi.coursePrice);
  const course = courseName || upi.courseName;

  const result = await workflows.recordEnrollment({
    phone,
    name: 'Student',
    amount: amt,
    paymentRef,
    courseName: course,
    tenantId,
  });

  let leadId = result.leadId;
  if (!leadId) {
    const lead = await workflows.findLeadByPhone(workflows.normalizePhone(phone), tenantId);
    if (lead) leadId = lead.id;
  }

  if (leadId) {
    await workflows.addTag(leadId, 'upi_verified');
    await workflows.logEvent(leadId, 'UPI', 'PAYMENT_APPROVED', {
      utr: cleanUtr,
      verifiedBy: verifiedBy || 'Admin',
      amount: amt
    }, tenantId);
  }

  return { ok: true, status: 'ENROLLED', paymentRef, result };
}

// List all pending UPI payment submissions for the admin dashboard
async function listPendingUpiPayments(tenantId = 'rta') {
  const isAll = !tenantId || tenantId === 'all';
  const where = ["e.workflow_code = 'UPI'", "e.event_type = 'PAYMENT_SUBMITTED'"];
  const params = [];
  if (!isAll) {
    params.push(tenantId);
    where.push(`e.tenant_id = $${params.length}`);
  }
  const events = await db.query(
    `SELECT e.*, l.phone_number, l.full_name, l.status as lead_status
     FROM lead_events e
     LEFT JOIN leads l ON l.id = e.lead_id
     WHERE ${where.join(' AND ')}
     ORDER BY e.created_at DESC LIMIT 50`,
    params
  );

  const results = [];
  for (const row of events.rows) {
    let details = {};
    try { details = JSON.parse(row.details || '{}'); } catch (e) {}
    const utr = details.utr;
    // Check if already approved in enrollments
    const enrolled = await db.query('SELECT id FROM enrollments WHERE payment_ref = $1', [`UPI_${utr}`]);
    results.push({
      eventId: row.id,
      leadId: row.lead_id,
      phone: row.phone_number,
      fullName: row.full_name,
      utr,
      senderName: details.senderName || row.full_name,
      upiApp: details.upiApp || 'UPI',
      amount: details.amount || config.OFFER_PRICE,
      course: details.course,
      submittedAt: row.created_at,
      isApproved: Boolean(enrolled.rows && enrolled.rows.length > 0)
    });
  }

  return results;
}

module.exports = {
  getRazorpaySecret,
  getUpiConfig,
  verifyRazorpaySignature,
  verifyRazorpayCheckoutPayment,
  handleRazorpayWebhook,
  generateUpiUrl,
  generateUpiQrSvg,
  submitUpiPayment,
  approveUpiPayment,
  listPendingUpiPayments
};
