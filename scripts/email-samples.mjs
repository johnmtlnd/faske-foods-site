// Renders the inquiry emails with sample leads into ./email-preview for design review.
// Usage: npm run emails  (builds first, because the emails use the site's content)
import { mkdirSync, writeFileSync, readFileSync, copyFileSync, rmSync } from 'node:fs';
import { normalize, inquiryEmail, replyEmail, sender } from '../netlify/lib/inquiry.mjs';

const out = new URL('../email-preview/', import.meta.url).pathname;
const site = JSON.parse(readFileSync(new URL('../netlify/lib/site-content.json', import.meta.url), 'utf8'));
const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const [dinner, mealPrep, postpartum] = site.services.length >= 3 ? [
  site.services.find((s) => /dinner/i.test(s)), site.services.find((s) => /meal prep/i.test(s)), site.services.find((s) => /postpartum/i.test(s)),
] : site.services;

// Sample people only: example.com addresses and 555 numbers.
const samples = [
  {
    file: 'brandon-dinner-party.html',
    title: 'Dinner party inquiry',
    data: {
      name: 'Sam Rivera', email: 'sam@example.com', phone: '(718) 555-0142', 'services[]': [dinner], neighborhood: 'Park Slope',
      dinner_party_date: inDays(66), guests: '8',
      message: 'We’re celebrating our tenth anniversary with close friends. One guest is vegan and another can’t have nuts. We’d love something seasonal and a little playful, maybe family style?',
      referral: 'Instagram', utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'bio', referrer: 'https://l.instagram.com/', landing_page: '/?utm_source=instagram',
    },
  },
  {
    file: 'brandon-meal-prep.html',
    title: 'Meal prep inquiry',
    data: {
      name: 'Priya Shah', email: 'priya@example.com', 'services[]': [mealPrep], neighborhood: 'Carroll Gardens', days_per_week: '3', household_size: '4',
      message: 'Two busy parents and two picky kids (7 and 10). One of us is gluten free. We’d love dinners we can heat up on weeknights.',
      referral: 'A friend or past client', landing_page: '/services/',
    },
  },
  {
    file: 'brandon-postpartum.html',
    title: 'Postpartum and meal prep inquiry',
    data: {
      name: 'Jordan Lee', email: 'jordan@example.com', phone: '347-555-0199', 'services[]': [postpartum, mealPrep], neighborhood: 'Fort Greene', due_date: inDays(40), days_per_week: '2',
      message: 'Our first baby is due soon. We’d love warm, nourishing meals for the first month, then maybe keep going with weekly meal prep.',
      referral: 'An AI assistant (ChatGPT, Claude, Perplexity…)', referrer: 'https://chatgpt.com/', landing_page: '/services/',
    },
  },
];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
copyFileSync(new URL('../public/apple-touch-icon.png', import.meta.url), `${out}apple-touch-icon.png`);

const now = new Date().toISOString();
// Review copies only: each sample reports its height so the review page can show it without inner scrollbars.
const sized = (html) => html.replace('</body>', `<script>const s=()=>parent.postMessage({emailHeight:document.documentElement.scrollHeight},'*');addEventListener('load',s);addEventListener('resize',s);</script></body>`);
const cards = [];
for (const s of samples) {
  const lead = normalize('inquiry', s.data, now, site);
  const m = inquiryEmail(lead, site, { base: '.' });
  writeFileSync(out + s.file, sized(m.html));
  cards.push({ group: 'brandon', file: s.file, title: s.title, from: sender('x@x', `${lead.name} via ${site.businessName}`).replace(/ <.*/, '').replace(/"/g, ''), m });
}
const lead = normalize('inquiry', samples[0].data, now, site);
const r = replyEmail(lead, site, { base: '.' });
writeFileSync(`${out}client-auto-reply.html`, sized(r.html));
cards.push({ group: 'client', file: 'client-auto-reply.html', title: 'Auto-reply to Sam', from: `${site.chefName.split(' ')[0]} at ${site.businessName}`, m: r });

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const preheaderOf = (html) => (html.match(/<div style="display:none[^>]*>(.*?)&#8199;/s) || [])[1] || ''; // already escaped
const card = (c) => `
<article class="card">
  <h3>${esc(c.title)}</h3>
  <div class="inbox" aria-label="How it appears in the inbox">
    <span class="avatar" aria-hidden="true">${esc(c.from[0])}</span>
    <div class="meta"><div class="row"><b>${esc(c.from)}</b><time>4:12 PM</time></div>
    <div class="subject">${esc(c.m.subject)}</div><div class="pre">${preheaderOf(c.m.html)}</div></div>
  </div>
  <iframe src="${c.file}" title="${esc(c.title)} email" loading="lazy"></iframe>
</article>`;

writeFileSync(`${out}index.html`, `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Faske Foods inquiry emails</title>
<meta name="claude:search" content="A design review page for a private chef's website emails. It shows the new-inquiry email the chef receives for sample dinner party, meal prep and postpartum leads, and the confirmation email the client gets, each with an inbox preview line. Toggle between desktop and phone widths.">
<style>
:root{--hunter:#2B411B;--muslin:#FFFAED;--sand:#E0D0AC;--sand100:#F7EEDB;--ink:#111;--muted:#525252}
*{box-sizing:border-box}
body{margin:0;background:var(--muslin);color:var(--ink);font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}
header{background:var(--hunter);color:var(--muslin);padding:48px 24px 40px}
header div,main{max-width:1180px;margin:0 auto}
h1{font:400 clamp(32px,5vw,48px)/1.1 Georgia,serif;margin:0 0 12px}
header p{margin:0;max-width:680px;color:var(--sand);font-size:17px}
main{padding:32px 24px 80px}
.toolbar{display:flex;gap:8px;align-items:center;margin-bottom:24px}
.toolbar span{color:var(--muted);font-size:14px;margin-right:4px}
.toolbar button{font:600 14px/1 inherit;font-family:inherit;padding:10px 16px;border-radius:12px;border:1.5px solid var(--ink);background:transparent;color:var(--ink);cursor:pointer}
.toolbar button[aria-pressed=true]{background:var(--ink);color:#fff}
h2{font:400 28px/1.2 Georgia,serif;color:var(--hunter);margin:40px 0 6px}
h2+p{margin:0 0 20px;color:var(--muted);max-width:720px}
.grid{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start}
.card{background:var(--sand100);border-radius:24px;padding:20px;width:var(--w,640px);max-width:100%}
.card h3{margin:0 0 12px;font-size:15px;font-weight:600}
.inbox{display:flex;gap:12px;background:#fff;border-radius:14px;padding:12px 14px;margin-bottom:14px}
.avatar{flex:none;width:36px;height:36px;border-radius:50%;background:var(--hunter);color:var(--muslin);display:grid;place-items:center;font:400 17px Georgia,serif}
.meta{min-width:0;flex:1}.row{display:flex;justify-content:space-between;gap:8px}
.row b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}time{color:var(--muted);font-size:13px;flex:none}
.subject,.pre{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px}.pre{color:var(--muted)}
iframe{display:block;width:100%;height:1250px;border:0;border-radius:14px;background:#F7EEDB}
</style></head><body>
<header><div><h1>Inquiry emails</h1>
<p>What happens the moment someone sends the inquiry form. Brandon gets the lead at a glance with one-tap replies, and the client gets a warm confirmation. Sample people, real design.</p></div></header>
<main>
<div class="toolbar" role="group" aria-label="Preview width"><span>Preview as</span>
<button type="button" data-w="640px" aria-pressed="true">Desktop</button><button type="button" data-w="390px" aria-pressed="false">Phone</button></div>
<h2>What Brandon gets</h2>
<p>One email per inquiry, from “Name via Faske Foods”. Hitting Reply writes straight back to the client. “Reply to…” opens a ready-to-send draft in his voice.</p>
<div class="grid">${cards.filter((c) => c.group === 'brandon').map(card).join('')}</div>
<h2>What the client gets</h2>
<p>Sent right away, from Brandon. The “What happens next” steps come from the website’s editor, so they always match the thank-you screen.</p>
<div class="grid">${cards.filter((c) => c.group === 'client').map(card).join('')}</div>
</main>
<script>
{
  const frames = [...document.querySelectorAll('iframe')];
  addEventListener('message', (e) => {
    const f = frames.find((x) => x.contentWindow === e.source);
    if (f && Number.isFinite(e.data?.emailHeight)) f.style.height = e.data.emailHeight + 'px';
  });
  document.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-w]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    document.documentElement.style.setProperty('--w', 'calc(' + b.dataset.w + ' + 40px)');
  }));
}
</script>
</body></html>`);

console.log(`emails: ${cards.length} samples in ./email-preview (open email-preview/index.html)`);
