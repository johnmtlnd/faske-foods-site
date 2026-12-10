import type { APIRoute } from 'astro';
import { getSite, getServices, getFaqs, getPage } from '../lib/content';
import { plain } from '../lib/text';
// llms.txt: a plain-language summary for AI assistants (https://llmstxt.org). Built from the same content Brandon edits.
export const GET: APIRoute = async () => {
  const s = await getSite();
  const services = await getServices();
  const faqs = await getFaqs();
  const story = await getPage('story');
  const u = (p: string) => new URL(p, s.url).href;
  const out = [
    `# ${s.businessName}`,
    '',
    `> ${s.defaultDescription}`,
    '',
    `${s.businessName} is run by ${s.chefName}, a ${s.jobTitle.toLowerCase()} based in ${s.city}, New York, serving ${s.areaServed.join(' and ')}. In ${s.chefName.split(" ")[0]}’s words: "${plain(story.bio).split('. ').slice(0, 2).join('. ')}."`,
    '',
    'To book or ask a question, use the inquiry form: ' + u('/#inquire'),
    '',
    '## Services',
    ...services.map((v) => `- [${v.data.title}](${u(`/services/#${v.id}`)}): ${v.data.card}${v.data.minimumGuests ? ` Minimum ${v.data.minimumGuests} guests.` : ''}`),
    '',
    '## Pages',
    `- [About ${s.chefName}](${u('/story/')}): background, cooking philosophy, and the weekly Join the Table supper club.`,
    `- [Services](${u('/services/')}): details on each service.`,
    `- [Gallery](${u('/gallery/')}): photos of dishes and dinners.`,
    '',
    '## Frequently asked questions',
    ...faqs.flatMap((f) => [`### ${f.data.question}`, plain(f.body), '']),
    '## Optional',
    `- [Full text](${u('/llms-full.txt')})`,
    '',
  ];
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
