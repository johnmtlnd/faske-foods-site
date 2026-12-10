// Local preview of the built site with the same security headers Netlify sends (read from netlify.toml),
// so CSP problems show up before deploy. Usage: npm run build && npm run preview  ->  http://localhost:4321
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { normalize as toLead, inquiryEmail, replyEmail } from '../netlify/lib/inquiry.mjs';

const root = new URL('../dist/', import.meta.url).pathname;
const port = Number(process.env.PORT || 4321);
const toml = readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8');

// Minimal reader for the [[headers]] blocks we use.
const rules = [...toml.matchAll(/\[\[headers\]\]\s*\n\s*for\s*=\s*"([^"]+)"\s*\n\s*\[headers\.values\]\n([\s\S]*?)(?=\n\[\[|\n# -{3,}|$)/g)].map(([, pattern, body]) => ({
  re: new RegExp('^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'),
  values: Object.fromEntries([...body.matchAll(/^\s*([\w-]+)\s*=\s*"(.*)"\s*$/gm)].map((m) => [m[1], m[2]])),
}));

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.yml': 'text/yaml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

// The emails the last local test inquiry would send, at /_email/brandon and /_email/reply
const emails = {};
const siteContent = new URL('../netlify/lib/site-content.json', import.meta.url);

createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST') { // Imitate Netlify Forms so the form flow can be tried locally
    let body = ''; req.on('data', (c) => (body += c)); req.on('end', () => {
      const params = new URLSearchParams(body);
      const data = { ...Object.fromEntries(params), 'services[]': params.getAll('services[]') };
      console.log('[form]', data);
      if (data['form-name'] === 'inquiry' && existsSync(siteContent)) {
        const site = JSON.parse(readFileSync(siteContent, 'utf8'));
        const lead = toLead('inquiry', data, new Date().toISOString(), site);
        emails.brandon = inquiryEmail(lead, site, { base: `http://localhost:${port}` });
        emails.reply = replyEmail(lead, site, { base: `http://localhost:${port}` });
        console.log(`[form] Emails this would send: http://localhost:${port}/_email/brandon and /_email/reply`);
      }
      res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
    });
    return;
  }
  const email = url.pathname.match(/^\/_email\/(brandon|reply)$/);
  if (email) {
    const m = emails[email[1]];
    return m ? res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(m.html) : res.writeHead(404).end('Send a test inquiry first.');
  }
  let p = normalize(decodeURIComponent(url.pathname));
  if (p.includes('..')) return res.writeHead(400).end();
  let file = join(root, p);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  let status = 200;
  if (!existsSync(file)) { file = join(root, '404.html'); status = 404; }
  const headers = { 'Content-Type': types[extname(file)] || 'application/octet-stream' };
  for (const r of rules) if (r.re.test(url.pathname)) for (const [k, v] of Object.entries(r.values)) headers[k] = headers[k] ? `${headers[k]}, ${v}` : v;
  delete headers['Strict-Transport-Security']; // not on localhost
  headers['Content-Security-Policy'] = headers['Content-Security-Policy']?.replace(/;?\s*upgrade-insecure-requests/, '');
  res.writeHead(status, headers);
  createReadStream(file).pipe(res);
}).listen(port, () => console.log(`Preview with production headers: http://localhost:${port}`));
