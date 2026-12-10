/**
 * Runs automatically after every Netlify Forms submission (Netlify calls functions named "submission-created").
 * Netlify has already stored the submission and run its spam filter. This adds the business tools, each one
 * switched on by setting its environment variables in Netlify (Project configuration > Environment variables):
 *
 *   1. Brandon's "new inquiry" email: the lead at a glance, with one-tap Reply / Call / Text and a reply draft.
 *        RESEND_API_KEY   API key from resend.com (the free plan is plenty)
 *        FROM_EMAIL       e.g. "Faske Foods <hello@faskefoods.com>" (domain verified in Resend). Before the domain
 *                         is verified, "Faske Foods <onboarding@resend.dev>" works for NOTIFY_EMAIL only, as long
 *                         as NOTIFY_EMAIL is the address the Resend account was created with.
 *        NOTIFY_EMAIL     where inquiries go, e.g. Brandon's inbox (several: separate with commas)
 *   2. A warm auto-reply to the client, so they know their note arrived. Sent when FROM_EMAIL is on a verified
 *      domain (not resend.dev).
 *        REPLY_TO         optional, where client replies go (defaults to the first NOTIFY_EMAIL, then FROM_EMAIL)
 *   3. A copy of the lead sent to a CRM, spreadsheet or automation tool (HubSpot, Airtable, Google Sheets,
 *      Notion, Zapier, Make…) as JSON.
 *        LEAD_WEBHOOK_URL     the tool's incoming-webhook URL
 *        LEAD_WEBHOOK_SECRET  optional, sent as the X-Faske-Signature HMAC-SHA256 header so the receiver can verify it
 *
 * With none set, this function does nothing. Secrets never live in the repository.
 * The email designs live in netlify/lib/inquiry.mjs; preview them with `npm run emails`.
 */
import { createHmac } from 'node:crypto';
import { normalize, inquiryEmail, replyEmail, sender, EMAIL } from '../lib/inquiry.mjs';
import site from '../lib/site-content.json' with { type: 'json' };

// Netlify values pasted with their quotes ("Faske Foods <hello@…>") still work.
const clean = (v) => String(v ?? '').trim().replace(/^(['"])(.*)\1$/, '$2').trim();
const KEYS = ['RESEND_API_KEY', 'FROM_EMAIL', 'NOTIFY_EMAIL', 'REPLY_TO', 'LEAD_WEBHOOK_URL', 'LEAD_WEBHOOK_SECRET', 'URL'];
// Resend's error messages can name addresses; keep them out of the logs.
const redact = (s) => String(s).replace(/[^\s"'<>(),:;]+@[^\s"'<>(),:;]+/g, '[email]').slice(0, 300);

const send = async (env, key, message) => {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      ...(key && { 'Idempotency-Key': key }), // a retried function never sends the same email twice
    },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) {
    const detail = await r.json().then((j) => j.message || j.name, () => '');
    throw new Error(`Resend said ${r.status}${detail ? `: ${redact(detail)}` : ''}`);
  }
};

export const handler = async (event) => {
  let payload;
  try {
    ({ payload } = JSON.parse(event.body || '{}'));
  } catch {
    return { statusCode: 400, body: 'bad payload' };
  }
  if (!payload?.data) return { statusCode: 200, body: 'ignored' };
  const form = payload.form_name;
  if (form !== 'inquiry') return { statusCode: 200, body: 'ignored' };
  if (payload.data['bot-field']) return { statusCode: 200, body: 'spam' };

  const lead = normalize(form, payload.data, payload.created_at, site);
  const env = Object.fromEntries(KEYS.map((k) => [k, clean(process.env[k])]));
  const base = (env.URL || site.url).replace(/\/$/, '');
  const id = payload.id ? String(payload.id) : '';
  const tasks = []; // [label, promise]
  const notes = []; // what happened, for Netlify > Logs > Functions (no personal data)

  if (!env.RESEND_API_KEY || !env.FROM_EMAIL) {
    notes.push('emails off: set RESEND_API_KEY and FROM_EMAIL, then redeploy');
  } else {
    const to = env.NOTIFY_EMAIL.split(',').map((s) => s.trim()).filter((s) => EMAIL.test(s));
    // faskefoods.com has no mailboxes, so a client's reply to the auto-reply goes to Brandon's inbox, not FROM_EMAIL.
    const replyTo = env.REPLY_TO || to[0] || env.FROM_EMAIL;
    if (to.length) {
      const m = inquiryEmail(lead, site, { base });
      tasks.push(['Brandon email', send(env, id && `${id}-notify`, {
        from: sender(env.FROM_EMAIL, `${lead.name || 'New inquiry'} via ${site.businessName}`),
        to,
        ...(EMAIL.test(lead.email) && { reply_to: lead.email }), // Brandon hits Reply, it goes to the client
        ...m,
      })]);
    } else {
      notes.push('Brandon email skipped: NOTIFY_EMAIL is missing or not an email address');
    }
    const testSender = /@resend\.dev\s*>?$/i.test(env.FROM_EMAIL);
    if (testSender) {
      notes.push('auto-reply skipped: FROM_EMAIL uses resend.dev (verify the domain in Resend, then use it)');
    } else if (!EMAIL.test(lead.email)) {
      notes.push('auto-reply skipped: no valid client email');
    } else {
      const m = replyEmail(lead, site, { base });
      tasks.push(['auto-reply', send(env, id && `${id}-reply`, {
        from: sender(env.FROM_EMAIL, `${site.chefName.split(' ')[0]} at ${site.businessName}`),
        to: [lead.email],
        reply_to: replyTo,
        ...m,
      })]);
    }
  }

  if (env.LEAD_WEBHOOK_URL.startsWith('https://')) {
    const body = JSON.stringify(lead);
    const headers = { 'Content-Type': 'application/json' };
    if (env.LEAD_WEBHOOK_SECRET) headers['X-Faske-Signature'] = createHmac('sha256', env.LEAD_WEBHOOK_SECRET).update(body).digest('hex');
    tasks.push(['webhook', fetch(env.LEAD_WEBHOOK_URL, { method: 'POST', headers, body, signal: AbortSignal.timeout(8000) })
      .then((r) => { if (!r.ok) throw new Error(`webhook answered ${r.status}`); })]);
  }

  const results = await Promise.allSettled(tasks.map(([, p]) => p));
  const done = results.map((r, i) => `${tasks[i][0]} ${r.status === 'fulfilled' ? 'sent' : `failed (${r.reason?.message})`}`);
  // One line per inquiry in Netlify > Logs > Functions. The submission itself is always safe in Netlify Forms.
  (results.some((r) => r.status === 'rejected') ? console.error : console.log)(`submission-created: ${[...done, ...notes].join('; ')}`);
  return { statusCode: 200, body: 'ok' };
};
