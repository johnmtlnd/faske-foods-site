import type { APIRoute } from 'astro';
import { getSite } from '../lib/content';
export const GET: APIRoute = async () => {
  const s = await getSite();
  return new Response(
    JSON.stringify({
      name: s.businessName,
      short_name: s.businessName,
      description: s.defaultDescription,
      start_url: '/',
      display: 'browser',
      background_color: '#FFFAED',
      theme_color: '#2B411B',
      icons: [
        { src: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
        { src: '/apple-touch-icon.png', type: 'image/png', sizes: '180x180' },
      ],
    }),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
};
