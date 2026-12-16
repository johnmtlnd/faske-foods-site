/**
 * Content model. Every file in src/content/ is editable from the browser at /admin
 * (Sveltia CMS, configured in public/admin/config.yml). Keep the two in step:
 * a field added here should be added there too, with the same name.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * When someone empties an optional field, the editor can save '' or null instead of leaving it out.
 * Treat both as "not set", so the page's fallback (default title, default heading, no minimum) applies
 * and the build never fails on an empty field.
 */
const unset = (v: unknown) => (v === '' || v === null ? undefined : v);
const opt = <T extends z.ZodType>(schema: T) => z.preprocess(unset, schema.optional()).optional();
const text = z.preprocess(unset, z.string().default(''));
const order = z.preprocess(unset, z.number().default(10));
const list = z.preprocess(unset, z.array(z.string()).default([]));

const seo = z
  .object({
    title: opt(z.string()),
    description: opt(z.string().max(170)),
    keywords: list,
  })
  .default({ keywords: [] });

const settings = defineCollection({
  loader: glob({ pattern: 'site.yml', base: 'src/content/settings' }),
  schema: z.object({
    businessName: z.string(),
    chefName: z.string(),
    jobTitle: z.string(),
    url: z.url(),
    email: text,
    phone: text,
    city: z.string(),
    region: z.string(),
    country: z.string().default('US'),
    areaServed: z.array(z.string()).min(1),
    instagram: text,
    substack: text,
    partiful: text,
    announcement: z
      .object({ show: z.boolean().default(false), text, link: text })
      .default({ show: false, text: '', link: '' }),
    defaultDescription: z.string().max(170),
    keywords: list,
    knowsAbout: list,
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '*.yml', base: 'src/content/pages' }),
  schema: ({ image }) =>
    z.object({
      seo,
      hero: z
        .object({
          heading: opt(z.string()),
          button: opt(z.string()),
          photos: z.array(z.object({ image: image(), alt: z.string().min(3) })).optional(),
        })
        .optional(),
      intro: z.object({ heading: z.string(), body: z.string() }).optional(),
      /** Home: the tall photo in the “I’ll handle the cooking” section. */
      cooking: z.object({ image: image(), alt: z.string().min(3) }).optional(),
      banner: z.object({ text: z.string(), image: image() }).optional(),
      portrait: z.object({ image: image(), alt: z.string().min(3) }).optional(),
      bio: opt(z.string()),
      table: z
        .object({ heading: z.string(), body: z.string(), button: z.string(), image: image(), alt: z.string() })
        .optional(),
      inquiry: z
        .object({
          heading: z.string(),
          body: z.string(),
          successHeading: z.string(),
          successBody: z.string(),
          nextSteps: list,
          referralOptions: list,
        })
        .optional(),
      faqHeading: opt(z.string()),
      /** Simple text pages (privacy, accessibility): Markdown body. */
      body: opt(z.string()),
    }),
});

const services = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/services' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      order,
      short: z.string(),
      card: z.string(),
      detail: z.string(),
      photo: image(),
      photoAlt: z.string().min(3),
      illustration: image(),
      illustrationAlt: z.string().min(3),
      button: z.string(),
      minimumGuests: opt(z.number()),
      draft: z.boolean().default(false),
    }),
});

const gallery = defineCollection({
  loader: glob({ pattern: 'gallery.yml', base: 'src/content/gallery' }),
  schema: ({ image }) =>
    z.object({
      seo,
      photos: z.array(z.object({ image: image(), alt: z.string().min(3) })).min(1),
    }),
});

const faq = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/faq' }),
  schema: z.object({ question: z.string(), order, draft: z.boolean().default(false) }),
});

const testimonials = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/testimonials' }),
  schema: z.object({
    quote: z.string(),
    name: z.string(),
    context: opt(z.string()),
    // Nothing shows on the site until Brandon has the client's OK and ticks this.
    approved: z.boolean().default(false),
    order,
  }),
});

export const collections = { settings, pages, services, gallery, faq, testimonials };
