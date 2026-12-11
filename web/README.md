# chronic web

Unified web app for Chronically Online Wrapped: wrap story cards, rooms (1v1 blend + group battle), iOS Shortcut receiver, APK downloads.

- `npm run dev` / `npm run build`; tests: `node --test src/lib/lib.test.js`
- Deploy: `npx vercel@latest deploy --prod` (project `chronically-online`, alias https://chronically-online-ochre.vercel.app)
- Rooms live in a private Vercel Blob store (`BLOB_STORE_ID` env + Vercel OIDC), one immutable JSON per member at `rooms/{CODE}/{memberId}.json`. `api/room.js` validates every member with `src/lib/sanitize.js`.
- APKs are copied into `public/downloads/` before deploy (gitignored): `chronic.apk` from `../app` (`./gradlew :app:assembleDebug`) and `usage-inspector.apk`.
- iOS: after building the Shortcut on an iPhone (recipe on `/connect/ios`), set `VITE_SHORTCUT_URL` to its iCloud link and redeploy.

## Handoff formats (all in the URL `#fragment`, never sent to the server)
- Android: `/import#d=<base64url JSON>&room=CODE` — `{v,src:'android',days,apps:[{n,p,s,c}],daily,hourly,unlocks,notifs,longest,year}`
- iOS Shortcut: `/import#days=7&room=CODE&ios=<URL-encoded "App::seconds" lines>`
