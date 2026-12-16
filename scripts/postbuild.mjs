// Runs after `astro build`:
//  1. Copies the Sveltia CMS bundle into dist/admin so the editor loads from this site, not a third-party CDN,
//     plus the site's two web fonts for the editor preview (public/admin/preview.css).
//  2. Fails the build if any page has an inline <script> or <style> that the Content-Security-Policy would block.
//  3. Fails the build if an edit-mode label (data-edit="collection/entry:field", src/scripts/edit.ts) names a
//     collection, entry or field that public/admin/config.yml doesn't have, so a renamed field can't leave a dead click.
//  4. Moves dist/email-content.json to netlify/lib/site-content.json for the inquiry emails (not published).
//  5. Writes dist/version.txt with the commit Netlify built, so the nightly publish check knows if the live site is current.
import { cpSync, mkdirSync, readdirSync, readFileSync, statSync, existsSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const dist = new URL('../dist/', import.meta.url).pathname;
const cms = new URL('../node_modules/@sveltia/cms/dist/', import.meta.url).pathname;
cpSync(cms, join(dist, 'admin'), { recursive: true, filter: (src) => !src.endsWith('.map') });
// The site's fonts get fingerprinted names under /_astro, so the editor preview gets its own stable copies
const fonts = new URL('../node_modules/@fontsource-variable/', import.meta.url).pathname;
mkdirSync(join(dist, 'admin', 'fonts'), { recursive: true });
for (const f of ['fraunces/files/fraunces-latin-full-normal.woff2', 'dm-sans/files/dm-sans-latin-opsz-normal.woff2'])
  cpSync(join(fonts, f), join(dist, 'admin', 'fonts', f.split('/').pop()));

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

const root = new URL('../', import.meta.url).pathname;
const cfg = parse(readFileSync(join(root, 'public/admin/config.yml'), 'utf8'));
const collections = new Map([...cfg.collections, { name: '_singletons', files: cfg.singletons }].map((c) => [c.name, c]));
// Follows a key path like hero.photos.2.image through the editor's field definitions
const findField = (fields, path) => {
  let field = null, scope = fields;
  for (const seg of path.split('.')) {
    if (/^\d+$/.test(seg)) {
      if (field?.widget !== 'list') return null;
      scope = field.fields ?? null;
      continue;
    }
    field = scope?.find((f) => f.name === seg);
    if (!field) return null;
    scope = field.fields ?? null;
  }
  return field;
};
const labels = new Set();
for (const f of walk(dist).filter((f) => f.endsWith('.html') && !f.includes('/admin/')))
  for (const m of readFileSync(f, 'utf8').matchAll(/data-edit="([^"]*)"/g)) labels.add(m[1]);
const dead = [...labels].filter((label) => {
  const [, coll, entry, path] = label.match(/^([\w-]+)\/([\w-]+):([\w.]+)$/) ?? [];
  const c = collections.get(coll);
  if (!c || !path) return true;
  const file = c.files?.find((x) => x.name === entry);
  if (c.files && !file) return true;
  if (c.folder && !['md', 'yml', 'yaml', 'json'].some((ext) => existsSync(join(root, c.folder, `${entry}.${ext}`)))) return true;
  return !findField((file ?? c).fields, path);
});
if (dead.length) {
  console.error('\nEdit-mode labels that match no editor field (check public/admin/config.yml):\n  ' + dead.join('\n  '));
  process.exit(1);
}
if (!existsSync(join(dist, 'admin', 'sveltia-cms.js'))) { console.error('CMS bundle missing'); process.exit(1); }
const emailContent = join(dist, 'email-content.json');
if (!existsSync(emailContent)) { console.error('email-content.json missing'); process.exit(1); }
renameSync(emailContent, new URL('../netlify/lib/site-content.json', import.meta.url).pathname);
writeFileSync(join(dist, 'version.txt'), `${process.env.COMMIT_REF || 'local'}\n`);
console.log(`postbuild: CMS copied, CSP check passed, ${labels.size} edit-mode labels match editor fields`);
