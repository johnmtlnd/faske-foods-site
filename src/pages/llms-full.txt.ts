import type { APIRoute } from 'astro';
import { getSite, getServices, getFaqs, getPage } from '../lib/content';
import { plain } from '../lib/text';
export const GET: APIRoute = async () => {
  const s = await getSite();
  const services = await getServices();
  const faqs = await getFaqs();
  const story = await getPage('story');
  const home = await getPage('home');
  const out = [
    `# ${s.businessName}: ${s.city} private chef ${s.chefName}`,
    '',
    s.defaultDescription,
    '',
    `Location: ${s.city}, ${s.region}. Service area: ${s.areaServed.join(', ')}.`,
    `Contact: ${new URL('/#inquire', s.url).href}${s.email ? ` or ${s.email}` : ''}`,
    '',
    `## ${home.intro?.heading ?? 'About'}`,
    home.intro?.body ?? '',
    '',
    `## ${story.hero?.heading ?? 'Story'}`,
    story.bio ? plain(story.bio.replace(/\n\n/g, '\n\n')) : '',
    '',
    ...services.flatMap((v) => [`## ${v.data.title}`, v.data.detail, v.data.card, v.data.minimumGuests ? `Minimum ${v.data.minimumGuests} guests.` : '', '']),
    story.table ? `## ${story.table.heading}\n${story.table.body}${s.partiful ? ` Reserve: ${s.partiful}` : ''}\n` : '',
    '## Frequently asked questions',
    ...faqs.flatMap((f) => [`### ${f.data.question}`, plain(f.body), '']),
  ];
  return new Response(out.filter((l) => l !== undefined).join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
