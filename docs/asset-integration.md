# Wrapped asset integration

All paths below are relative to `web/public/assets/wrapped/` (served under `/assets/wrapped/`). The approved material is copied from the latest staged private reference, not the older books/tiger trial art. Slide 16 remains deferred. Preserve `motion/` and its internal relative paths.

## Approved slide sources

- `01-screen-time/approved/background.png` — 736 × 1308 gradient/background; `index.mjs` contains the original editable year grid and live-number renderer; `pixelta.ttf` is its local font. Its renderer has demo defaults; supply real values.
- `04-categories/approved/translucent-bunch.png` — 941 × 1672 exact flattened sky, five balloons and strings; `index.mjs` overlays curved live labels using a 736 × 1308 SVG coordinate space. Its default `sample` is true and default percentages are mock values; pass actual data and `sample: false`. It is one image, so its balloons cannot move independently.
- `13-notifications/approved/13-artwork.svg` and `index.mjs` — approved Christmas puzzle, plaid, tree and lights, in a 736 × 1308 composition; the module updates the two statistic text nodes and has mock defaults. Supply real values. `red-plaid.png`, `original-puzzle.png` and `tree-photo.png` are 736 × 1308 source images; the SVG is a large self-contained composition, not isolated animation layers.
- `05-unlocks/current-approved-layers.json` records the 716 × 1268 keyhole frame and placements. `bronze-escutcheon-only.jpg`, `road-keyhole-cutout.png`, `road-keyhole-alpha.png` and `road-source.png` are existing layers; the road source includes the original balloon, so it is not a clean empty background for independent balloon motion.

## Generated moving cutouts

Built-in image generation reconstructed these from the references; they are not pixel-exact extractions, and overlap, refraction and hidden edges differ from the flattened source. They have transparent backgrounds and no strings. Position, scale and draw strings in the integration.

| File | Pixels |
| --- | --- |
| `04-categories/balloon-red-generated.png` | 1148 × 1370 |
| `04-categories/balloon-coral-generated.png` | 1199 × 1312 |
| `04-categories/balloon-green-generated.png` | 1183 × 1329 |
| `04-categories/balloon-orange-generated.png` | 1144 × 1375 |
| `04-categories/balloon-yellow-generated.png` | 1180 × 1333 |
| `05-unlocks/hot-air-balloon-generated.png` | 1283 × 1226 |

The balloon prompts requested each corresponding reference balloon as a complete photographic sprite with its knot, reconstructed hidden edges, no strings or other objects, and a transparent background. The hot-air prompt requested the red, orange and yellow reference balloon and basket on transparency; the existing sprite is suitable for independent placement.

## Generated backgrounds

- `04-categories/sky-empty-generated.png` — 941 × 1672, opaque. Balloon-free sky reconstructed from `approved/translucent-bunch.png`; no strings or text.
- `05-unlocks/road-empty-generated.png` — 1254 × 1254, opaque. Balloon-free reconstruction of `road-source.png`. The generated road, clouds and textures differ from the original, so this is not a pixel-exact replacement; check alignment against the keyhole frame before use.

Both backgrounds were edited with built-in image generation, requesting removal of the balloons while retaining the source scene and framing. The sky request also removed the strings and text; the road request explicitly preserved its perspective, markings and textures, but the generator changed them.

## Cats and fonts

`15-personality/approved-cats/` contains six transparent cutouts: `cat-checker.png` (589 × 598), `cat-night-owl.png` (594 × 713), `cat-pacer.png` (481 × 707), `cat-group-chat-mvp.webp` (530 × 724), `cat-main-character.webp` (650 × 724), and `cat-deep-scroller.webp` (1140 × 1120). Existing `15-personality/cats/` variants are retained.

`fonts/` contains `pixelta.ttf`, `z003-subset.woff`, `playfair-display-bold-italic-subset.woff`, `jost-light.ttf`, and `special-elite.woff2`. Subset fonts may lack glyphs. Motion modules include their own font files and must keep their relative paths. Confirm artwork and font rights before publication.

## Homepage source assets

`homepage/receipt-texture.webp` (225 × 420), `chat-texture.webp` (297 × 450), `tv-texture.webp` (270 × 480), `mirror-you.webp` (313 × 600), `mirror-mika.webp` (294 × 478), and `tv-cutout.webp` (580 × 429) are direct embedded assets from the private reference. The mirror and TV files have alpha; the textures are opaque. They are native-resolution reference files and may soften when enlarged.

No React integration or runtime validation was performed in this asset handoff.
