import { getCollection, getEntry } from 'astro:content';

export async function getSite() {
  const e = await getEntry('settings', 'site');
  if (!e) throw new Error('Missing src/content/settings/site.yml');
  return e.data;
}
export type Site = Awaited<ReturnType<typeof getSite>>;

export async function getPage(id: string) {
  const e = await getEntry('pages', id);
  if (!e) throw new Error(`Missing src/content/pages/${id}.yml`);
  return e.data;
}

export async function getServices() {
  return (await getCollection('services', (s) => !s.data.draft)).sort((a, b) => a.data.order - b.data.order);
}
export async function getFaqs() {
  return (await getCollection('faq', (f) => !f.data.draft)).sort((a, b) => a.data.order - b.data.order);
}
export async function getTestimonials() {
  return (await getCollection('testimonials', (t) => t.data.approved)).sort((a, b) => a.data.order - b.data.order);
}

export const socials = (s: Site) => [s.instagram, s.substack].filter((u) => /^https?:\/\//.test(u));
