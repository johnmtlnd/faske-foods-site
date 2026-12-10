/** schema.org JSON-LD builders. Search engines and AI assistants read these to understand who Faske Foods is. */
import type { Site } from './content';
import { plain } from './text';
import { socials } from './content';

type Svc = { id: string; data: { title: string; card: string; short: string } };
type Faq = { data: { question: string }; body?: string };

export const ids = (s: Site) => ({
  business: `${s.url}/#business`,
  person: `${s.url}/#brandon`,
  website: `${s.url}/#website`,
});

const addr = (s: Site) => ({ '@type': 'PostalAddress', addressLocality: s.city, addressRegion: s.region, addressCountry: s.country });

export function core(s: Site, services: Svc[], image: string) {
  const i = ids(s);
  const sameAs = socials(s);
  const contact = { ...(s.email && { email: s.email }), ...(s.phone && { telephone: s.phone }) };
  return [
    {
      '@type': 'WebSite',
      '@id': i.website,
      url: s.url,
      name: s.businessName,
      description: s.defaultDescription,
      inLanguage: 'en-US',
      publisher: { '@id': i.business },
    },
    {
      '@type': 'LocalBusiness',
      additionalType: 'https://en.wikipedia.org/wiki/Personal_chef',
      '@id': i.business,
      name: s.businessName,
      alternateName: `${s.businessName} by ${s.chefName}`,
      description: s.defaultDescription,
      url: s.url,
      image,
      logo: `${s.url}/favicon.svg`,
      slogan: 'Good food, for you',
      address: addr(s),
      areaServed: s.areaServed.map((name) => ({ '@type': 'City', name })),
      founder: { '@id': i.person },
      employee: { '@id': i.person },
      knowsAbout: s.knowsAbout,
      keywords: s.keywords.join(', '),
      ...contact,
      ...(sameAs.length && { sameAs }),
      potentialAction: {
        '@type': 'CommunicateAction',
        name: 'Send an inquiry',
        target: `${s.url}/#inquire`,
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Private chef services',
        itemListElement: services.map((v) => ({
          '@type': 'Offer',
          url: `${s.url}/services/#${v.id}`,
          itemOffered: {
            '@type': 'Service',
            '@id': `${s.url}/services/#${v.id}`,
            name: v.data.title,
            description: v.data.card,
            serviceType: v.data.title,
            provider: { '@id': i.business },
            areaServed: s.areaServed.map((name) => ({ '@type': 'City', name })),
          },
        })),
      },
    },
    {
      '@type': 'Person',
      '@id': i.person,
      name: s.chefName,
      jobTitle: s.jobTitle,
      url: `${s.url}/story/`,
      worksFor: { '@id': i.business },
      homeLocation: { '@type': 'Place', address: addr(s) },
      knowsAbout: s.knowsAbout,
      ...(sameAs.length && { sameAs }),
    },
  ];
}

export const page = (s: Site, type: string, path: string, name: string, description: string, extra: object = {}) => ({
  '@type': type,
  '@id': `${s.url}${path}#webpage`,
  url: `${s.url}${path}`,
  name,
  description,
  isPartOf: { '@id': ids(s).website },
  about: { '@id': ids(s).business },
  inLanguage: 'en-US',
  ...extra,
});

export const breadcrumbs = (s: Site, trail: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'] as [string, string], ...trail].map(([name, path], n) => ({
    '@type': 'ListItem',
    position: n + 1,
    name,
    item: `${s.url}${path}`,
  })),
});

export const faqPage = (s: Site, path: string, faqs: Faq[]) => ({
  '@type': 'FAQPage',
  '@id': `${s.url}${path}#faq`,
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.data.question,
    acceptedAnswer: { '@type': 'Answer', text: plain(f.body) },
  })),
});
