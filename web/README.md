# chronic web

Unified web app for Chronically Online Wrapped: wrap story cards, rooms (1v1 blend + group battle), iOS Shortcut receiver, APK downloads.

- `npm run dev` / `npm run build`; tests: `node --test src/lib/*.test.js`
- `/debug` (dev only) previews every slide with fixture phones.
- Deploy: push to `main`; Vercel builds the `web` folder (project `chronically-online`, https://chronicallyonline.site; https://chronicallyonline.vercel.app is the same site). `scrub` in `src/lib/analytics.js` keeps stats and room codes out of Vercel Web Analytics.
- Rooms live in Upstash Redis (`KV_REST_API_URL` and `KV_REST_API_TOKEN`, set by the Vercel integration), one hash per room at `room:{CODE}` with a card per hashed memberId. `api/room.js` validates every member with `src/lib/sanitize.js`.
- `public/downloads/chronic.apk` is committed. To update it, run `./gradlew :app:assembleDebug` in `../android` and copy `app/build/outputs/apk/debug/app-debug.apk` over it.
- iOS: `SHORTCUT_ICLOUD` in `src/ui.jsx` is the shared shortcut people add. It must keep the name in `SHORTCUT_NAME`, because the site runs it by name.

## Handoff formats (all in the URL `#fragment`, never sent to the server)
- To the Android app: `chronic://connect?site=HOST&room=CODE&pc=CODE`, or `/connect/android?room=CODE#me=…&pc=…` on either address (`public/.well-known/assetlinks.json` lists the key the app is signed with). The app opens the address the link came from.
- Android: `/import#d=<base64url JSON>&room=CODE&me=…&pc=…` — `{v,src:'android',days,apps:[{n,p,s,c}],daily,hourly,unlocks,notifs,longest,year}`
- iOS Shortcut: `/import#days=7&room=CODE&ios=<URL-encoded "App::seconds" lines>`
