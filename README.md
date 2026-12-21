# Chronic

Chronic is a web-first screen-time recap prototype. It turns usage data into shareable cards and lets friends compare their summaries in rooms. An Android companion gathers available device usage data and opens the web app with a compact payload.

## Repository

```text
web/       React and Vite app, room API, and public assets
android/   Android companion app and Gradle build
docs/      Product notes and architecture research
```

## Current prototype

- The web app supports personal wrap cards, manual and CSV entry, room comparisons, and Android and iOS import flows.
- The Android companion requests Usage Access and collects the last seven complete days of available activity events, plus available historical usage buckets. It does not request internet access.
- Android history varies by device. Historical buckets can cover partial or expanded periods, so they do not guarantee a complete calendar year.
- The iOS import accepts formatted app usage text. The Shortcut still needs to be built and tested on an iPhone.
- Room summaries are shared with the server when a user joins a room. The Android handoff is carried in the URL fragment.

Open `/debug` on the web app to inspect the 15-scene reference wrap without pairing a phone. The artwork and motion modules are in `web/public/assets/wrapped/`.

## Run the web app

```bash
cd web
npm ci
npm run dev
```

Build and test the web app with `npm run build` and `node --test src/lib/*.test.js` from `web/`. Room storage and deployment setup are described in [web/README.md](web/README.md).

## Build the Android companion

Install an Android SDK with the required platform and build tools. Create `android/local.properties` with your SDK path, or configure the SDK through your environment.

```properties
sdk.dir=/path/to/Android/Sdk
```

```bash
cd android
./gradlew :app:testDebugUnitTest :app:assembleDebug
```

The debug APK is written to `android/app/build/outputs/apk/debug/`.

## Further reading

[Product notes](docs/chronic.md) and [screen-time architecture research](docs/Screen%20time%20wrapped%20architecture.md) include ideas beyond the current prototype.
