// Builds a commentable design preview in ./preview for publishing as a private Claude artifact.
// Usage: npm run preview:artifact
// It rebuilds with PREVIEW=1 (forms simulate success, no page CSP), then copies the pages and assets and
// rewrites every root-relative URL ("/story/") into a file-relative one ("../story/index.html"),
// because the artifact host serves the files under its own path with no directory indexes.
import { execSync } from 'node:child_process';
import { cpSync, rmSync, mkdirSync, readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, dirname, sep } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const dist = join(root, 'dist');
const out = join(root, 'preview');

execSync('npx astro build', { cwd: root, stdio: 'inherit', env: { ...process.env, PREVIEW: '1' } });

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
const keep = ['brand', 'favicon.svg', 'og-image.jpg', 'apple-touch-icon.png'];
for (const k of keep) cpSync(join(dist, k), join(out, k), { recursive: true });
// The artifact host reserves names starting with "_", so _astro becomes assets.
cpSync(join(dist, '_astro'), join(out, 'assets'), { recursive: true });
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const pages = walk(dist).filter((f) => f.endsWith('.html') && !f.includes(`${sep}admin${sep}`) && !f.endsWith('404.html') && !f.includes(`${sep}thanks${sep}`));
for (const f of pages) { mkdirSync(dirname(join(out, relative(dist, f))), { recursive: true }); cpSync(f, join(out, relative(dist, f))); }

const fix = (url, fromDir) => {
  if (!url.startsWith('/') || url.startsWith('//')) return url;
  url = url.replace(/^\/_astro\//, '/assets/');
  let [path, hash = ''] = url.split('#');
  if (path.endsWith('/')) path += 'index.html';
  let rel = relative(fromDir, join(out, path)).split(sep).join('/') || 'index.html';
  if (!rel.startsWith('.')) rel = './' + rel;
  return rel + (hash ? '#' + hash : '');
};

for (const f of walk(out)) {
  const dir = dirname(f);
  if (f.endsWith('.html')) {
    let html = readFileSync(f, 'utf8');
    html = html.replace(/\b(href|src|data-full|action)="([^"]*)"/g, (_m, a, v) => `${a}="${fix(v, dir)}"`);
    html = html.replace(/\bsrcset="([^"]*)"/g, (_m, v) => `srcset="${v.split(',').map((p) => { const [u, ...r] = p.trim().split(/\s+/); return [fix(u, dir), ...r].join(' '); }).join(', ')}"`);
    // Drop tags that point at files the preview doesn't carry
    html = html.replace(/<link rel="(manifest|sitemap|alternate)"[^>]*>/g, '');
    writeFileSync(f, html);
  } else if (f.endsWith('.css') || f.endsWith('.js')) {
    let txt = readFileSync(f, 'utf8');
    txt = txt.replace(/url\((['"]?)(\/[^)'"]+)\1\)/g, (_m, q, u) => `url(${q}${fix(u, dir)}${q})`);
    // Module imports between bundled scripts
    txt = txt.replace(/(["'])\/_astro\//g, '$1./');
    writeFileSync(f, txt);
  }
}
const files = walk(out);
const bytes = files.reduce((n, f) => n + statSync(f).size, 0);
console.log(`preview: ${files.length} files, ${(bytes / 1e6).toFixed(1)} MB in ./preview`);
