# Chronically Online Wrapped — card design ideas

Research and proposal · 11 December 2026 · React + plain CSS/Web Animations + Web Audio

## Direction: your phone usage, presented as evidence from a very unserious museum

Keep Bricolage Grotesque, Space Mono, acid lime, hot pink, ink, grain, huge numerals and sticker tags. Give each card a distinct physical metaphor: a case file, timer, thermal meter, collectible, chart, receipt or joint invoice. The upgrade is choreography and composition, not more decoration everywhere. Alternate loud posters with quiet paper artifacts. Each scene should have one dominant surprise, then settle into a screenshot worth keeping.

Read before proposing: `web/src/cards.jsx` and `web/src/styles.css`. Current strengths: responsive `cqw` typography, eligibility gating, nice color continuity, readable comparison model, 9:16 capture. Current opportunities:

- Most scenes repeat kick → spacer → huge fact → paragraph. Change the silhouette across scenes.
- Existing motion is count-up, bar growth and flame pop. Introduce anticipation, a reveal and a final readable hold.
- `Story` remounts a single card with a fixed 6000 ms timer. Two temporary scene layers are needed for exits; interactive scenes need an explicitly paused timer.
- Pause currently stops navigation and the progress bars, not every card animation. Timer restarts on resume rather than retaining elapsed time. A shared scene clock should govern both.
- `saveCard` waits 1200 ms, which is not a reliable future animation-completion contract. Render a separate final-state export composition.
- `.static` currently changes geometry only; it does not disable count-up or CSS motion. Static grid cards should immediately show final data.
- Yearly receipt already labels approximate rolling Android buckets. Preserve that honesty. Monthly data is not established by these card files: new monthly cards must be gated on actual month buckets.
- Shared-app panels use `.grid2`, which globally becomes one column below 820 px; give story layouts their own container-scoped rules.

## Reference teardown: evidence and translation

These are research references, not frame-by-frame authenticated app recordings. Documented product/design facts are distinguished from proposed adaptations. Exact choreography and sound recipes below are original implementation proposals, not claims about competitors' timings or audio engines. Public web search was used; no authenticated Mobbin collection or Firecrawl capture was inspected.

| Reference | Supported design/product observation | Adaptation for this product |
| --- | --- | --- |
| [Spotify Wrapped 2023 design submission](https://www.oneclub.org/awards/theoneshow/-award/53395/wrapped-design/) | Layering and deliberately loose composition connect online and offline culture. The entry describes flexibility across physical and digital surfaces. | Mix precise data labels with crooked evidence stickers. One oversized cropped word can break the grid; the actual number and unit cannot. |
| [Spotify Wrapped 2024, Spotify design account](https://newsroom.spotify.com/2024-12-04/10-years-spotify-wrapped/) | Bright color, transforming layers and looping 2/4 motifs create a recognizable moving system. | Reuse a single rounded ribbon as meter, clock arc and transition mask. Let shapes transform between stories instead of random effects on every screen. |
| [Spotify Wrapped 2025, creative leadership interview](https://spotifyselects.substack.com/p/designing-2025-wrapped-turning-a) | Mixtapes, club flyers and zines inform a DIY collage direction; monochrome grounds selective color, while type and texture move together. | Add paper and ink breathing rooms between neon cards. Use torn edges, offset print shadows and one tape strip, without copying Spotify artwork. |
| [Spotify Wrapped 2025 animator portfolio](https://emanuelecolombo.it/spotify-wrapped-2025) | The creator's indexed project description identifies data-filled real-time Rive scenes and written motion specs. The opened page exposes little text, so exact scene details were not independently verified. | Transfer the principle of resilient data-driven motion, not the Rive dependency. Long names, zero values and variable ranks must remain valid at every keyframe. |
| [Spotify 2025 experience announcement](https://newsroom.spotify.com/2025-12-03/2025-wrapped-user-experience/) | Top Song Quiz makes a familiar ranking interactive; new identity and social features broaden the recap beyond totals. | A three-option top-app guess and a friend reveal create stakes before showing information. Don't put a quiz on every stat. |
| [Apple Music Replay support](https://support.apple.com/en-us/109356) | Replay separates annual/monthly listening insights, a highlight reel and sharing. This living support page is not a frozen 2025 visual specification. | Separate the cinematic story from its final export. Keep ranked data and dates calm and legible; let audio be optional atmosphere. |
| [YouTube 2025 personality design](https://blog.youtube/culture-and-trends/unpacking-youtube-recap-2025-personality/) | Eva Cremers' 3D characters have personality-specific movement: calm versus energetic, within one coherent visual world. | Give each archetype a movement personality using an emoji/abstract emblem, paper shadow and 2D transforms. No 3D runtime needed. Avoid fake rarity percentages. |
| [Duolingo's own 2025 announcement](https://www.linkedin.com/posts/duolingo_your-2025-year-in-review-is-out-have-you-activity-7402714272729931776-7um0) | Stats culminate in a learner style; minutes, XP, Chess and Score connect activity to an identity. Exact animation mechanics are not documented here. | Let the narrator react to the user's evidence. Archetype is the emotional payoff; stats support it. A rubbery stamp supplies mascot-like personality without a new character system. |
| [Strava 2026 Year in Sport help](https://support.strava.com/en-us/articles/15401959-how-do-i-view-my-year-in-sport) | Current recap includes monthly activity, personas, friend comparisons and customizable image sharing. Cards depend on available evidence. | Use a coherent collectible card frame and explicit eligibility. Give comparison cards a stable left/right identity and a compact summary suitable for saving. |
| [Reddit's official recap announcement](https://www.reddit.com/r/recap/comments/ze94hc/reddit_recap_2022_thanks_for_being_here_even_if/) and [2024 user example](https://www.reddit.com/r/recap/comments/1gzqblw/im_quitting_reddit/) | Bananas-scrolled turns an abstract quantity into a culturally specific unit; the 2024 thread illustrates sharing and reactions. These are historical references, not evidence of a 2025/26 launch. | Translate hours into equivalent 24-hour days. Keep the real unit alongside the joke; don't invent productive activities the user supposedly missed. |
| [Letterboxd 2025 public Year in Review](https://letterboxd.com/2025/) and [personal summary FAQ](https://embed.letterboxd.com/journal/2025-letterboxd-year-in-review-faq/) | The public editorial presentation is distinct from personal summaries. Poster art, ranked selections and community voice make taste tangible. | Treat top apps like a festival lineup or ticket collection. Borrow editorial hierarchy, not an unsupported claim that its personal recap uses story animations. |
| [Snapchat Recap 2025](https://newsroom.snap.com/snapchat-recap-2025) | Personalized short video revisits Snaps, Stories and Chats, centering friendship and ordinary moments. | Use names, emoji portraits and little context notes in blend cards. A two-person scrapbook is more personal than two anonymous bars. |
| [Instagram 2024 collage reporting](https://www.macrumors.com/2024/12/16/INSTAGRAM-2024-YEAR-IN-REVIEW/) | Historical seasonal Story collage lets people arrange personal imagery. Secondary reporting; do not treat it as a current guaranteed feature. | Let users choose one of three existing palette treatments for the outro export. Personal arrangement can be delightful without importing a photo editor. |
| [GitHub Unwrapped source](https://github.com/remotion-dev/github-unwrapped) and [creator process film](https://www.youtube.com/watch?v=WW8vIZ1kwR0) | A public, code-driven personalized video project provides a useful example of data transformed into a rendered story. It uses a different production stack. | Contribution-grid logic can inspire the yearly days mosaic. Keep our rendering deterministic and final-state-first; do not add video infrastructure for PNG delivery. |

### What feels current in 2025–2026: design inference

The strongest common direction is identity plus tactile specificity: a memorable artifact of *your* year, with movement that belongs to that artifact. Build a family of collected objects rather than a carousel of dashboard widgets. Use kinetic typography as an entrance or punchline, not perpetual motion over reading text. A count-up works when it lands; reveal some numbers instantly to vary rhythm. Small rotations and hard offset shadows supply depth cheaply. A clipped duplicate word can briefly stretch or skew behind the actual heading; never distort the only readable copy. Marquee bands work as peripheral texture for 1–2 scenes, then stop. Background motion should be one slow transformation, not endless animated grain.

The visual equivalent of haptics is compression → impact → settle: 70 ms press to scale .96, 160 ms return to 1, shadow shrinks then restores. Use it on buttons and stamps, without requiring device vibration. A short still interval before a reveal is often more effective than more particles.

## Shared composition and motion contract

- Canvas: 1080 × 1920; live aspect ratio 9:16. Content inset 8cqw (86 px at export), top safe zone 13cqw, footer starts no lower than 162cqw. Keep essential copy out of the top story controls and bottom platform overlays. Full-bleed export background, optional rounded corners only in the viewer.
- Type: hero 24–32cqw; title 12–17cqw; body 4.3–4.8cqw; metadata at least 3cqw. Use numeric tabular figures where counters need fixed widths. Long app/name fallback: 2 lines, then 10–12cqw, no clipped factual labels. Keep body to 2–3 short lines.
- Every export includes owner name(s), metric, unit, reporting period, source/approximation marker and brand. Existing single-user `Brand` lacks the owner's name; add it in the eventual implementation.
- Palette: existing ink #0d0a14, paper #fff3e2, lime #d4ff3a, pink #ff3d8b, blue #2b4bff, orange #ff6b1a, violet #9b5cff, cyan #3ddcff. Use ink for small text on neon; paper on ink/blue. Test actual text contrast. Pink outline text is decoration; essential labels remain solid.
- Timing below is relative to **scene entry after transition**. Standard reveal finishes by 1400 ms, followed by at least 3500 ms reading time. Default 6000 ms; dense charts/receipts 8000 ms; prompts wait for input. UI controls remain available throughout.
- Motion tokens: enter `cubic-bezier(.16,1,.3,1)`; settle `cubic-bezier(.2,.9,.3,1.12)`; exit `cubic-bezier(.4,0,1,1)`. Prefer transform/opacity. No animated blur, grain, large shadows or layout widths.
- One decorative loop maximum per scene, and normally none. Any idle sway runs once over 2400 ms and rests. No strobes, camera shake or rapid full-screen inversions.
- CSS keyframes or WAAPI animate all visuals. Numeric roll: animate fixed-height clipped digit strips using WAAPI `translateY`, landing on the final digit; screen-reader text is the final number. For times, derive hours/minutes once from rounded total minutes, avoiding independent rounding to 60m. Large counters should not enumerate every integer.
- Reduced motion: final composition immediately, no digit rolls, parallax, flips or wipes; manual advance by default. Still offer reveal buttons and selection feedback. Decorative audio is off by default too, with an explicit independent sound opt-in.

## Card-by-card specifications

Sketch notation reads top → bottom. All examples are placeholders populated from the actual payload. Every card inherits the export footer and reduced-motion behavior above. All animation timings are proposals.

### 1. Intro — case file (`intro`)

**Sketch:** `[case no. / period] / [hey, name] / OK SO. / WE NEED / TO TALK. / [crooked evidence seal] / [brand + source]`.

**Color:** ink field, paper heading; one lime tape strip and pink crescent partly outside frame.

**Motion:** 0–220 ms folder-tab slides down 3cqw; heading lines enter at 180/300/420 ms, translateY(8cqw) + opacity; 650–900 ms seal scales 1.25 → .96 → 1 and rotates −7°. Pink crescent moves only 4cqw over 1800 ms.

**Copy A:** “ok so. we have receipts.” **B:** “your phone called. it has notes.”

**Wow:** “evidence collected” stamps onto the name, making the intro feel personalized immediately. No scary surveillance language; use the real source and period.

### 2. Daily total — oversized split timer (`total`)

**Sketch:** `[daily average] / [6h] / [42m] / [28% of a 24h day OR x% of assumed waking time] / [short punchline]`.

**Color:** lime; ink hours; paper minute plaque with ink type and pink offset shadow.

**Motion:** 0–200 ms label fade; 180–850 ms hour/minute digit strips roll; 850–1020 ms plaque drops 2cqw and compresses scaleY(.94); 1100–1320 ms explanation appears. Do not animate an unrelated year projection here once dedicated year cards exist.

**Copy A:** “a daily standing appointment. with the rectangle.” **B:** “screen time had a full calendar.”

**Wow:** the minute plaque briefly pushes the hour line upward like two physical blocks colliding. Waking-hour percentage explicitly says “assuming 16 waking hours/day.”

### 3. Cooked-o-meter — kitchen inspection (`cooked`)

**Sketch:** `[inspection report] / [five-segment arc + pointer] / [3 / 5] / [verdict title] / [inspection stamp]`.

**Color:** orange, ink arc, paper verdict strip. Active segments lime → pink with explicit numeric labels; do not rely on color alone.

**Motion:** 120–720 ms pointer rotates from minimum to actual level (bounded CSS custom property); segments reveal every 90 ms; 800–1050 ms verdict stamp lands; flame-shaped CSS cutout squashes .9 → 1.08 → 1 once by 1250 ms.

**Copy A:** “lightly toasted. still structurally sound.” **B:** “crispy edges. excellent personality.” Low level: “barely warmed. teach us your ways.”

**Wow:** a little paper temperature ticket ejects with the exact score. Call this a playful usage label, never a diagnosis.

### 4. Top app — secret headliner (`top`)

**Sketch before:** `[guess your #1] / [sealed app ticket] / [option A] [option B] [option C] / [skip reveal]`. **After:** `[#1 stamp] / [app initials/icon] / APP NAME / [daily time] / [share of total]`.

**Color:** pink field, paper ticket, ink lettering, lime #1 sticker.

**Motion:** wait for choice; 0–120 ms selected option compresses; 120–450 ms two paper shutters translate apart; 450–750 ms name rises; 750–1050 ms metric appears; 1100 ms sticker lands. The three candidates are distinct actual apps, shuffled once per session; no fabricated distractors.

**Copy A:** “your emotional support app.” **B:** “at this point, it pays rent.” Correct: “you know yourself. concerningly well.” Other: “plot twist. the receipts say otherwise.”

**Wow:** the chosen option turns into the winning ticket when correct. Otherwise gently highlight the answer without a failure buzzer. Export only the final answer, never the quiz choices.

### 5. Top five — app festival lineup (`top5`)

**Sketch:** `[the rotation] / [#1 LARGE TICKET] / [2 name —— time] / [3 ...] / [4 ...] / [5 ...] / [daily-average label]`.

**Color:** paper, ink rules; category-colored ticket tabs. #1 uses lime, not five competing full backgrounds.

**Motion:** #1 drops 4cqw at 100–420 ms; rows 2–5 slide 3cqw at 320/430/540/650 ms for 280 ms each; bar tracks scaleX from zero for 500 ms in parallel. Text stays unscaled in a sibling layer.

**Copy A:** “the lineup was stacked. so was your screen time.” **B:** “five apps. one very busy thumb.”

**Wow:** all rank numerals align into a single oversized vertical typographic spine. Keep actual rank order stable during animation; no fake race.

### 6. Category split — attention ration pack (`cats`)

**Sketch:** `[where it went] / [largest %] / [category name] / [wide segmented strip] / [legend, 2 columns]`.

**Color:** blue/paper with the existing category palette inside the strip; ink text on light legend chips.

**Motion:** 100–650 ms strip reveals using an outer `scaleX` mask or clip; segments retain final proportions; 650–900 ms a paper bracket highlights the largest segment; legend appears by 1100 ms. Do not independently grow percentages so the intermediate chart suggests a false total.

**Copy A:** “your attention has a favorite genre.” **B:** “the group chat was only part of the plot.”

**Wow:** the leading segment's color becomes a large title underline. Labels say percent of categorized app time; include “other” for collapsed categories and disclose incomplete coverage.

### 7. Rush-hour clock — night radio (`clock`)

**Sketch:** `[peak activity] / [2am IS YOUR HOUR] / [24-bar skyline] / [00 06 12 18 23] / [night share]`.

**Color:** deep violet/ink, lime daytime bars, pink midnight–5am region, paper annotations.

**Motion:** 150–900 ms bars scaleY in a 20 ms stagger; 950–1200 ms thin indicator travels to peak; 1200–1400 ms peak time plaque locks in. One faint circle behind chart expands once over 1600 ms.

**Copy A:** “the algorithm knows your shift.” **B:** “prime time, apparently.” Low night share: “sleep made the schedule. respect.”

**Wow:** skyline's tallest bar gets a little antenna with the exact peak hour. Preserve the current readable 24-bar chart rather than replacing it with an ambiguous radial infographic. All-zero hourly data: omit peak claim; tied peaks: say “one of your busiest hours.”

### 8. Unlocks — notification contact sheet (`unlocks`)

**Sketch:** `[daily pickups] / [scattered miniature lock outlines] / [84] / [unlocks/day] / [rough interval note]`.

**Color:** cyan with ink number, paper mini-windows and one pink “again?” tab.

**Motion:** six decorative lock outlines pop at 100–500 ms; 250–850 ms counter roll; 900–1100 ms outlines stack neatly behind the number; one shackle rotates open at 1150 ms.

**Copy A:** “just checking. again.” **B:** “your lock screen knows you by now.”

**Wow:** chaotic notification-like tiles snap into one clean numeral pedestal. Decorative tile count is not a data encoding. “about every x minutes, assuming 16 waking hours” is an estimate, not measured intervals.

### 9. Longest session — uncut director's edition (`longest`)

**Sketch:** `[the extended cut] / [filmstrip frame] / [2h 14m] / [APP NAME] / [one continuous session]`.

**Color:** violet field, paper filmstrip, ink text, lime runtime ticket.

**Motion:** 0–400 ms filmstrip translates up 6cqw; 350–900 ms a progress stripe wipes across its bottom; 900–1120 ms runtime ticket swings −8° → 2° → 0; app name appears at 1150 ms.

**Copy A:** “one quick look became a feature film.” **B:** “the extended edition was you.”

**Wow:** the progress stripe continues beyond the frame before folding back into a ticket corner. Do not claim missed water, sleep, blinking or a personal best without evidence; replace the current “new PB?” with “longest recorded.”

### 10. Yearly receipt — thermal printer (`year`)

**Sketch:** `[≈ yearly receipt] / [from → through] / [printer slot] / [CHRONIC MART | app line items | TOTAL hours | ≈ days | coverage note]`.

**Color:** lime background, warm white receipt, ink monospaced text, pink “paid in attention” stamp.

**Motion:** receipt itself has final layout from first render; 100–1100 ms slide downward from a clipped slot; stamp at 1250–1450 ms. Max five app line items plus “other” only if computable. Hold 8000 ms.

**Copy A:** “paid in attention.” **B:** “itemized. unfortunately.”

**Wow:** paper visibly extrudes with its zigzag cut edge and settles at −2°. Keep approximate rolling-bucket and excluded-uninstalled-app caveats readable; don't silently call this a calendar year.

### 11. Archetype reveal — collectible identity card (`arch`)

**Sketch:** `[your type] / [serial label / period] / [large emblem] / [ARCHETYPE TITLE] / [2–3 trait tags] / [one kind sentence]`.

**Color:** ink/paper frame with the archetype category color as inset panel; lime edge accent.

**Motion:** 0–280 ms outer frame scales .94 → 1; 280–650 ms inner silhouette opens with two sliding shutters; emblem settles by 1000 ms; traits arrive 100 ms apart through 1300 ms. Optional explicit “reveal my type” button pauses before shutters.

**Copy A:** “you contain multitudes. and open tabs.” **B:** “a very specific kind of online.”

**Wow:** a single diagonal pale sheen passes across the frame at 1350–1750 ms, then disappears. Personality motion: night owl gently tilts; app hopper makes two small hops; balanced type simply unfolds. No rare/legendary badges without population data.

### 12. Outro — saveable mini manifesto (`outro`)

**Sketch:** `[name's wrap] / [archetype badge] / [daily average | #1 app] / [short sign-off] / [brand + period]`. Viewer controls below: `[save] [compare with friends]`.

**Color:** ink, lime headline, paper summary strip; optional palette choice uses only existing tested palettes.

**Motion:** 0–500 ms mini-summary pieces assemble; 550–900 ms final phrase appears; a peripheral “logged off / allegedly” marquee moves one short distance over 1600 ms and stops. Never auto-loop a CTA.

**Copy A:** “send this to your fellow screenagers.” **B:** “same time next year? maybe less time.”

**Wow:** the deck condenses into one clean identity poster that stands alone in a Story. Replace a pure advertisement ending with a useful keepsake; room link is a viewer action, not mandatory export content.

### 13. Full-year total days — the missing calendar (`year-days`, new)

**Sketch:** `[actual period] / [≈ 73] / [24-hour days] / [12-block calendar mosaic] / [total hours + coverage]`.

**Color:** paper, ink number; pink filled cells and lime date tab.

**Motion:** 150–900 ms mosaic reveals row by row; 900–1150 ms hero number arrives with a short vertical roll; 1200–1400 ms “24-hour days” label slides under it.

**Copy A:** “your screen time had its own season.” **B:** “a whole side quest on a rectangle.”

**Wow:** the days-equivalent fills a stylized annual mosaic. Explicitly label the graphic “equivalent duration, not dates used”; fraction cell allowed. Actual total = reported seconds / 86400. A daily-average × days-in-year projection must instead say “at this pace, ≈ x days/year”; don't present it as measured history. In a partial year, state through-date and coverage.

### 14. Monthly trend — twelve tiny eras (`year-months`, new)

**Sketch:** `[your year had eras] / [peak-month annotation] / [12 labeled bars] / [selected month average] / [coverage note]`.

**Color:** paper/ink chart; lime bars, pink peak, hatched missing-month slots.

**Motion:** bars scaleY at 150 ms with 40 ms stagger, 450 ms duration; 1100–1300 ms peak annotation unfolds; idle state is motionless. Hold 8000 ms. Tapping any month pauses and updates its details without rebuilding the whole chart.

**Copy A:** “{month} had a plot.” **B:** “a year in twelve tiny eras.”

**Wow:** the peak bar lifts a small “main character month” ticket. Use daily-average hours for comparisons across unequal month lengths, with actual observed-day counts. Missing is not zero; skip without real monthly data. No invented narrative about exams, breakups or holidays.

### 15. Year top apps — annual residency posters (`year-apps`, new)

**Sketch:** `[year + coverage] / [#1 large ticket / total hours] / [#2 ticket] / [#3 ticket] / [#4 and #5 compact rows]`.

**Color:** blue field; paper tickets with category-colored side bands; ink metrics.

**Motion:** five tickets slide in from alternating ±5cqw, 100 ms stagger, 350 ms duration; #1 rises 2cqw at 800–1000 ms; its total lands at 1100 ms. Keep labels upright; ±3° decorative edges only.

**Copy A:** “the apps that got a residency.” **B:** “your year had recurring characters.”

**Wow:** #1 gets an overprinted annual headline across its ticket margin. Rank by annual seconds, not `p.apps` daily order. Show annual hours, never `/day`. With fewer apps, reduce ticket count honestly.

### 16. Blend score — two signals locking in (`score`)

**Sketch:** `[a × b] / [two avatar circles] / [large score seal: 82%] / [verdict] / [top shared app] / [periods + sources]`.

**Color:** paper, lime for A and pink for B, ink score. Identity colors remain consistent across all blend cards.

**Motion:** avatars enter from ±6cqw over 0–400 ms; two incomplete arcs rotate into one frame at 350–800 ms; score digit roll at 650–1150 ms; seal compresses once at 1200 ms.

**Copy A:** “different phones. suspiciously similar lore.” **B:** “your algorithms would be friends.” Low score: “different feeds. still a good duo.”

**Wow:** two shapes click into one rosette around the score. Call it “app-usage blend,” with a concise explanation of the actual implemented score; no scientific friendship prediction. Do not imply overlap area mathematically equals score.

### 17. Who's more cooked — friendly weigh-in (`blend-cooked`)

**Sketch:** `[who's more cooked?] / [A avatar | B avatar] / [daily time | daily time] / [difference ticket] / [result]`.

**Color:** orange with paper stat plates; A lime, B pink labels; ink result.

**Motion:** stat plates rise 0–500 ms; at 600–950 ms longer-use side lowers 3cqw while the other stays still; result ticket slides into the middle at 1050–1300 ms. Tie state keeps both plates level.

**Copy A:** “{name} takes the crispy crown.” **B:** “a narrow win for the rectangle.” Tie: “co-captains of just one more minute.”

**Wow:** a tiny crown splits into two for the existing within-10-minutes tie rule. Keep the numeric daily difference visible. Replace “equally unwell” and avoid claiming annual measured differences from short observation windows.

### 18. Tug-of-war — attention league (`tug`)

**Sketch:** `[A lime | B pink] / [category label] / [← A bar | center | B bar →] / [up to 5 categories] / [other category note]`.

**Color:** ink; lime and pink bars; paper labels. Category emoji is secondary to its readable name.

**Motion:** 100–650 ms opposing bars scale outward from center; rows stagger 80 ms; category medallions tilt 4° toward larger side and settle by 1150 ms. Labels sit outside transform layers.

**Copy A:** “same phone size. different priorities.” **B:** “the attention derby.”

**Wow:** center medallion appears to tug toward the leader while numeric bars stay geometrically truthful. Use one common time scale across rows; zero-length bars stay zero (remove current minimum 8% inflation). Equal values get no crown. Tiny values use external labels.

### 19. Shared vices — friendship sticker sheet (`shared`)

**Sketch:** `[shared rotation] / [shared app ticket 1 / A time · B time] / [ticket 2] / [ticket 3] / [only A | only B]`.

**Color:** lime field, paper tickets, ink unique-app panels, stable A/B label colors.

**Motion:** two half-stickers slide together at 100–500 ms; shared names appear at 600–850 ms; unique panels unfold at 900–1200 ms. Empty shared set uses separated paper circles and the same calm timing.

**Copy A:** “shared interests. shared screen time.” **B:** “the mutuals behind the mutuals.” Empty: “different feeds. elite lore exchange.”

**Wow:** each shared app gets two little ownership punches like a joint loyalty card. Limit unique apps to 3 per person, then `+n more`; don't invent names or expose a private category via unreviewed default sharing.

### 20. Combined damage — joint attention invoice (`damage`)

**Sketch:** `[A + B] / [daily time + daily time] / [≈ annual person-days] / [joint invoice label] / [affectionate sign-off]`.

**Color:** pink field, paper invoice strip, ink hero number, lime plus sign.

**Motion:** two daily-time tickets travel toward center 0–500 ms; plus sign compresses 500–650 ms; output number rolls 650–1100 ms; invoice perforation appears 1200–1400 ms.

**Copy A:** “a joint account. paid in attention.” **B:** “two phones. one extremely online duo.”

**Wow:** the two tickets physically combine into one long receipt. Label existing `combinedYearDays` as projected combined **person-days/year**, not elapsed shared days or actual year totals. Remove the unsupported “could've learned n languages” comparison. Actual annual sums require compatible dates and coverage.

### Bonus: group leaderboard — class photo with receipts

**Sketch:** `[room title + comparison period] / [top 3 avatar tickets] / [remaining ranks, max 5] / [metric and participant count]`.

**Color:** paper, ink names, lime first row, restrained pink/cyan avatar corners.

**Motion:** all rows appear in final order with 80 ms stagger; first-place ticket lifts 2cqw over 650–900 ms; crown stamp at 1000 ms. Equal values share rank; do not manufacture a winner.

**Copy A:** “the group chat has entered evidence.” **B:** “a very online class photo.”

**Wow:** avatars align into a contact sheet, with each person's actual daily average underneath. More than 8 people: separate summary page or show top five + participant count, not unreadable tiny rows. This is a friend-room ranking, never a population percentile.

## Transition system and interactions

### Three transitions, chosen by narrative role

1. **Push (default, 260 ms):** outgoing translateX(0 → −8%) + opacity 1 → 0; incoming translateX(8% → 0) + opacity 0 → 1. Reverse for Previous. No 100%-width travel on every tap.
2. **Paper cover (chapter change, 420 ms):** a solid paper/lime plane scalesY(0 → 1) from bottom for 180 ms, swap scene beneath, then translateY(−100%) over 240 ms. Use only entering the yearly chapter and blend chapter. Final scene data never morphs into unrelated data.
3. **Match-shape (payoff, 360 ms):** a decorative circle from cooked/score expands into the next scene's background, while the real text crossfades in 160 ms. Use once or twice per deck; CSS geometry must have an opacity-only fallback.

Maintain at most outgoing and incoming scene nodes. Outgoing becomes `inert`, `aria-hidden` and pointer-disabled immediately. Cancel previous animations before accepting a new navigation; latest requested index wins. Pause/close cancels scheduled sound events. Keep controls in an independent stationary layer; decorative layers are `pointer-events:none`. Hold old final state during its exit, not its initial animation.

Suggested order: intro → daily total → cooked → top-app quiz/reveal → top five → categories → clock → unlocks → longest → optional yearly chapter (days → months → year apps → receipt) → archetype → outro. Skip absent data without blank cards. Year cards can be a separate chapter button to keep the default deck brisk.

### Interaction 1: guess your top app

Gate on at least three distinct eligible apps. Seed shuffle once, preserve answer on revisit, pause timer from entry until answer/skip. Three real buttons with 44 px minimum targets plus “just show me.” Stop pointer/keyboard propagation so answer taps never also advance the deck. Existing full-card tap overlays must sit below interactive content or be disabled on this scene. After reveal, show a Continue control and resume only after a readable hold. Export resolves directly to the final answer. Accessible content must not be inside a `role="img"` wrapper that hides descendant controls.

### Interaction 2: reveal the blend score

Optional explicit “reveal our blend” button beneath the two avatars. Both paper halves compress on press, then score reveals with the short roll below. This is not a multi-user synchronization requirement; one person can operate it. No hold-only gesture, countdown pressure or forced audio. Revisit displays the already revealed score. Fallback is “skip animation” with identical information.

### Timing and accessibility plumbing

Represent scene state as `{id, phase: entering|ready|question|revealing|exiting, elapsedMs, paused}`. WAAPI animation handles belong to that scene and are paused/resumed together. Progress bar uses remaining time rather than resetting a new 6000 ms timer. Browser visibility loss pauses all effects and navigation. On return, do not fast-forward a backlog. Keyboard arrows navigate only when focus is not inside a choice control; Space activates a focused button normally, otherwise toggles pause. Announce the final result once, not each rolling digit. Provide visible Pause, Sound and Save controls with names and state.

## Procedural sound kit

### Reference boundary

Music-first recaps make audio part of identity: Apple documents an audio/visual Highlight Reel in [Replay help](https://support.apple.com/en-us/109356). Spotify describes a visual system moving with musical energy in its [2025 design interview](https://spotifyselects.substack.com/p/designing-2025-wrapped-turning-a). These sources do **not** establish precise UI blips, whooshes, pitch curves or beat synchronization for every listed product. The kit below is our proposal: sparse tactile cues, not an imitation of proprietary sound assets. No soundtrack or audio files are required.

Use one lazy `AudioContext`, a master `GainNode` at 0.22 and a conservative compressor. Listed peak gains are **before** that master. Precompute one reusable 0.5-second mono white-noise buffer; create a fresh buffer source per hit. Noise samples are random values in [−1,1]. Attack/release envelopes remove clicks. Times below are milliseconds; convert to seconds for AudioParam scheduling.

| Sound | Oscillator/noise recipe | Envelope, duration, trigger |
| --- | --- | --- |
| Tap | Sine 720 → 420 Hz exponential sweep; optional 8 ms low-pass noise at 2400 Hz, gain .025 | Gain .0001 → .12 in 3 ms → .0001 by 48 ms; stop 55 ms. Explicit button taps only, rate-limit to 80 ms. |
| Card whoosh | White noise → band-pass Q .7; cutoff 650 → 2200 → 900 Hz | Gain 0 → .09 in 55 ms → 0 by 230 ms; stop 250 ms. Start with push transition, reverse cutoff direction for Previous. Never per decorative element. |
| Number tick-up | Triangle 520–1040 Hz across 6–8 ticks, each note 24 ms | Each gain .0001 → .04 in 2 ms → .0001 in 22 ms. Spacing 65–130 ms over max 750 ms; slower at end. One schedule per counter group, never a tick per integer/frame. |
| Reveal stinger | Sine/triangle notes C5 523.25, E5 659.25, G5 783.99 Hz at offsets 0/70/140 ms | Per voice peak .07, attack 6 ms, decay to .0001 in 250 ms, stop 280 ms; total 420 ms. Final note aligns to stamp/number landing. Same friendly stinger regardless of quiz correctness. |
| Cooked flame | Filtered noise, low-pass 900 → 2400 → 700 Hz, plus sine 90 → 55 Hz | Noise peak .07, 30 ms attack, 300 ms decay; sine peak .05, 8 ms attack, 180 ms decay; finish 340 ms. One warm “fwoom,” no continuous fire hiss. |
| Blend drum roll | 8 band-pass noise taps at 1200 Hz, Q .8; optional triangle 140 → 100 Hz under each | Tap offsets 0,120,225,315,390,450,500,540 ms; each 25 ms, gain .025 → .06 across hits. At 620 ms play reveal stinger, finish by 1040 ms. Trigger only after explicit reveal; cancel on navigation. |

Audio opt-in: start muted. A labeled “sound off” button enables/resumes audio directly inside its click handler; normal navigation does not silently opt someone in. Session preference can remember mute, but each new session starts silent. Mute applies a 20 ms master fade and cancels queued scene voices. Reduced-motion users receive no tick/roll/whoosh by default; explicit Sound On may enable the gentle tap/stinger without re-enabling motion. Audio conveys no unique information.

[AudioContext resume documentation](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/resume), [AudioParam automation](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam) and [MDN sequencing guide](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques) support this implementation approach. Exponential ramps require positive values: use .0001, then stop/disconnect. Schedule against `audioContext.currentTime`, not a stream of timer callbacks. Track all sources per scene, and stop/disconnect them on cleanup; do not queue the full deck. Use a short scheduling horizon or schedule only the current sub-second cue. Handle failed/suspended context gracefully and keep silent interaction usable.

If a musical pulse is wanted later, use an internal 100 BPM grid (600 ms beat / 150 ms subdivision) solely for reveal choreography. User navigation remains immediate: never delay a tap to wait for a beat. No always-on rhythm in the first implementation; silence makes the reveal cue stronger.

## Export and implementation notes

Use `mode="story" | "static" | "export"` and `revealed` as explicit render inputs. Export is a separate mounted final-state card at 1080 × 1920, containing no navigation controls, interactive choices, progress bars, cursor/focus state or hidden answer. Render final numbers directly. Await `document.fonts.ready` and any image `decode()` promises before capture. Prefer the existing font/emoji/inline SVG shapes to external app logos that could fail loading or taint export. Deterministic sticker positions avoid a different artifact on each save.

Avoid capturing an animated live element after a timeout. The export CSS disables animation/transition and sets every final transform/opacity, but the final-state React render is necessary too: disabling CSS alone does not finish JavaScript counters. No glitter or gradients may obscure the reporting-period caveat. Define export styles within the card container, not viewport media queries; fixed PNG geometry must not depend on phone screen width.

Suggested reusable primitives for eventual implementation: `SceneShell`, `Metric`, `Ticket`, `Stamp`, `AvatarPair`, `SourceFooter`, `RevealChoice`. Keep card-specific compositions in their existing card definitions. A small `useSceneMotion` hook can return cleanup for WAAPI handles; a single `soundKit` owns the AudioContext. No motion library, canvas engine, shader runtime or video renderer required.

Example visual primitive (illustrative, not a patch):

```css
@keyframes stamp-in {
  0% { opacity: 0; transform: scale(1.2) rotate(-9deg); }
  65% { opacity: 1; transform: scale(.96) rotate(-5deg); }
  100% { opacity: 1; transform: scale(1) rotate(-6deg); }
}
.scene[data-mode="story"] .stamp {
  animation: stamp-in 280ms 900ms cubic-bezier(.16,1,.3,1) both;
}
.scene[data-paused="true"] *,
.scene[data-paused="true"] *::before,
.scene[data-paused="true"] *::after { animation-play-state: paused; }
.scene:not([data-mode="story"]) .stamp { transform: rotate(-6deg); }
@media (prefers-reduced-motion: reduce) {
  .scene *, .scene *::before, .scene *::after {
    animation: none !important;
    transition: none !important;
  }
}
```

## Build priority and review checklist

1. First make export deterministic, preserve time on pause, and support interactive layers. These unlock reliable polish.
2. Highest visual return: intro stamp, top-app ticket quiz, thermal receipt, archetype collectible, blend rosette. Then add quieter layout variety to remaining cards.
3. Add annual scenes only when totals/coverage/month buckets support them. Reuse explicit “approximate,” “projected,” “recorded” and “calendar year” semantics consistently.
4. Add optional procedural sound after silent choreography works. Never make audio permission a blocker to the story.

Review with zero values, ties, missing hours, fewer than five apps, very long names, emoji names, 60-minute rounding, incomplete years, missing months, large totals and mismatched friend periods. Inspect first-frame, paused-frame and export compositions. Confirm rapid next/back, quiz clicks, keyboard focus, mute, hidden-tab resume and reduced motion. Check output is exactly 1080 × 1920 and contains final values and no controls. Verify the chart scale is honest and source labels remain readable at phone size. A good final frame should need neither animation nor sound to make sense.
