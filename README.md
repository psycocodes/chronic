# Chronically Online Wrapped (`chronic`)

An **archive-first, privacy-first** screen-time recap ("Spotify Wrapped for your phone"), built so every bit of phone-usage processing stays local on your device or in your browser.

## Core Architecture

1. **No telemetry, raw data stays local:** The Android app declares **no `INTERNET` permission** and disables cloud backup (`android:allowBackup="false"`). The only server data is the redacted room summary a user chooses to share.
2. **Archive first, wrap honestly later:** Android prunes raw `UsageEvents` after ~10 days, returns unclipped rolling 30/365-day buckets, and removes history when an app is uninstalled. Capturing daily archives and caching app metadata from day one is required for an accurate year-end recap.
3. **One interval fact schema (`UsageFact` + `CoverageStatus`):** Every source (Android event replay, Android rolling buckets, iOS Shortcuts JSON log, screenshot OCR fallback, and optional side exports like Spotify/YouTube/Discord/ChatGPT) normalizes into interval-based facts with explicit `granularity`, `derivation`, and `coverage` metadata so UI cards never silently extrapolate.

See [docs/chronic.md](docs/chronic.md) and [docs/Screen time wrapped architecture.md](docs/Screen%20time%20wrapped%20architecture.md) for the full ideation notes and architecture report.

## Prototype v0.2 (unified web app)

- **Web app** (`web/`, live at https://chronically-online-ochre.vercel.app): wrap story cards, rooms with 1v1 blend + group leaderboard/awards, QR codes, APK downloads, iOS Shortcut receiver, manual entry fallback. Rooms are the only server-side data (redacted summaries the user approves).
- **Android bridge** (`app/`): reads the last 7 complete days of UsageEvents (ported `SessionReplayEngine`) + the rolling yearly bucket, then opens `…/import#d=…` in the browser. Still no `INTERNET` permission.
- **iPhone**: Apple Shortcut recipe on `/connect/ios` (needs to be built once on an iOS 26+ iPhone).

## Current Repository Contents

- `app/` — Baremetal initial Kotlin Android application (`dev.chronic.app`, pure Android SDK `Activity` + programmatic `LinearLayout` UI, AGP 9.3.2 built-in Kotlin, `compileSdk = 37`, `minSdk = 26`, `targetSdk = 36`):
  - **Domain & Archive Core:** `UsageModels.kt` (`UsageFact`, `Granularity`, `Derivation`, `CoverageStatus`, `AppWrapEntry`) and `ArchiveStatsCalculator.kt` (coverage summary, finest-wins totals, and sample wrap calculation).
  - **Baremetal Android Shell:** `MainActivity.kt` checks `AppOpsManager` Usage Access status (`PACKAGE_USAGE_STATS`), displays either a live 24-hour `UsageStatsManager` preview (when granted) or a deterministic sample wrap preview with honest coverage labels, and provides a button to open Android's Usage Access settings.

## Building & Testing

Create `local.properties` pointing to your Android SDK (ignored by Git):

```properties
sdk.dir=/path/to/Android/Sdk
```

Then build the debug APK and run unit tests:

```bash
./gradlew :app:testDebugUnitTest :app:assembleDebug
```
