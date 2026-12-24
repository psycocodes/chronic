# chronic web

Unified web app for Chronically Online Wrapped: wrap story cards, rooms (1v1 blend + group battle), iOS Shortcut receiver, APK downloads.

- `npm run dev` / `npm run build`; tests: `node --test src/lib/*.test.js`
- `/debug` (dev only) previews every slide with fixture phones. `/r/DEMO22` previews a demo room.
- Deploy: push to `main`; Vercel builds the `web` folder (project `chronically-online`, https://chronicallyonline.vercel.app). `scrub` in `src/lib/analytics.js` keeps stats and room codes out of Vercel Web Analytics.
- Rooms live in a private Vercel Blob store (`BLOB_STORE_ID` env + Vercel OIDC), one immutable JSON per member at `rooms/{CODE}/{memberId}.json`. `api/room.js` validates every member with `src/lib/sanitize.js`.
- `public/downloads/chronic.apk` is committed. To update it, run `./gradlew :app:assembleDebug` in `../android` and copy `app/build/outputs/apk/debug/app-debug.apk` over it.
- iOS: `SHORTCUT_ICLOUD` in `src/ui.jsx` is the shared shortcut people add. It must keep the name in `SHORTCUT_NAME`, because the site runs it by name.

## Handoff formats (all in the URL `#fragment`, never sent to the server)
- Android: `/import#d=<base64url JSON>&room=CODE` — `{v,src:'android',days,apps:[{n,p,s,c}],daily,hourly,unlocks,notifs,longest,year}`
- iOS Shortcut: `/import#days=7&room=CODE&ios=<URL-encoded "App::seconds" lines>`
