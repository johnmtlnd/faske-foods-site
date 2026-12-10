/**
 * The two emails an inquiry sends, and the cleanup they share.
 *
 *   inquiryEmail(lead, site, { base })  to Brandon: the lead at a glance, with a ready-to-send reply draft
 *   replyEmail(lead, site, { base })    to the client: "your note arrived", and what happens next
 *
 * Used by netlify/functions/submission-created.mjs, scripts/serve.mjs (local preview) and scripts/email-samples.mjs
 * (design review). `site` is netlify/lib/site-content.json, generated at build time from the /admin content, so
 * Brandon's edits (service names, "What happens next" steps, links) flow into the emails.
 *
 * Email apps ignore most modern CSS, so the layout is tables and inline styles, system fonts, and a PNG logo.
 * Everything a visitor typed is HTML-escaped, and links built from it are URL-encoded.
 */

export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const clip = (s, n = 2000) => String(s ?? '').slice(0, n);
export const EMAIL = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;
const line = (s) => String(s ?? '').replace(/[\r\n\t]+/g, ' ').trim();

/** Netlify's submission data → one tidy lead. Accepts `services[]` as an array or a comma-joined string. */
export function normalize(form, d, createdAt, site = {}) {
  const raw = d['services[]'] ?? d.services ?? [];
  let services = raw;
  if (!Array.isArray(raw)) {
    const known = (site.services || []).filter((t) => String(raw).includes(t));
    services = known.length ? known : String(raw).split(/\s*,\s*/);
  }
  return {
    form,
    received_at: createdAt,
    name: clip(line(d.name), 120),
    email: clip(line(d.email), 200),
    phone: clip(line(d.phone), 40),
    services: services.map((s) => clip(line(s), 80)).filter(Boolean).slice(0, 6),
    neighborhood: clip(line(d.neighborhood), 120),
    days_per_week: clip(line(d.days_per_week), 4),
    household_size: clip(line(d.household_size), 4),
    dinner_party_date: clip(line(d.dinner_party_date), 20),
    guests: clip(line(d.guests), 6),
    due_date: clip(line(d.due_date), 20),
    message: clip(d.message, 4000).trim(),
    referral: clip(line(d.referral), 120),
    source: {
      utm_source: clip(line(d.utm_source), 100),
      utm_medium: clip(line(d.utm_medium), 100),
      utm_campaign: clip(line(d.utm_campaign), 100),
      landing_page: clip(line(d.landing_page), 200),
      referrer: clip(line(d.referrer), 200),
    },
  };
}

/** `"Sam Rivera via Faske Foods" <hello@faskefoods.com>`, from FROM_EMAIL's address and a display name. */
export function sender(fromEmail, displayName) {
  const m = String(fromEmail).match(/<([^>]+)>/);
  const address = (m ? m[1] : String(fromEmail)).trim();
  const name = line(displayName).replace(/["\\<>,;:@]/g, '').slice(0, 64).trim();
  return name ? `"${name}" <${address}>` : address;
}

// ---------- Dates (Brandon is in New York) ----------

const TZ = 'America/New_York';
const day = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T12:00:00Z`) : null);
const fmt = (d, o) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }).format(d);
const received = (lead) => {
  const d = new Date(lead.received_at || Date.now());
  return Number.isNaN(d.getTime()) ? new Date() : d;
};
const todayIn = (d) => day(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d));

/** Distance from today to a date: { n: whole days, span: "9 weeks", text: "in 9 weeks" | "3 days ago" | "tomorrow" } */
function until(date, today) {
  const n = Math.round((date - today) / 864e5);
  const a = Math.abs(n);
  const span = a === 1 ? '1 day' : a < 14 ? `${a} days` : a < 61 ? `${Math.round(a / 7)} weeks` : `about ${Math.round(a / 30.44)} months`;
  const text = n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${span}` : `${span} ago`;
  return { n, span, text };
}

// ---------- What the lead is asking for ----------

const firstName = (name) => line(name).split(/\s+/)[0] || '';
const plural = (n, one, many) => (String(n) === '1' ? one : many);
const joinAnd = (a) => (a.length < 3 ? a.join(' and ') : `${a.slice(0, -1).join(', ')}, and ${a.at(-1)}`);

function kinds(lead) {
  const t = lead.services.join(' ').toLowerCase();
  const k = [];
  if (lead.dinner_party_date || lead.guests || /dinner|party|event/.test(t)) k.push('dinner');
  if (lead.days_per_week || lead.household_size || /meal prep|weekly/.test(t)) k.push('mealprep');
  if (lead.due_date || /postpartum|baby/.test(t)) k.push('postpartum');
  return k;
}

/** Short phrases for the subject line and the reply draft. */
function asks(lead, today) {
  const date = day(lead.dinner_party_date);
  const due = day(lead.due_date);
  const born = due && until(due, today).n < 0;
  const short = { month: 'short', day: 'numeric' };
  return kinds(lead).map((k) => {
    if (k === 'dinner') {
      const who = lead.guests ? ` for ${lead.guests}` : '';
      return {
        kind: k,
        subject: `Dinner party${who}${date ? `, ${fmt(date, { weekday: 'short', ...short })}` : ''}`,
        phrase: `a dinner party${who}${date ? ` on ${fmt(date, { weekday: 'long', month: 'long', day: 'numeric' })}` : ''}`,
      };
    }
    if (k === 'mealprep') {
      return {
        kind: k,
        subject: lead.days_per_week ? `Meal prep, ${lead.days_per_week} ${plural(lead.days_per_week, 'day', 'days')} a week` : 'Weekly meal prep',
        phrase: `weekly meal prep${lead.household_size ? ` for your household of ${lead.household_size}` : ''}`,
      };
    }
    return {
      kind: k,
      born,
      subject: due ? `Postpartum meals, ${born ? 'baby born' : 'due'} ${fmt(due, short)}` : 'Postpartum meals',
      phrase: 'postpartum meals',
    };
  });
}

/** The big-number tiles at the top of Brandon's email. */
function facts(lead, site, today) {
  const out = [];
  const date = day(lead.dinner_party_date);
  if (date) out.push({ big: fmt(date, { month: 'short', day: 'numeric' }), small: `${fmt(date, { weekday: 'long' })}, ${until(date, today).text}` });
  if (lead.guests) {
    const low = site.minimumGuests && Number(lead.guests) < site.minimumGuests;
    out.push({ big: lead.guests, small: plural(lead.guests, 'guest', 'guests') + (low ? ` (your minimum is ${site.minimumGuests})` : '') });
  }
  if (lead.days_per_week) out.push({ big: lead.days_per_week, small: `${plural(lead.days_per_week, 'day', 'days')} a week` });
  if (lead.household_size) out.push({ big: lead.household_size, small: plural(lead.household_size, 'person at home', 'people at home') });
  const due = day(lead.due_date);
  if (due) {
    const u = until(due, today);
    out.push({ big: fmt(due, { month: 'short', day: 'numeric' }), small: u.n < 0 ? `baby born, ${u.span} old` : `due date, ${u.text}` });
  }
  if (lead.neighborhood) out.push({ big: lead.neighborhood, small: 'neighborhood' });
  return out;
}

const PAGES = { '/': 'Home', '/story/': 'Story', '/services/': 'Services', '/gallery/': 'Gallery' };
function sources(lead, site) {
  const s = lead.source;
  const own = (() => { try { return new URL(site.url).hostname.replace(/^www\./, ''); } catch { return ''; } })();
  const out = [];
  if (lead.referral) out.push(['Their answer', lead.referral]);
  if (s.utm_source) out.push(['Link tag', [s.utm_source, s.utm_medium, s.utm_campaign].filter(Boolean).join(' · ')]);
  try {
    const host = new URL(s.referrer).hostname.replace(/^(www|m|l|lm)\./, '');
    if (host && host !== own) out.push(['Came from', host]);
  } catch { /* no referrer: typed in, bookmarked, or an app */ }
  if (s.landing_page) {
    const path = s.landing_page.split(/[?#]/)[0];
    out.push(['First page', PAGES[path] || path]);
  }
  return out;
}

function draftReply(lead, site, today) {
  const a = asks(lead, today);
  const hi = firstName(lead.name) || 'there';
  const me = firstName(site.chefName) || '';
  const pp = a.find((x) => x.kind === 'postpartum');
  const congrats = pp ? (pp.born ? 'Congratulations on your new arrival! ' : 'Congratulations! ') : '';
  const about = a.length ? ` about ${joinAnd(a.map((x) => x.phrase))}` : '';
  const ask = {
    dinner: 'To start planning, could you tell me a little about the occasion, your guests, and any allergies or dietary needs?',
    mealprep: 'To start planning, could you tell me about the foods your household loves, anything you avoid, and which days work best?',
    postpartum: 'To start planning, could you tell me about anything you’re craving or avoiding, any dietary needs, and when you’d like meals to start?',
  };
  return [
    `Hi ${hi},`,
    '',
    `${congrats}Thank you so much for reaching out${about}. I’d love to cook for you.`,
    '',
    a.length === 1 ? ask[a[0].kind] : 'To start planning, could you tell me a little more about what you have in mind, plus any allergies or dietary needs?',
    ...(lead.phone ? ['', 'If it’s easier to talk it through, I’m happy to give you a call. Just let me know a good time.'] : []),
    '',
    'Talk soon,',
    me,
  ].join('\n');
}

// ---------- Shared look ----------

const C = { page: '#F7EEDB', card: '#FFFAED', hunter: '#2B411B', sand: '#E0D0AC', sand200: '#EBDDC1', ochre: '#A86F00', ink: '#111111', muted: '#525252', white: '#FFFFFF' };
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const type = (size, lh, { serif = false, weight = 400, color = C.ink, extra = '' } = {}) =>
  `font-family:${serif ? SERIF : SANS};font-size:${size}px;line-height:${lh}px;font-weight:${weight};color:${color};${extra}`;
const eyebrow = (color) => type(12, 16, { weight: 600, color, extra: 'letter-spacing:.12em;text-transform:uppercase;' });
const rule = `<tr><td style="padding:0;border-top:1px solid ${C.sand200};font-size:0;line-height:0">&nbsp;</td></tr>`;
const button = (href, label, primary = true) =>
  `<a class="btn${primary ? '' : ' btn2'}" href="${esc(href)}" style="display:inline-block;margin:0 8px 10px 0;padding:15px 26px;border-radius:16px;text-decoration:none;${
    primary ? `background:${C.ink};border:1.5px solid ${C.ink};` : `background:transparent;border:1.5px solid ${C.ink};`
  }${type(16, 20, { weight: 600, color: primary ? C.white : C.ink })}">${esc(label)}</a>`;
const rows = (pairs) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${pairs
    .map(
      ([k, v]) =>
        `<tr><td valign="top" width="120" style="padding:6px 12px 6px 0;${type(14, 22, { color: C.muted })}">${esc(k)}</td><td valign="top" style="padding:6px 0;${type(16, 22)}">${v}</td></tr>`,
    )
    .join('')}</table>`;

function shell({ title, preheader, base, siteName, tag, band, body, footer }) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
<title>${esc(title)}</title>
<style>
body{margin:0;padding:0;background:${C.page};-webkit-text-size-adjust:100%}
a{color:${C.hunter}}
@media (max-width:620px){
.wrap{padding:20px 10px 32px!important}
.pad{padding-left:24px!important;padding-right:24px!important}
.padt{padding-left:16px!important;padding-right:16px!important}
.h1{font-size:32px!important;line-height:38px!important}
.tile{display:block!important;width:auto!important;margin-bottom:8px!important}
.btn{display:block!important;margin-right:0!important;text-align:center!important}
.btn2{display:inline-block!important;width:48%!important;box-sizing:border-box!important;padding-left:0!important;padding-right:0!important}
.tile{padding:12px 16px!important}
.big{font-size:22px!important;line-height:28px!important}
}
</style></head>
<body style="margin:0;padding:0;background:${C.page}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}${'&#8199;&#65279;&#847; '.repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page}"><tr><td class="wrap" align="center" style="padding:32px 16px 48px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="padding:0 4px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="48" valign="middle"><img src="${esc(base)}/apple-touch-icon.png" width="40" height="40" alt="" style="display:block;border:0;border-radius:10px"></td>
<td valign="middle" style="${type(19, 24, { serif: true, color: C.hunter })}">${esc(siteName)}</td>
<td valign="middle" align="right" style="${type(13, 18, { color: C.muted })}">${esc(tag)}</td>
</tr></table></td></tr>
<tr><td style="background:${C.card};border-radius:24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td class="pad" style="background:${C.hunter};border-radius:24px 24px 0 0;padding:30px 40px 30px">${band}</td></tr>
${body}
</table></td></tr>
<tr><td style="padding:20px 8px 0;${type(13, 20, { color: C.muted })}">${footer}</td></tr>
</table></td></tr></table>
</body></html>`;
}

// ---------- To Brandon ----------

export function inquiryEmail(lead, site, { base = site.url } = {}) {
  const when = received(lead);
  const today = todayIn(when);
  const first = firstName(lead.name) || 'them';
  const a = asks(lead, today);
  const tiles = facts(lead, site, today);
  const where = sources(lead, site);
  const sentAt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(when);
  const subject = clip(line(`New inquiry: ${lead.name || 'someone'}${a.length ? ` · ${a.map((x) => x.subject).join(' + ')}` : ''}`), 140);
  const preheader = lead.message ? clip(line(lead.message), 120) : a.map((x) => x.subject).join(' + ') || 'Someone sent an inquiry from your website.';

  const okEmail = EMAIL.test(lead.email);
  const mail = (s) => s.replace(/[?#&%]/g, encodeURIComponent);
  const reply = okEmail
    ? `mailto:${mail(lead.email)}?subject=${encodeURIComponent(`Your inquiry with ${site.businessName}`)}&body=${encodeURIComponent(draftReply(lead, site, today).replace(/\n/g, '\r\n'))}`
    : '';
  const tel = lead.phone.replace(/[^\d+]/g, '');
  const hasTel = tel.replace(/\D/g, '').length >= 7;

  const tileRows = [];
  const per = tiles.length > 3 ? 2 : tiles.length;
  for (let i = 0; i < tiles.length; i += per) tileRows.push(tiles.slice(i, i + per));
  const tileHtml = tiles.length
    ? `<tr><td class="padt" style="padding:20px 32px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="8" style="border-collapse:separate">${tileRows
        .map(
          (r) =>
            `<tr>${r
              .map(
                (t) =>
                  `<td class="tile" valign="top" width="${Math.floor(100 / per)}%" style="background:${C.page};border-radius:16px;padding:16px 18px">` +
                  `<div class="big" style="${type(26, 32, { serif: true, color: C.hunter })}">${esc(t.big)}</div>` +
                  `<div style="${type(13, 18, { weight: 500, color: C.muted, extra: 'margin-top:4px;' })}">${esc(t.small)}</div></td>`,
              )
              .join('')}</tr>`,
        )
        .join('')}</table></td></tr>`
    : '';

  const words = lead.message
    ? `<tr><td class="pad" style="padding:20px 40px 0"><div style="background:${C.white};border:1px solid ${C.sand200};border-radius:16px;padding:20px 22px">` +
      `<div style="${eyebrow(C.ochre)}">In ${esc(first)}’s words</div>` +
      `<div style="${type(18, 28, { serif: true, extra: 'margin-top:10px;' })}">${esc(lead.message).replace(/\r?\n/g, '<br>')}</div></div></td></tr>`
    : '';

  const actions =
    `<tr><td class="pad" style="padding:28px 40px 18px">` +
    (reply ? button(reply, `Reply to ${first}`) : '') +
    (hasTel ? `${button(`tel:${tel}`, 'Call', false)} ${button(`sms:${tel}`, 'Text', false)}` : '') +
    (reply ? `<div style="${type(14, 21, { color: C.muted, extra: 'margin-top:4px;' })}">“Reply” opens a draft written in your voice. Change anything you like, or just hit Reply on this email.</div>` : '') +
    `</td></tr>`;

  const contact = [
    okEmail ? ['Email', `<a href="mailto:${esc(mail(lead.email))}" style="color:${C.hunter}">${esc(lead.email)}</a>`] : ['Email', esc(lead.email) || '—'],
    ...(lead.phone ? [['Phone', hasTel ? `<a href="tel:${esc(tel)}" style="color:${C.hunter}">${esc(lead.phone)}</a>` : esc(lead.phone)]] : []),
    ...(lead.services.length ? [['Interested in', esc(lead.services.join(', '))]] : []),
    ['Sent', esc(sentAt)],
  ];

  const html = shell({
    title: subject,
    preheader,
    base,
    siteName: site.businessName,
    tag: 'New inquiry',
    band:
      `<div style="${eyebrow(C.sand)}">${esc(lead.services.join(' · ') || 'New inquiry')}</div>` +
      `<h1 class="h1" style="margin:10px 0 0;${type(38, 44, { serif: true, color: C.card })}">${esc(lead.name || 'Someone')}</h1>` +
      `<div style="${type(15, 22, { color: C.sand, extra: 'margin-top:8px;' })}">${esc(a.length ? `Would love ${joinAnd(a.map((x) => x.phrase))}` : 'Sent you an inquiry')}</div>`,
    body:
      tileHtml +
      words +
      actions +
      rule +
      `<tr><td class="pad" style="padding:22px 40px 8px"><div style="${eyebrow(C.ochre)};margin-bottom:6px">Contact</div>${rows(contact)}</td></tr>` +
      `<tr><td class="pad" style="padding:14px 40px 34px;border-radius:0 0 24px 24px"><div style="${eyebrow(C.ochre)};margin-bottom:6px">How ${esc(first)} found you</div>${
        where.length ? rows(where.map(([k, v]) => [k, esc(v)])) : `<div style="${type(16, 22, { color: C.muted })}">Not recorded. They may have typed your address in directly.</div>`
      }</td></tr>`,
    footer: `Sent by your website’s inquiry form. Every inquiry is also saved in Netlify Forms.`,
  });

  const text = [
    `New inquiry from ${lead.name || 'someone'}`,
    a.length ? `Would love ${joinAnd(a.map((x) => x.phrase))}` : '',
    '',
    ...tiles.map((t) => `${t.big}: ${t.small}`),
    '',
    lead.message ? `In ${first}’s words:\n${lead.message}\n` : '',
    `Email: ${lead.email}`,
    lead.phone ? `Phone: ${lead.phone}` : '',
    lead.services.length ? `Interested in: ${lead.services.join(', ')}` : '',
    `Sent: ${sentAt}`,
    '',
    `How ${first} found you:`,
    ...(where.length ? where.map(([k, v]) => `${k}: ${v}`) : ['Not recorded']),
    '',
    'Hit Reply to write back.',
  ]
    .filter((l, i, all) => l !== '' || all[i - 1] !== '')
    .join('\n');

  return { subject, html, text };
}

// ---------- To the client ----------

/** A first name safe to repeat back. The form is public, so anything that looks like a link or address is dropped. */
const safeFirst = (name) => {
  const f = firstName(name);
  return f.length <= 30 && !/[/:@.<>\\]|www/i.test(f) ? f : '';
};

export function replyEmail(lead, site, { base = site.url } = {}) {
  const first = safeFirst(lead.name);
  // Only echo services that really exist, never free text from the form.
  const services = lead.services.filter((s) => (site.services || []).includes(s));
  const me = firstName(site.chefName);
  const subject = `Thanks for reaching out to ${site.businessName}`;
  const intro = `Your note${services.length ? ` about ${joinAnd(services)}` : ''} arrived safely. I read every inquiry myself, and I’ll be in touch personally soon.`;
  const steps = (site.nextSteps || []).filter(Boolean);
  const links = [site.instagram && ['Instagram', site.instagram], site.substack && ['Substack', site.substack]].filter(Boolean);
  const host = (() => { try { return new URL(base).host; } catch { return base; } })();

  const html = shell({
    title: subject,
    preheader: intro,
    base,
    siteName: site.businessName,
    tag: site.city ? `${site.city}, New York` : '',
    band: `<h1 class="h1" style="margin:0;${type(38, 44, { serif: true, color: C.card })}">Thanks${first ? `, ${esc(first)}` : ''}.</h1>`,
    body:
      `<tr><td class="pad" style="padding:28px 40px 4px"><p style="margin:0;${type(18, 28, { serif: true })}">${
        services.length ? esc(intro).replace(esc(joinAnd(services)), `<strong>${esc(joinAnd(services))}</strong>`) : esc(intro)
      }</p></td></tr>` +
      (steps.length
        ? `<tr><td class="pad" style="padding:24px 40px 4px"><div style="${eyebrow(C.ochre)};margin-bottom:10px">What happens next</div>` +
          `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${steps
            .map(
              (s, i) =>
                `<tr><td valign="top" width="40" style="padding:6px 0"><div style="width:28px;height:28px;border-radius:14px;background:${C.page};text-align:center;${type(15, 28, { serif: true, color: C.hunter })}">${i + 1}</div></td>` +
                `<td valign="top" style="padding:8px 0;${type(16, 24)}">${esc(s)}</td></tr>`,
            )
            .join('')}</table></td></tr>`
        : '') +
      `<tr><td class="pad" style="padding:24px 40px 8px"><p style="margin:0 0 16px;${type(16, 24)}">In the meantime, here’s a taste of what’s been coming out of the kitchen lately.</p>` +
      button(`${base}/gallery/`, 'See recent dishes') +
      (links.length
        ? `<div style="${type(14, 22, { color: C.muted, extra: 'margin-top:6px;' })}">Or follow along on ${links
            .map(([k, u]) => `<a href="${esc(u)}" style="color:${C.hunter}">${k}</a>`)
            .join(' and ')}.</div>`
        : '') +
      `</td></tr>` +
      `<tr><td class="pad" style="padding:20px 40px 36px;border-radius:0 0 24px 24px"><p style="margin:0;${type(18, 28, { serif: true })}">Talk soon,<br><span style="font-style:italic;color:${C.hunter}">${esc(me)}</span></p></td></tr>`,
    footer:
      `${esc(site.businessName)} · ${esc(site.city || '')}, New York · <a href="${esc(base)}" style="color:${C.muted}">${esc(host)}</a><br>` +
      `You’re getting this because this address was used to send an inquiry on ${esc(host)}. If that wasn’t you, you can ignore this email.`,
  });

  const text = [
    `Thanks${first ? `, ${first}` : ''}.`,
    '',
    intro,
    ...(steps.length ? ['', 'What happens next:', ...steps.map((s, i) => `${i + 1}. ${s}`)] : []),
    '',
    `In the meantime, see recent dishes: ${base}/gallery/`,
    ...links.map(([k, u]) => `${k}: ${u}`),
    '',
    'Talk soon,',
    me,
    '',
    '--',
    `${site.businessName}, ${site.city || ''}, New York`,
    `You’re getting this because this address was used to send an inquiry on ${host}. If that wasn’t you, you can ignore this email.`,
  ].join('\n');

  return { subject, html, text };
}
