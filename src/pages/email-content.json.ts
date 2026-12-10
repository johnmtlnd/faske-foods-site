import type { APIRoute } from 'astro';
import { getSite, getPage, getServices } from '../lib/content';

// The editable content the inquiry emails use (netlify/lib/inquiry.mjs): names, links, services and the
// "What happens next" steps. scripts/postbuild.mjs moves this file out of dist into netlify/lib/site-content.json,
// so it is bundled into the form function and never published. Brandon's edits in /admin flow into the emails.
export const GET: APIRoute = async () => {
  const [site, home, services] = await Promise.all([getSite(), getPage('home'), getServices()]);
  const dinner = services.find((s) => s.data.minimumGuests);
  return Response.json({
    businessName: site.businessName,
    chefName: site.chefName,
    url: site.url,
    city: site.city,
    instagram: site.instagram,
    substack: site.substack,
    services: services.map((s) => s.data.title),
    minimumGuests: dinner?.data.minimumGuests ?? null,
    nextSteps: home.inquiry?.nextSteps ?? [],
  });
};
