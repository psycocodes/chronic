<p align="center">
  <a href="https://chronicallyonline.site/start"><img src="docs/readme/header.png" width="100%" alt="A classic Windows-style Chronic dialog asks how chronically online you are. Two little pixel characters sit on a sofa beside a plant in a welcome window. Three example scenes peek out: stacked retro TVs, quick-check signs, and a typewriter, with a hidden personality reveal blurred."></a>
</p>

<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/intro-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/readme/intro-light.png">
    <img src="docs/readme/intro-light.png" width="100%" alt="Chronic: your screen time in review. A little recap of your big internet life. An animated screen-time recap for Android and iPhone.">
  </picture>
</h1>

<p align="center">
  <a href="https://chronicallyonline.site/start"><img src="docs/readme/button-start.png" alt="Make my wrap" width="240"></a>
  <a href="https://chronicallyonline.site/room"><img src="docs/readme/button-room.png" alt="Join a room" width="240"></a>
  <a href="#for-the-builders"><img src="docs/readme/button-build.png" alt="For builders: architecture and setup" width="240"></a>
</p>

<p align="center">
  No account required · Android + iPhone · Solo + friends
</p>

<p align="center">
  <a href="#what-we-built">What we built</a> · <a href="#the-design">Design</a> · <a href="#get-started">Get started</a> · <a href="#for-the-builders">Development</a> · <a href="#privacy">Privacy</a>
</p>

---

## What we built

Most screen-time dashboards tell you how many hours you've spent looking at a screen. We wanted to make those numbers feel a little more human: something you could laugh at, reflect on, and send to a friend.

Chronic brings together a native Android companion, an iPhone import flow, a web-based recap engine, and optional shared rooms. It transforms the usage data a phone makes available into animated scenes instead of another dashboard full of bar charts. The result is a little digital time capsule, shaped by your habits rather than a predetermined story.

| Explore your own internet life | Find out how online your friends are |
| :--- | :--- |
| See your screen time, app rankings, peak usage periods, and supported habit metrics. | Create or join a room with a code; compare your activity with friends. |
| Discover a scrolling personality and a personalized digital keepsake. | Explore blends, yearbook-style awards, and group leaderboards. |
| See a recap based on the data your device actually provides. | Compare Android and iPhone habits using available, comparable metrics. |

## The design

We wanted Chronic to feel like a little place on the internet, not a productivity app.

The visual language mixes retro web interfaces, pixel art, halftone printing, nostalgic objects, tactile paper, and the warmth of a tiny virtual room. The homepage even has little things you can interact with: lamps, drawers, mugs, a curtain, and our little pixel characters.

Our recap scenes are designed around the statistics themselves. Rather than applying the same graph to every metric, we explored distinct props, typography, handcrafted visual details, motion, and material treatments. We’ll leave the rest for you to discover.

[@oyasumisneha](https://github.com/oyasumisneha) contributed to the visual direction, recap concepts, and the design and iteration of characters and keepsakes. See the [Figma archive](https://www.figma.com/design/sB4B1KNT6s6Mtyo5GzyaBP) (team access may be required).

### The internet's least productive yearbook

<p align="center">
  <img src="docs/readme/cat-yearbook.jpg" alt="Eleven low-poly cat character concepts: Checker, Pacer, Night Owl, 3 AM Regular, Doomscroller, Binge Watcher, Night Texter, Light Sleeper, Deep Scroller, Group Chat MVP, and Main Character." width="100%">
</p>

We also explored eleven very low-poly cats, each with a distinct personality and props inspired by familiar online habits. They're playful character concepts, not clinical labels.

<details>
<summary><b>Open the personality file</b></summary>

| Personality | A suspiciously familiar habit |
| :--- | :--- |
| Checker | Just one quick check... again. |
| Pacer | Always moving between things. |
| Night Owl | The phone comes alive after dark. |
| 3 AM Regular | Somehow, it's 3 AM again. |
| Doomscroller | The feed never seems to end. |
| Binge Watcher | One more episode. |
| Night Texter | The best conversations happen late. |
| Light Sleeper | One buzz, and you're awake. |
| Deep Scroller | You've reached a truly obscure corner of the internet. |
| Group Chat MVP | The group chat wouldn't be the same without you. |
| Main Character | Your internet life deserves a credits sequence. |

</details>

## Get started

1. **[Open Chronic](https://chronicallyonline.site/)** and select **Make my wrap**.
2. Pick a name and an avatar. No account or email required.
3. Connect your phone: use the [Android companion](https://chronicallyonline.site/connect/android) or follow the [iPhone Shortcut instructions](https://chronicallyonline.site/connect/ios).
4. Play your recap, make a keepsake, or [join your friends in a room](https://chronicallyonline.site/room).

<details>
<summary><b>Device setup and data coverage</b></summary>

- **Android:** The companion requests Usage Access and collects the available activity events from the last seven complete days, along with available historical usage buckets. It uses the internet only for **Send to my computer**. The [APK](https://chronicallyonline.site/downloads/chronic.apk) is distributed directly; only install it if you trust the project.
- **iPhone:** On iOS 26 or later, the shared Shortcut reads last week's Screen Time and opens the web import page with formatted app usage text. The Shortcut integration still needs on-device testing.
- **Computer:** Open the wrap on your phone, choose **Send to my computer**, and enter the six-character code.
- **Coverage:** Recent Android event-based metrics use up to seven complete days of available activity. Historical totals depend on the device's retention. A partial observation window is not a complete year of usage.

</details>

---

## For the builders

**Stack:** React · Vite · JavaScript · Kotlin · Android Usage Access · Gradle · Vercel · Upstash Redis

### Under the hood

Chronic's challenge is not just visualizing numbers. Android and iOS expose different usage information, and even two Android devices may retain different amounts of history. We have to work with what a device actually provides, make gaps visible, and keep a useful recap even when some metrics aren't supported.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/architecture-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/readme/architecture-light.png">
    <img src="docs/readme/architecture-light.png" width="640" alt="How Chronic fits together. The Android companion and the iPhone Shortcut open the web app with the usage data in the link's fragment. The browser reads it and makes the animated wrap and keepsake. Only if someone asks for it, an encrypted wrap goes through /api/pair, kept in Vercel Runtime Cache for up to 30 minutes, and a summary goes to /api/room, kept in Upstash Redis.">
  </picture>
</p>

Nothing on a solid line reaches our server. Dotted lines only happen when someone chooses to send a wrap to a computer or join a room.

- **Data ingestion.** The Android companion collects available usage statistics and opens the web app with a compact payload in the link's `#fragment`, which browsers don't send to servers. The iPhone Shortcut does the same with the formatted text it can provide.
- **Interpretation.** The web app normalizes incoming data and renders the corresponding recap. Metrics are constrained by platform capabilities and observed date ranges rather than made up to fill slides.
- **Motion and presentation.** Different scenes translate numeric data into distinct visual metaphors. We prototyped materials, app-specific assets, timing, and interactions before bringing them into the recap.
- **Rooms.** `web/api/room.js` rebuilds every card from a list of allowed fields before storing it. A room is one Redis hash, so opening it takes a single command. Joining, locking and closing run as small Lua scripts, so two people can't take the last of the 30 places and nobody can slip into a room while it closes.
- **Who can change what.** There are no accounts. Each browser keeps a random secret ID for its own cards, and the room stores only a hash of it. The host is whoever made the room.
- **Cross-device transfer.** The phone encrypts the wrap (AES-GCM) before `web/api/pair.js` holds it. The key comes from the QR code or the six typed characters, and neither is sent to the server. The wrap is deleted on arrival or after 30 minutes.
- **Pages and delivery.** Every push to `main` is built and deployed by Vercel. The build writes a real HTML file for each public page, so link previews and search engines can read it. Rooms and wraps stay out of search.

### Repository layout

```text
chronic/
├── android/       Kotlin companion app and Gradle project
├── web/           React/Vite app
│   ├── api/       Rooms, and the phone-to-computer handoff
│   ├── public/    Artwork, static assets and companion APK
│   └── src/       UI, normalization, validation and analytics
├── docs/          README artwork
└── LICENSE        MIT, for the code
```

### Run locally

You will need Git, Node.js and npm.

```bash
git clone https://github.com/psycocodes/chronic.git
cd chronic/web
npm ci
npm run dev
```

Use the development-only `/debug` route to explore the 15-scene reference wrap with fixture data. The artwork and motion modules are in `web/public/assets/wrapped/`.

**Build and test the web app:**

```bash
npm run build
node --test src/lib/*.test.js
```

**Build and test the Android companion:**

Install the Android SDK with the required platform and build tools. Set `sdk.dir` in `android/local.properties` to your SDK path or configure the SDK through your environment. Then run the following from the repository root.

```bash
cd android
./gradlew :app:testDebugUnitTest :app:assembleDebug
```

On Windows, use `gradlew.bat` instead. The debug APK is placed in `android/app/build/outputs/apk/debug/`.

For deployment, the room API, Upstash Redis configuration, APK distribution and the iOS Shortcut URL, see [web/README.md](web/README.md).

### Current boundaries

Chronic is an evolving project. Some historic metrics are platform-specific or may not exist on particular devices; iOS Shortcut testing and differences in retention are important areas for continued work. Use fixtures and anonymized samples when developing, and never commit private usage exports, room codes or secrets.

## Privacy

The solo wrap stays in the browser, and keepsake photos stay on your device. The optional computer transfer carries an encrypted payload that expires after delivery or 30 minutes, as described in our privacy notice.

Joining a room is a deliberate choice to share a summary. People with the room code can view its submitted summaries; hidden app names are not sent, and closing the room deletes its cards. Only share a room code with people you intend to invite.

Read the full [privacy notice](https://chronicallyonline.site/privacy).

---

## License

The code is under the [MIT License](LICENSE). That doesn't cover the artwork, characters, avatars, photos, fonts or brand logos: those belong to their owners, and you need their permission to reuse them. Fonts and libraries by other people are listed with their licenses in [licenses.txt](web/public/licenses.txt).

---

<h2 align="center">Made with love, by two chronically online people.</h2>

<p align="center">
  <img src="docs/readme/pal-blue.gif" alt="Blue pixel character" width="84">
  <img src="docs/readme/pal-yellow.gif" alt="Yellow pixel character" width="84">
</p>

<p align="center">
  <a href="https://github.com/oyasumisneha"><b>@oyasumisneha</b></a> (<a href="https://x.com/oyasumisneha">X</a>) and <a href="https://github.com/psycocodes"><b>@psycocodes</b></a> (<a href="https://x.com/mohikshitghorai">X</a>)
</p>

<p align="center">
  <a href="https://buymeacoffee.com/oyasumisneha"><img src="docs/readme/coffee-sneha.png" alt="Buy Sneha a coffee" width="300"></a>
  <a href="https://buymeacoffee.com/mohikshit"><img src="docs/readme/coffee-mohikshit.png" alt="Buy Mohikshit a coffee" width="300"></a>
</p>

<p align="center">
  <i>Thanks for stopping by our little corner of the internet.</i>
</p>

<p align="center">
  <a href="https://chronicallyonline.site/"><img src="docs/readme/button-start.png" alt="Make my wrap" width="240"></a>
</p>

<p align="center">
  <sub><i>Chiikawa</i> characters are by Nagano.</sub>
</p>
