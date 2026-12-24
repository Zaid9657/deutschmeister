import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import { sitemapFilter } from './src/lib/sitemapFilter.js';

// Pure SSG — no adapter needed. Netlify serves static files natively.
export default defineConfig({
  site: 'https://deutsch-meister.de',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    react(),
    tailwind({ applyBaseStyles: false }),
    sitemap({
      // The statically rendered public routes, without the noindex "Coming
      // next" course pages — src/lib/sitemapFilter.js says which and why.
      filter: sitemapFilter,
      // No lastmod HERE, deliberately. This used to stamp the BUILD time on
      // every URL, so each deploy told crawlers all pages changed — the exact
      // failure public/sitemap-spa.xml's header argues against ("the fastest
      // way to teach a crawler to ignore the field"). The honest per-page date
      // lives in each page's dateModified schema (the DB's updated_at, a
      // guide's factsCheckedOn), and scripts/sitemap-lastmod.mjs copies exactly
      // that date into the built sitemap after the Arabic pages are added. A
      // page that states no date gets no lastmod.
    }),
  ],
  build: {
    format: 'directory', // /grammar/a1.1/nouns-gender/ → index.html inside a dir
  },
});
