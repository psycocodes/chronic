# Chronically Online Wrapped: ideas and next steps

A Spotify-Wrapped-style recap of phone screen time. Privacy is the pitch: all processing stays on the device or in the browser, nothing is uploaded.

## Idea 1: Android app (Kotlin, Compose)
- Reads `UsageStatsManager` after the user grants usage access. No INTERNET permission.
- Yearly totals cover about 2 years, monthly about 6 months, events about 10 days. Phone makers may differ.
- Cards: total time, top 5 apps, category split, personality label, most-online month, recent habits, share card.
- Next steps:
  1. Data spike: debug screen showing yearly, monthly and 10-day event data. Compare by hand with Digital Wellbeing on 2–3 phones (Pixel, Samsung, Xiaomi).
  2. Stats engine as pure Kotlin with unit tests.
  3. Wrap UI (7 animated cards), then share card export, then a daily WorkManager snapshot to Room.

## Idea 2: Web wrap from screenshots (React, Vite, Tesseract.js)
- Users upload Screen Time or Digital Wellbeing screenshots (about 4 weeks). Reaches iPhone users and anyone who won't install.
- Next steps:
  1. OCR spike on about 10 real screenshots (iOS and Android, light and dark). Measure how many rows parse correctly.
  2. Editable review table before the wrap is built, since OCR will misread rows.
  3. Stats engine with tests, then swipeable cards and PNG share image.

## Risks to check first
- Retention periods differ by phone maker. Hide cards whose data is missing.
- Google's own weekly wrap exists. Differentiate on a yearly view, personality and shareability.
- Usage-access permission may slow Play Store review. Explain it clearly and ship an APK to early testers.
- Screen Time layouts change with OS updates. Keep one parser per layout version.

## Open questions
- Is Android's `queryAppUsageDuration` worth using once documented?
- Launch timing: December 2026 or a January "your 2026" release?
- App name and brand.

Source: Claude Docs handoff, "Chronically Online Wrapped — Handoff" (rev 6).

Full path: /shared/code/root/ideation/chronic.md
