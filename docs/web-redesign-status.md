# Chronic web redesign status

The reference homepage, manual and CSV setup dialog, room recap, and personal deck are wired into the React app. The Android and iPhone routes still hand imports to `/import`. The existing room API and full pairwise blend remain available.

## Preview and live data

- `/` opens the complete reference wrap over the homepage. `/debug` exposes five fixture profiles, a scene picker, Replay, Pause and Save. `/r/DEMO22` previews the three shared recap scenes without a room API call.
- `/wrap` uses the current import. Scene numbers follow their reference positions, with unavailable stats omitted. Monthly Android buckets can select a calendar page. The star requires an observed daily date. No personal total is projected to a year.
- Manual entry and normalized CSV are parsed in the browser. A room create, join or update sends the existing server-approved member schema with app names redacted first. Personal scores and fixtures are kept out of the room request.
- The graphic and its controls have separate layouts. Pixelta, Carlito, DM Mono, the bitmap LCD, and Special Elite are served locally. The supplied calendar, claw, drawer, envelope and typewriter modules retain their own layered animation. Entry, settled states, outgoing wipes, cancellation, replay, optional sound, and reduced motion are coordinated by the player.
- Export mounts a separate settled scene at 1080 × 1920. The reference preview has 15 scenes. Keepsake is deferred.

## Verification

- `npm run build` and `node --test src/lib/*.test.js` passed. The 10 tests cover both previous handoff formats, sparse manual imports, monthly buckets, CSV date and count handling, categories, and privacy.
- Chromium verified the production assets for all 15 scenes, desktop homepage and 375 px mobile layout, quick calendar Next → Back → Escape and focus restoration, Reduce during the claw lift, a 1080 × 1920 export during typing, manual import through to a sparse wrap, iPhone hash removal, the three room recap cards, and a room join against a local API stub.
- Lint completed with warnings and no errors. Git whitespace validation passed.

## Limits

- Balloon and hot-air balloon entrance sprites use the supplied reconstructed cutouts. The final art uses the reference photography. Some crops, graphics, and live type placements differ from the flattened preview, including retouching where proof marks were part of a photo.
- The production room store and real phones were not exercised in this pass. The current Android payload does not contain mobile network, install, share, or short-check counts. Those scenes appear for fixtures and for imports that include the matching metrics.
- Artwork and font publication rights remain open. No commit, push or deployment was made.
