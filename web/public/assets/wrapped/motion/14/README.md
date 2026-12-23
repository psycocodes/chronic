# Chronic · 14 / Shares
A browser-native SVG motion card. The paper feeds into an opaque platen, the carriage advances on visible key strikes and returns on each line break, and the ink is live SVG text, not video or baked sample text.

```js
import {mount} from './14/index.js';
const slide = mount(document.querySelector('#shares'), {
  title: 'What you sent out',
  shares: 52,
  captionLines: ['Shares counted across', 'the observed window.'],
});
slide.replay();         // immediate if assets are ready; motion preference respected
slide.update({shares: 127}); // update the figures and show the completed card
// slide.destroy();    // remove UI, cancel animation and release audio context
```

Defaults: sample title, 52 shares, the standard caption. Use numeric `shares` or display string `value`; use `locale` to format numeric values. Use `caption` (performs a simple two-line split) or explicit `captionLines` (two array items). `ariaLabel` overrides the generated graphic label. `autoplay:false` starts in the completed state; `controls:false` hides the replay and sound controls. Playback never generates audio until the person enables sound. Reduced motion always shows a readable static result.

Serve `demo.html` and this folder over HTTP (e.g. `python -m http.server`); browser modules generally do not work over `file://`. Preserve relative files and the `assets/` folder. No CDN calls. Multiple mounts may coexist. The mount uses a shadow root so it will not overwrite site styles; size the host as needed.

Layers, back to front: `wall.webp` (brick tile, stacked with its mirror), `carriage.webp`, `paper.webp` (aged brown paper), live SVG type, `bail.webp` (the rod and rollers that hold the sheet) and `body.webp`. All machine parts are cut from the single photo `14-typewriter/01-image-2209b.webp`, so they line up. The carriage and bail step left on strikes and return right at line changes; a pressed key is a crop of the body.

The original background and other art are supplied project assets. The bundled typewriter face is [Special Elite](https://github.com/google/fonts/tree/main/apache/specialelite), distributed under the adjacent Apache 2.0 license file.
