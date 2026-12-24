// Files in public/ keep their names when they're replaced, so a browser can go on showing its old copy.
// The build puts a stamp of their contents in their address: /assets/x.webp becomes /v-1a2b3c4d/assets/x.webp. vercel.json takes the stamp off again.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export function stampOf(folder) {
  const hash = createHash('sha256');
  const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name)).sort();
  for (const file of files) hash.update(file.slice(folder.length)).update(readFileSync(file));
  return hash.digest('hex').slice(0, 8);
}
export const stamped = (text, stamp) => text.replace(/(["'`(])\/assets\//g, `$1/v-${stamp}/assets/`);
export const unstamped = (url) => url.replace(/^\/v-[0-9a-f]+(?=\/assets\/)/, '');

export function assetVersion() {
  let folder;
  return {
    name: 'asset-version',
    configResolved(config) { folder = join(config.publicDir, 'assets'); },
    generateBundle(_, bundle) {
      const stamp = stampOf(folder);
      for (const file of Object.values(bundle)) {
        if (file.type === 'chunk') file.code = stamped(file.code, stamp);
        else if (file.fileName.endsWith('.css')) file.source = stamped(String(file.source), stamp);
      }
    },
    configurePreviewServer(server) { server.middlewares.use((req, _, next) => { req.url = unstamped(req.url); next(); }); },
  };
}
