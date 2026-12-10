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

const send = (env, key, message) =>
  fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      ...(key && { 'Idempotency-Key': key }), // a retried function never sends the same email twice
    },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(8000),
  }).then((r) => { if (!r.ok) throw new Error(`resend ${r.status}`); });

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
  const env = process.env;
  const base = (env.URL || site.url).replace(/\/$/, '');
  const id = payload.id ? String(payload.id) : '';
  const tasks = [];

  if (env.RESEND_API_KEY && env.FROM_EMAIL) {
    const to = String(env.NOTIFY_EMAIL || '').split(',').map((s) => s.trim()).filter((s) => EMAIL.test(s));
    // faskefoods.com has no mailboxes, so a client's reply to the auto-reply goes to Brandon's inbox, not FROM_EMAIL.
    const replyTo = env.REPLY_TO || to[0] || env.FROM_EMAIL;
    if (to.length) {
      const m = inquiryEmail(lead, site, { base });
      tasks.push(
        send(env, id && `${id}-notify`, {
          from: sender(env.FROM_EMAIL, `${lead.name || 'New inquiry'} via ${site.businessName}`),
          to,
          ...(EMAIL.test(lead.email) && { reply_to: lead.email }), // Brandon hits Reply, it goes to the client
          ...m,
        }).catch((e) => { throw new Error(`notify: ${e.message}`); }),
      );
    }
    const verifiedDomain = !/@resend\.dev\s*>?\s*$/i.test(env.FROM_EMAIL);
    if (verifiedDomain && EMAIL.test(lead.email)) {
      const m = replyEmail(lead, site, { base });
      tasks.push(
        send(env, id && `${id}-reply`, {
          from: sender(env.FROM_EMAIL, `${site.chefName.split(' ')[0]} at ${site.businessName}`),
          to: [lead.email],
          reply_to: replyTo,
          ...m,
        }).catch((e) => { throw new Error(`auto-reply: ${e.message}`); }),
      );
    }
  }

  if (env.LEAD_WEBHOOK_URL?.startsWith('https://')) {
    const body = JSON.stringify(lead);
    const headers = { 'Content-Type': 'application/json' };
    if (env.LEAD_WEBHOOK_SECRET) headers['X-Faske-Signature'] = createHmac('sha256', env.LEAD_WEBHOOK_SECRET).update(body).digest('hex');
    tasks.push(
      fetch(env.LEAD_WEBHOOK_URL, { method: 'POST', headers, body, signal: AbortSignal.timeout(8000) })
        .then((r) => { if (!r.ok) throw new Error(`webhook ${r.status}`); }),
    );
  }

  const results = await Promise.allSettled(tasks);
  // Log failures without personal data; the submission itself is always safe in Netlify Forms.
  results.filter((r) => r.status === 'rejected').forEach((r) => console.error('submission-created:', r.reason?.message));
  return { statusCode: 200, body: 'ok' };
};
