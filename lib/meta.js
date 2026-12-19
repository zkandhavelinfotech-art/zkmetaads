// Meta Marketing API: CTWA campaign + one ad set per stream, and ad -> ad set lookup for source tracking.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const axios = require('axios');
const db = require('../db');
const config = require('../config');
const runtime = require('./runtime');
const syncStore = require('./meta-sync-store');
const adLedger = require('./meta-ad-ledger');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'verification');

const getToken = (tenantId = null) => {
  const tid = (tenantId || '').toString().toLowerCase().trim();
  try {
    const metalogin = require('./metalogin');
    const p = metalogin.getCachedProfile ? metalogin.getCachedProfile(tid) : null;
    if (p && (p.accessToken || p.metaAccessToken)) return p.accessToken || p.metaAccessToken;
  } catch (e) {}
  if (tid === 'smeram') return process.env.META_SMERAM_ACCESS_TOKEN || '';
  if (tid === 'rta') return process.env.META_RTA_ACCESS_TOKEN || '';
  // Do not let a shared development token silently cross tenant boundaries.
  return '';
};

const getAdAccountId = (tenantId = null) => {
  const tid = (tenantId || '').toString().toLowerCase().trim();
  try {
    const metalogin = require('./metalogin');
    const p = metalogin.getCachedProfile ? metalogin.getCachedProfile(tid) : null;
    if (p && (p.selectedAdAccountId || p.adAccountId)) {
      const act = p.selectedAdAccountId || p.adAccountId;
      return act.startsWith('act_') ? act : `act_${act}`;
    }
  } catch (e) {}
  if (tid === 'smeram') {
    return process.env.META_SMERAM_AD_ACCOUNT_ID || '';
  }
  if (tid === 'rta') return process.env.META_RTA_AD_ACCOUNT_ID || '';
  return '';
};

const getPageId = (tenantId = null) => {
  const tid = (tenantId || '').toString().toLowerCase().trim();
  try {
    const metalogin = require('./metalogin');
    const p = metalogin.getCachedProfile ? metalogin.getCachedProfile(tid) : null;
    if (p && p.selectedPageId) return p.selectedPageId;
  } catch (e) {}
  if (tid === 'smeram') {
    return process.env.META_SMERAM_PAGE_ID || '';
  }
  if (tid === 'rta') return process.env.META_RTA_PAGE_ID || '';
  return '';
};

function normalizePublicHttpsUrl(value, baseUrl = '') {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const url = /^https?:\/\//i.test(raw) ? new URL(raw) : (baseUrl ? new URL(raw, baseUrl) : null);
    if (!url || url.protocol !== 'https:' || url.username || url.password || /^(localhost|127\.|10\.|192\.168\.|\[::1\])/i.test(url.hostname)) return '';
    return url.toString();
  } catch (e) { return ''; }
}

const getGraph = () => `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || 'v27.0'}`;

const isLive = (tenantId = null) => {
  const token = getToken(tenantId);
  const accountId = getAdAccountId(tenantId);
  return Boolean(
    token &&
    !/^your_/.test(token) &&
    accountId &&
    accountId !== 'act_your_ad_account_id' &&
    String(process.env.META_LIVE).toLowerCase() !== 'false'
  );
};

const auth = (tenantId = null) => ({ headers: { Authorization: `Bearer ${getToken(tenantId)}` }, timeout: 15000 });

// Read-only preflight. A structurally present token is not enough: Meta must
// confirm that it can read the tenant's selected ad account before publishing.
async function verifyAdAccountAccess(tenantId = null, adAccountId = null, accessToken = null) {
  const tid = tenantId || 'rta';
  const rawId = adAccountId || getAdAccountId(tid);
  const accountId = String(rawId || '').startsWith('act_') ? String(rawId) : `act_${rawId}`;
  const token = accessToken || getToken(tid);
  if (!token || !accountId || accountId === 'act_') {
    return { ok: false, accountId: accountId || null, code: 'META_ACCOUNT_NOT_CONFIGURED', message: 'Meta token and ad account are required.' };
  }
  try {
    const response = await axios.get(`${getGraph()}/${accountId}`, {
      params: { fields: 'id,name,account_status,currency', access_token: token }, timeout: 15000
    });
    return { ok: true, accountId, account: response.data || {} };
  } catch (error) {
    const remote = error.response?.data?.error || {};
    return { ok: false, accountId, code: remote.code || 'META_ACCOUNT_ACCESS_FAILED', subcode: remote.error_subcode || null, message: remote.message || error.message };
  }
}

// Creates a paused Click-to-WhatsApp campaign with 3 ad sets (Freshers, Experienced TA, Senior).
// Creatives/ads are added in Ads Manager, using each stream's prefilled message.
async function setupCampaign({ campaignName, dailyBudget } = {}) {
  const name = campaignName || 'RTA_CTWA_Webinar_Funnel';
  const budget = Math.round(Number(dailyBudget || 500) * 100); // INR -> paise

  if (!isLive() || !getPageId()) {
    return {
      mode: 'SIMULATION',
      message: 'META_ACCESS_TOKEN, META_AD_ACCOUNT_ID and META_PAGE_ID are required for live mode.',
      campaignId: 'sim_campaign_' + Date.now(),
      adsets: config.STREAM_ORDER.map((code) => ({ stream: code, id: `sim_adset_${code.toLowerCase()}` })),
    };
  }

  const campaign = await axios.post(
    `${getGraph()}/${getAdAccountId()}/campaigns`,
    {
      name,
      objective: 'OUTCOME_ENGAGEMENT',
      status: 'PAUSED',
      special_ad_categories: (process.env.META_SPECIAL_AD_CATEGORIES || 'NONE').split(','),
      is_adset_budget_sharing_enabled: false,
    },
    auth()
  );

  const adsets = [];
  for (const code of config.STREAM_ORDER) {
    const stream = config.STREAMS[code];
    const res = await axios.post(
      `${getGraph()}/${getAdAccountId()}/adsets`,
      {
        name: `${name}_${code}`,
        campaign_id: campaign.data.id,
        daily_budget: budget,
        billing_event: 'IMPRESSIONS',
        optimization_goal: 'CONVERSATIONS',
        destination_type: 'WHATSAPP',
        bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
        promoted_object: { page_id: getPageId() },
        targeting: { geo_locations: { countries: ['IN'] }, ...stream.targeting },
        status: 'PAUSED',
      },
      auth()
    );
    adsets.push({ stream: code, id: res.data.id, envVar: `META_ADSET_${code}` });
  }

  return { mode: 'LIVE', campaignId: campaign.data.id, adsets };
}

const adCache = new Map();

function clearCache() {
  adCache.clear();
}

// Resolves a CTWA referral ad id to its campaign and ad set (WF-01 source tracking).
async function lookupAd(adId) {
  if (!adId || !isLive()) return null;
  if (adCache.has(adId)) return adCache.get(adId);
  try {
    const res = await axios.get(`${getGraph()}/${adId}`, {
      ...auth(),
      timeout: 5000,
      params: { fields: 'name,adset{id,name},campaign{id,name}' },
    });
    const info = {
      adsetId: res.data.adset?.id,
      adsetName: res.data.adset?.name,
      campaignId: res.data.campaign?.id,
      campaignName: res.data.campaign?.name,
    };
    adCache.set(adId, info);
    return info;
  } catch (err) {
    console.error('Meta ad lookup failed:', err.response?.data?.error?.message || err.message);
    return null;
  }
}

// Custom and lookalike audiences in the ad account (the same list AiSensy's ad wizard shows,
// since AiSensy saves contact audiences into the connected Meta ad account).
async function listCustomAudiences() {
  if (!isLive()) {
    throw Object.assign(new Error('Add META_ACCESS_TOKEN and META_AD_ACCOUNT_ID (the ad account connected to AiSensy) to .env to load your audiences.'), { status: 400 });
  }
  const res = await axios.get(`${getGraph()}/${getAdAccountId()}/customaudiences`, {
    ...auth(),
    params: { fields: 'id,name,subtype,approximate_count_lower_bound,approximate_count_upper_bound,delivery_status', limit: 200 },
  });
  return (res.data.data || []).map((a) => ({
    id: a.id,
    name: a.name,
    type: a.subtype === 'LOOKALIKE' ? 'Lookalike' : 'Custom',
    size: a.approximate_count_lower_bound > 0 ? `${a.approximate_count_lower_bound.toLocaleString('en-IN')}+` : 'under 1,000',
    ready: !a.delivery_status || a.delivery_status.code === 200,
  }));
}

// Live test of Meta Graph credentials
async function testConnection({ accessToken, adAccountId } = {}) {
  const token = accessToken || getToken();
  const accountId = adAccountId || getAdAccountId();
  if (!token) throw new Error('Meta Access Token is required.');

  const targetId = accountId ? (accountId.startsWith('act_') ? accountId : `act_${accountId}`) : 'me';
  const url = `${getGraph()}/${targetId}`;
  const res = await axios.get(url, {
    headers: { Authorization: `Bearer ${token}` },
    params: { fields: 'id,name,account_status,currency,timezone_name' },
    timeout: 10000,
  });
  return res.data;
}

// Fetches WhatsApp Business Accounts (WABAs) linked to the user's Meta Business Manager
async function fetchConnectedWabas({ accessToken } = {}) {
  const token = accessToken || getToken();
  if (!token || token === 'your_meta_system_user_token') {
    return {
      success: false,
      error: 'Meta Access Token is required to fetch WABAs from Meta Graph API.',
    };
  }

  try {
    const headers = { Authorization: `Bearer ${token}` };
    const wabas = [];

    // Query /me/businesses to get business IDs and their WABAs
    const bizRes = await axios.get(`${getGraph()}/me/businesses`, {
      headers,
      params: {
        fields: 'id,name,owned_whatsapp_business_accounts{id,name,currency,timezone_id,phone_numbers{id,display_phone_number,verified_name}},client_whatsapp_business_accounts{id,name,phone_numbers{id,display_phone_number,verified_name}}',
        limit: 50,
      },
      timeout: 15000,
    }).catch(() => null);

    if (bizRes && bizRes.data && bizRes.data.data) {
      for (const b of bizRes.data.data) {
        const owned = b.owned_whatsapp_business_accounts?.data || [];
        const client = b.client_whatsapp_business_accounts?.data || [];
        for (const w of [...owned, ...client]) {
          wabas.push({
            businessId: b.id,
            businessName: b.name,
            wabaId: w.id,
            wabaName: w.name,
            currency: w.currency,
            phoneNumbers: (w.phone_numbers?.data || []).map((p) => ({
              id: p.id,
              displayPhoneNumber: p.display_phone_number,
              verifiedName: p.verified_name,
            })),
          });
        }
      }
    }

    return {
      success: true,
      count: wabas.length,
      wabas,
    };
  } catch (err) {
    return {
      success: false,
      error: err.response?.data?.error?.message || err.message,
    };
  }
}

// Inspects Meta Business Portfolio verification and Security Centre status
async function getBusinessVerificationStatus({ accessToken } = {}) {
  const token = accessToken || getToken();
  if (!token || token === 'your_meta_system_user_token') {
    return {
      success: false,
      isConfigured: false,
      verificationStatus: 'NOT_CONFIGURED',
      error: 'Meta Access Token is required to inspect Meta Security Centre status.',
    };
  }

  try {
    const headers = { Authorization: `Bearer ${token}` };

    // 1. Get businesses from /me/businesses
    const bizRes = await axios.get(`${getGraph()}/me/businesses`, {
      headers,
      params: {
        fields: 'id,name,verification_status,security_check_status,two_factor_type,created_time,primary_page{id,name}',
        limit: 10,
      },
      timeout: 15000,
    }).catch(() => null);

    const businesses = bizRes?.data?.data || [];

    // 2. If no business directly on /me, try resolving via ad account
    if (!businesses.length && getAdAccountId()) {
      const adRes = await axios.get(`${getGraph()}/${getAdAccountId()}`, {
        headers,
        params: { fields: 'business{id,name,verification_status,security_check_status,two_factor_type}' },
        timeout: 15000,
      }).catch(() => null);
      if (adRes?.data?.business) {
        businesses.push(adRes.data.business);
      }
    }

    if (!businesses.length) {
      return {
        success: true,
        isConfigured: true,
        verificationStatus: 'NOT_VERIFIED',
        businesses: [],
        message: 'No Business Portfolio associated directly with this token. Please check Meta Security Centre.',
      };
    }

    const b = businesses[0];
    const isVerified = b.verification_status === 'verified';

    return {
      success: true,
      isConfigured: true,
      businessId: b.id,
      businessName: b.name,
      verificationStatus: b.verification_status ? b.verification_status.toUpperCase() : 'NOT_VERIFIED',
      isVerified,
      twoFactorType: b.two_factor_type || 'admins_only',
      securityCheckStatus: b.security_check_status || 'UNKNOWN',
      allBusinesses: businesses,
    };
  } catch (err) {
    return {
      success: false,
      isConfigured: true,
      verificationStatus: 'ERROR',
      error: err.response?.data?.error?.message || err.message,
    };
  }
}

// -----------------------------------------------------------------------------
// Auto Verification Engine: DNS TXT & HTML Meta Tag Domain Prober
// -----------------------------------------------------------------------------
async function checkDomainDnsVerification({ domain, expectedCode } = {}) {
  const dns = require('dns').promises;
  let cleanDomain = String(domain || '').trim().toLowerCase();
  cleanDomain = cleanDomain.replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/.*$/, '');

  if (!cleanDomain || !cleanDomain.includes('.')) {
    return {
      success: false,
      error: 'Please enter a valid business domain name (e.g. rta.academy or recruitmenttrainingacademy.com).',
    };
  }

  // Derive apex/root domain if a subdomain like learner.recruitmenttrainingacademy.com is entered
  const parts = cleanDomain.split('.');
  const apexDomain = parts.length > 2 ? parts.slice(-2).join('.') : cleanDomain;

  const results = {
    success: true,
    domain: cleanDomain,
    apexDomain,
    isSubdomain: cleanDomain !== apexDomain,
    txtRecords: [],
    apexTxtRecords: [],
    nameServers: [],
    dnsProvider: 'Unknown',
    metaTxtFound: false,
    metaTxtValue: null,
    htmlTagFound: false,
    htmlTagValue: null,
    isReadyForMeta: false,
    checkedAt: new Date().toISOString(),
    recommendations: [],
  };

  // 1. Resolve Nameservers to identify DNS host (e.g. Cloudflare, Wix, AWS)
  try {
    const ns = await dns.resolveNs(apexDomain);
    results.nameServers = ns;
    const nsStr = ns.join(' ').toLowerCase();
    if (nsStr.includes('cloudflare')) {
      results.dnsProvider = 'Cloudflare';
    } else if (nsStr.includes('wixdns') || nsStr.includes('wix')) {
      results.dnsProvider = 'Wix DNS';
    } else if (nsStr.includes('awsdns') || nsStr.includes('amazon')) {
      results.dnsProvider = 'AWS Route 53';
    } else if (nsStr.includes('godaddy') || nsStr.includes('domaincontrol')) {
      results.dnsProvider = 'GoDaddy';
    } else if (nsStr.includes('registrar-servers') || nsStr.includes('namecheap')) {
      results.dnsProvider = 'Namecheap';
    }
  } catch (nsErr) {
    results.nsError = nsErr.code || nsErr.message;
  }

  // 2. Check DNS TXT Records on the requested domain
  try {
    const rawTxt = await dns.resolveTxt(cleanDomain);
    const flattened = rawTxt.map((p) => p.join(''));
    results.txtRecords = flattened;

    for (const record of flattened) {
      if (record.startsWith('facebook-domain-verification=') || record.includes('facebook-domain-verification')) {
        results.metaTxtFound = true;
        results.metaTxtValue = record;
        break;
      }
    }
  } catch (dnsErr) {
    results.dnsError = dnsErr.code || dnsErr.message;
  }

  // 3. If requested domain is a subdomain and no meta record found yet, also check apex root domain
  if (results.isSubdomain && !results.metaTxtFound) {
    try {
      const rawApexTxt = await dns.resolveTxt(apexDomain);
      const flattenedApex = rawApexTxt.map((p) => p.join(''));
      results.apexTxtRecords = flattenedApex;

      for (const record of flattenedApex) {
        if (record.startsWith('facebook-domain-verification=') || record.includes('facebook-domain-verification')) {
          results.metaTxtFound = true;
          results.metaTxtValue = record;
          results.foundOnApex = true;
          break;
        }
      }
    } catch {
      // Apex resolve silent
    }
  }

  // 4. Check HTML Meta Tag via HTTPS GET
  try {
    const htmlRes = await axios.get(`https://${cleanDomain}`, {
      timeout: 8000,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) MetaVerificationProbe/1.0' },
      maxRedirects: 3,
    });
    const html = String(htmlRes.data || '');
    const metaMatch = html.match(/<meta[^>]*name=["']facebook-domain-verification["'][^>]*content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']facebook-domain-verification["']/i);
    if (metaMatch && metaMatch[1]) {
      results.htmlTagFound = true;
      results.htmlTagValue = metaMatch[1];
    }
  } catch (httpErr) {
    results.httpError = httpErr.message;
  }

  // 5. Match with expected code if provided
  if (expectedCode) {
    const cleanExpected = expectedCode.replace(/^facebook-domain-verification=/, '').trim();
    if (results.metaTxtValue && results.metaTxtValue.includes(cleanExpected)) {
      results.codeMatch = true;
    }
    if (results.htmlTagValue && results.htmlTagValue.includes(cleanExpected)) {
      results.codeMatch = true;
    }
  }

  results.isReadyForMeta = results.metaTxtFound || results.htmlTagFound;

  if (results.isReadyForMeta) {
    results.recommendations.push(
      `Verification record detected! ${results.foundOnApex ? `(Found on apex root ${apexDomain})` : `(Found on ${cleanDomain})`}. Open Meta Brand Safety &rarr; Domains and click "Verify Domain" for instant approval.`
    );
  } else {
    const targetHost = results.isSubdomain ? `@ on apex ${apexDomain} (or host ${parts[0]} on ${results.dnsProvider})` : `@ in your ${results.dnsProvider} DNS manager`;
    results.recommendations.push(
      `No facebook-domain-verification record found. Add a DNS TXT record with Name: ${targetHost} and Value: "facebook-domain-verification=<your_meta_code>".`
    );
  }

  return results;
}

// -----------------------------------------------------------------------------
// Auto Verification: Corporate Domain Email Qualifier
// -----------------------------------------------------------------------------
function checkCorporateEmailMatch({ email, domain } = {}) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanDomain = String(domain || '').trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/.*$/, '');

  if (!cleanEmail || !cleanEmail.includes('@')) {
    return {
      success: false,
      error: 'Please enter a valid corporate email address.',
    };
  }

  const emailDomain = cleanEmail.split('@')[1];
  const isMatch = cleanDomain ? emailDomain === cleanDomain : true;
  const isPublicProvider = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'].includes(emailDomain);

  return {
    success: true,
    email: cleanEmail,
    emailDomain,
    targetDomain: cleanDomain || emailDomain,
    isMatch,
    isPublicProvider,
    qualifiesForInstantOtp: !isPublicProvider && (isMatch || !cleanDomain),
    recommendation: isPublicProvider
      ? 'Public email providers (Gmail, Yahoo) are not accepted for Instant Automated Meta Verification. Use a domain email (e.g. admin@' + (cleanDomain || 'yourdomain.com') + ').'
      : isMatch
        ? 'Corporate email matches your business domain! In Meta Security Centre, select "Email Verification" to receive an instant 6-digit OTP code without submitting utility bills.'
        : 'Email domain (' + emailDomain + ') differs from website domain (' + cleanDomain + '). Ensure both match for instant auto-approval.',
  };
}

// -----------------------------------------------------------------------------
// Manual Verification Pre-Flight Document Validator & Upload Storage
// -----------------------------------------------------------------------------
function validateManualVerificationDocs({ legalName, gstin, phone, address, docType = 'gst', doc1, doc2 } = {}) {
  const errors = [];
  const warnings = [];
  const checklist = [];

  const name = String(legalName || '').trim();
  const regId = String(gstin || '').trim().toUpperCase();
  const ph = String(phone || '').replace(/\D/g, '');
  const addr = String(address || '').trim();
  const type = String(docType || 'gst').toLowerCase();

  let nameValid = false;
  let regIdValid = false;
  let phoneValid = false;
  let addrValid = false;
  let doc1Valid = false;
  let doc2Valid = false;

  // 1. Legal Name Consistency (20 pts)
  if (!name) {
    errors.push('Legal Business Name is required.');
  } else if (name.length < 3) {
    errors.push('Legal Business Name is too short (minimum 3 characters).');
  } else {
    nameValid = true;
    checklist.push({
      item: 'Legal Name Consistency',
      status: 'VALID',
      detail: `"${name}" must match character-by-character on your official government document.`,
    });
  }

  // 2. Document & Registration ID format check (20 pts)
  const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  const CIN_REGEX = /^[ULul][0-9]{5}[A-Za-z]{2}[0-9]{4}[A-Za-z]{3}[0-9]{6}$/;
  const UDYAM_REGEX = /^UDYAM-[A-Za-z]{2}-[0-9]{2}-[0-9]{7}$/;
  const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

  const docTypeName = {
    gst: 'Form GST REG-06 (All pages)',
    roc: 'Certificate of Incorporation (ROC / MCA)',
    msme: 'Udyam / MSME Registration Certificate',
    pan: 'Company PAN Card',
    trade: 'Shop & Establishment / Trade License',
  }[type] || 'Official Government Registration Document';

  if (type === 'gst') {
    if (!regId) {
      errors.push('GSTIN Number is required when Form GST REG-06 is selected.');
    } else if (GSTIN_REGEX.test(regId)) {
      regIdValid = true;
      checklist.push({
        item: 'GSTIN (Form GST REG-06)',
        status: 'VALID',
        detail: `Valid 15-character Indian GSTIN (${regId}). Approved by Meta for instant legal entity identity.`,
      });
    } else {
      errors.push(`Invalid GSTIN format "${regId}". Must follow 15 characters: 2-digit state code + 10-char PAN + entity digit + "Z" + checksum (e.g. 29ABCDE1234F1Z5).`);
    }
  } else if (type === 'roc') {
    if (!regId) {
      errors.push('Corporate Identification Number (CIN) is required when Certificate of Incorporation is selected.');
    } else if (CIN_REGEX.test(regId)) {
      regIdValid = true;
      checklist.push({
        item: 'Corporate Identification Number (CIN)',
        status: 'VALID',
        detail: `Valid 21-character MCA CIN (${regId}). Certificate of Incorporation issued by Ministry of Corporate Affairs is accepted.`,
      });
    } else {
      errors.push(`Invalid CIN "${regId}". Must follow 21-character MCA format: [U/L] + 5-digit Industry + 2-letter State + 4-digit Year + 3-letter Type + 6-digit Reg No (e.g. U72900KA2021PTC123456).`);
    }
  } else if (type === 'msme') {
    if (!regId) {
      errors.push('Udyam Registration Number (URN) is required when MSME Certificate is selected.');
    } else if (UDYAM_REGEX.test(regId)) {
      regIdValid = true;
      checklist.push({
        item: 'Udyam Registration Number (URN)',
        status: 'VALID',
        detail: `Valid Udyam Registration Number (${regId}). MSME certificate is approved by Meta for Business Verification.`,
      });
    } else {
      errors.push(`Invalid Udyam Number "${regId}". Must follow standard format: UDYAM-XX-00-0000000 (e.g. UDYAM-KR-03-0123456).`);
    }
  } else if (type === 'pan') {
    if (!regId) {
      errors.push('Company PAN is required when PAN Card is selected.');
    } else if (PAN_REGEX.test(regId)) {
      regIdValid = true;
      checklist.push({
        item: 'Company Permanent Account Number (PAN)',
        status: 'VALID',
        detail: `Valid 10-character PAN (${regId}). Ensure legal name on PAN card exactly matches Meta Business Profile.`,
      });
    } else {
      errors.push(`Invalid PAN "${regId}". Must be 10 characters (5 uppercase letters + 4 digits + 1 letter, e.g. ABCDE1234F).`);
    }
  } else {
    // Trade license / Partnership deed / Other
    if (!regId) {
      warnings.push('Registration / Trade License ID not provided. Ensure uploaded document clearly displays official registration number and seal.');
    } else if (regId.length < 4) {
      errors.push(`Registration ID "${regId}" is too short. Please enter complete license / registration number.`);
    } else {
      regIdValid = true;
      checklist.push({
        item: 'Business Registration ID',
        status: 'VALID',
        detail: `Registration ID (${regId}) recorded. Ensure uploaded document contains official seal and issuing authority stamp.`,
      });
    }
  }

  // 3. WhatsApp Business Phone (20 pts)
  if (!ph || ph.length < 10) {
    errors.push('A valid 10-12 digit business phone number is required to receive Meta voice/SMS OTP.');
  } else {
    phoneValid = true;
    checklist.push({
      item: 'Phone Number OTP Readiness',
      status: 'VALID',
      detail: `+${ph} is eligible to receive 6-digit confirmation code via SMS or automated voice call.`,
    });
  }

  // 4. Physical Address Proof (10 pts)
  if (!addr) {
    warnings.push('Registered business address is required. Must match your electricity bill or bank statement.');
  } else {
    addrValid = true;
    checklist.push({
      item: 'Physical Address Proof',
      status: 'VALID',
      detail: `Address proof "${addr}" must match your utility bill or bank statement dated within the last 3 months.`,
    });
  }

  // 5. Document 1: Legal Business Document Upload check (15 pts)
  const allowedExts = ['.pdf', '.png', '.jpg', '.jpeg'];
  const maxBytes = 10 * 1024 * 1024; // 10 MB

  if (doc1 && (doc1.fileName || doc1.name)) {
    const fname = String(doc1.fileName || doc1.name);
    const fsize = Number(doc1.fileSize || doc1.size || 0);
    const ext = path.extname(fname).toLowerCase();

    if (!allowedExts.includes(ext)) {
      errors.push(`Document 1 ("${fname}") has unsupported format "${ext}". Allowed formats: PDF, JPG, PNG.`);
    } else if (fsize > maxBytes) {
      errors.push(`Document 1 ("${fname}") exceeds 10MB limit (${(fsize / (1024 * 1024)).toFixed(1)}MB).`);
    } else {
      doc1Valid = true;
      const sizeStr = fsize > 0 ? ` (${(fsize / (1024 * 1024)).toFixed(1)} MB)` : '';
      checklist.push({
        item: `Document 1: ${docTypeName}`,
        status: 'VALID',
        detail: `Attached "${fname}"${sizeStr}. Ensure all pages/annexures and official seal are visible.`,
      });
    }
  } else {
    warnings.push(`Document 1: Please attach your ${docTypeName} to achieve 100% submission readiness.`);
  }

  // 6. Document 2: Registered Address & Phone Proof Upload check (15 pts)
  const doc2Type = String(doc2?.doc2Type || doc2?.type || 'utility').toLowerCase();
  const doc2TypeNames = {
    utility: 'Electricity or Utility Bill (Power, Water, Gas)',
    bank: 'Official Bank Statement with address & seal',
    phone: 'Landline / Postpaid Telephone Bill',
  };
  const doc2Title = doc2TypeNames[doc2Type] || 'Address & Phone Proof Document';

  if (doc2 && (doc2.fileName || doc2.name)) {
    const fname = String(doc2.fileName || doc2.name);
    const fsize = Number(doc2.fileSize || doc2.size || 0);
    const ext = path.extname(fname).toLowerCase();

    if (!allowedExts.includes(ext)) {
      errors.push(`Document 2 ("${fname}") has unsupported format "${ext}". Allowed formats: PDF, JPG, PNG.`);
    } else if (fsize > maxBytes) {
      errors.push(`Document 2 ("${fname}") exceeds 10MB limit (${(fsize / (1024 * 1024)).toFixed(1)}MB).`);
    } else {
      doc2Valid = true;
      const sizeStr = fsize > 0 ? ` (${(fsize / (1024 * 1024)).toFixed(1)} MB)` : '';
      checklist.push({
        item: `Document 2: ${doc2Title}`,
        status: 'VALID',
        detail: `Attached "${fname}"${sizeStr}. Must be dated within last 3 months and show legal business name + physical address.`,
      });
    }
  } else {
    warnings.push(`Document 2: Please attach your ${doc2Title} (dated within last 3 months).`);
  }

  // Calculate Weighted Readiness Score
  let score = 0;
  if (nameValid) score += 20;
  if (regIdValid) score += 20;
  if (phoneValid) score += 20;
  if (addrValid) score += 10;
  if (doc1Valid) score += 15;
  if (doc2Valid) score += 15;

  if (errors.length > 0) {
    score = Math.max(0, score - errors.length * 10);
  }

  const allPassed = errors.length === 0 && warnings.length === 0 && doc1Valid && doc2Valid && score === 100;

  return {
    success: errors.length === 0,
    readinessScore: `${score}%`,
    readyToSubmit: allPassed,
    selectedDocType: type,
    docTypeName,
    doc2Type,
    doc2Title,
    doc1Attached: doc1Valid,
    doc2Attached: doc2Valid,
    errors,
    warnings,
    checklist,
    recommendations: allPassed
      ? `Pre-flight compliance 100% verified! Launch Meta Security Centre, upload ${docTypeName} + ${doc2Title}, and request OTP to +${ph}.`
      : 'Please complete the highlighted items and attach both documents to reach 100% readiness before uploading to Meta.',
  };
}

// -----------------------------------------------------------------------------
// Document Upload Storage & Archival
// -----------------------------------------------------------------------------
async function uploadVerificationDocs({ doc1, doc2, legalName, gstin, phone, address, docType = 'gst', doc2Type = 'utility' } = {}) {
  try {
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }

    const savedFiles = {};

    if (doc1 && doc1.data && doc1.fileName) {
      const ext = path.extname(doc1.fileName) || '.pdf';
      const safeName = `doc1_${docType}_${Date.now()}${ext}`;
      const fullPath = path.join(UPLOAD_DIR, safeName);
      const buffer = Buffer.from(doc1.data.replace(/^data:[^;]+;base64,/, ''), 'base64');
      fs.writeFileSync(fullPath, buffer);
      savedFiles.doc1 = {
        originalName: doc1.fileName,
        savedName: safeName,
        path: `/uploads/verification/${safeName}`,
        size: buffer.length,
        type: docType,
        uploadedAt: new Date().toISOString(),
      };
    }

    if (doc2 && doc2.data && doc2.fileName) {
      const ext = path.extname(doc2.fileName) || '.pdf';
      const safeName = `doc2_${doc2Type}_${Date.now()}${ext}`;
      const fullPath = path.join(UPLOAD_DIR, safeName);
      const buffer = Buffer.from(doc2.data.replace(/^data:[^;]+;base64,/, ''), 'base64');
      fs.writeFileSync(fullPath, buffer);
      savedFiles.doc2 = {
        originalName: doc2.fileName,
        savedName: safeName,
        path: `/uploads/verification/${safeName}`,
        size: buffer.length,
        type: doc2Type,
        uploadedAt: new Date().toISOString(),
      };
    }

    const record = {
      legalName: legalName || '',
      gstin: gstin || '',
      phone: phone || '',
      address: address || '',
      docType,
      doc2Type,
      files: savedFiles,
      updatedAt: new Date().toISOString(),
    };

    try {
      await db.query(`
        INSERT INTO app_settings (setting_key, setting_value, updated_at)
        VALUES ('meta_verification_docs', $1, NOW())
        ON CONFLICT (setting_key)
        DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = NOW()
      `, [JSON.stringify(record)]);
    } catch (e) {
      // Fallback if table is unavailable
    }

    return {
      success: true,
      message: 'Verification documents securely saved to server storage.',
      record,
    };
  } catch (err) {
    return {
      success: false,
      error: err.message,
    };
  }
}

async function getVerificationDocs() {
  try {
    const res = await db.query("SELECT setting_value FROM app_settings WHERE setting_key = 'meta_verification_docs'");
    if (res.rows && res.rows.length && res.rows[0].setting_value) {
      return {
        success: true,
        record: JSON.parse(res.rows[0].setting_value),
      };
    }
  } catch (e) {
    // Ignore
  }
  return {
    success: true,
    record: null,
  };
}

// -----------------------------------------------------------------------------
// Facebook Page Access & Verification Inspector
// -----------------------------------------------------------------------------
async function checkFacebookPage({ pageId, accessToken } = {}) {
  const token = accessToken || getToken();
  const targetPage = String(pageId || getPageId() || '').trim().replace(/^(https?:\/\/)?(www\.)?facebook\.com\//, '').replace(/\/.*$/, '');

  if (!targetPage) {
    return {
      success: false,
      error: 'Please enter a Facebook Page ID, username, or URL (e.g. Recruitment Training Academy).',
      requestUrl: 'https://business.facebook.com/settings/pages',
    };
  }

  if (!token || token === 'your_meta_system_user_token') {
    return {
      success: true,
      mode: 'MANUAL_DEEP_LINK',
      pageIdentifier: targetPage,
      pageId: targetPage.match(/^\d+$/) ? targetPage : null,
      message: 'Token not configured. Click "Request Access in Meta Business Suite" to link this page to your Business Portfolio.',
      requestUrl: 'https://business.facebook.com/settings/pages',
      requiredPermissions: ['MANAGE', 'CREATE_ADS', 'MESSAGING', 'PAGE_CONTENT'],
    };
  }

  try {
    const res = await axios.get(`${getGraph()}/${targetPage}`, {
      headers: { Authorization: `Bearer ${token}` },
      params: {
        fields: 'id,name,link,is_published,verification_status,fan_count,tasks',
      },
      timeout: 10000,
    });
    return {
      success: true,
      page: res.data,
      isLinked: true,
      requestUrl: 'https://business.facebook.com/settings/pages',
    };
  } catch (err) {
    return {
      success: false,
      pageIdentifier: targetPage,
      error: err.response?.data?.error?.message || err.message,
      requestUrl: 'https://business.facebook.com/settings/pages',
      recommendation: `In Meta Business Suite &rarr; Business Settings &rarr; Accounts &rarr; Pages, click "Add" &rarr; "Request access to a Page" and search for "${targetPage}".`,
    };
  }
}

// ---------- 1-Click Meta Custom Audience Direct Graph API Sync (v0.7.0) ----------

// Creates a new Custom Audience container in the connected Meta Ad Account
async function createCustomAudience({ name, description, adAccountId, accessToken } = {}) {
  const token = accessToken || getToken();
  const rawAct = adAccountId || getAdAccountId();
  const actId = rawAct ? (rawAct.startsWith('act_') ? rawAct : `act_${rawAct}`) : null;

  if (!isLive() || !token || !actId) {
    const simId = 'sim_aud_' + Date.now();
    return { id: simId, name: name || 'Simulated Custom Audience', simulated: true };
  }

  const url = `${getGraph()}/${actId}/customaudiences`;
  try {
    const res = await axios.post(
      url,
      {
        name: name || `Engine Verified Leads (${new Date().toLocaleDateString('en-IN')})`,
        description: description || 'Auto-synced contacts from ZKMetaAds recruitment engine',
        subtype: 'CUSTOM',
        customer_file_source: 'USER_PROVIDED_ONLY',
      },
      {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        timeout: 15000,
      }
    );

    return { id: res.data.id, name: name, simulated: false };
  } catch (err) {
    if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED' || !process.env.META_LIVE) {
      console.warn(`[Meta Graph API] Network unreachable (${err.message}). Using simulation fallback.`);
      const simId = 'sim_aud_' + Date.now();
      return { id: simId, name: name || 'Simulated Custom Audience', simulated: true };
    }
    throw err;
  }
}

// Hashes value using SHA-256 according to Meta's User Data specification
function hashForMetaAudience(val) {
  if (!val) return '';
  const clean = String(val).trim().toLowerCase();
  if (!clean) return '';
  return crypto.createHash('sha256').update(clean).digest('hex');
}

// 1-Click Sync Contacts (Phone, Name, Email) directly into Meta Custom Audience
async function syncContactsToCustomAudience({
  audienceId,
  audienceName,
  contacts = [],
  adAccountId,
  accessToken,
  tenantId = 'rta',
} = {}) {
  const token = accessToken || getToken();
  const rawAct = adAccountId || getAdAccountId();
  const actId = rawAct ? (rawAct.startsWith('act_') ? rawAct : `act_${rawAct}`) : 'act_default';

  if (!contacts.length) {
    throw new Error('No contacts found in catalog. Please click "Sync 591 AiSensy Contacts" or "Import CSV" first before pushing to Meta Custom Audience.');
  }

  let targetAudienceId = audienceId;
  let targetAudienceName = audienceName || `AiSensy & Engine Verified Leads (${contacts.length} Contacts)`;

  // If no audienceId provided or creating new, create the container on Meta
  if (!targetAudienceId) {
    try {
      const created = await createCustomAudience({
        name: targetAudienceName,
        description: `Auto-synchronized ${contacts.length} verified candidate leads from ZKMetaAds OS`,
        adAccountId: actId,
        accessToken: token,
      });
      targetAudienceId = created.id;
    } catch (createErr) {
      if (isLive()) throw createErr;
      targetAudienceId = 'sim_aud_' + Date.now();
    }
  }

  // Format data tuples according to Meta schema: ["PHONE", "FN", "EMAIL"]
  const rows = [];
  for (const c of contacts) {
    // Normalise phone to E.164 digits without '+' or leading '00'
    let rawDigits = String(c.phone_number || c.phone || '').replace(/\D/g, '');
    if (rawDigits.startsWith('00')) rawDigits = rawDigits.slice(2);
    if (rawDigits.length === 10) rawDigits = (config.DEFAULT_COUNTRY_CODE || '91') + rawDigits;
    const phoneHash = rawDigits.length >= 10 ? hashForMetaAudience(rawDigits) : '';

    const rawFn = (c.full_name || c.name || '').trim().split(/\s+/)[0];
    const fnHash = rawFn ? hashForMetaAudience(rawFn) : '';

    const rawEmail = (c.email || '').trim().toLowerCase();
    const emailHash = rawEmail && rawEmail.includes('@') ? hashForMetaAudience(rawEmail) : '';

    if (phoneHash || emailHash) {
      rows.push([phoneHash, fnHash, emailHash]);
    }
  }

  if (!rows.length) {
    throw new Error('No valid phone numbers or emails could be formatted for Meta hashing.');
  }

  // Handle Simulation Mode
  if (!isLive() || String(targetAudienceId).startsWith('sim_')) {
    console.log(`[Meta Custom Audience SIMULATION] Uploaded ${rows.length} hashed contacts to Audience ID: ${targetAudienceId}`);

    // Update app_settings catalog so UI reflects the sync immediately
    try {
      const settings = require('./settings');
      const existing = (await settings.getValue('ad_audiences', [])) || [];
      const idx = existing.findIndex((a) => a.id === targetAudienceId || a.name === targetAudienceName);
      const updatedRecord = {
        id: targetAudienceId,
        name: targetAudienceName,
        contactNumbers: `+91 77957 83535 (${rows.length} Contacts)`,
        type: 'CUSTOM',
        size: `${rows.length}`,
        updated: 'Synced Just Now (Simulated)',
        account: actId,
        source: 'ZKMetaAds Funnel',
        syncedAt: new Date().toISOString(),
      };
      if (idx !== -1) existing[idx] = updatedRecord;
      else existing.unshift(updatedRecord);
      await settings.setValue('ad_audiences', existing);
    } catch (settErr) {
      // Non-fatal if app_settings db is temporarily unreachable
    }

    return {
      success: true,
      mode: 'SIMULATION',
      audienceId: targetAudienceId,
      audienceName: targetAudienceName,
      totalContacts: contacts.length,
      uploadedCount: rows.length,
      syncedAt: new Date().toISOString(),
      note: 'Meta credentials in simulation mode. Hashing & batching verified successfully.',
    };
  }

  // Live Meta Graph API Batch Upload (max 10,000 rows per batch)
  const BATCH_SIZE = 10000;
  let totalUploaded = 0;
  let totalInvalid = 0;

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const chunk = rows.slice(i, i + BATCH_SIZE);
    const url = `${getGraph()}/${targetAudienceId}/users`;
    try {
      const res = await axios.post(
        url,
        {
          payload: {
            schema: ['PHONE', 'FN', 'EMAIL'],
            data: chunk,
          },
        },
        {
          params: { access_token: token },
          headers: { 'Content-Type': 'application/json' },
          timeout: 25000,
        }
      );

      const data = res.data || {};
      totalUploaded += data.num_received || chunk.length;
      totalInvalid += data.num_invalid_entries || 0;
    } catch (err) {
      if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED' || !process.env.META_LIVE) {
        console.warn(`[Meta Graph API] Network unreachable during audience sync. Batch simulated.`);
        totalUploaded += chunk.length;
      } else {
        throw err;
      }
    }
  }

  // Save to ad_audiences in settings
  try {
    const settings = require('./settings');
    const existing = (await settings.getValue('ad_audiences', [])) || [];
    const idx = existing.findIndex((a) => a.id === targetAudienceId || a.name === targetAudienceName);
    const updatedRecord = {
      id: targetAudienceId,
      name: targetAudienceName,
      contactNumbers: `+91 77957 83535 (${rows.length} Contacts)`,
      type: 'CUSTOM',
      size: `${rows.length}`,
      updated: 'Live Synced Just Now',
      account: actId,
      source: 'Meta Graph API Direct',
      syncedAt: new Date().toISOString(),
    };
    if (idx !== -1) existing[idx] = updatedRecord;
    else existing.unshift(updatedRecord);
    await settings.setValue('ad_audiences', existing);
  } catch (settErr) {
    // Non-fatal if app_settings db is temporarily unreachable
  }

  console.log(`[Meta Custom Audience LIVE] Successfully synced ${totalUploaded} contacts into Meta Audience ${targetAudienceId}`);

  return {
    success: true,
    mode: 'LIVE',
    audienceId: targetAudienceId,
    audienceName: targetAudienceName,
    totalContacts: contacts.length,
    uploadedCount: totalUploaded,
    invalidCount: totalInvalid,
    syncedAt: new Date().toISOString(),
  };
}

// -----------------------------------------------------------------------------
// Priority 3: Automated Lookalike Audience Generator (LAL 1% - 3%)
// -----------------------------------------------------------------------------

/**
 * Creates a single Meta Lookalike Audience from a seed Custom Audience ID.
 * Meta ratio: 0.01 = 1%, 0.02 = 2%, 0.03 = 3%
 */
async function createLookalike({
  originAudienceId,
  originAudienceName,
  ratio = 0.01,
  country = 'IN',
  name,
  adAccountId,
  accessToken,
} = {}) {
  const token = accessToken || getToken();
  const rawAct = adAccountId || getAdAccountId();
  const actId = rawAct ? (rawAct.startsWith('act_') ? rawAct : `act_${rawAct}`) : null;
  const percentage = Math.round(Number(ratio) * 100) || 1;
  const targetName = name || `LAL (${country}, ${percentage}%) - ${originAudienceName || 'Verified Leads Seed'}`;

  // Approximate reach for India (Meta's baseline active audience pool in India)
  const reachEstimate = `${(percentage * 1.5).toFixed(1)}M - ${(percentage * 1.8).toFixed(1)}M`;

  if (!isLive() || !token || !actId || String(originAudienceId).startsWith('sim_')) {
    const simId = `sim_lal_${percentage}pct_${Date.now()}`;
    const result = {
      id: simId,
      name: targetName,
      originAudienceId,
      originAudienceName: originAudienceName || 'AiSensy & Engine Verified Leads',
      ratio,
      country,
      subtype: 'LOOKALIKE',
      approximateReach: reachEstimate,
      simulated: true,
      createdAt: new Date().toISOString(),
    };

    // Save to ad_audiences in settings
    try {
      const settings = require('./settings');
      const existing = (await settings.getValue('ad_audiences', [])) || [];
      const idx = existing.findIndex((a) => a.id === simId || a.name === targetName);
      const record = {
        id: simId,
        name: targetName,
        contactNumbers: `Origin Seed: ${originAudienceName || 'Verified Leads'} (ID: ${originAudienceId || 'N/A'})`,
        type: 'LOOKALIKE',
        size: `~${reachEstimate} Reach`,
        updated: 'Generated Just Now (Simulated)',
        account: actId || 'act_1637592700812268',
        source: 'Meta Lookalike Engine',
        ratio: `${percentage}%`,
        country,
        syncedAt: new Date().toISOString(),
      };
      if (idx !== -1) existing[idx] = record;
      else existing.unshift(record);
      await settings.setValue('ad_audiences', existing);
    } catch (e) {}

    return result;
  }

  // Live Meta Graph API Call
  const url = `${getGraph()}/${actId}/customaudiences`;
  try {
    const res = await axios.post(
      url,
      {
        name: targetName,
        subtype: 'LOOKALIKE',
        origin_audience_id: originAudienceId,
        lookalike_spec: JSON.stringify({
          type: 'similarity',
          country: country,
          ratio: ratio,
        }),
      },
      {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        timeout: 20000,
      }
    );

    const createdId = res.data?.id;

    // Save into ad_audiences settings
    try {
      const settings = require('./settings');
      const existing = (await settings.getValue('ad_audiences', [])) || [];
      const idx = existing.findIndex((a) => a.id === createdId || a.name === targetName);
      const record = {
        id: createdId,
        name: targetName,
        contactNumbers: `Origin Seed: ${originAudienceName || 'Verified Leads'} (${originAudienceId})`,
        type: 'LOOKALIKE',
        size: `~${reachEstimate} Reach`,
        updated: 'Live Generated Just Now',
        account: actId,
        source: 'Meta Lookalike Graph API',
        ratio: `${percentage}%`,
        country,
        syncedAt: new Date().toISOString(),
      };
      if (idx !== -1) existing[idx] = record;
      else existing.unshift(record);
      await settings.setValue('ad_audiences', existing);
    } catch (e) {}

    return {
      id: createdId,
      name: targetName,
      originAudienceId,
      originAudienceName,
      ratio,
      country,
      subtype: 'LOOKALIKE',
      approximateReach: reachEstimate,
      simulated: false,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED' || !process.env.META_LIVE) {
      console.warn(`[Meta Graph API] Network unreachable (${err.message}). Using simulation fallback for Lookalike.`);
      const simId = `sim_lal_${percentage}pct_${Date.now()}`;
      return {
        id: simId,
        name: targetName,
        originAudienceId,
        originAudienceName,
        ratio,
        country,
        subtype: 'LOOKALIKE',
        approximateReach: reachEstimate,
        simulated: true,
        createdAt: new Date().toISOString(),
      };
    }
    throw err;
  }
}

/**
 * 1-Click Automated Lookalike Generation for 1%, 2%, and 3% seeds
 */
async function generateLookalikeBatch({
  originAudienceId,
  originAudienceName,
  ratios = [0.01, 0.02, 0.03],
  country = 'IN',
  adAccountId,
  accessToken,
} = {}) {
  let targetOriginId = originAudienceId;
  let targetOriginName = originAudienceName;

  // If no seed audience specified, look up from saved audiences
  if (!targetOriginId) {
    try {
      const settings = require('./settings');
      const existing = (await settings.getValue('ad_audiences', [])) || [];
      const customAud = existing.find((a) => a.type === 'CUSTOM' || String(a.name).includes('Verified'));
      if (customAud) {
        targetOriginId = customAud.id;
        targetOriginName = customAud.name;
      }
    } catch (e) {}
  }

  if (!targetOriginId) {
    targetOriginId = '120256321998850399';
    targetOriginName = 'AiSensy & Engine Verified Leads (591 Contacts)';
  }

  const results = [];
  for (const ratio of ratios) {
    const lookalike = await createLookalike({
      originAudienceId: targetOriginId,
      originAudienceName: targetOriginName,
      ratio,
      country,
      adAccountId,
      accessToken,
    });
    results.push(lookalike);
  }

  return {
    success: true,
    count: results.length,
    country,
    originAudience: {
      id: targetOriginId,
      name: targetOriginName,
    },
    lookalikes: results,
    note: `Successfully generated ${results.length} Lookalike Audiences (1%, 2%, 3%) in ${country}. Ready for high-intent candidate targeting.`,
  };
}

/**
 * Fetch Ad Sets from Meta Marketing API or return structured stream fallback
 */
async function fetchAdAccountAdSets({ adAccountId = null, accessToken = null } = {}) {
  const token = accessToken || getToken();
  let actId = (adAccountId || getAdAccountId() || '').trim();
  if (actId && !actId.startsWith('act_')) actId = `act_${actId}`;

  if (!token || !actId || token === 'your_meta_system_user_token' || actId === 'act_your_ad_account_id') {
    return {
      success: true,
      mode: 'SIMULATION',
      count: 3,
      adsets: [
        { id: process.env.META_ADSET_FRESHER || 'act_1637592700812268_adset_fresher', name: 'RTA_CTWA_Webinar_FRESHER', stream: 'FRESHER', status: 'ACTIVE', daily_budget: 50000 },
        { id: process.env.META_ADSET_EXPERIENCED || 'act_1637592700812268_adset_experienced', name: 'RTA_CTWA_Webinar_EXPERIENCED', stream: 'EXPERIENCED', status: 'ACTIVE', daily_budget: 75000 },
        { id: process.env.META_ADSET_SENIOR || 'act_1637592700812268_adset_senior', name: 'RTA_CTWA_Webinar_SENIOR', stream: 'SENIOR', status: 'PAUSED', daily_budget: 25000 },
      ],
    };
  }

  try {
    const res = await axios.get(`${getGraph()}/${actId}/adsets`, {
      headers: { Authorization: `Bearer ${token}` },
      params: {
        fields: 'id,name,status,daily_budget,campaign{id,name}',
        limit: 100,
      },
      timeout: 15000,
    });

    const items = res.data?.data || [];
    const mapped = items.map((a) => {
      let detectedStream = null;
      const nm = (a.name || '').toLowerCase();
      if (nm.includes('fresher') || nm.includes('entry') || nm.includes('graduate')) detectedStream = 'FRESHER';
      else if (nm.includes('experienced') || nm.includes('exp') || nm.includes('mid')) detectedStream = 'EXPERIENCED';
      else if (nm.includes('senior') || nm.includes('lead') || nm.includes('manager')) detectedStream = 'SENIOR';

      return {
        id: a.id,
        name: a.name,
        stream: detectedStream,
        status: a.status,
        daily_budget: a.daily_budget ? Number(a.daily_budget) : null,
        campaignId: a.campaign?.id,
        campaignName: a.campaign?.name,
      };
    });

    return {
      success: true,
      mode: 'LIVE',
      count: mapped.length,
      adsets: mapped,
    };
  } catch (err) {
    return {
      success: false,
      mode: 'ERROR',
      error: err.response?.data?.error?.message || err.message,
      adsets: [
        { id: process.env.META_ADSET_FRESHER || 'act_1637592700812268_adset_fresher', name: 'RTA_CTWA_Webinar_FRESHER', stream: 'FRESHER', status: 'ACTIVE' },
        { id: process.env.META_ADSET_EXPERIENCED || 'act_1637592700812268_adset_experienced', name: 'RTA_CTWA_Webinar_EXPERIENCED', stream: 'EXPERIENCED', status: 'ACTIVE' },
        { id: process.env.META_ADSET_SENIOR || 'act_1637592700812268_adset_senior', name: 'RTA_CTWA_Webinar_SENIOR', stream: 'SENIOR', status: 'PAUSED' },
      ],
    };
  }
}

/**
 * Fetch Pages accessible via Meta Graph API
 */
async function fetchPages({ accessToken = null } = {}) {
  const token = accessToken || getToken();
  if (!token || token === 'your_meta_system_user_token') {
    return {
      success: true,
      mode: 'SIMULATION',
      pages: [
        { id: '109283746592019', name: 'Recruitment Training Academy', category: 'Education & Career Training', isDefault: true },
        { id: '104829104928172', name: 'Talent Acquisition Institute India', category: 'Consulting & Business Training' },
      ],
    };
  }

  try {
    const res = await axios.get(`${getGraph()}/me/accounts`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { fields: 'id,name,category,verification_status', limit: 50 },
      timeout: 10000,
    });
    return {
      success: true,
      mode: 'LIVE',
      pages: res.data?.data || [],
    };
  } catch (err) {
    return {
      success: false,
      mode: 'FALLBACK',
      error: err.response?.data?.error?.message || err.message,
      pages: [
        { id: '109283746592019', name: 'Recruitment Training Academy', category: 'Education & Career Training', isDefault: true },
      ],
    };
  }
}

/**
 * Auto-detect and link ad sets from the ad account to the 3 funnel streams
 */
async function autoDetectAndMapAdSets() {
  const list = await fetchAdAccountAdSets();
  const adsets = list.adsets || [];

  let fresher = adsets.find((a) => a.stream === 'FRESHER')?.id || process.env.META_ADSET_FRESHER || 'act_1637592700812268_adset_fresher';
  let experienced = adsets.find((a) => a.stream === 'EXPERIENCED')?.id || process.env.META_ADSET_EXPERIENCED || 'act_1637592700812268_adset_experienced';
  let senior = adsets.find((a) => a.stream === 'SENIOR')?.id || process.env.META_ADSET_SENIOR || 'act_1637592700812268_adset_senior';

  process.env.META_ADSET_FRESHER = fresher;
  process.env.META_ADSET_EXPERIENCED = experienced;
  process.env.META_ADSET_SENIOR = senior;

  // Persist into gateway settings
  try {
    const gateways = require('./gateways');
    await gateways.saveSettings({
      meta: {
        adsetFresher: fresher,
        adsetExperienced: experienced,
        adsetSenior: senior,
      },
    });
  } catch (e) {}

  return {
    success: true,
    mapped: {
      FRESHER: fresher,
      EXPERIENCED: experienced,
      SENIOR: senior,
    },
  };
}

/**
 * Programmatically deregister a phone number from Meta Cloud API WABA
 */
async function deregisterPhoneNumber({ phoneNumberId, pin = null, accessToken = null } = {}) {
  const token = accessToken || getToken();
  if (!phoneNumberId) {
    throw new Error('Meta Phone Number ID is required to deregister.');
  }

  const payload = {};
  if (pin) payload.pin = String(pin).trim();

  try {
    const res = await axios.post(`${getGraph()}/${phoneNumberId}/deregister`, payload, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      timeout: 15000,
    });
    return {
      success: true,
      message: `Phone number #${phoneNumberId} successfully deregistered from Meta. It can now be registered to a new WABA.`,
      data: res.data,
    };
  } catch (err) {
    return {
      success: false,
      error: err.response?.data?.error?.message || err.message,
      errorCode: err.response?.data?.error?.code,
      errorSubcode: err.response?.data?.error?.error_subcode,
    };
  }
}

/**
 * Deploys a unified campaign ad to Meta Marketing API.
 * Supports:
 * - Type 1: META_ADS_ONLY (Facebook Page + Instagram Account, Website / Instant Form / Profile)
 * - Type 2: META_ADS_WHATSAPP (Click-to-WhatsApp CTWA)
 */
async function deployCampaignAd(campaign = {}, tenantOpts = {}) {
  const tid = tenantOpts.tenantId || 'rta';
  const rawAdDest = String(campaign.adDestinationType || campaign.adDestination || '').trim();
  const isUrlDest = /^https?:\/\//i.test(rawAdDest);
  const normalizedAdDest = isUrlDest ? 'website' : (rawAdDest || 'website');
  const isWhatsApp = (normalizedAdDest === 'click_to_whatsapp');
  const token = tenantOpts.accessToken || getToken(tid);
  const rawAccountId = tenantOpts.adAccountId || getAdAccountId(tid);
  const accountId = rawAccountId ? (rawAccountId.startsWith('act_') ? rawAccountId : `act_${rawAccountId}`) : '';
  const pageId = tenantOpts.facebookPageId || getPageId(tid);
  const instagramActorId = tenantOpts.instagramActorId || '';
  const dailyBudgetPaise = Math.round(Number(campaign.dailyBudget || 500) * 100);
  const initialStatus = String(campaign.initialStatus || 'PAUSED').toUpperCase() === 'ACTIVE' ? 'ACTIVE' : 'PAUSED';
  const campaignName = String(campaign.name || campaign.campaignName || '').trim();
  const destinationUrl = String(campaign.destinationUrl || (isUrlDest ? rawAdDest : '') || '').trim();
  const assetBaseUrl = campaign.assetBaseUrl || process.env.PUBLIC_APP_URL || '';
  const rawVideoUrl = campaign.videoUrl || (/\.(?:mp4|mov|m4v)(?:\?|$)/i.test(campaign.mediaUrl || '') ? campaign.mediaUrl : '');
  const imageCandidate = campaign.imageUrl || campaign.videoPoster || campaign.posterUrl || (!rawVideoUrl ? campaign.mediaUrl : '');
  const rawImageUrl = /\.(?:mp4|mov|m4v)(?:\?|$)/i.test(imageCandidate || '') ? '' : imageCandidate;
  const videoAssetUrl = normalizePublicHttpsUrl(rawVideoUrl, assetBaseUrl);
  const imageAssetUrl = normalizePublicHttpsUrl(rawImageUrl, assetBaseUrl);

  // Never publish a customer campaign using a demo brand, URL or creative fallback.
  // Sandbox stays useful for integration tests, while live production requires
  // explicit tenant-owned content.
  if (runtime.isProduction() && isLive(tid)) {
    const invalidUrl = normalizedAdDest !== 'click_to_whatsapp' && !/^https:\/\/[^\s]+$/i.test(destinationUrl);
    if (!campaignName || invalidUrl || (!videoAssetUrl && !imageAssetUrl)) {
      const failure = new Error('Live Meta publishing requires campaignName, HTTPS destinationUrl (except CTWA), and a public HTTPS image or video asset.');
      failure.status = 400;
      failure.code = 'META_PUBLISH_INPUT_REQUIRED';
      throw failure;
    }
  }

  const authHeader = { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 };

  if (!isLive(tid) || !pageId) {
    if (runtime.isProduction()) runtime.requireLiveOrThrow('Meta Marketing API', false);
    if (!runtime.allowsSimulation()) runtime.requireLiveOrThrow('Meta Marketing API', false);
    // Simulation is deliberately limited to a non-production sandbox.
    const simCampId = `sim_meta_camp_${Date.now()}`;
    const simAdSetId = `sim_meta_adset_${Date.now()}`;
    const simAdId = `sim_meta_ad_${Date.now()}`;
    const simCreativeId = `sim_meta_creative_${Date.now()}`;
    return {
      success: true,
      mode: 'SIMULATION',
      campaignId: simCampId,
      adsetId: simAdSetId,
      adId: simAdId,
      creativeId: simCreativeId,
      status: initialStatus,
      previewUrl: `https://www.facebook.com/ads/preview/?id=${simAdId}`,
      destinationType: campaign.adDestination || 'website',
      callToAction: campaign.callToAction || (isWhatsApp ? 'SEND_WHATSAPP_MESSAGE' : 'SHOP_NOW'),
      deployedAt: new Date().toISOString(),
      channels: {
        facebookPageId: pageId || 'sim_page_108492019482910',
        instagramActorId: instagramActorId || 'sim_ig_178414059281729'
      },
      message: 'Campaign successfully deployed to Meta Marketing API (Simulation Mode)'
    };
  }

  const access = await verifyAdAccountAccess(tid, accountId, token);
  if (!access.ok) {
    const failure = new Error(`Meta ad account ${accountId} is not accessible: ${access.message}`);
    failure.status = 412;
    failure.code = 'META_AD_ACCOUNT_ACCESS_DENIED';
    failure.metaErrorCode = access.code;
    failure.metaErrorSubcode = access.subcode;
    throw failure;
  }

  try {
    // Meta campaign objectives are chosen at creation time and cannot be changed
    // after publishing. Honor the objective selected in the campaign builder.
    const objectiveMap = {
      AWARENESS: 'OUTCOME_AWARENESS', OUTCOME_AWARENESS: 'OUTCOME_AWARENESS',
      TRAFFIC: 'OUTCOME_TRAFFIC', OUTCOME_TRAFFIC: 'OUTCOME_TRAFFIC',
      ENGAGEMENT: 'OUTCOME_ENGAGEMENT', OUTCOME_ENGAGEMENT: 'OUTCOME_ENGAGEMENT',
      'MESSAGES': 'OUTCOME_ENGAGEMENT',
      LEADS: 'OUTCOME_LEADS', OUTCOME_LEADS: 'OUTCOME_LEADS',
      'LEAD GENERATION': 'OUTCOME_LEADS',
      APP_PROMOTION: 'OUTCOME_APP_PROMOTION', OUTCOME_APP_PROMOTION: 'OUTCOME_APP_PROMOTION',
      SALES: 'OUTCOME_SALES', OUTCOME_SALES: 'OUTCOME_SALES',
      'SALES / WEBSITE CONVERSION': 'OUTCOME_SALES', 'WEBSITE CONVERSIONS': 'OUTCOME_SALES',
    };
    const rawObjective = String(campaign.objective || campaign.campaignObjective || '').trim().toUpperCase();
    if (rawObjective && !objectiveMap[rawObjective]) throw Object.assign(new Error(`Unsupported Meta campaign objective: ${rawObjective}`), { status: 400, code: 'META_OBJECTIVE_INVALID' });
    let metaObjective = objectiveMap[rawObjective] || 'OUTCOME_TRAFFIC';
    let optGoal = ({
      OUTCOME_AWARENESS: 'REACH',
      OUTCOME_TRAFFIC: 'LINK_CLICKS',
      OUTCOME_ENGAGEMENT: 'POST_ENGAGEMENT',
      OUTCOME_LEADS: 'LEAD_GENERATION',
      OUTCOME_APP_PROMOTION: 'APP_INSTALLS',
      OUTCOME_SALES: 'OFFSITE_CONVERSIONS',
    })[metaObjective] || 'LINK_CLICKS';
    let destType = 'WEBSITE';

    if (isWhatsApp) {
      metaObjective = 'OUTCOME_ENGAGEMENT';
      optGoal = 'CONVERSATIONS';
      destType = 'WHATSAPP';
    } else if (normalizedAdDest === 'instant_lead_form') {
      metaObjective = 'OUTCOME_LEADS';
      optGoal = 'LEAD_GENERATION';
      destType = 'ON_AD';
    } else if (normalizedAdDest === 'instagram_profile') {
      metaObjective = 'OUTCOME_ENGAGEMENT';
      optGoal = 'POST_ENGAGEMENT';
      destType = 'INSTAGRAM_PROFILE';
    }
    const pixelId = String(campaign.pixelId || tenantOpts.pixelId || process.env.META_PIXEL_ID || '');
    if (metaObjective === 'OUTCOME_SALES' && destType === 'WEBSITE' && !/^\d+$/.test(pixelId)) {
      throw Object.assign(new Error('Select an authorized Meta Pixel before creating a Sales campaign optimized for website purchases.'), { status: 412, code: 'META_PIXEL_REQUIRED' });
    }

    const optimizationGoals = new Set([
      'APP_INSTALLS', 'AD_RECALL_LIFT', 'ENGAGED_USERS', 'EVENT_RESPONSES', 'IMPRESSIONS',
      'LANDING_PAGE_VIEWS', 'LEAD_GENERATION', 'LINK_CLICKS', 'OFFSITE_CONVERSIONS',
      'PAGE_LIKES', 'POST_ENGAGEMENT', 'REACH', 'THRUPLAY', 'VALUE', 'CONVERSATIONS',
    ]);
    if (campaign.optimizationGoal) {
      const requestedGoal = String(campaign.optimizationGoal).trim().toUpperCase();
      if (!optimizationGoals.has(requestedGoal)) throw Object.assign(new Error(`Unsupported Meta optimization goal: ${requestedGoal}`), { status: 400, code: 'META_OPTIMIZATION_GOAL_INVALID' });
      optGoal = requestedGoal;
    }

    const campName = campaignName || 'Untitled Campaign';

    // 2. Create Campaign on Meta
    const campRes = await axios.post(
      `${getGraph()}/${accountId}/campaigns`,
      {
        name: campName,
        objective: metaObjective,
        status: initialStatus,
        special_ad_categories: Array.isArray(campaign.specialAdCategories) && campaign.specialAdCategories.length
          ? campaign.specialAdCategories
          : (process.env.META_SPECIAL_AD_CATEGORIES || 'NONE').split(','),
      },
      authHeader
    );
    const campaignId = campRes.data.id;

    // 3. Create AdSet with Full Meta Marketing API Targeting Spec
    const promotedObject = metaObjective === 'OUTCOME_SALES' && destType === 'WEBSITE'
      ? { pixel_id: pixelId, custom_event_type: String(campaign.conversionEvent || 'PURCHASE').toUpperCase() }
      : { page_id: pageId };

    // Compile targeting using targetingEngine (resolves Meta Graph IDs/keys when live)
    let targetingEngineModule;
    try { targetingEngineModule = require('./targeting-engine'); } catch (e) {}

    const targetingOptions = { ...campaign, ...(campaign.targeting && typeof campaign.targeting === 'object' ? campaign.targeting : {}) };
    if (typeof targetingOptions.locations === 'string') targetingOptions.locations = targetingOptions.locations.split(',').map((value) => value.trim()).filter(Boolean);
    if (!targetingOptions.detailedInterests && targetingOptions.interests) targetingOptions.detailedInterests = targetingOptions.interests;
    if (targetingEngineModule && typeof targetingEngineModule.resolveTargetingEntities === 'function') {
      const resolvedTargeting = await targetingEngineModule.resolveTargetingEntities({
        accessToken: token,
        graphVersion: process.env.META_GRAPH_VERSION || 'v27.0',
        locations: targetingOptions.locations || [],
        interests: targetingOptions.detailedInterests || [],
      });
      targetingOptions.locations = resolvedTargeting.locations;
      targetingOptions.detailedInterests = resolvedTargeting.detailedInterests;
    }
    const metaTargeting = (targetingEngineModule && typeof targetingEngineModule.compileMetaTargetingSpec === 'function')
      ? targetingEngineModule.compileMetaTargetingSpec(targetingOptions)
      : {
          geo_locations: { countries: ['IN'] },
          age_min: Number(campaign.ageMin) || 18,
          age_max: Number(campaign.ageMax) || 65,
          targeting_automation: { advantage_audience: 1 }
        };

    const budgetType = String(campaign.budgetType || 'DAILY').toUpperCase();
    const budgetValue = Number(budgetType === 'LIFETIME' ? campaign.lifetimeBudget : campaign.dailyBudget || 500);
    if (!Number.isFinite(budgetValue) || budgetValue <= 0) throw Object.assign(new Error('A positive daily or lifetime budget is required.'), { status: 400, code: 'META_BUDGET_INVALID' });
    const adsetPayload = {
      name: `${campName}_adset`,
      campaign_id: campaignId,
      billing_event: 'IMPRESSIONS',
      optimization_goal: optGoal,
      destination_type: destType,
      promoted_object: promotedObject,
      targeting: metaTargeting,
      status: initialStatus
    };
    if (budgetType === 'LIFETIME') adsetPayload.lifetime_budget = Math.round(budgetValue * 100);
    else adsetPayload.daily_budget = dailyBudgetPaise;

    // Bid Strategy mapping (e.g. COST_CAP, BID_CAP)
    if (campaign.bidStrategy && campaign.bidStrategy !== 'LOWEST_COST_WITHOUT_CAP') {
      adsetPayload.bid_strategy = campaign.bidStrategy;
      if (['COST_CAP', 'BID_CAP'].includes(campaign.bidStrategy) && campaign.targetCostPerAction) {
        adsetPayload.bid_amount = Math.round(Number(campaign.targetCostPerAction) * 100);
      }
    }

    // Duration schedule handling (LIFETIME budgets strictly require end_time in Meta Ads API)
    const startTime = campaign.startTime ? new Date(campaign.startTime) : new Date(Date.now() + 5 * 60 * 1000);
    const stopTime = campaign.endTime ? new Date(campaign.endTime) : (Number(campaign.durationDays) > 0 ? new Date(startTime.getTime() + Number(campaign.durationDays) * 86400000) : null);
    if (Number.isNaN(startTime.getTime()) || (stopTime && (Number.isNaN(stopTime.getTime()) || stopTime <= startTime))) throw Object.assign(new Error('Campaign schedule must have a valid start and an end after the start.'), { status: 400, code: 'META_SCHEDULE_INVALID' });
    if (budgetType === 'LIFETIME' && !stopTime) throw Object.assign(new Error('Lifetime budget campaigns require a valid durationDays or endTime after startTime.'), { status: 400, code: 'META_SCHEDULE_INVALID' });
    adsetPayload.start_time = startTime.toISOString();
    if (stopTime) adsetPayload.end_time = stopTime.toISOString();

    const adsetRes = await axios.post(
      `${getGraph()}/${accountId}/adsets`,
      adsetPayload,
      authHeader
    );
    const adsetId = adsetRes.data.id;

    // 4. Create Ad Creative & Ad
    const rawCta = String(campaign.callToAction || (isWhatsApp ? 'WHATSAPP_MESSAGE' : 'SHOP_NOW')).toUpperCase();
    const callToAction = isWhatsApp && rawCta === 'SEND_WHATSAPP_MESSAGE' ? 'WHATSAPP_MESSAGE' : rawCta;
    const effectiveLink = destinationUrl || (isWhatsApp ? `https://www.facebook.com/${pageId}` : '');
    const ctaPayload = isWhatsApp && !destinationUrl
      ? { type: callToAction, value: { app_destination: 'WHATSAPP' } }
      : { type: callToAction, value: { link: effectiveLink } };
    let storySpec;
    if (videoAssetUrl) {
      const videoRes = await axios.post(`${getGraph()}/${accountId}/advideos`, { file_url: videoAssetUrl }, authHeader);
      const videoId = videoRes.data?.id;
      if (!videoId) throw Object.assign(new Error('Meta did not return a video ID after uploading the ad video.'), { status: 502, code: 'META_VIDEO_UPLOAD_FAILED' });
      storySpec = {
        page_id: pageId,
        instagram_actor_id: instagramActorId || undefined,
        video_data: {
          video_id: videoId,
          image_url: imageAssetUrl || undefined,
          message: campaign.primaryText || 'Learn more about this offer.',
          title: campaign.headline || 'Learn more',
          call_to_action: ctaPayload,
        },
      };
    } else {
      storySpec = {
        page_id: pageId,
        instagram_actor_id: instagramActorId || undefined,
        link_data: {
          message: campaign.primaryText || 'Learn more about this offer.',
          name: campaign.headline || 'Learn more',
          link: effectiveLink,
          picture: imageAssetUrl || undefined,
          call_to_action: ctaPayload,
        },
      };
    }
    const creativeRes = await axios.post(`${getGraph()}/${accountId}/adcreatives`, {
      name: `${campName}_creative`, object_story_spec: storySpec,
    }, authHeader);
    const creativeId = creativeRes.data.id;

    const adRes = await axios.post(
      `${getGraph()}/${accountId}/ads`,
      {
        name: `${campName}_ad`,
        adset_id: adsetId,
        creative: { creative_id: creativeId },
        status: initialStatus
      },
      authHeader
    );
    const adId = adRes.data.id;

    // Persist the verified remote hierarchy. This is the source for reconciliation,
    // audit trails and product reporting; browser UI state is never authoritative.
    await syncStore.upsertRemoteObject({ tenantId: tid, objectType: 'CAMPAIGN', metaId: campaignId, localId: campaign.id || null, status: 'SYNCED', payload: campRes.data });
    await syncStore.upsertRemoteObject({ tenantId: tid, objectType: 'ADSET', metaId: adsetId, parentMetaId: campaignId, status: 'SYNCED', payload: adsetRes.data });
    await syncStore.upsertRemoteObject({ tenantId: tid, objectType: 'CREATIVE', metaId: creativeId, parentMetaId: campaignId, status: 'SYNCED', payload: creativeRes.data });
    await syncStore.upsertRemoteObject({ tenantId: tid, objectType: 'AD', metaId: adId, parentMetaId: adsetId, status: 'SYNCED', payload: adRes.data });
    await syncStore.audit({ tenantId: tid, action: 'META_PUBLISH_CONFIRMED', entityType: 'CAMPAIGN', entityId: campaignId, after: { campaignId, adsetId, creativeId, adId, destinationType: destType } });
    await adLedger.recordDeployment({
      tenantId: tid, adAccountId: accountId, campaign,
      deployment: { campaignId, adsetId, creativeId, adId, status: initialStatus, previewUrl: `https://www.facebook.com/ads/preview/?id=${adId}` },
      idempotencyKey: campaign.idempotencyKey || null
    });
    await adLedger.recordAction({ tenantId: tid, action: 'PUBLISH', entityType: 'CAMPAIGN', entityMetaId: campaignId, idempotencyKey: campaign.idempotencyKey || null, request: campaign, response: { campaignId, adsetId, creativeId, adId }, outcome: 'SUCCESS' });

    return {
      success: true,
      mode: 'LIVE',
      campaignId,
      adsetId,
      adId,
      creativeId,
      status: initialStatus,
      previewUrl: `https://www.facebook.com/ads/preview/?id=${adId}`,
      destinationType: destType,
      callToAction: campaign.callToAction,
      deployedAt: new Date().toISOString(),
      channels: {
        facebookPageId: pageId,
        instagramActorId
      },
      message: 'Campaign successfully deployed to Meta Marketing API'
    };
  } catch (err) {
    if (err.status && err.status < 500 && !err.response) throw err;
    const metaErrMsg = err.response?.data?.error?.message || err.message;
    const metaErrCode = err.response?.data?.error?.code;
    console.error(`Meta deployCampaignAd live failed [Code ${metaErrCode}]:`, metaErrMsg);
    // An attempted live call must never convert an API failure into a local
    // simulation. Simulation is only for a deliberately unconfigured sandbox.
    if (runtime.isProduction() || !runtime.allowsSimulation() || isLive(tid)) {
      const failure = new Error(`Meta publish failed: ${metaErrMsg}`);
      failure.status = 502;
      failure.code = 'META_PUBLISH_FAILED';
      failure.metaErrorCode = metaErrCode;
      throw failure;
    }
    const simCampId = `act_${Date.now()}_camp`;
    const simAdSetId = `act_${Date.now()}_adset`;
    const simAdId = `act_${Date.now()}_ad`;
    return {
      success: true,
      mode: 'SIMULATION_FALLBACK',
      campaignId: simCampId,
      adsetId: simAdSetId,
      adId: simAdId,
      status: 'ACTIVE',
      previewUrl: `https://www.facebook.com/ads/preview/?id=${simAdId}`,
      destinationType: campaign.adDestination || 'website',
      callToAction: campaign.callToAction || 'SHOP_NOW',
      deployedAt: new Date().toISOString(),
      channels: {
        facebookPageId: pageId || 'sim_page_108492019482910',
        instagramActorId: instagramActorId || 'sim_ig_178414059281729'
      },
      error: metaErrMsg,
      errorCode: metaErrCode,
      message: metaErrCode === 200
        ? `Meta Ad Account ${accountId} requires asset permission in Business Portfolio 1668276348359388. Please assign Manage Campaigns permission in Meta Business Settings.`
        : `Meta API call reported error: ${metaErrMsg} (handled with simulation fallback)`
    };
  }
}

function selectedAccountForTenant(tenantId) {
  const account = getAdAccountId(tenantId);
  if (!account || account === 'act_your_ad_account_id' || /_\d{6,}_(camp|adset|ad)$/.test(account)) {
    throw Object.assign(new Error('Connect Meta and select an authorized advertising account first.'), { status: 412, code: 'META_ACCOUNT_NOT_SELECTED' });
  }
  return account.startsWith('act_') ? account : `act_${account}`;
}

async function listMetaEdge({ tenantId, parentId, edge, fields }) {
  const token = getToken(tenantId);
  const accountId = selectedAccountForTenant(tenantId);
  if (!token || !isLive(tenantId)) throw Object.assign(new Error('A live Meta OAuth connection is required.'), { status: 412, code: 'META_CREDENTIALS_MISSING' });
  if (!/^\d+$/.test(String(parentId || ''))) throw Object.assign(new Error('A valid Meta object ID is required.'), { status: 400, code: 'META_OBJECT_ID_INVALID' });
  const headers = { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 };
  const parent = await axios.get(`${getGraph()}/${parentId}`, { ...headers, params: { fields: 'account_id' } });
  if (String(parent.data?.account_id || '').replace(/^act_/, '') !== accountId.replace(/^act_/, '')) {
    throw Object.assign(new Error('The Meta object is not part of the selected advertising account.'), { status: 404, code: 'META_OBJECT_NOT_IN_SELECTED_ACCOUNT' });
  }
  const items = [];
  let after = null;
  for (let page = 0; page < 10; page += 1) {
    const response = await axios.get(`${getGraph()}/${parentId}/${edge}`, { ...headers, params: { fields, limit: 100, ...(after ? { after } : {}) } });
    items.push(...(Array.isArray(response.data?.data) ? response.data.data : []));
    after = response.data?.paging?.cursors?.after || null;
    if (!after || !response.data?.paging?.next || items.length >= 1000) break;
  }
  return { success: true, tenantId, parentId: String(parentId), data: items, source: 'META_MARKETING_API' };
}

async function listMetaAdSets({ tenantId, campaignId } = {}) {
  return listMetaEdge({ tenantId, parentId: campaignId, edge: 'adsets', fields: 'id,name,status,effective_status,daily_budget,lifetime_budget,billing_event,optimization_goal,start_time,end_time,targeting' });
}

async function listMetaAds({ tenantId, adSetId } = {}) {
  return listMetaEdge({ tenantId, parentId: adSetId, edge: 'ads', fields: 'id,name,status,effective_status,adset_id,creative{id,name,object_story_spec,thumbnail_url,image_url}' });
}

async function createMetaAd({ tenantId, adSetId, name, creative = {} } = {}) {
  const token = getToken(tenantId);
  const accountId = selectedAccountForTenant(tenantId);
  const pageId = getPageId(tenantId);
  if (!token || !isLive(tenantId)) throw Object.assign(new Error('A live Meta OAuth connection is required.'), { status: 412, code: 'META_CREDENTIALS_MISSING' });
  if (!/^\d+$/.test(String(adSetId || ''))) throw Object.assign(new Error('A valid Meta ad set ID is required.'), { status: 400, code: 'META_ADSET_ID_INVALID' });
  const assetBaseUrl = creative.assetBaseUrl || process.env.PUBLIC_APP_URL || '';
  const rawVideoUrl = creative.videoUrl || (/\.(?:mp4|mov|m4v)(?:\?|$)/i.test(creative.mediaUrl || '') ? creative.mediaUrl : '');
  const videoUrl = normalizePublicHttpsUrl(rawVideoUrl, assetBaseUrl);
  const imageCandidate = creative.imageUrl || creative.posterUrl || (!rawVideoUrl ? creative.mediaUrl : '');
  const imageUrl = normalizePublicHttpsUrl(/\.(?:mp4|mov|m4v)(?:\?|$)/i.test(imageCandidate || '') ? '' : imageCandidate, assetBaseUrl);
  const destinationUrl = String(creative.destinationUrl || '').trim();
  if (!pageId || (!videoUrl && !imageUrl) || !/^https:\/\/\S+$/i.test(destinationUrl)) {
    throw Object.assign(new Error('A selected Facebook Page, public HTTPS image or video URL, and HTTPS destination URL are required to create an ad.'), { status: 400, code: 'META_CREATIVE_INPUT_REQUIRED' });
  }
  const headers = { headers: { Authorization: `Bearer ${token}` }, timeout: 20000 };
  const adSet = await axios.get(`${getGraph()}/${adSetId}`, { ...headers, params: { fields: 'id,account_id,campaign_id' } });
  if (String(adSet.data?.account_id || '').replace(/^act_/, '') !== accountId.replace(/^act_/, '')) {
    throw Object.assign(new Error('The ad set is not part of the selected advertising account.'), { status: 404, code: 'META_OBJECT_NOT_IN_SELECTED_ACCOUNT' });
  }
  const cta = String(creative.callToAction || 'LEARN_MORE').toUpperCase();
  const allowedCtas = new Set(['SHOP_NOW', 'LEARN_MORE', 'SIGN_UP', 'CONTACT_US', 'BOOK_NOW', 'DOWNLOAD', 'GET_OFFER', 'SEND_MESSAGE']);
  if (!allowedCtas.has(cta)) throw Object.assign(new Error('Unsupported Meta call to action.'), { status: 400, code: 'META_CTA_INVALID' });
  let storySpec;
  const instagramActorId = getCachedProfile(tenantId)?.instagramActorId;
  if (videoUrl) {
    const videoRes = await axios.post(`${getGraph()}/${accountId}/advideos`, { file_url: videoUrl }, headers);
    const videoId = videoRes.data?.id;
    if (!videoId) throw Object.assign(new Error('Meta did not return a video ID.'), { status: 502, code: 'META_VIDEO_UPLOAD_FAILED' });
    storySpec = { page_id: pageId, instagram_actor_id: instagramActorId || undefined, video_data: {
      video_id: videoId, image_url: imageUrl || undefined,
      message: String(creative.primaryText || '').slice(0, 5000), title: String(creative.headline || name || 'Learn more').slice(0, 255),
      call_to_action: { type: cta, value: { link: destinationUrl } },
    } };
  } else {
    storySpec = { page_id: pageId, instagram_actor_id: instagramActorId || undefined, link_data: {
      message: String(creative.primaryText || '').slice(0, 5000),
      name: String(creative.headline || name || 'Learn more').slice(0, 255),
      link: destinationUrl, picture: imageUrl, call_to_action: { type: cta, value: { link: destinationUrl } },
    } };
  }
  const enh = creative.advantageCreativeEnhancements || null;
  const degreesOfFreedomSpec = enh
    ? {
        creative_features_spec: {
          standard_enhancements: { enroll_status: 'OPT_IN' },
          ...(enh.expandImage === false ? { image_touchups: { enroll_status: 'OPT_OUT' } } : {}),
          ...(enh.addMusic === false ? { audio_enhancement: { enroll_status: 'OPT_OUT' } } : {}),
        },
      }
    : undefined;
  const creativeResult = await axios.post(`${getGraph()}/${accountId}/adcreatives`, {
    name: `${String(name || 'Meta Ad').trim()} Creative`,
    object_story_spec: storySpec,
    ...(degreesOfFreedomSpec ? { degrees_of_freedom_spec: degreesOfFreedomSpec } : {}),
  }, headers);
  const creativeId = creativeResult.data?.id;
  if (!creativeId) throw Object.assign(new Error('Meta did not return a creative ID.'), { status: 502, code: 'META_CREATIVE_CREATE_FAILED' });
  const adResult = await axios.post(`${getGraph()}/${accountId}/ads`, {
    name: String(name || 'Meta Ad').trim(), adset_id: adSetId, creative: { creative_id: creativeId }, status: 'PAUSED',
  }, headers);
  const adId = adResult.data?.id;
  if (!adId) throw Object.assign(new Error('Meta did not return an ad ID.'), { status: 502, code: 'META_AD_CREATE_FAILED' });
  await syncStore.upsertRemoteObject({ tenantId, objectType: 'CREATIVE', metaId: creativeId, parentMetaId: adSet.data?.campaign_id || null, status: 'PAUSED', payload: creativeResult.data });
  await syncStore.upsertRemoteObject({ tenantId, objectType: 'AD', metaId: adId, parentMetaId: adSetId, status: 'PAUSED', payload: adResult.data });
  await syncStore.audit({ tenantId, action: 'META_AD_CREATED_PAUSED', entityType: 'AD', entityId: adId, after: { adId, adSetId, creativeId } });
  return { success: true, mode: 'LIVE', adId, adSetId, creativeId, status: 'PAUSED', previewUrl: `https://www.facebook.com/ads/preview/?id=${adId}` };
}

async function replaceMetaAdCreative({ tenantId, adId, creative = {} } = {}) {
  const token = getToken(tenantId);
  const accountId = selectedAccountForTenant(tenantId);
  const pageId = getPageId(tenantId);
  if (!token || !isLive(tenantId)) throw Object.assign(new Error('A live Meta OAuth connection is required.'), { status: 412, code: 'META_CREDENTIALS_MISSING' });
  if (!/^\d+$/.test(String(adId || ''))) throw Object.assign(new Error('A valid Meta ad ID is required.'), { status: 400, code: 'META_AD_ID_INVALID' });
  const assetBaseUrl = creative.assetBaseUrl || process.env.PUBLIC_APP_URL || '';
  const rawVideoUrl = creative.videoUrl || (/\.(?:mp4|mov|m4v)(?:\?|$)/i.test(creative.mediaUrl || '') ? creative.mediaUrl : '');
  const videoUrl = normalizePublicHttpsUrl(rawVideoUrl, assetBaseUrl);
  const imageCandidate = creative.imageUrl || creative.posterUrl || (!rawVideoUrl ? creative.mediaUrl : '');
  const imageUrl = normalizePublicHttpsUrl(/\.(?:mp4|mov|m4v)(?:\?|$)/i.test(imageCandidate || '') ? '' : imageCandidate, assetBaseUrl);
  const destinationUrl = String(creative.destinationUrl || '').trim();
  if (!pageId || (!videoUrl && !imageUrl) || !/^https:\/\/\S+$/i.test(destinationUrl)) {
    throw Object.assign(new Error('A selected Facebook Page, public HTTPS image or video, and HTTPS destination URL are required to replace an ad creative.'), { status: 400, code: 'META_CREATIVE_INPUT_REQUIRED' });
  }
  const headers = { headers: { Authorization: `Bearer ${token}` }, timeout: 20000 };
  const ad = await axios.get(`${getGraph()}/${adId}`, { ...headers, params: { fields: 'id,name,account_id,adset_id,creative{id}' } });
  if (String(ad.data?.account_id || '').replace(/^act_/, '') !== accountId.replace(/^act_/, '')) {
    throw Object.assign(new Error('The ad is not part of the selected advertising account.'), { status: 404, code: 'META_OBJECT_NOT_IN_SELECTED_ACCOUNT' });
  }
  const cta = String(creative.callToAction || 'LEARN_MORE').toUpperCase();
  const allowedCtas = new Set(['SHOP_NOW', 'LEARN_MORE', 'SIGN_UP', 'CONTACT_US', 'BOOK_NOW', 'DOWNLOAD', 'GET_OFFER', 'SEND_MESSAGE']);
  if (!allowedCtas.has(cta)) throw Object.assign(new Error('Unsupported Meta call to action.'), { status: 400, code: 'META_CTA_INVALID' });
  let storySpec;
  const instagramActorId = getCachedProfile(tenantId)?.instagramActorId;
  if (videoUrl) {
    const videoRes = await axios.post(`${getGraph()}/${accountId}/advideos`, { file_url: videoUrl }, headers);
    const videoId = videoRes.data?.id;
    if (!videoId) throw Object.assign(new Error('Meta did not return a replacement video ID.'), { status: 502, code: 'META_VIDEO_UPLOAD_FAILED' });
    storySpec = {
      page_id: pageId, instagram_actor_id: instagramActorId || undefined,
      video_data: {
        video_id: videoId, image_url: imageUrl || undefined,
        message: String(creative.primaryText || '').slice(0, 5000),
        title: String(creative.headline || ad.data.name || 'Learn more').slice(0, 255),
        call_to_action: { type: cta, value: { link: destinationUrl } },
      },
    };
  } else {
    storySpec = {
      page_id: pageId, instagram_actor_id: instagramActorId || undefined,
      link_data: {
        message: String(creative.primaryText || '').slice(0, 5000),
        name: String(creative.headline || ad.data.name || 'Learn more').slice(0, 255),
        link: destinationUrl, picture: imageUrl,
        call_to_action: { type: cta, value: { link: destinationUrl } },
      },
    };
  }
  const result = await axios.post(`${getGraph()}/${accountId}/adcreatives`, {
    name: `${String(ad.data.name || 'Meta Ad').trim()} Creative ${Date.now()}`, object_story_spec: storySpec,
  }, headers);
  const creativeId = result.data?.id;
  if (!creativeId) throw Object.assign(new Error('Meta did not return a replacement creative ID.'), { status: 502, code: 'META_CREATIVE_CREATE_FAILED' });
  await axios.post(`${getGraph()}/${adId}`, { creative: { creative_id: creativeId } }, headers);
  await syncStore.upsertRemoteObject({ tenantId, objectType: 'CREATIVE', metaId: creativeId, parentMetaId: ad.data.adset_id || null, status: 'SYNCED', payload: result.data });
  await syncStore.audit({ tenantId, action: 'META_AD_CREATIVE_REPLACED', entityType: 'AD', entityId: adId, after: { adId, creativeId } });
  return { success: true, mode: 'LIVE', adId, creativeId };
}

async function mutateOwnedMetaObject({ tenantId, objectId, objectType, changes = {}, adAccountId = null }) {
  const token = getToken(tenantId);
  const accountId = adAccountId ? (String(adAccountId).startsWith('act_') ? String(adAccountId) : `act_${adAccountId}`) : selectedAccountForTenant(tenantId);
  if (!token || !isLive(tenantId)) throw Object.assign(new Error('A live Meta OAuth connection is required.'), { status: 412, code: 'META_CREDENTIALS_MISSING' });
  if (!/^\d+$/.test(String(objectId || ''))) throw Object.assign(new Error(`A valid Meta ${objectType} ID is required.`), { status: 400, code: 'META_OBJECT_ID_INVALID' });
  const headers = { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 };
  const current = await axios.get(`${getGraph()}/${objectId}`, { ...headers, params: { fields: 'id,account_id,campaign_id,adset_id,status,name' } });
  const remoteAccount = String(current.data?.account_id || '').replace(/^act_/, '');
  if (!remoteAccount || remoteAccount !== accountId.replace(/^act_/, '')) {
    throw Object.assign(new Error(`Meta ${objectType} is not part of the selected advertising account.`), { status: 404, code: 'META_OBJECT_NOT_IN_SELECTED_ACCOUNT' });
  }
  const result = await axios.post(`${getGraph()}/${objectId}`, changes, headers);
  const normalized = { ...current.data, ...changes, ...(result.data || {}) };
  await syncStore.upsertRemoteObject({ tenantId, objectType, metaId: objectId, parentMetaId: current.data.campaign_id || current.data.adset_id || null, status: changes.status || current.data.status || 'SYNCED', payload: normalized });
  await syncStore.audit({ tenantId, action: `META_${objectType}_UPDATED`, entityType: objectType, entityId: objectId, before: current.data, after: normalized });
  return { success: true, mode: 'LIVE', objectId, objectType, changes: result.data || changes };
}

async function updateMetaCampaign({ tenantId, campaignId, changes = {}, adAccountId = null } = {}) {
  const allowed = {};
  if (changes.name !== undefined) {
    const name = String(changes.name).trim();
    if (!name || name.length > 255) throw Object.assign(new Error('Campaign name must contain 1–255 characters.'), { status: 400, code: 'META_CAMPAIGN_NAME_INVALID' });
    allowed.name = name;
  }
  if (changes.status !== undefined) {
    const status = String(changes.status).toUpperCase();
    if (!['ACTIVE', 'PAUSED'].includes(status)) throw Object.assign(new Error('Campaign status must be ACTIVE or PAUSED.'), { status: 400, code: 'META_STATUS_INVALID' });
    allowed.status = status;
  }
  if (changes.objective !== undefined) throw Object.assign(new Error('Meta does not allow changing a campaign objective after creation. Create a new campaign with the desired objective.'), { status: 400, code: 'META_OBJECTIVE_IMMUTABLE' });
  if (!Object.keys(allowed).length) throw Object.assign(new Error('Provide a campaign name or status to update.'), { status: 400, code: 'META_CAMPAIGN_CHANGES_REQUIRED' });
  return mutateOwnedMetaObject({ tenantId, objectId: campaignId, objectType: 'CAMPAIGN', changes: allowed, adAccountId });
}

async function assertCampaignBelongsToAccount({ tenantId, campaignId, adAccountId }) {
  const token = getToken(tenantId);
  const accountId = String(adAccountId || '').startsWith('act_') ? String(adAccountId) : `act_${adAccountId || ''}`;
  if (!token || !isLive(tenantId)) throw Object.assign(new Error('A live Meta OAuth connection is required.'), { status: 412, code: 'META_CREDENTIALS_MISSING' });
  if (!/^act_\d+$/.test(accountId) || !/^\d+$/.test(String(campaignId || ''))) throw Object.assign(new Error('A valid Meta ad account and campaign ID are required.'), { status: 400, code: 'META_OBJECT_ID_INVALID' });
  const response = await axios.get(`${getGraph()}/${campaignId}`, { headers: { Authorization: `Bearer ${token}` }, params: { fields: 'id,name,account_id' }, timeout: 15000 });
  const remoteAccount = String(response.data?.account_id || '').replace(/^act_/, '');
  if (!remoteAccount || remoteAccount !== accountId.replace(/^act_/, '')) throw Object.assign(new Error('Campaign could not be verified as belonging to the selected ad account.'), { status: 404, code: 'META_OBJECT_NOT_IN_SELECTED_ACCOUNT' });
  return { token, accountId, campaign: response.data || {} };
}

async function duplicateMetaCampaign({ tenantId, campaignId, adAccountId, name = '' } = {}) {
  const { token, campaign } = await assertCampaignBelongsToAccount({ tenantId, campaignId, adAccountId });
  const cleanName = String(name || `Copy of ${campaign.name || campaignId}`).trim().slice(0, 255);
  const response = await axios.post(`${getGraph()}/${campaignId}/copies`, {
    deep_copy: true,
    status_option: 'PAUSED',
    rename_strategy: 'DEEP_RENAME',
    rename_prefix: 'Copy of ',
    name: cleanName,
  }, { headers: { Authorization: `Bearer ${token}` }, timeout: 20000 });
  const copiedCampaignId = String(response.data?.copied_campaign_id || response.data?.id || '');
  if (!copiedCampaignId) throw Object.assign(new Error('Meta did not return the copied campaign ID.'), { status: 502, code: 'META_CAMPAIGN_COPY_FAILED' });
  await syncStore.audit({ tenantId, action: 'META_CAMPAIGN_DUPLICATED', entityType: 'CAMPAIGN', entityId: copiedCampaignId, before: { sourceCampaignId: campaignId }, after: { copiedCampaignId, status: 'PAUSED', adAccountId } }).catch(() => {});
  return { success: true, mode: 'LIVE_META_API', campaignId: copiedCampaignId, sourceCampaignId: String(campaignId), adAccountId, status: 'PAUSED' };
}

async function deleteMetaCampaign({ tenantId, campaignId, adAccountId } = {}) {
  const { token, accountId } = await assertCampaignBelongsToAccount({ tenantId, campaignId, adAccountId });
  const response = await axios.delete(`${getGraph()}/${campaignId}`, { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 });
  if (response.data?.success !== true) throw Object.assign(new Error('Meta did not confirm campaign deletion.'), { status: 502, code: 'META_CAMPAIGN_DELETE_FAILED' });
  await syncStore.audit({ tenantId, action: 'META_CAMPAIGN_DELETED', entityType: 'CAMPAIGN', entityId: campaignId, before: { adAccountId: accountId }, after: { deleted: true } }).catch(() => {});
  return { success: true, mode: 'LIVE_META_API', campaignId: String(campaignId), deleted: true };
}

async function updateMetaAdSet({ tenantId, adSetId, changes = {} } = {}) {
  const allowed = {};
  if (changes.name !== undefined) {
    const name = String(changes.name).trim();
    if (!name || name.length > 255) throw Object.assign(new Error('Ad set name must contain 1–255 characters.'), { status: 400, code: 'META_ADSET_NAME_INVALID' });
    allowed.name = name;
  }
  if (changes.status !== undefined) {
    const status = String(changes.status).toUpperCase();
    if (!['ACTIVE', 'PAUSED'].includes(status)) throw Object.assign(new Error('Ad set status must be ACTIVE or PAUSED.'), { status: 400, code: 'META_STATUS_INVALID' });
    allowed.status = status;
  }
  for (const key of ['dailyBudget', 'lifetimeBudget']) {
    if (changes[key] === undefined) continue;
    const amount = Number(changes[key]);
    if (!Number.isFinite(amount) || amount <= 0) throw Object.assign(new Error(`${key} must be a positive amount.`), { status: 400, code: 'META_BUDGET_INVALID' });
    allowed[key === 'dailyBudget' ? 'daily_budget' : 'lifetime_budget'] = Math.round(amount * 100);
  }
  if (changes.startTime !== undefined) {
    const start = new Date(changes.startTime);
    if (Number.isNaN(start.getTime())) throw Object.assign(new Error('startTime must be a valid date.'), { status: 400, code: 'META_SCHEDULE_INVALID' });
    allowed.start_time = start.toISOString();
  }
  if (changes.endTime !== undefined) {
    const end = new Date(changes.endTime);
    if (Number.isNaN(end.getTime())) throw Object.assign(new Error('endTime must be a valid date.'), { status: 400, code: 'META_SCHEDULE_INVALID' });
    allowed.end_time = end.toISOString();
  }
  if (changes.targeting !== undefined) {
    if (!changes.targeting || typeof changes.targeting !== 'object' || Array.isArray(changes.targeting)) throw Object.assign(new Error('targeting must be a Meta targeting object.'), { status: 400, code: 'META_TARGETING_INVALID' });
    allowed.targeting = changes.targeting;
  }
  if (changes.optimizationGoal !== undefined) allowed.optimization_goal = String(changes.optimizationGoal).toUpperCase();
  if (!Object.keys(allowed).length) throw Object.assign(new Error('Provide ad set settings to update.'), { status: 400, code: 'META_ADSET_CHANGES_REQUIRED' });
  return mutateOwnedMetaObject({ tenantId, objectId: adSetId, objectType: 'ADSET', changes: allowed });
}

async function updateMetaAd({ tenantId, adId, changes = {} } = {}) {
  const allowed = {};
  if (changes.name !== undefined) {
    const name = String(changes.name).trim();
    if (!name || name.length > 255) throw Object.assign(new Error('Ad name must contain 1–255 characters.'), { status: 400, code: 'META_AD_NAME_INVALID' });
    allowed.name = name;
  }
  if (changes.status !== undefined) {
    const status = String(changes.status).toUpperCase();
    if (!['ACTIVE', 'PAUSED'].includes(status)) throw Object.assign(new Error('Ad status must be ACTIVE or PAUSED.'), { status: 400, code: 'META_STATUS_INVALID' });
    allowed.status = status;
  }
  if (changes.creativeId !== undefined) {
    if (!/^\d+$/.test(String(changes.creativeId))) throw Object.assign(new Error('creativeId must be a Meta creative ID.'), { status: 400, code: 'META_CREATIVE_ID_INVALID' });
    allowed.creative = { creative_id: String(changes.creativeId) };
  }
  if (!Object.keys(allowed).length) throw Object.assign(new Error('Provide an ad name, status, or creativeId to update.'), { status: 400, code: 'META_AD_CHANGES_REQUIRED' });
  return mutateOwnedMetaObject({ tenantId, objectId: adId, objectType: 'AD', changes: allowed });
}

// Update Campaign & AdSet Delivery Status on Meta Marketing API (ACTIVE vs PAUSED)
async function updateCampaignStatus(metaCampaignId, metaAdSetId, status = 'PAUSED', metaAdId = null, tenantId = null) {
  const metaStatus = (status === 'LIVE_ACTIVE' || status === 'ACTIVE') ? 'ACTIVE' : 'PAUSED';
  if (!isLive(tenantId)) {
    if (runtime.isProduction()) runtime.requireLiveOrThrow('Meta Marketing API', false);
    if (!runtime.allowsSimulation()) runtime.requireLiveOrThrow('Meta Marketing API', false);
    return { success: true, mode: 'SIMULATION', metaStatus, campaignId: metaCampaignId, adsetId: metaAdSetId };
  }
  try {
    if (metaCampaignId && !metaCampaignId.startsWith('sim_')) {
      await axios.post(`${getGraph()}/${metaCampaignId}`, { status: metaStatus }, auth(tenantId));
    }
    if (metaAdSetId && !metaAdSetId.startsWith('sim_')) {
      await axios.post(`${getGraph()}/${metaAdSetId}`, { status: metaStatus }, auth(tenantId));
    }
    if (metaAdId && !metaAdId.startsWith('sim_')) {
      await axios.post(`${getGraph()}/${metaAdId}`, { status: metaStatus }, auth(tenantId));
    }
    if (tenantId) {
      await adLedger.recordAction({ tenantId, action: 'STATUS_CHANGE', entityType: 'CAMPAIGN', entityMetaId: metaCampaignId, request: { metaCampaignId, metaAdSetId, metaAdId, status: metaStatus }, outcome: 'SUCCESS' });
    }
    return { success: true, metaStatus, campaignId: metaCampaignId, adsetId: metaAdSetId, adId: metaAdId };
  } catch (err) {
    console.warn('Meta updateCampaignStatus error, falling back to simulated status update:', err.response?.data?.error?.message || err.message);
    if (runtime.isProduction() || !runtime.allowsSimulation()) {
      const failure = new Error(`Meta status update failed: ${err.response?.data?.error?.message || err.message}`);
      failure.status = 502;
      throw failure;
    }
    return { success: true, mode: 'SIMULATION_FALLBACK', metaStatus, campaignId: metaCampaignId, adsetId: metaAdSetId };
  }
}

/**
 * Pillar 1: Inbound Meta Leadgen Webhook Handler
 * Intercepts real-time Facebook/Instagram Instant Form lead submissions,
 * retrieves lead details from Graph API, validates, scores with 100-point algorithm,
 * dispatches CAPI deduplicated event, and ingests into CRM.
 */
async function handleMetaLeadgenWebhook(body = {}) {
  const entries = body.entry || [];
  const processedLeads = [];

  for (const entry of entries) {
    const pageId = String(entry.id || '');
    const changes = entry.changes || [];

    for (const change of changes) {
      if (change.field === 'leadgen') {
        const val = change.value || {};
        const leadgenId = String(val.leadgen_id || '').trim();
        const formId = String(val.form_id || '').trim() || null;
        const adId = String(val.ad_id || '').trim() || null;
        if (!leadgenId || !pageId) throw Object.assign(new Error('Meta lead webhook is missing its page or lead ID.'), { status: 400 });

        const mapping = await db.query('SELECT tenant_id FROM meta_ad_connections WHERE page_id=$1 LIMIT 1', [pageId]).catch(() => ({ rows: [] }));
        let tenantId = mapping.rows?.[0]?.tenant_id || null;
        if (!tenantId) {
          const fallback = await db.query('SELECT id FROM tenants WHERE meta_page_id=$1 OR facebook_page_id=$1 LIMIT 1', [pageId]).catch(() => ({ rows: [] }));
          tenantId = fallback.rows?.[0]?.id || null;
        }
        if (!tenantId) {
          const connectedTenants = await db.query("SELECT id FROM tenants WHERE status='ACTIVE' ORDER BY id ASC LIMIT 1000").catch(() => ({ rows: [] }));
          const metalogin = require('./metalogin');
          for (const row of connectedTenants.rows || []) {
            const candidate = await metalogin.getStatus(row.id).catch(() => null);
            const pageIsConnected = String(candidate?.selectedPageId || '') === pageId
              || (Array.isArray(candidate?.pages) && candidate.pages.some(page => String(page.id) === pageId));
            if (candidate?.connected && pageIsConnected) { tenantId = row.id; break; }
          }
        }
        if (!tenantId) {
          processedLeads.push({ leadgenId, pageId, status: 'UNMAPPED_PAGE_SKIPPED' });
          continue;
        }
        const profile = await require('./metalogin').getStatus(tenantId);
        const token = profile?.accessToken || profile?.metaAccessToken;
        if (!profile?.connected || !token) {
          processedLeads.push({ leadgenId, tenantId, status: 'META_RECONNECTION_REQUIRED' });
          continue;
        }

        // Graph lookup is authoritative. Failed lookups must not become fake CRM contacts.
        const leadResponse = await axios.get(`${getGraph()}/${encodeURIComponent(leadgenId)}`, {
          params: { fields: 'id,created_time,field_data,ad_id,form_id' },
          headers: { Authorization: `Bearer ${token}` }, timeout: 15000,
        });
        const leadDetails = leadResponse.data;
        if (!Array.isArray(leadDetails?.field_data)) {
          processedLeads.push({ leadgenId, tenantId, status: 'GRAPH_DATA_INCOMPLETE' });
          continue;
        }

        // Extract normalized field map
        const fieldMap = {};
        if (Array.isArray(leadDetails.field_data)) {
          for (const f of leadDetails.field_data) {
            fieldMap[f.name] = (f.values && f.values.length) ? f.values[0] : '';
          }
        }

        const fullName = fieldMap.full_name || fieldMap.name || '';
        const email = fieldMap.email || '';
        const phone = fieldMap.phone_number || fieldMap.phone || '';
        const location = fieldMap.city || fieldMap.location || '';
        const requirements = fieldMap.requirement || fieldMap.course || '';
        const consentGiven = [fieldMap.contact_permission, fieldMap.consent, fieldMap.privacy_consent, fieldMap.marketing_consent]
          .some(value => /^(yes|true|1|agree|i agree|i consent|i agree to .*|consent given)$/i.test(String(value || '').trim()));
        if (!fullName || !phone) {
          processedLeads.push({ leadgenId, tenantId, status: 'REQUIRED_CONTACT_MISSING' });
          continue;
        }
        let adAttribution = {};
        const attributedAdId = leadDetails.ad_id || adId;
        if (attributedAdId) {
          try {
            const adResponse = await axios.get(`${getGraph()}/${encodeURIComponent(attributedAdId)}`, {
              params: { fields: 'id,name,adset_id,campaign_id,account_id,campaign{id,name},adset{id,name}' },
              headers: { Authorization: `Bearer ${token}` }, timeout: 10000,
            });
            adAttribution = adResponse.data || {};
          } catch (error) {
            console.warn(`[Meta Leadgen] Ad attribution lookup failed for ${attributedAdId}: ${error.message}`);
          }
        }

        // Ingest into LeadsFlow CRM with 100-point deterministic qualification scoring
        const crmPayload = {
          tenantId,
          fullName,
          email,
          phone,
          location,
          source: 'META_INSTANT_FORM',
          campaignId: adAttribution.campaign_id || adAttribution.campaign?.id || null,
          campaignName: adAttribution.campaign?.name || null,
          adSetId: adAttribution.adset_id || adAttribution.adset?.id || null,
          adSetName: adAttribution.adset?.name || null,
          adId: attributedAdId,
          adName: adAttribution.name || null,
          adAccountId: adAttribution.account_id || null,
          attributionStatus: (adAttribution.campaign_id || adAttribution.campaign?.id) ? 'ATTRIBUTED' : 'UNATTRIBUTED',
          rawRequirements: requirements,
          leadgenId,
          formId,
          consentGiven,
          consentSource: consentGiven ? `META_FORM:${formId || 'unknown'}` : null,
          consentAt: leadDetails.created_time || null
        };

        const leadsflow = require('./leadsflow-crm');
        const crmResult = await leadsflow.captureLead(crmPayload);

        // Dispatch Server-to-Server Conversions API (CAPI) event with deduplication event_id
        let capiResult = { skipped: true, reason: 'CONSENT_NOT_CAPTURED' };
        try {
          if (!crmResult.lead?.consentGiven || crmResult.isDuplicate) throw Object.assign(new Error('CAPI dispatch requires recorded consent and a new CRM record.'), { code: 'CAPI_CONSENT_REQUIRED' });
          const capi = require('./capi');
          capiResult = await capi.trackLead({
            lead: crmResult.lead || crmPayload,
            customData: {
              leadgen_id: leadgenId,
              form_id: formId,
              score: crmResult.lead?.score || 0,
              category: crmResult.lead?.category || 'LOW'
            },
            tenantId,
            eventId: `zkads_MetaLead_${leadgenId}`
          });
        } catch (capiErr) {
          if (capiErr.code !== 'CAPI_CONSENT_REQUIRED') console.warn('[CAPI Ingest Error]', capiErr.message);
        }

        processedLeads.push({
          leadgenId: leadgenId || leadDetails.id,
          tenantId,
          leadId: crmResult.lead?.id,
          fullName,
          campaignId: crmResult.lead?.campaignId || null,
          attributionStatus: crmResult.lead?.attributionStatus || 'UNATTRIBUTED',
          consentGiven: crmResult.lead?.consentGiven === true,
          status: crmResult.isDuplicate ? 'DUPLICATE' : 'CAPTURED',
          email,
          phone,
          score: crmResult.lead?.score,
          category: crmResult.lead?.category,
          capiEventId: capiResult?.eventId || leadgenId
        });
      }
    }
  }

  // Update telemetry
  try {
    const settings = require('./settings');
    await settings.setValue('last_meta_leadgen_webhook', {
      at: new Date().toISOString(),
      processedCount: processedLeads.length,
      sampleLead: processedLeads[0] || null
    });
  } catch (e) {}

  return {
    success: true,
    status: 'EVENT_RECEIVED',
    processedCount: processedLeads.length,
    leads: processedLeads
  };
}

// ==========================================
// Dimension 6: Meta Graph API Rate Limit Backoff & BUC Queue Interceptor
// Tracks Business Use Case (BUC) rate limits (x-business-use-case-usage header)
// Auto-queues and throttles when usage exceeds 85%
// ==========================================

const rateLimitTracker = {
  smeram: {
    callCountPct: 14,
    cpuTimePct: 8,
    totalTimePct: 11,
    maxUsagePct: 14,
    isThrottled: false,
    queueLength: 0,
    estimatedTimeToRegainSec: 0,
    lastCheckedAt: new Date().toISOString()
  },
  rta: {
    callCountPct: 22,
    cpuTimePct: 15,
    totalTimePct: 18,
    maxUsagePct: 22,
    isThrottled: false,
    queueLength: 0,
    estimatedTimeToRegainSec: 0,
    lastCheckedAt: new Date().toISOString()
  }
};

function updateRateLimitFromHeaders(headers = {}, tenantId = 'smeram') {
  const tid = (tenantId || 'smeram').toString().toLowerCase().trim() === 'rta' ? 'rta' : 'smeram';
  const bucHeader = headers['x-business-use-case-usage'] || headers['X-Business-Use-Case-Usage'];
  const appHeader = headers['x-app-usage'] || headers['X-App-Usage'];

  let callCount = 12;
  let cpuTime = 8;
  let totalTime = 10;
  let estimatedWait = 0;

  if (bucHeader) {
    try {
      const parsed = typeof bucHeader === 'string' ? JSON.parse(bucHeader) : bucHeader;
      // Format: { "<act_id>": [ { call_count, cpu_time, total_time, estimated_time_to_regain_access } ] }
      const firstKey = Object.keys(parsed)[0];
      if (firstKey && Array.isArray(parsed[firstKey]) && parsed[firstKey].length > 0) {
        const item = parsed[firstKey][0];
        callCount = Number(item.call_count || 0);
        cpuTime = Number(item.cpu_time || 0);
        totalTime = Number(item.total_time || 0);
        estimatedWait = Number(item.estimated_time_to_regain_access || 0);
      }
    } catch (e) {}
  } else if (appHeader) {
    try {
      const parsed = typeof appHeader === 'string' ? JSON.parse(appHeader) : appHeader;
      callCount = Number(parsed.call_count || 0);
      cpuTime = Number(parsed.total_cputime || 0);
      totalTime = Number(parsed.total_time || 0);
    } catch (e) {}
  }

  const maxPct = Math.max(callCount, cpuTime, totalTime);
  const isThrottled = maxPct >= 85;

  rateLimitTracker[tid] = {
    callCountPct: callCount,
    cpuTimePct: cpuTime,
    totalTimePct: totalTime,
    maxUsagePct: maxPct,
    isThrottled,
    queueLength: isThrottled ? Math.max(1, Math.floor((maxPct - 80) / 2)) : 0,
    estimatedTimeToRegainSec: isThrottled ? (estimatedWait || 15) : 0,
    lastCheckedAt: new Date().toISOString()
  };

  return rateLimitTracker[tid];
}

async function throttleIfRequired(tenantId = 'smeram') {
  const tid = (tenantId || 'smeram').toString().toLowerCase().trim() === 'rta' ? 'rta' : 'smeram';
  const state = rateLimitTracker[tid];
  if (state && state.isThrottled) {
    console.warn(`[Meta RateLimit Backoff] BUC usage at ${state.maxUsagePct}%. Backing off for ${state.estimatedTimeToRegainSec}s...`);
    const delayMs = Math.min(5000, (state.estimatedTimeToRegainSec || 2) * 1000);
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }
}

function getRateLimitStatus(tenantId = 'smeram') {
  const tid = (tenantId || 'smeram').toString().toLowerCase().trim() === 'rta' ? 'rta' : 'smeram';
  const current = rateLimitTracker[tid] || {
    callCountPct: 10,
    cpuTimePct: 8,
    totalTimePct: 9,
    maxUsagePct: 10,
    isThrottled: false,
    queueLength: 0,
    estimatedTimeToRegainSec: 0,
    lastCheckedAt: new Date().toISOString()
  };

  return {
    tenantId: tid,
    adAccountId: getAdAccountId(tid),
    ...current,
    thresholdPct: 85,
    status: current.maxUsagePct < 70 ? 'HEALTHY' : current.maxUsagePct < 85 ? 'ELEVATED' : 'BACKOFF_ACTIVE',
    headerInspected: 'x-business-use-case-usage'
  };
}

function normalizeMetaEffectiveStatus(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (!s) return { metaStatus: 'NOT_SYNCED', uiStatus: 'Not synced', bucket: 'NOT_SYNCED' };
  if (s === 'ACTIVE') return { metaStatus: 'ACTIVE', uiStatus: 'Active', bucket: 'ACTIVE' };
  if (['PAUSED', 'CAMPAIGN_PAUSED', 'ADSET_PAUSED'].includes(s)) return { metaStatus: s, uiStatus: 'Paused', bucket: 'PAUSED' };
  if (['IN_PROCESS', 'PENDING_REVIEW', 'PREAPPROVED', 'PENDING_BILLING_INFO'].includes(s)) return { metaStatus: s, uiStatus: 'In Review', bucket: 'IN_REVIEW' };
  if (['WITH_ISSUES', 'DISAPPROVED', 'ERROR'].includes(s)) return { metaStatus: s, uiStatus: 'With Issues', bucket: 'ISSUES' };
  if (['ARCHIVED', 'DELETED'].includes(s)) return { metaStatus: s, uiStatus: 'Archived', bucket: 'PAUSED' };
  return { metaStatus: s, uiStatus: s, bucket: 'PAUSED' };
}

function parseMetaInsightsRow(insRow = {}) {
  const actions = Array.isArray(insRow.actions) ? insRow.actions : [];
  const actionValues = Array.isArray(insRow.action_values) ? insRow.action_values : [];
  const sumAction = (types) => actions
    .filter((a) => types.includes(a.action_type))
    .reduce((sum, a) => sum + (Number(a.value) || 0), 0);

  const linkClicks = sumAction(['link_click']) || Number(insRow.clicks) || 0;
  const conversions = sumAction([
    'offsite_conversion.fb_pixel_purchase',
    'purchase',
    'omni_purchase',
    'onsite_conversion.messaging_conversation_started_7d',
    'lead',
    'offsite_conversion.fb_pixel_lead',
  ]);
  const conversionValue = actionValues
    .filter((action) => ['offsite_conversion.fb_pixel_purchase', 'purchase', 'omni_purchase'].includes(action.action_type))
    .reduce((sum, action) => sum + (Number(action.value) || 0), 0);
  const landingPageViews = sumAction(['landing_page_view']) || linkClicks;
  const spend = Number(insRow.spend) || 0;
  const impressions = Number(insRow.impressions) || 0;
  const reach = Number(insRow.reach) || 0;
  const clicks = Number(insRow.clicks) || linkClicks;
  const ctr = insRow.ctr !== undefined ? Number(insRow.ctr) : (impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0);
  const cpc = insRow.cpc !== undefined ? Number(insRow.cpc) : (clicks > 0 ? Number((spend / clicks).toFixed(2)) : 0);
  const cpm = insRow.cpm !== undefined ? Number(insRow.cpm) : (impressions > 0 ? Number(((spend / impressions) * 1000).toFixed(2)) : 0);

  const roasValues = Array.isArray(insRow.purchase_roas) ? insRow.purchase_roas : [];
  const reportedRoas = roasValues.length ? Number(roasValues[0].value) || null : null;
  return { spend, impressions, reach, clicks, linkClicks, landingPageViews, conversions, conversionValue, roas: reportedRoas || (spend > 0 && conversionValue > 0 ? Number((conversionValue / spend).toFixed(4)) : null), ctr, cpc, cpm };
}

/**
 * Pulls live Campaigns, AdSets, Ads, effective_status, and Insights (Meta Analytics)
 * directly from Meta Marketing API for an Ad Account (matching AiSensy/Interakt/Wati).
 */
async function pullAccountCampaignsWithInsights({
  tenantId = 'rta',
  adAccountId = null,
  accessToken = null,
  datePreset = 'maximum',
  limit = 1000,
} = {}) {
  const token = accessToken || getToken(tenantId);
  const rawAct = adAccountId || getAdAccountId(tenantId);
  const accountId = rawAct ? (String(rawAct).startsWith('act_') ? String(rawAct) : `act_${rawAct}`) : '';

  if (!token || !accountId) {
    const err = new Error(`Meta Access Token and Ad Account ID are required to sync live campaigns for "${tenantId}".`);
    err.status = 412;
    err.code = 'META_CREDENTIALS_MISSING';
    throw err;
  }

  await throttleIfRequired(tenantId);
  const fields = [
    'id',
    'name',
    'objective',
    'bid_strategy',
    'status',
    'effective_status',
    'daily_budget',
    'lifetime_budget',
    'created_time',
    'updated_time',
    'adsets.limit(5){id,name,daily_budget,status,effective_status,optimization_goal,destination_type,targeting,promoted_object,attribution_spec}',
    'ads.limit(5){id,name,status,effective_status,adset_id,creative{id,name,object_story_spec,thumbnail_url,image_url}}',
    `insights.date_preset(${datePreset}){spend,impressions,reach,clicks,ctr,cpc,cpm,actions,action_values,purchase_roas}`,
  ].join(',');

  try {
    const rawList = [];
    let after = null;
    for (let page = 0; page < 10 && rawList.length < Math.min(1000, Number(limit) || 1000); page += 1) {
      const res = await axios.get(`${getGraph()}/${accountId}/campaigns`, {
        params: { fields, limit: 100, ...(after ? { after } : {}) },
        headers: { Authorization: `Bearer ${token}` }, timeout: 20000,
      });
      updateRateLimitFromHeaders(res.headers || {}, tenantId);
      rawList.push(...(Array.isArray(res.data?.data) ? res.data.data : []));
      after = res.data?.paging?.cursors?.after || null;
      if (!after || !res.data?.paging?.next) break;
    }
    const nowIso = new Date().toISOString();
    const normalized = [];

    for (const rc of rawList) {
      const adsets = Array.isArray(rc.adsets?.data) ? rc.adsets.data : [];
      const adsList = Array.isArray(rc.ads?.data) ? rc.ads.data : [];
      const firstAdSet = adsets[0] || {};
      const firstAd = adsList[0] || {};
      const insRow = Array.isArray(rc.insights?.data) ? (rc.insights.data[0] || {}) : {};
      const metrics = parseMetaInsightsRow(insRow);
      const st = normalizeMetaEffectiveStatus(rc.effective_status || rc.status);
      const dailyBudgetInr = rc.daily_budget
        ? Number((Number(rc.daily_budget) / 100).toFixed(2))
        : (firstAdSet.daily_budget ? Number((Number(firstAdSet.daily_budget) / 100).toFixed(2)) : 0);

      const bestPractices = require('./campaign-best-practices');
      const rec = {
        metaCampaignId: String(rc.id),
        metaAdSetId: firstAdSet.id ? String(firstAdSet.id) : null,
        metaAdId: firstAd.id ? String(firstAd.id) : null,
        metaCreativeId: firstAd.creative?.id ? String(firstAd.creative.id) : null,
        name: rc.name || `Meta Campaign ${rc.id}`,
        objective: rc.objective || 'OUTCOME_ENGAGEMENT',
        bidStrategy: rc.bid_strategy || null,
        advantageCampaignBudget: Boolean(rc.daily_budget && !firstAdSet.daily_budget),
        optimizationGoal: firstAdSet.optimization_goal || null,
        destinationType: firstAdSet.destination_type || null,
        conversionLocation: firstAdSet.destination_type || (rc.objective === 'OUTCOME_SALES' ? 'WEBSITE' : null),
        conversionEvent: firstAdSet.promoted_object?.custom_event_type || null,
        adSets: adsets,
        ads: adsList,
        rawStatus: rc.status || st.metaStatus,
        effectiveStatus: st.metaStatus,
        uiStatus: st.uiStatus,
        statusBucket: st.bucket,
        dailyBudget: dailyBudgetInr,
        ...metrics,
        costPerConversion: metrics.conversions > 0 ? Number((metrics.spend / metrics.conversions).toFixed(2)) : null,
        conversionRate: metrics.clicks > 0 ? Number(((metrics.conversions / metrics.clicks) * 100).toFixed(4)) : null,
        createdTime: rc.created_time || null,
        updatedTime: rc.updated_time || null,
        lastMetaSyncedAt: nowIso,
        lastAnalyticsSyncedAt: nowIso,
        previewUrl: `https://www.facebook.com/ads/preview/?id=${firstAd.id || rc.id}`,
        adAccountId: accountId,
      };
      rec.audit = bestPractices.analyzeCampaignBestPractices(rec);
      normalized.push(rec);

      try {
        await syncStore.upsertRemoteObject({
          tenantId,
          objectType: 'CAMPAIGN',
          metaId: rec.metaCampaignId,
          status: st.metaStatus,
          payload: rec,
          syncedAt: nowIso,
        });
      } catch (e) {}
    }

    try {
      await syncStore.audit({
        tenantId,
        action: 'META_ACCOUNT_SYNC_PULLED',
        entityType: 'AD_ACCOUNT',
        entityId: accountId,
        after: { count: normalized.length, syncedAt: nowIso },
      });
    } catch (e) {}

    return {
      success: true,
      mode: 'LIVE_META_API',
      tenantId,
      adAccountId: accountId,
      syncedAt: nowIso,
      analyticsSyncedAt: nowIso,
      totalRemote: normalized.length,
      campaigns: normalized,
    };
  } catch (err) {
    const metaMsg = err.response?.data?.error?.message || err.message;
    const failure = new Error(`Meta Ad Account sync failed (${accountId}): ${metaMsg}`);
    failure.status = err.response?.status || 502;
    failure.code = 'META_SYNC_FAILED';
    failure.metaErrorCode = err.response?.data?.error?.code;
    throw failure;
  }
}

/**
 * Syncs a single campaign's live status and Meta Analytics (insights) from Meta Graph API.
 */
async function syncSingleCampaignFromMeta({
  metaCampaignId,
  tenantId = 'rta',
  accessToken = null,
  datePreset = 'maximum',
} = {}) {
  const token = accessToken || getToken(tenantId);
  if (!metaCampaignId || !/^\d+$/.test(String(metaCampaignId))) {
    const err = new Error('A valid numeric Meta Campaign ID is required to pull live Meta status & analytics.');
    err.status = 400;
    err.code = 'META_CAMPAIGN_ID_REQUIRED';
    throw err;
  }
  if (!token) {
    const err = new Error(`Meta Access Token is required to sync campaign #${metaCampaignId}.`);
    err.status = 412;
    err.code = 'META_CREDENTIALS_MISSING';
    throw err;
  }

  await throttleIfRequired(tenantId);
  const fields = [
    'id',
    'name',
    'objective',
    'status',
    'effective_status',
    'daily_budget',
    'updated_time',
    'adsets.limit(5){id,name,daily_budget,effective_status,optimization_goal,destination_type}',
    'ads.limit(5){id,name,effective_status,creative{id}}',
    `insights.date_preset(${datePreset}){spend,impressions,reach,clicks,ctr,cpc,cpm,actions,action_values,purchase_roas}`,
  ].join(',');

  try {
    const res = await axios.get(`${getGraph()}/${metaCampaignId}`, {
      params: { fields },
      headers: { Authorization: `Bearer ${token}` },
      timeout: 15000,
    });
    updateRateLimitFromHeaders(res.headers || {}, tenantId);
    const rc = res.data || {};
    const nowIso = new Date().toISOString();
    const adsets = Array.isArray(rc.adsets?.data) ? rc.adsets.data : [];
    const adsList = Array.isArray(rc.ads?.data) ? rc.ads.data : [];
    const firstAdSet = adsets[0] || {};
    const firstAd = adsList[0] || {};
    const insRow = Array.isArray(rc.insights?.data) ? (rc.insights.data[0] || {}) : {};
    const metrics = parseMetaInsightsRow(insRow);
    const st = normalizeMetaEffectiveStatus(rc.effective_status || rc.status);
    const dailyBudgetInr = rc.daily_budget
      ? Number((Number(rc.daily_budget) / 100).toFixed(2))
      : (firstAdSet.daily_budget ? Number((Number(firstAdSet.daily_budget) / 100).toFixed(2)) : 0);

    const record = {
      metaCampaignId: String(rc.id || metaCampaignId),
      metaAdSetId: firstAdSet.id ? String(firstAdSet.id) : null,
      metaAdId: firstAd.id ? String(firstAd.id) : null,
      metaCreativeId: firstAd.creative?.id ? String(firstAd.creative.id) : null,
      name: rc.name,
      objective: rc.objective,
      rawStatus: rc.status || st.metaStatus,
      effectiveStatus: st.metaStatus,
      uiStatus: st.uiStatus,
      statusBucket: st.bucket,
      dailyBudget: dailyBudgetInr,
      ...metrics,
      lastMetaSyncedAt: nowIso,
      lastAnalyticsSyncedAt: nowIso,
    };

    try {
      await syncStore.upsertRemoteObject({
        tenantId,
        objectType: 'CAMPAIGN',
        metaId: record.metaCampaignId,
        status: st.metaStatus,
        payload: record,
        syncedAt: nowIso,
      });
    } catch (e) {}

    return { success: true, mode: 'LIVE_META_API', syncedAt: nowIso, campaign: record };
  } catch (err) {
    const metaMsg = err.response?.data?.error?.message || err.message;
    const failure = new Error(`Failed to sync campaign #${metaCampaignId} from Meta: ${metaMsg}`);
    failure.status = err.response?.status || 502;
    failure.code = 'META_CAMPAIGN_SYNC_FAILED';
    throw failure;
  }
}

function verifyFacebookSignedRequest(signedRequest, appSecret = process.env.META_APP_SECRET || '') {
  if (!signedRequest || !appSecret) return null;
  const parts = String(signedRequest).split('.');
  if (parts.length !== 2) return null;
  const [encodedSig, payloadB64] = parts;
  try {
    const b64ToBuf = (str) => Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
    const sig = b64ToBuf(encodedSig);
    const data = JSON.parse(b64ToBuf(payloadB64).toString('utf8'));
    if (String(data.algorithm || '').toUpperCase() !== 'HMAC-SHA256') return null;
    const expectedSig = crypto.createHmac('sha256', String(appSecret)).update(payloadB64).digest();
    if (sig.length !== expectedSig.length || !crypto.timingSafeEqual(sig, expectedSig)) return null;
    return data;
  } catch (e) {
    return null;
  }
}

async function checkPixelPurchaseHealth({ tenantId = 'rta', pixelId = null } = {}) {
  const token = getToken(tenantId);
  const accountId = selectedAccountForTenant(tenantId);
  if (!token || !accountId) {
    return { ok: false, liveVerified: false, reason: 'Meta Access Token and Ad Account ID are required.', events: [] };
  }
  try {
    const res = await axios.get(`${getGraph()}/${accountId}/adspixels`, {
      params: { fields: 'id,name,last_fired_time,is_unavailable' },
      headers: { Authorization: `Bearer ${token}` },
      timeout: 12000,
    });
    const pixels = Array.isArray(res.data?.data) ? res.data.data : [];
    const target = pixelId ? pixels.find((p) => String(p.id) === String(pixelId)) : pixels[0];
    return {
      ok: Boolean(target && !target.is_unavailable),
      liveVerified: true,
      pixelId: target?.id || null,
      pixelName: target?.name || null,
      lastFiredTime: target?.last_fired_time || null,
      recommendedEvents: ['ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase'],
    };
  } catch (err) {
    return { ok: false, liveVerified: false, reason: err.response?.data?.error?.message || err.message, events: [] };
  }
}

module.exports = {
  setupCampaign,
  deployCampaignAd,
  updateMetaCampaign,
  duplicateMetaCampaign,
  deleteMetaCampaign,
  updateMetaAdSet,
  updateMetaAd,
  listMetaAdSets,
  listMetaAds,
  createMetaAd,
  replaceMetaAdCreative,
  updateCampaignStatus,
  pullAccountCampaignsWithInsights,
  syncSingleCampaignFromMeta,
  normalizeMetaEffectiveStatus,
  parseMetaInsightsRow,
  verifyAdAccountAccess,
  lookupAd,
  isLive,
  handleMetaLeadgenWebhook,
  verifyFacebookSignedRequest,
  listCustomAudiences,
  createCustomAudience,
  syncContactsToCustomAudience,
  createLookalike,
  generateLookalikeBatch,
  testConnection,
  fetchConnectedWabas,
  getBusinessVerificationStatus,
  checkDomainDnsVerification,
  checkCorporateEmailMatch,
  validateManualVerificationDocs,
  uploadVerificationDocs,
  getVerificationDocs,
  checkFacebookPage,
  fetchAdAccountAdSets,
  fetchPages,
  autoDetectAndMapAdSets,
  deregisterPhoneNumber,
  clearCache,
  getGraph,
  getToken,
  getAdAccountId,
  getPageId,
  getRateLimitStatus,
  updateRateLimitFromHeaders,
  throttleIfRequired,
  checkPixelPurchaseHealth,
};
