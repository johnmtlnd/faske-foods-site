// Runs after `astro build`:
//  1. Copies the Sveltia CMS bundle into dist/admin so the editor loads from this site, not a third-party CDN.
//  2. Fails the build if any page has an inline <script> or <style> that the Content-Security-Policy would block.
//  3. Moves dist/email-content.json to netlify/lib/site-content.json for the inquiry emails (not published).
//  4. Writes dist/version.txt with the commit Netlify built, so the nightly publish check knows if the live site is current.
import { cpSync, readdirSync, readFileSync, statSync, existsSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const cms = new URL('../node_modules/@sveltia/cms/dist/', import.meta.url).pathname;
cpSync(cms, join(dist, 'admin'), { recursive: true, filter: (src) => !src.endsWith('.map') });

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const bad = [];
for (const f of walk(dist).filter((f) => f.endsWith('.html') && !f.includes('/admin/'))) {
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const attrs = m[1];
    if (/type="application\/ld\+json"/.test(attrs) || /\bsrc=/.test(attrs)) continue;
    if (m[2].trim()) bad.push(`${f.replace(dist, '')}: inline <script>`);
  }
  if (/<style\b/.test(html)) bad.push(`${f.replace(dist, '')}: inline <style>`);
}
if (bad.length) {
  console.error('\nCSP check failed. These would be blocked in production:\n  ' + bad.join('\n  '));
  process.exit(1);
}
if (!existsSync(join(dist, 'admin', 'sveltia-cms.js'))) { console.error('CMS bundle missing'); process.exit(1); }
const emailContent = join(dist, 'email-content.json');
if (!existsSync(emailContent)) { console.error('email-content.json missing'); process.exit(1); }
renameSync(emailContent, new URL('../netlify/lib/site-content.json', import.meta.url).pathname);
writeFileSync(join(dist, 'version.txt'), `${process.env.COMMIT_REF || 'local'}\n`);
console.log('postbuild: CMS copied, CSP check passed');
