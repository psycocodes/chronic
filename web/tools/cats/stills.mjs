// Photographs every cat for the places that show a picture (closing slide, keepsakes, phones without WebGL),
// and prints where its eyes, nose, mouth and ears ended up, for TYPES in src/lib/cats.js.
//   CHROME=<chrome> node tools/cats/stills.mjs <folder that has playwright> <dev server> [cat ...]
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(process.argv[2] + '/')('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const page = await browser.newPage({ viewport: { width: 1100, height: 1100 } });
await page.goto(process.argv[3]);
const names = await page.evaluate(async () => (await import('/src/lib/cat-moves.js')).CAT_KEYS);
for (const name of process.argv.length > 4 ? process.argv.slice(4) : names) {
  const { data, face } = await page.evaluate(async (name) => {
    const { mountCat, seen } = await import('/src/cat-stage.js'), angle = -.2, S = 1080;
    document.body.innerHTML = '<canvas style="width:1100px;height:1100px"></canvas>';
    const big = document.querySelector('canvas'); await mountCat(big, { name, angle });
    const flat = new OffscreenCanvas(S, S), ctx = flat.getContext('2d'); ctx.drawImage(big, 0, 0);
    const px = ctx.getImageData(0, 0, S, S).data; let [l, t, r, b] = [S, S, 0, 0];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (px[(y * S + x) * 4 + 3] > 40) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
    const k = 620 / Math.max(r - l, b - t), out = new OffscreenCanvas(Math.round((r - l) * k), Math.round((b - t) * k)), pen = out.getContext('2d');
    pen.imageSmoothingQuality = 'high'; pen.drawImage(flat, l, t, r - l, b - t, 0, 0, out.width, out.height);
    const { face } = await (await fetch(`/assets/room/cats/${name}.json`)).json();
    const file = new Uint8Array(await (await out.convertToBlob({ type: 'image/webp', quality: .86 })).arrayBuffer());
    big.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
    return { data: [...file], face: face.map((p) => seen(p, angle)).map(([x, y]) => [(x * S - l) / (r - l), (y * S - t) / (b - t)].map((v) => +v.toFixed(3))) };
  }, name);
  writeFileSync(new URL(`../../public/assets/room/cat-${name}.webp`, import.meta.url), Buffer.from(data));
  console.log(name, JSON.stringify(face), Math.round(data.length / 1000) + ' kB');
}
await browser.close();
