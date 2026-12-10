import type { APIRoute } from 'astro';
import { getSite } from '../../lib/content';
// RFC 9116. Rebuilt on every deploy, so "Expires" stays a year out.
export const GET: APIRoute = async () => {
  const s = await getSite();
  const expires = new Date(Date.now() + 365 * 864e5).toISOString().replace(/\.\d+Z$/, 'Z');
  const contact = s.email ? `mailto:${s.email}` : new URL('/#inquire', s.url).href;
  return new Response(
    [`Contact: ${contact}`, `Expires: ${expires}`, 'Preferred-Languages: en', `Canonical: ${new URL('/.well-known/security.txt', s.url).href}`, ''].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
};
