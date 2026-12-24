// The site is one page that JavaScript fills in. Link previews and many search engines don't run it, so the build writes
// a file for every public page with its own title, description and address. Everything else (rooms, wraps) gets app.html, which stays out of search.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { NAME, PAGES, SITE, titleOf } from './src/lib/pages.js';

const HEAD = /<title>[^]*?<\/title>/;
const share = (title, about) => `<title>${title}</title>
    <meta name="description" content="${about}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${NAME}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${about}" />
    <meta property="og:image" content="${SITE}/share.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="How chronically online are you? Three cards from a screen time wrapped." />
    <meta name="twitter:card" content="summary_large_image" />`;
const siteName = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: NAME, alternateName: ['Chronically Online', 'Chronically Online Wrapped'], url: `${SITE}/` })}</script>`;

export function pageOf(html, path) {
  const { h1, about } = PAGES[path];
  return html.replace(HEAD, `${share(titleOf(path), about)}
    <link rel="canonical" href="${SITE}${path}" />
    <meta property="og:url" content="${SITE}${path}" />${path === '/' ? `\n    ${siteName}` : ''}`)
    .replace('<div id="root"></div>', `<div id="root"></div>
    <noscript><h1>${h1}</h1><p>${about}</p><ul>${Object.keys(PAGES).filter((to) => to !== path).map((to) => `<li><a href="${to}">${PAGES[to].title}</a></li>`).join('')}</ul></noscript>`);
}
/** Rooms and wraps: a link still gets a preview, but nothing about who is inside, and search engines leave it alone. */
export const appOf = (html) => html.replace(HEAD, `${share(titleOf('/'), PAGES['/'].about)}\n    <meta name="robots" content="noindex" />`);
export const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.keys(PAGES).map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join('\n')}
</urlset>
`;

export function publicPages() {
  let out;
  return {
    name: 'public-pages',
    apply: 'build',
    configResolved(config) { out = join(config.root, config.build.outDir); if (config.build.outDir.startsWith('/')) out = config.build.outDir; },
    closeBundle() {
      const html = readFileSync(join(out, 'index.html'), 'utf8');
      const write = (file, text) => { mkdirSync(dirname(join(out, file)), { recursive: true }); writeFileSync(join(out, file), text); };
      for (const path of Object.keys(PAGES)) write(path === '/' ? 'index.html' : `${path.slice(1)}/index.html`, pageOf(html, path));
      write('app.html', appOf(html));
      write('404.html', appOf(html));
      write('sitemap.xml', sitemap());
    },
  };
}
