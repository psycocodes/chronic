import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAGES, SITE, titleOf } from './pages.js';
import { appOf, pageOf, sitemap } from '../../pages-build.js';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

test('every public page says what it is without JavaScript, and rooms and wraps stay out of search', () => {
  for (const path of Object.keys(PAGES)) {
    const page = pageOf(html, path);
    assert.ok(page.includes(`<title>${titleOf(path)}</title>`) && page.includes(`<h1>${PAGES[path].h1}</h1>`), path);
    assert.ok(page.includes(`<link rel="canonical" href="${SITE}${path}" />`) && !page.includes('noindex'), path);
    assert.ok(titleOf(path).length <= 60 && PAGES[path].about.length <= 155, path);
    assert.ok(sitemap().includes(`<loc>${SITE}${path}</loc>`), path);
  }
  assert.ok(appOf(html).includes('content="noindex"') && !appOf(html).includes('canonical'));
});

test('every page of the app is served', () => {
  const app = readFileSync(new URL('../App.jsx', import.meta.url), 'utf8');
  const { rewrites } = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'));
  const known = [...Object.keys(PAGES), ...rewrites.find((rule) => rule.source.startsWith('/:page')).source.match(/\((.*)\)/)[1].split('|').map((name) => `/${name}`)];
  const pages = [...app.match(/const pages = \{(.*?)\};/)[1].matchAll(/'(\/[^']*)':/g)].map((match) => match[1]);
  assert.deepEqual(pages.toSorted(), known.toSorted());
});
