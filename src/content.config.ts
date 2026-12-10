/**
 * Content model. Every file in src/content/ is editable from the browser at /admin
 * (Sveltia CMS, configured in public/admin/config.yml). Keep the two in step:
 * a field added here should be added there too, with the same name.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const seo = z
  .object({
    title: z.string().optional(),
    description: z.string().max(170).optional(),
    keywords: z.array(z.string()).default([]),
  })
  .default({ keywords: [] });

const settings = defineCollection({
  loader: glob({ pattern: 'site.yml', base: 'src/content/settings' }),
  schema: z.object({
    businessName: z.string(),
    chefName: z.string(),
    jobTitle: z.string(),
    url: z.url(),
    email: z.string().optional().default(''),
    phone: z.string().optional().default(''),
    city: z.string(),
    region: z.string(),
    country: z.string().default('US'),
    areaServed: z.array(z.string()).min(1),
    instagram: z.string().optional().default(''),
    substack: z.string().optional().default(''),
    partiful: z.string().optional().default(''),
    announcement: z
      .object({ show: z.boolean().default(false), text: z.string().default(''), link: z.string().optional().default('') })
      .default({ show: false, text: '', link: '' }),
    defaultDescription: z.string().max(170),
    keywords: z.array(z.string()).default([]),
    knowsAbout: z.array(z.string()).default([]),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '*.yml', base: 'src/content/pages' }),
  schema: ({ image }) =>
    z.object({
      seo,
      hero: z
        .object({
          heading: z.string().optional(),
          button: z.string().optional(),
          photos: z.array(z.object({ image: image(), alt: z.string().min(3) })).optional(),
        })
        .optional(),
      intro: z.object({ heading: z.string(), body: z.string() }).optional(),
      banner: z.object({ text: z.string(), image: image() }).optional(),
      portrait: z.object({ image: image(), alt: z.string().min(3) }).optional(),
      bio: z.string().optional(),
      table: z
        .object({ heading: z.string(), body: z.string(), button: z.string(), image: image(), alt: z.string() })
        .optional(),
      inquiry: z
        .object({
          heading: z.string(),
          body: z.string(),
          successHeading: z.string(),
          successBody: z.string(),
          nextSteps: z.array(z.string()).default([]),
          referralOptions: z.array(z.string()).default([]),
        })
        .optional(),
      faqHeading: z.string().optional(),
      /** Simple text pages (privacy, accessibility): Markdown body. */
      body: z.string().optional(),
    }),
});

const services = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/services' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      order: z.number().default(10),
      short: z.string(),
      card: z.string(),
      detail: z.string(),
      photo: image(),
      photoAlt: z.string().min(3),
      illustration: image(),
      illustrationAlt: z.string().min(3),
      button: z.string(),
      minimumGuests: z.number().optional(),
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
  schema: z.object({ question: z.string(), order: z.number().default(10), draft: z.boolean().default(false) }),
});

const testimonials = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/testimonials' }),
  schema: z.object({
    quote: z.string(),
    name: z.string(),
    context: z.string().optional(),
    // Nothing shows on the site until Brandon has the client's OK and ticks this.
    approved: z.boolean().default(false),
    order: z.number().default(10),
  }),
});

export const collections = { settings, pages, services, gallery, faq, testimonials };
