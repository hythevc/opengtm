// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';
import starlightOpenAPI, { openAPISidebarGroups } from 'starlight-openapi';

// SITE is the origin the docs are deployed at, for example https://docs.example.com. This
// fork has no docs domain yet, so it is unset by default. Canonical URLs, the sitemap and
// the social preview image all need an absolute URL, so the build leaves them out until
// DOCS_SITE_URL is set.
const SITE = process.env.DOCS_SITE_URL || undefined;
// The source of this modified version (AGPL-3.0 section 13), and the project it is based on.
const REPO = 'https://github.com/hythevc/opengtm';
const UPSTREAM = 'https://github.com/debpalash/OpenGTM';

// https://astro.build/config
export default defineConfig({
  site: SITE,
  trailingSlash: 'ignore',
  integrations: [
    starlight({
      title: 'SourceContacts Research',
      description:
        'SourceContacts Research is the SourceContacts research workbench: lead sourcing, provider waterfalls, cited research and budgeted workbook runs on infrastructure you operate. Based on OpenGTM, licensed under AGPL-3.0.',
      logo: {
        light: './src/assets/sourcecontacts-lockup.svg',
        dark: './src/assets/sourcecontacts-lockup-dark.svg',
        replacesTitle: true,
      },
      favicon: '/favicon.svg',
      social: [{ icon: 'github', label: 'Source code', href: REPO }],
      editLink: { baseUrl: `${REPO}/edit/main/apps/docs/` },
      lastUpdated: true,
      customCss: [
        // Self-hosted type: Geist for reading, Geist Mono for code, labels and
        // numbers. No runtime font requests to third parties.
        '@fontsource-variable/geist',
        '@fontsource-variable/geist-mono',
        './src/styles/custom.css',
        './src/styles/landing.css',
      ],
      head: [
        { tag: 'meta', attrs: { property: 'og:type', content: 'website' } },
        { tag: 'meta', attrs: { property: 'og:site_name', content: 'SourceContacts Research' } },
        ...(SITE
          ? [
              { tag: 'meta', attrs: { property: 'og:image', content: `${SITE}/og.png` } },
              { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
              { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
              { tag: 'meta', attrs: { property: 'og:image:alt', content: 'SourceContacts Research, the SourceContacts research workbench' } },
              { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
              { tag: 'meta', attrs: { name: 'twitter:image', content: `${SITE}/og.png` } },
            ]
          : []),
        { tag: 'meta', attrs: { name: 'theme-color', content: '#ffffff', media: '(prefers-color-scheme: light)' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#0a0a0a', media: '(prefers-color-scheme: dark)' } },
        { tag: 'link', attrs: { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' } },
        { tag: 'link', attrs: { rel: 'manifest', href: '/site.webmanifest' } },
        {
          tag: 'script',
          attrs: { type: 'application/ld+json' },
          content: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'SourceContacts Research',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Docker, Linux, macOS, Windows',
            description: 'The SourceContacts research workbench: lead sourcing and enrichment with provider waterfalls, cited research and workbook spend limits.',
            ...(SITE ? { url: SITE } : {}),
            codeRepository: REPO,
            license: `${REPO}/blob/main/LICENSE`,
            isBasedOn: UPSTREAM,
          }),
        },
      ],
      plugins: [
        starlightOpenAPI([
          {
            base: 'api',
            label: 'REST API',
            schema: './openapi/openapi.json',
            sidebar: { collapsed: true, operations: { badges: true } },
          },
        ]),
      ],
      sidebar: [
        {
          label: 'Getting started',
          items: [
            { label: 'Introduction', slug: 'getting-started/introduction' },
            { label: 'Quickstart (Docker)', slug: 'getting-started/quickstart' },
            { label: 'Local development', slug: 'getting-started/local-development' },
            { label: 'Your first workbook', slug: 'getting-started/first-workbook' },
          ],
        },
        {
          label: 'Desktop and mobile',
          items: [{ autogenerate: { directory: 'desktop-mobile' } }],
        },
        {
          label: 'Concepts',
          items: [{ autogenerate: { directory: 'concepts' } }],
        },
        {
          label: 'Guides',
          items: [{ autogenerate: { directory: 'guides' } }],
        },
        {
          label: 'Integrations',
          items: [{ autogenerate: { directory: 'integrations' } }],
        },
        {
          label: 'Self-hosting',
          items: [{ autogenerate: { directory: 'self-hosting' } }],
        },
        {
          label: 'Compare',
          items: [
            { label: 'SourceContacts Research vs. Clay', slug: 'compare/clay-alternative' },
          ],
        },
        {
          label: 'Reference',
          items: [{ autogenerate: { directory: 'reference' } }],
        },
        ...openAPISidebarGroups,
        {
          label: 'Community',
          items: [{ autogenerate: { directory: 'community' } }],
        },
      ],
    }),
    sitemap(),
  ],
});
