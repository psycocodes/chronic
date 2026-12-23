# Android companion design guide

## Purpose
Android is the local data adapter for the web-first Chronic experience. Lead users through permission, collection, and opening their recap. Keep the recap and social experience on the web.

## Visual direction
Use the existing website as the source of truth. Paper #f6f4e8, ink #251b4b, primary blue #3041b6. Use Pixelta for the wordmark and short display headings, Carlito for readable body/UI copy, DM Mono for dates and receipt statistics. Fonts already exist in web/public/assets/reference and wrapped/motion/02/art. Bundle a small curated copy in Android res/font with a provenance note. Reuse a small existing transparent cat or phone cutout as decorative hero art, never the entire web page as a background. Use cream paper panels, fine blue rules, restrained collage offsets, generous whitespace and a receipt-like results panel. Avoid the old neon dark UI.

## Screens and states
1. Permission needed. Chronic wordmark, short heading “Your phone has receipts.”, small illustration, one primary “Allow usage access” action, compact numbered instructions. Explain reading usage, on-device processing and user-initiated web handoff. On return without access, show expandable restricted-settings help with App info action and conditional OEM wording.
2. Reading. Honest “Reading your available history” text and progress indicator. Explain recent detailed activity plus available longer-term totals, never promise a full year. Disable duplicate collection and browser handoff while loading.
3. Ready. “Your recap is ready.”, actual recorded coverage and daily average plus top apps in a receipt. Avoid judgmental canned results and the word exact for reconstructed events. Primary “Open my recap”, secondary refresh. A room code, when present, belongs in a small contextual label.
4. Empty/error. Plain actionable message and Retry. Permission revocation invalidates cached data. Browser and Settings failures must be recoverable.

## Interaction and accessibility
Use native views and existing programmatic UI ownership; no new UI framework dependency. Respect system insets, font scale, scrollability, TalkBack order and 48dp touch targets. Text must remain selectable/readable and controls distinguishable without colour. Small entry fade/lift and receipt reveal only, respect disabled system animations. Cancel running UI callbacks on destruction and never update a destroyed Activity. No sound required.

## Scope and invariants
Preserve offline permission policy, validated room deep links, fixed web destination and payload format. Do not add background collection, accounts or telemetry. Update only companion presentation and lifecycle/error handling necessary for reliable flows. Preserve all existing collector tests. Keep web sources unchanged. No commits, pushes or deployments.

## Acceptance
Build debug APK, run Android unit tests, inspect on emulator if available. Exercise permission denied/granted, retry, resume and rotation/loading transitions, long app names and large fonts. If no emulator, explicitly report which visual/device checks remain unverified. Deliver APK path and implementation summary.
