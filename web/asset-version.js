// Files in public/ keep their names when they're replaced, so a browser can go on showing its old copy.
// The build puts each top-level folder's content stamp in its address: /assets/room/x.webp becomes /v-1a2b3c4d/assets/room/x.webp.
// Changing one folder leaves every other folder's cached URLs alone. vercel.json takes the stamp off again.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export function stampOf(folder, filter) {
  const hash = createHash('sha256');
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && (!filter || filter(entry)))
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
  for (const file of files) hash.update(file.slice(folder.length)).update(readFileSync(file));
  return hash.digest('hex').slice(0, 8);
}

/** One 8-hex stamp per top-level subfolder in `folder`, plus `''` when root-level files exist. */
export function stampsOf(folder) {
  const entries = readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  const stamps = {};
  for (const entry of entries) {
    if (entry.isDirectory()) stamps[entry.name] = stampOf(join(folder, entry.name));
  }
  if (entries.some((entry) => entry.isFile())) stamps[''] = stampOf(folder, (entry) => entry.parentPath === folder);
  return stamps;
}

export const stamped = (text, stamps) => {
  if (typeof stamps === 'string') return text.replace(/(["'`(])\/assets\//g, `$1/v-${stamps}/assets/`);
  return text.replace(/(["'`(])\/assets\/(?:([a-z0-9_-]+)\/)?/g, (match, quote, name) => {
    const stamp = name && Object.hasOwn(stamps, name) ? stamps[name] : Object.hasOwn(stamps, '') ? stamps[''] : undefined;
    if (!stamp) return match;
    return name ? `${quote}/v-${stamp}/assets/${name}/` : `${quote}/v-${stamp}/assets/`;
  });
};
export const unstamped = (url) => url.replace(/^\/v-[0-9a-f]+(?=\/assets\/)/, '');

export function assetVersion() {
  let folder;
  return {
    name: 'asset-version',
    configResolved(config) { folder = join(config.publicDir, 'assets'); },
    generateBundle(_, bundle) {
      const stamps = stampsOf(folder);
      for (const file of Object.values(bundle)) {
        if (file.type === 'chunk') file.code = stamped(file.code, stamps);
        else if (file.fileName.endsWith('.css')) file.source = stamped(String(file.source), stamps);
      }
    },
    configurePreviewServer(server) { server.middlewares.use((req, _, next) => { req.url = unstamped(req.url); next(); }); },
  };
}
