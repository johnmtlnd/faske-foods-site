// Accessibility test: loads every page of the built site in a real browser and runs axe-core
// (WCAG 2.0/2.1/2.2 A and AA rules plus best practices). Fails if anything serious is found.
// Also checks the mobile layout, the open mobile menu, the inquiry form's error state and the gallery viewer.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PORT = 4399;
const base = `http://localhost:${PORT}`;
const pages = ['/', '/story/', '/services/', '/gallery/', '/privacy/', '/accessibility/', '/thanks/', '/missing-page/'];

const server = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'pipe' });
await new Promise((r) => server.stdout.once('data', r));

const browser = await chromium.launch(process.env.CI ? {} : { channel: 'chrome' });
let failures = 0;
const cspErrors = [];

async function audit(page, label) {
  // The site's CSP blocks inline scripts (good), so inject axe through the DevTools protocol, which CSP doesn't govern.
  await page.evaluate(axeSource);
  const { violations } = await page.evaluate(() =>
    // @ts-ignore
    axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }, resultTypes: ['violations'] }),
  );
  const serious = violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  const minor = violations.filter((v) => !['serious', 'critical'].includes(v.impact));
  for (const v of minor) console.log(`  ~ ${label}: ${v.id} (${v.impact}) ${v.help} [${v.nodes.length}]`);
  for (const v of serious) {
    failures++;
    console.log(`  ✗ ${label}: ${v.id} (${v.impact}) ${v.help}`);
    v.nodes.slice(0, 4).forEach((n) => console.log(`      ${n.target.join(' ')}  ${n.failureSummary?.split('\n')[1]?.trim() ?? ''}`));
  }
  if (!serious.length) console.log(`  ✓ ${label}`);
}

for (const vp of [{ name: 'desktop', width: 1366, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
  const ctx = await browser.newContext({ viewport: vp, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) cspErrors.push(`${page.url()}: ${m.text()}`); });
  console.log(`\n${vp.name}`);
  for (const p of pages) {
    await page.goto(base + p, { waitUntil: 'networkidle' });
    await audit(page, p);
  }
  // Interactive states
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.click('form[name=inquiry] button[type=submit]');
  await audit(page, '/ (form errors shown)');
  if (vp.name === 'mobile') {
    await page.click('.menu-btn[aria-controls=mobile-menu]');
    await audit(page, '/ (mobile menu open)');
  }
  await page.goto(base + '/gallery/', { waitUntil: 'networkidle' });
  await page.click('.scatter button');
  await audit(page, '/gallery/ (viewer open)');
  await ctx.close();
}

await browser.close();
server.kill();
if (cspErrors.length) { console.log('\nCSP violations:\n  ' + [...new Set(cspErrors)].join('\n  ')); failures += cspErrors.length; }
console.log(failures ? `\n${failures} problem(s) found.` : '\nNo serious accessibility or CSP problems found.');
process.exit(failures ? 1 : 0);
