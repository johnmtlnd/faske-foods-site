// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The live domain is edited in the CMS (Settings > Site URL); read it here so sitemap and canonical links follow.
const site = readFileSync('src/content/settings/site.yml', 'utf8').match(/^url:\s*['"]?([^'"\s]+)/m)?.[1] ?? 'https://faskefoods.com';

export default defineConfig({
  site,
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    // Keep all CSS in files so the Content-Security-Policy can forbid inline <style> blocks.
    inlineStylesheets: 'never',
  },
  image: { responsiveStyles: false },
  integrations: [
    sitemap({
      filter: (page) => !/\/(thanks|admin|404)\/?$/.test(page),
      changefreq: 'monthly',
    }),
  ],
});
