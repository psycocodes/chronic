# Android companion implementation

The companion uses Chronic’s paper, ink and blue palette with a collaged phone cutout and a native usage receipt. The permission screen explains what the app reads, how to grant access and when data goes to the browser. Restricted settings help opens Android App info.

A foreground read shows progress and produces a receipt from the days with recorded activity. Android’s longer-term reporting period is labeled approximate, with its own date range. When the device supplies only longer-term totals, the receipt uses those totals for its average and top apps. Empty and failed reads offer Retry. The ready screen offers Refresh usage and Open my recap.

The activity keeps a successful summary in memory while access remains granted. It cancels a pending read on stop, rejects callbacks from superseded attempts and checks permission again at completion and handoff. The signed debug APK requests only Usage Access. The existing version 1 payload still travels in the fixed recap URL’s fragment with the validated room code when present.

## Bundled assets

| Android resource | Existing Chronic source |
| --- | --- |
| `res/font/pixelta.ttf` | `web/public/assets/reference/pixelta.ttf` (Pixelta by Blankids Studio) |
| `res/font/carlito.ttf`, `res/font/carlito_bold.ttf` | `web/public/assets/wrapped/motion/02/art/Carlito_400Regular.ttf` and `Carlito_700Bold.ttf` |
| `res/font/dm_mono.ttf` | `web/public/assets/wrapped/motion/02/art/DMMono_400Regular.ttf` |
| `res/drawable-nodpi/android_phone.png` | `web/public/assets/reference/android-phone.png` |

The APK includes the Carlito and DM Mono SIL Open Font License notices under `assets/licenses/`. Confirm redistribution rights for Pixelta and the phone cutout before public release.

## Build and verification

- Debug APK at `android/app/build/outputs/apk/debug/app-debug.apk`. Its signature verified and its manifest contains only `android.permission.PACKAGE_USAGE_STATS`.
- `./gradlew :app:testDebugUnitTest :app:assembleDebug` passed from `android/`. All 11 tests passed, including the eight existing collector-domain and replay tests and three read-state tests.
- On the API 35 emulator, checked a fresh permission prompt, returning without access, expanded restricted settings guidance, the App info shortcut, granting via Settings, the populated receipt, refresh and returning from Home. Checked that a valid room appears and a subsequent malformed code leaves it intact.
- Verified that revoking access removes the recap action and granting it again produces a fresh receipt. Verified that a missing browser shows a recoverable error and the same action opens Chrome after it is enabled. The browser test used an offline emulator.
- Checked landscape rotation with the room retained, and a narrow viewport at 200% font scale with system animations disabled. A long app identifier wrapped with its duration visible below.
- [Permission](../android/build/android-design/permission.png), [restricted settings help](../android/build/android-design/restricted-help.png), [ready receipt](../android/build/android-design/ready.png), [landscape](../android/build/android-design/landscape.png), [large-text receipt](../android/build/android-design/receipt-large-text.png), [browser recovery](../android/build/android-design/browser-unavailable.png) and [revoked access](../android/build/android-design/revoked.png).

Standalone captures of the loading and empty states, TalkBack traversal, physical-device restricted settings, Settings launch failures and the online web import remain unverified.
