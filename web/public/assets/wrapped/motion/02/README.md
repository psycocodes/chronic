# 02 / Peak month calendar

```js
import { mount } from './02/index.js';
const calendar = mount(document.querySelector('#peak-month'), {
  month: 7, year: 2026, peakDay: 15,
});
await calendar.ready;
calendar.replay();                  // starts at January and stops at July
calendar.update({month: 'February', year: 2028, peakDay: 29, animate: true});
```

Run via a local HTTP server or the hosting application; browsers block module imports and asset fetches from `file://`. The renderer draws on a 716 × 1268 canvas that scales to its host. There is no MP4 and nothing is uploaded. The calendar defaults to the approved October 27, 2026 sample when no month/date is supplied.

## Live data and playback

- `month` is 1–12 (January = 1), a full month name, or an ISO date string; `selectedMonth` and `peakMonth` are compatible aliases at mount. `peakDate: '2026-07-15'` is an alternative to separate date inputs. `year` determines the weekday grid and leap days. When a given month's peak day is absent or invalid, no star is shown.
- Optional `headline`, `subtitle`, `eyebrow`, `label`, `badge`, `footer`, `sample`, and `chromeColor` control visible copy. User data defaults to a non-sample badge.
- Silent playback runs on mount and starts at January. `autoplay:false` settles immediately. `replay()` is silent; `replay({sound:true})` must be called from a user gesture to enable the foley. `update(data)` refreshes headlines, dates, year and/or theme; pass `animate:true` to play from January. `destroy()` removes the component. Reduced-motion visitors land directly on the selected month unless the host explicitly overrides `reducedMotion`.
- The index and calendar dates are rendered from data, not included in the art assets. The HTML image description announces the selected month and peak day. Set `controls:false` to handle replay in the host.

## Editable layers

- `art/paper-xx.jpg`: separate revised seasonal backdrops.
- `art/page-xx.jpg`: twelve unlettered calendar face textures, including original October florals and seasonal recolors. Replace a source texture rather than repaint the full slide.
- `art/binder-and-shadow.webp`, `art/rings.png`: source binder stack and cast shadow, then the actual photographed ring geometry above the turning paper.
- `art/white-back.jpg`: unprinted light card stock. The page bends over the rings on a textured canvas mesh, showing the reverse under lighting before passing behind the binder.
- `art/projection.json`, `art/palette.json`: front face projection and month color records. `art/paper-turn.wav`: separately downloadable short optional foley. `reference/approved-october.png` is the exact approval reference; live type and mesh rendering may differ by a few pixels.
