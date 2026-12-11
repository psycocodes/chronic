# Characters & mascot research: "Chronically Online Wrapped"

Status: research + recommended spec, 2026-12-11. Nothing in `web/` is changed yet.
Audience: the frontend dev who will draw the SVGs by hand (React + plain CSS, no image assets).

---

## TL;DR

- **Build one mascot, "Chron", as a parts kit.** It has one body, swappable eyes and mouth (keyed to the cooked level 1–5), one accessory slot (keyed to `archetype(p).cat`, 17 values) and one modifier (night owl). That gives 17 × 5 × 2 = 170 variations from about 40 small SVG fragments. Duolingo's Year in Review and Discord's Wumpus both work this way: one stable character, re-dressed per state, instead of a new drawing per state.
- **Silhouette: a lopsided gummy slab**, about the shape of a phone that has gone soft. The left top corner sits higher than the right, it has stubby nub legs, noodle arms and a small "island" pill on its forehead. It is deliberately not a circle, teardrop or bean, because those shapes are crowded with famous characters (see Pitfalls).
- **Style: flat fills, chunky ink outline (`#0d0a14`, 6 units in a 200-wide viewBox), no gradients and no SVG filters.** The card's existing `--grain` overlay supplies the texture. This matches the app's sticker look, and it is also where Spotify Wrapped 2025 went: grungy, DIY, textured flat graphics, and no mascot at all.
- **Cooked level is shown on the face and body, never by colour alone.** Level 1 is round and smug. Level 5 has spiral eyes, steam and grill marks, and the body melts into drips. Shapes get sharper as the level rises (circles read friendly, points read stressed).
- **All motion is CSS transforms and opacity on `<g>` groups** with `transform-box: fill-box`. Nothing morphs a path `d`. Every loop is switched off under `prefers-reduced-motion`, and the mascot is frozen in its rest pose during PNG export.

*(No preview image is committed. To preview, save the §3 snippet as an `.svg` and open it in a browser. It was checked with `xmllint` and `rsvg-convert` at 400px and 48px, and both read clearly.)*

---

## 1. What successful products do (research)

### Cited findings

| Product | What they do | Takeaway for us |
|---|---|---|
| **Duolingo: shape language** | The style is built from "mathematically calculated curves of vector-based illustration" so art scales to any screen. They use "very few cleverly placed vector shapes", silhouettes kept clear with negative space, and "exaggerate key details almost to the point of caricature" for humour. ([Duolingo blog: Shape language](https://blog.duolingo.com/shape-language-duolingos-art-style/)) | Few primitives, a clear silhouette, and one exaggerated detail per archetype (the tabs, the cart, the crown). Vector-only is exactly our constraint. |
| **Duolingo: Year in Review** | The recap added **"learner styles"**: personalities mapped to app habits, made to be shared. The 2024 recap leaned on Duo-the-character jokes ("Are you safe from Duo?", Duo in make-up) and offered **two share designs**: a full overview and a lighter humorous one. ([Duolingo blog: YIR behind the scenes](https://blog.duolingo.com/year-in-review-behind-the-scenes/), [UX Collective breakdown](https://uxdesign.cc/duolingo-wrapped-your-year-in-languages-streaks-and-progress-43f7f95c3eac), [Duolingo Instagram, "funky duos" per learner style](https://www.instagram.com/p/CXMKZS9r_xS/)) | This is the same idea as our archetypes. Their per-style art was **the same character, re-dressed**, which validates the parts-kit approach. Mascot-as-punchline cards ("you are this cooked") are the most shared kind. |
| **Duolingo: animation pipeline** | The characters are rigged in Rive with a set of mouth shapes driven by state (visemes). Only a handful of mouths are needed for the system to read. ([Duolingo blog: visemes](https://blog.duolingo.com/world-character-visemes/), [Rive: Duolingo creative technologists](https://rive.app/blog/creative-technologists-duolingo-s-solution-to-the-designer-to-developer-handoff)) | We don't need Rive. A **small, fixed set of mouths and eyes** chosen by state is the same principle, done in React plus CSS. |
| **Spotify Wrapped 2025** | Creative leads describe it as bold, textured, expressive, DIY, inspired by 80s/90s audio culture, "balancing chaos and clarity". Analysts note a grunge look with a minimal black/white/red palette. **There is no mascot.** ([Spotify: Designing 2025 Wrapped](https://spotifyselects.substack.com/p/designing-2025-wrapped-turning-a), [Envato: Wrapped 2025 aesthetic](https://elements.envato.com/learn/spotify-wrapped-design-aesthetic)) | The bar for recap visuals is **texture plus a chaotic-but-legible layout**, not polished 3D. Our flat sticker character on grain cards fits. Don't chase glossy 3D blobs. |
| **Discord: Wumpus** | Used as a **system**: product empty states, seasonal scenes, campaigns, merch. The character stays simple while the situation and props change, and it never overshadows the core brand or trivialises serious messages. ([svgapp.ai: Wumpus character system](https://svgapp.ai/app-mascots/discord-wumpus/)) | Keep Chron's body fixed and let props carry meaning. Keep the mascot off error or privacy screens. |
| **Mascot revival, 2025–26** | Brand mascots are back (Microsoft's Mico, Apple's unofficial "Lil Finder Guy", the Grimace revival) as a reaction against bland branding and for emotional connection on social. Gen Z treats brands as characters, e.g. the "clingy, chaotic, oddly lovable" Duo. ([EPIC agency](https://www.epic.net/en/article/when-brands-get-their-faces-back/), [Envato: return of the mascot](https://elements.envato.com/learn/the-return-of-the-brand-mascot-and-how-to-create-your-own), [Moody Creative](https://moodycreativemedia.com/2025/09/24/why-gen-z-treats-brands-like-characters/), [Basic Apple Guy: Lil Finder Guy](https://basicappleguy.com/basicappleblog/lil-finder-guy-updates)) | A **product object given a face** (Lil Finder Guy is the Finder icon with legs) is a current, proven pattern, and "phone gone soft" is ours. The personality should be **unhinged but affectionate**, roasting the user the way Duo does. |
| **Brand mascot roundups** | Reviewers say the "stacked-shapes look is familiar territory now". ([BP&O: mascots and characters](https://bpando.org/guides/mascots-and-characters/)) | Generic stacked geometric mascots feel stale. Our distinctiveness has to come from the **lopsided silhouette, melting and the props**. |
| **Headspace** | A simple orange character family with doodled feelings around it. The identity refresh made the letterforms "mimic the shape of the Headspace smile". ([Blush: Headspace illustrations](https://blush.design/blog/post/headspace-mindfulness-app), [It's Nice That: Headspace identity](https://www.itsnicethat.com/articles/italic-studio-headspace-graphic-design-project-250424)) | Floating doodles around the character (steam, bubbles, notes) carry emotion cheaply. Our cooked extras and accessory loops are this idea. |
| **Finch** | The self-care app where you look after a virtual pet bird by looking after yourself; the pet reflects your habits. ([Finch](https://finchcare.com/), [user write-up](https://dishabhatia.substack.com/p/the-self-care-bird-app-finch)) | "The character reflects your behaviour" is a loved mechanic. Our version runs the other way and is a roast: **the more screen time, the more cooked Chron looks**. |
| **Shape language (Disney)** | Circles read friendly and warm, squares stable, triangles and points sharp, tense or menacing. Mixing shapes is fine; too many points muddies the message. ([Walt Disney Family Museum: Shape Language PDF](https://www.waltdisney.org/sites/default/files/2020-04/T%26T_ShapeLang_v9.pdf)) | This justifies the cooked progression: **round (level 1) → jagged (level 5)**, carried by eyes, steam and mouth. |

### General knowledge (uncited, not re-verified this session)

These come from background knowledge, so treat them as directional only:

- **Spotify 2022–2024.** Wrapped 2022 introduced a "listening personality" (a 16-type, MBTI-style framing), and 2023's "Me in 2023" gave users named listening characters. Personality archetypes are a proven Wrapped mechanic, and we already have one.
- **Snapchat Ghost, BeReal, Notion, Arc.** Logo-level marks or ink-line illustration rather than full mascots. They are worth knowing as recognisable silhouettes to *avoid*: a white ghost, Notion's hand-drawn line faces.
- **Bitmoji and Memoji.** User-likeness avatars. We are **not** doing likeness, because one shared mascot keeps the work at about 40 parts instead of an avatar editor.
- **Pudgy Penguins.** Viral on one round, low-detail silhouette with heavy expression, sold mostly as stickers and GIFs. It shows that sticker-first, expression-first design travels.
- **Tamagotchi.** The canonical "pet state reflects care". Our cooked levels are a one-shot snapshot of that.
- **Google Digital Wellbeing.** Calm, soft illustration. That is the anti-reference: we are the roast, not the nudge.
- **Gen-Z visual vocabulary, 2024–26.** Sticker die-cut outlines, chunky strokes, "goblin mode" (gremlin-ish, feral, cosy-messy), kawaii-but-unhinged (cute proportions with dead or spiral eyes), mild y2k chrome and distortion. Searches for this returned only Pinterest and Etsy-level sources, so there is nothing authoritative to cite.

**Not available:** Mobbin returned a paid-plan error, so there are no screen references from it.

---

## 2. Recommended system: "Chron"

### 2.1 Concept

Chron is your phone, gone soft from overuse. It is a squishy slab creature whose state is your screen time. The archetype decides **what it's holding or wearing**, the cooked level decides **its face and how melted it is**, and night owl adds **eye bags and a moon**. The personality is a smug, feral little goblin that loves you and is also on fire.

### 2.2 Anatomy (viewBox `0 0 200 240`, origin top-left)

| Part | Class | Geometry (starting values) | Notes |
|---|---|---|---|
| Shadow | `.c-shadow` | ellipse `cx100 cy222 rx58 ry8`, ink at 25% opacity | No `filter`, so it is export-safe. |
| Rig (everything but the shadow) | `.c-rig` | group | Gets the idle breathe. Its transform origin is the bottom centre. |
| Legs | `.c-legs` | two stroked paths from y188 to y216, little out-turned feet | Drawn **before** the body so the body overlaps them. |
| Body | `.c-body` | lopsided squircle, x 38–164, y 32–196 (about 126 × 164, ratio 1 : 1.3). Top-left at y≈36, top-right at y≈52. | The silhouette must not be symmetric, circular or teardrop-shaped. |
| Forehead pill | (rect) | `x84 y46 w32 h8 rx4`, ink | The tiny "phone" signature. |
| Arms | `.c-arms` | noodle strokes from the shoulders (42,126) and (158,126). Rest pose hangs out and down. | Swap `d` per pose in JSX (rest / hold / point / hips). No CSS `d` animation. |
| Eyes | `.c-eyes` | sclera ellipses `rx15 ry17` at (76,100) and (124,100), pupils r7, highlight r2.2 | Eye width is about 24% of body width, which survives 48px. |
| Mouth | `.c-mouth` | centred on (100,142), about 34 wide | |
| Cooked extras | `.c-cooked` | sweat, steam, grill marks, drips | |
| Night modifier | `.c-night` | eye bags at y124, crescent moon at (36,30) | |
| Accessory slot | `.c-acc` | anchors: **head** (100,34), **hands** (100,165), **orbit** centre (100,116), **side** (178,140) | One accessory per render. |

**Strokes:** `.ol` is 6 units, round caps and joins. `.ol.thin` is 4 units, for props and small details. In the export, a mascot about 500px wide gets a stroke of roughly 15px, which is chunky and sticker-like. Below about 72px rendered width, use the `.chron.sm` variant (see 2.7).

**Fills** come from CSS custom properties on the `<svg>`: `--body`, `--accent`, plus the global `--ink` and `--paper`. Apply them through classes (`.f-body`, `.f-acc`, `.f-paper`, `.f-ink`) rather than `fill="var(--x)"` attributes. `var()` inside SVG presentation attributes is not reliably supported, while CSS rules are.

### 2.3 Palette mapping (keyed by `archetype(p).cat`)

The outline is always ink `#0d0a14`, so Chron reads on any card background. Each category has a unique (body, accent) pair; body colours repeat at most three times.

| `cat` | Archetype | `--body` | `--accent` |
|---|---|---|---|
| `social` | The Doomscroller | blue `#2b4bff` | pink `#ff3d8b` |
| `shortvid` | Brainrot Royalty | pink | orange `#ff6b1a` |
| `video` | The Binge Gremlin | violet `#9b5cff` | orange |
| `messaging` | Group-Chat Goblin | lime `#d4ff3a` | blue |
| `browser` | The Tab Hoarder | cyan `#3ddcff` | orange |
| `music` | Main Character | orange | violet |
| `games` | The Grinder | violet | lime |
| `gallery` | Photo Dump Curator | paper `#fff3e2` | pink |
| `ai` | Prompt Goblin | cyan | violet |
| `tools` | Settings Tinkerer | blue | lime |
| `productivity` | Allegedly Productive | paper | blue |
| `shopping` | Add-to-Cart Menace | pink | cyan |
| `dating` | Swipe Era | orange | pink |
| `finance` | The Market Watcher | lime | violet |
| `maps` | Side Quest Enjoyer | orange | lime |
| `reading` | The Doomreader | paper | orange |
| `other` | The Enigma | **ink** `#0d0a14` | cyan (and the outline switches to **paper** for this one) |

**Background-clash rule:** if `--body` equals the card's background (for example the cooked card is `var(--orange)`), swap `--body` with `--accent` for that card. The ink outline still separates the two, but same-on-same looks like a mistake.

### 2.4 Cooked levels (keyed by `cookedLevel(dailySecs).level`)

These are the real labels from `web/src/lib/compare.js`. Each row is a set of small fragments chosen in JSX; there is no path morphing.

| Level | Label | Eyes | Mouth | Extras (`.c-cooked`) | Shape read |
|---|---|---|---|---|---|
| 1 | suspiciously normal | Base eyes, pupils r6 centred, big highlight | Small smug smile `M88 140 q12 10 24 0` | none. Arms on hips (pose `hips`) | all round |
| 2 | lightly toasted | Base eyes, pupils r7 | Soft smile `M88 141 q12 6 24 0` | blush: two pink ellipses `rx8 ry4` at (60,126) and (140,126), opacity .5 | round |
| 3 | medium cooked | **Heavy lids**: body-coloured cap = top arc of the eye plus a sagging edge (see snippet) | Wobbly line `M84 142 q6 -5 11 0 t11 0 t11 0` | one cyan sweat drop at (150,78) | first wobble |
| 4 | well done | **Mismatched**: left eye `rx17 ry19`, right `rx12 ry13`, both pupils r4 (wired) | Open oval: `M86 138 q14 -8 28 0 q-2 14 -14 14 q-12 0 -14 -14 Z`, ink fill, pink tongue inside | 2 steam wisps `M80 30 q-6 -8 0 -16 q6 -8 0 -16` (and mirrored at x120); **grill marks**: `M60 150 l40 -30 M92 172 l52 -38`, ink, stroke 8, opacity .18 | curls and diagonals |
| 5 | fully cooked | **Spiral eyes**: sclera plus spiral `M76 100 m-2 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -9 0 a8 8 0 1 1 15 1` (same at 124) | Big grin `M80 136 q20 20 40 0 Z`, ink fill, tongue lolling to one side `M104 148 q4 14 12 8 q2 -6 -4 -10` | 3 **zigzag** steam `M80 28 l-6 -8 l6 -8 l-6 -8`; grill marks; **3 drips** off the bottom edge, e.g. `M64 192 q0 20 7 20 q7 0 7 -20` (body fill plus outline, drawn after the body); the whole character tilts `rotate(-4deg)` via the `.c-shake` wrapper (§4) | jagged, melting |

Level 5 also gets a tiny 1px jitter loop (§4). That is the only "vibrating" state.

### 2.5 Night-owl modifier

- **Trigger: `nightShare(p) > 0.25`.** This is the same condition that adds the "Nocturnal …" prefix to the archetype title, so the art matches the name.
  > ⚠️ Mismatch to resolve: `cards.jsx` shows the "🦉 night owl" trait at `> 0.15`, while `compare.js` names you "Nocturnal" at `> 0.25`. Pick one threshold, preferably the 0.25 one, and use it for the trait, the title and the art.
- **Art:** two violet eye-bag arcs under the eyes (`M64 124 q12 6 24 0`, `M112 124 q12 6 24 0`, stroke 4, opacity .8), plus a paper crescent moon with ink outline at the top-left of the head. Optionally add a "screen-lit face": a cyan ellipse `cx100 cy128 rx50 ry34` at opacity .18 behind the eyes.
- **Do not draw an owl.** A green-on-lime owl drifts straight toward Duo.

### 2.6 Archetype accessories (`.c-acc`, one per render)

The pose is the arm `d` set in JSX. The loop is the CSS class to attach (see §4). Every prop is built from primitives (rect, path, circle), uses an outline of 4 units and fill `var(--accent)` or paper.

| `cat` | Accessory and pose | Anchor | Eye or mouth override | Loop |
|---|---|---|---|---|
| `social` | Mini phone held in both hands (rounded rect 40×56, rx8) with 3 feed lines inside, clipped | hands | pupils shifted +4y (staring down) | feed lines scroll up forever (`translateY` inside a `clipPath`) |
| `shortvid` | Lopsided 3-point crown, slipping to one side, plus one spiral "brainrot" curl on the head | head | none | crown wobble ±6° |
| `video` | Striped popcorn bucket in hands; two tiny **nub** horns on the head (not big ears) | hands + head | none | one kernel hops out and back |
| `messaging` | 3 speech bubbles orbiting (rounded rect plus tail), the middle one has "•••" typing dots; small pointed goblin ear tips on the body sides | orbit | none | bubbles orbit slowly; dots blink staggered |
| `browser` | **Teetering stack of tabs** on the head: 3 rotated trapezoids, the top one has an "×". Optional "+47" badge | head | none | top tab teeters (shown in snippet) |
| `music` | Big over-ear headphones (band arc across the top, two cups at the eye sides) plus a sparkle | head | eyes closed in bliss (`M62 100 q14 -10 28 0`) | head-bob 0.6s plus a floating ♪ note path |
| `games` | Controller in hands (pill with 2 dots), sweatband across the forehead (accent stripe over the pill) | hands + head | determined brows (two short diagonals) | arms mash (±2px jitter, 0.2s) |
| `gallery` | Camera on a strap around the neck plus 2 polaroids fanned behind the body | hands + behind | none | flash burst: paper circle, opacity 0→1→0 **once every 4s** |
| `ai` | Speech bubble with a blinking text cursor "▍" plus one 4-point sparkle | side | none | cursor blink `steps(1)` |
| `tools` | Gear worn as a hat plus a wrench in one hand | head + right hand | none | gear rotates 360° linearly over 8s |
| `productivity` | Coffee mug in hand plus a lanyard badge; eyes half-lidded | hands | level-3 lids at every level (allegedly) | mug steam rises |
| `shopping` | Riding in a shopping cart: the cart front (grid of lines plus 2 wheels) covers the legs; a price tag hangs off one arm | lower body | none | cart jiggles ±2px |
| `dating` | A small "profile card" in one hand mid-swipe; 2 tiny hearts orbiting. **No flame icon** | right hand + orbit | pupils become hearts | card swipes out and back (`translateX` plus rotate) |
| `finance` | Zig-zag stock line above the head (accent), arrow tip | head | sweat drop forced on | line draws itself (`stroke-dashoffset`) |
| `maps` | Location pin floating above the head plus a backpack strap across the body | head | none | pin bounces |
| `reading` | Newspaper held up covering the mouth (rect with 4 headline lines); worried brows | hands | mouth hidden | paper flutters (`skewY` ±2°) |
| `other` | Ink body; a floating "?" (paper); **no mouth**, glowing paper eyes | side | mouth hidden | "?" fades and tilts |

**Room cards** reuse the same kit:
- **"Who's more cooked":** two Chrons side by side. Each shows its own level, and the winner uses the `point` arm pose toward the other.
- **Blend:** at ≥ 70% blend, the two inner arms meet (the `hold` pose mirrored) and a small heart sits between them. Below 30%, they stand back to back.

### 2.7 Legibility rules

- **Silhouette test.** Fill everything ink. Each archetype must still be identifiable from its accessory outline. If two archetypes collide, exaggerate one prop.
- **One idea per render:** one accessory, at most one modifier, and the cooked extras. No stacking.
- **Small variant (`.chron.sm`, under about 72px wide, e.g. room member chips):** stroke 9, hide `.c-cooked` details except the level-5 spiral eyes, keep only the accessory's biggest shape, and hide the moon (keep the eye bags).
- **Minimum sizes:** eyes at least 20% of body width, props at least 25% of body width.
- **Sizing on cards:** cards use container queries, so size the mascot in `cqw` (for example `width: 46cqw`).

---

## 3. Example SVG: base body plus eyes and mouth as separate groups

This is cooked level 3, Tab Hoarder accessory, night owl on. It is valid XML (`xmllint --noout` passes) and renders correctly at 400px and 48px (checked with `rsvg-convert`). In React, convert `class` to `className`, keep the class names, and choose the fragments per `level`, `cat` and `night` in JSX.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" class="chron" data-level="3"
     style="--body:#2b4bff; --accent:#ff3d8b; --ink:#0d0a14; --paper:#fff3e2" aria-hidden="true">
  <style>
    .chron { overflow: visible; }
    .chron .f-body { fill: var(--body); } .chron .f-acc { fill: var(--accent); }
    .chron .f-paper { fill: var(--paper); } .chron .f-ink { fill: var(--ink); }
    .chron .ol { stroke: var(--ink); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
    .chron .ol.thin { stroke-width: 4; }
  </style>

  <!-- 1. drop shadow: flat ink ellipse, no filter (export-safe) -->
  <ellipse class="f-ink c-shadow" cx="100" cy="222" rx="58" ry="8" opacity=".25"/>

  <!-- 2. whole character; entrance + idle transforms go on this group -->
  <g class="c-rig">
    <!-- legs: two stubby nubs, drawn before body so body overlaps them -->
    <g class="c-legs">
      <path class="ol" d="M78 188 v20 q0 8 -10 8 h-6" fill="none"/>
      <path class="ol" d="M122 188 v20 q0 8 10 8 h6" fill="none"/>
    </g>

    <!-- body: lopsided gummy slab (left top higher than right), NOT a circle/teardrop -->
    <path class="f-body c-body ol"
      d="M64 38 C104 32 142 40 152 52 C162 66 164 120 162 160 C160 186 140 196 100 196
         C60 196 40 186 38 160 C36 118 38 62 46 48 C50 42 56 39 64 38 Z"/>

    <!-- forehead pill ("island"): tiny product signature -->
    <rect class="f-ink" x="84" y="46" width="32" height="8" rx="4"/>

    <!-- arms: noodle strokes, swap d per pose -->
    <g class="c-arms" fill="none">
      <path class="ol c-arm-l" d="M42 126 q-18 6 -20 24"/>
      <path class="ol c-arm-r" d="M158 126 q18 6 20 24"/>
    </g>

    <!-- eyes: one group; blink = scaleY on this group -->
    <g class="c-eyes">
      <g class="c-eye">
        <ellipse cx="76" cy="100" rx="15" ry="17" class="f-paper ol"/>
        <circle class="f-ink c-pupil" cx="79" cy="104" r="7"/>
        <circle class="f-paper" cx="82" cy="100" r="2.2"/>
      </g>
      <g class="c-eye">
        <ellipse cx="124" cy="100" rx="15" ry="17" class="f-paper ol"/>
        <circle class="f-ink c-pupil" cx="127" cy="104" r="7"/>
        <circle class="f-paper" cx="130" cy="100" r="2.2"/>
      </g>
      <!-- level 3 lids: top arc of the eye ellipse + sagging lower edge -->
      <path class="f-body ol" d="M61 98 A15 17 0 0 1 91 98 Q76 103 61 98 Z"/>
      <path class="f-body ol" d="M109 98 A15 17 0 0 1 139 98 Q124 103 109 98 Z"/>
    </g>

    <!-- mouth: level 3 = wobbly line -->
    <g class="c-mouth">
      <path class="ol" fill="none" d="M84 142 q6 -5 11 0 t11 0 t11 0"/>
    </g>

    <!-- cooked extras (level 3: one sweat drop) -->
    <g class="c-cooked">
      <path class="ol thin" fill="#3ddcff" d="M150 78 q8 12 0 16 q-8 -4 0 -16 Z"/>
    </g>

    <!-- night-owl modifier: eye bags + moon -->
    <g class="c-night">
      <path fill="none" stroke="#9b5cff" stroke-width="4" stroke-linecap="round" opacity=".8" d="M64 124 q12 6 24 0 M112 124 q12 6 24 0"/>
      <path class="f-paper ol thin" d="M36 22 a14 14 0 1 0 14 18 a11 11 0 1 1 -14 -18 Z"/>
    </g>

    <!-- archetype accessory slot (Tab Hoarder shown): anchored on head top -->
    <g class="c-acc">
      <g class="f-acc c-tabs">
        <path class="ol thin" transform="rotate(-8 92 36)" d="M64 44 l6 -12 h44 l6 12 Z"/>
        <path class="f-paper ol thin" transform="rotate(7 104 24)" d="M80 32 l6 -12 h38 l6 12 Z"/>
        <g class="c-tab-top">
          <path class="ol thin" transform="rotate(-12 98 12)" d="M76 20 l5 -11 h34 l5 11 Z"/>
          <path class="ol thin" fill="none" d="M104 10 l5 4 M109 10 l-5 4"/>
        </g>
      </g>
    </g>
  </g>
</svg>
```

Notes on the snippet:
- For level 5, wrap everything inside `.c-rig` in one more `<g class="c-shake">` (see §4). It is omitted here because the snippet is level 3.
- Elements that have a static SVG `transform=""` attribute (like the rotated tabs) are wrapped in a `<g>`, and CSS animation goes on that wrapper (`.c-tab-top`). A CSS `transform` would otherwise replace the attribute's rotation.
- In the app, move the `<style>` rules into `styles.css` under `.chron` and drop the inline hex values in `style=""`. Set `--body` and `--accent` from the parts table, e.g. `style={{ '--body': 'var(--blue)', '--accent': 'var(--pink)' }}`.

### 3.1 Wiring sketch (React)

```jsx
// web/src/Chron.jsx: sketch only
const PARTS = {
  social:  { body: 'var(--blue)',  accent: 'var(--pink)',   Acc: AccPhone, pose: 'hold' },
  browser: { body: 'var(--cyan)',  accent: 'var(--orange)', Acc: AccTabs,  pose: 'rest' },
  // ... one row per cat from §2.3
  other:   { body: 'var(--ink)',   accent: 'var(--cyan)',   Acc: AccQuestion, pose: 'rest' },
};
export function Chron({ cat, level, night, label }) {
  const p = PARTS[cat] ?? PARTS.other;
  return (
    <svg viewBox="0 0 200 240" className={`chron lvl-${level}`} style={{ '--body': p.body, '--accent': p.accent }}
         {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <ellipse className="f-ink c-shadow" cx="100" cy="222" rx="58" ry="8" opacity=".25" />
      <g className="c-rig"><g className="c-shake">
        <Legs /><Body /><Arms pose={level === 1 && p.pose === 'rest' ? 'hips' : p.pose} /><Eyes level={level} cat={cat} />
        <Mouth level={level} cat={cat} /><Cooked level={level} />{night && <Night />}<p.Acc />
      </g></g>
    </svg>
  );
}
// usage on a card: <Chron cat={archetype(p).cat} level={cookedLevel(p.dailySecs).level} night={nightShare(p) > 0.25} />
```

---

## 4. Animation (CSS only, cheap)

All of these animate only `transform` and `opacity`, which the compositor handles.

```css
/* Rule: base styles = the REST pose; start values live only in keyframes.
   Then `animation: none` (reduced motion, export) always leaves a correct static frame. */

/* every animated wrapper needs fill-box, or it pivots around the SVG's 0,0.
   Scope it to wrappers you animate. Never apply it to elements with a transform="" attribute (e.g. the rotated tabs). */
.chron .c-rig, .chron .c-shake, .chron .c-eyes, .chron .c-tab-top, .chron .c-gear, .chron .c-steam > * { transform-box: fill-box; }

/* entrance: on the <svg> itself (an HTML box), squash-and-stretch pop from the feet */
.chron { transform-origin: 50% 100%; animation: chron-pop .6s cubic-bezier(.34,1.56,.64,1) both; }
@keyframes chron-pop {
  0%   { transform: translateY(18%) scale(.6, 1.3); opacity: 0; }
  45%  { transform: translateY(0) scale(1.15, .85); opacity: 1; }
  70%  { transform: scale(.95, 1.06); }
  100% { transform: none; }
}

/* idle breathe: on the inner rig so it never fights the entrance */
.chron .c-rig { transform-origin: 50% 100%; animation: chron-breathe 2.6s ease-in-out .6s infinite alternate; }
@keyframes chron-breathe { to { transform: scale(1.025, .975); } }

/* blink: about 150ms closed every 5s; offset per instance with --blink-delay so two Chrons don't sync */
.chron .c-eyes { transform-origin: 50% 50%; animation: chron-blink 5s infinite var(--blink-delay, 0s); }
@keyframes chron-blink { 0%, 95%, 100% { transform: none; } 97% { transform: scaleY(.1); } }

/* accessory loops (examples) */
.chron .c-tab-top { transform-origin: 30% 100%; animation: chron-teeter 1.8s ease-in-out infinite alternate; }
@keyframes chron-teeter { from { transform: rotate(-6deg); } to { transform: rotate(5deg); } }

.chron .c-orbit { transform-box: view-box; transform-origin: 100px 116px; animation: chron-spin 9s linear infinite; } /* orbit around body centre, not its own bbox */
.chron .c-gear  { transform-origin: 50% 50%; animation: chron-spin 8s linear infinite; }
@keyframes chron-spin { to { transform: rotate(360deg); } }

.chron .c-steam > * { opacity: .6; animation: chron-steam 2.2s ease-out infinite; }
.chron .c-steam > :nth-child(2) { animation-delay: .7s; } .chron .c-steam > :nth-child(3) { animation-delay: 1.4s; }
@keyframes chron-steam { from { opacity: 0; } 20% { opacity: .7; } to { transform: translateY(-14px); opacity: 0; } }

.chron .c-cursor { animation: chron-cursor 1s steps(1) infinite; }
@keyframes chron-cursor { 50% { opacity: 0; } }

.chron .c-chart { stroke-dasharray: 220; animation: chron-draw 2.4s ease-out infinite; } /* rest = fully drawn */
@keyframes chron-draw { from { stroke-dashoffset: 220; } 70%, 100% { stroke-dashoffset: 0; } }

.chron .c-flash { opacity: 0; animation: chron-flash 4s infinite; } /* rest = no flash (correct when static). One flash per 4s, far below the 3-per-second seizure threshold */
@keyframes chron-flash { 0%, 90%, 100% { opacity: 0; } 93% { opacity: 1; } }

/* level 5 only: tilt + jitter on ONE inner wrapper <g class="c-shake"> (inside .c-rig, around everything),
   so the whole character shakes together and the static tilt survives when animations are off.
   (Tilt can't go on .c-rig: its breathe animation owns transform. Nor on <svg>: chron-pop holds transform:none.) */
.chron.lvl-5 .c-shake { transform-origin: 50% 100%; transform: rotate(-4deg); animation: chron-jitter .16s steps(2) infinite; }
@keyframes chron-jitter { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(-4deg) translate(1px, -1px); } }
```

**Reduced motion.** Stop every loop and keep the static rest pose. The entrance becomes a short fade.

```css
@media (prefers-reduced-motion: reduce) {
  .chron * { animation: none !important; }
  .chron   { animation: chron-fade .25s ease-out both; }
}
@keyframes chron-fade { from { opacity: 0; } }
```

**PNG export (`modern-screenshot` `domToPng` in `cards.jsx`).** A capture mid-animation freezes a random squash, half-blink or invisible steam. Before calling `domToPng`, add an `exporting` class to the card, and remove it afterwards:

```css
.exporting .chron, .exporting .chron * { animation: none !important; }
/* no other overrides needed: base styles are already the rest pose */
```

Also check in one real export that the CSS-variable fills (`fill: var(--body)` from classes) come through. If they don't, resolve `--body` and `--accent` to hex inline on the `<svg>` for the export.

**Do not** animate the CSS `d` property for path morphing: Safari support is unreliable. Express every state change as a JSX fragment swap, a transform or opacity.

---

## 5. Pitfalls

### 5.1 IP lookalikes (do not recreate)

| Risk shape | Looks like | How Chron avoids it |
|---|---|---|
| Round pink blob with stubby feet | Kirby, Jigglypuff | The body is a lopsided slab, not a circle. Pink appears only on `shortvid`, `shopping` and `dating` bodies, and those carry big props. |
| Blue teardrop with a smile | Dragon Quest Slime | No pointed top, no teardrop. |
| Bean with a visor | Among Us crewmate | No visor or goggles band across the eyes, no backpack lump. |
| Purple blob or rounded creature | Grimace, Discord Wumpus | Violet bodies (`video`, `games`) always have nub horns or a sweatband and controller. No leaf on the head. |
| Green owl | Duolingo's Duo | Never draw an owl, even for night owl (use moon and eye bags). The lime body never gets the round-eyes-plus-beak combination. |
| White ghost with a wavy bottom | Snapchat Ghostface Chillah | Level-5 drips must be **separate drip shapes**, never a scalloped ghost hem on a paper body. |
| Small round bird | Finch | No birds. |
| Rectangular box with a screen face, buttons and limbs | BMO (Adventure Time) | **No inner "screen" panel and no buttons.** The face sits directly on a soft, squishy body. The forehead pill is the only phone cue. |
| Product icon face on legs | Apple's Lil Finder Guy | No two-tone split face and no Finder-style profile smile. |
| Creature with big bat ears | Gizmo (Gremlins) for "Binge Gremlin" | Use tiny nub horns, not ears. |
| Flame icon | Tinder logo, for "Swipe Era" | Use hearts and a swipe card, no flame. |
| Wrapped-style layouts | Spotify Wrapped | Use our own type and sticker system. Don't copy their slide compositions. |

Also keep **app logos out of the art**. Props are generic (a phone, a cart, a controller), never a recognisable app icon.

### 5.2 Legibility

- Check every archetype at 48px and at full card size. The ink outline and eyes must survive at 48px; the rendered snippet passes at 48px.
- Avoid paper-on-paper: paper bodies (`gallery`, `productivity`, `reading`) must never sit on the paper-coloured card. Apply the clash rule in §2.3.
- Keep the grain overlay **above** the mascot, as it already is (`.card::after`), so Chron sits in the same printed texture as the type.

### 5.3 Accessibility

- **On story cards, Chron is decorative** (`aria-hidden="true"`), because each card already has an `alt` (e.g. "Cooked level 3 of 5: medium cooked"). Announcing it twice is noise.
- **Standalone use** (landing page, room lobby): `role="img"` plus `aria-label`, e.g. "Chron, the Tab Hoarder, medium cooked".
- **Meaning never by colour alone.** Archetype is carried by the prop, cooked level by the face and the text label, night owl by the moon and the title.
- **Motion:** honour `prefers-reduced-motion` (§4). Nothing flashes more than once every 4s. The level-5 jitter is 1px and is switched off under reduced motion.
- **Contrast:** the ink outline gives at least 3:1 against every palette background (lowest is blue at 3.3:1; others 5–18:1), which meets the WCAG 1.4.11 non-text contrast minimum. The `other` ink body switches to a paper outline.

---

## 6. Open items for the implementing dev

1. Fix the night-owl threshold mismatch (0.15 in `cards.jsx` vs 0.25 in `compare.js`) before wiring `.c-night`.
2. Run one real `domToPng` export with Chron and confirm the fills and the rest pose (§4).
3. Do the silhouette test on all 17 accessories once drawn, and exaggerate any that collide.
4. Optionally make a sticker pack: Chron at each cooked level as standalone PNGs for sharing. It uses the same kit.

## Sources

- Duolingo, *Shape language: Duolingo's art style*: https://blog.duolingo.com/shape-language-duolingos-art-style/
- Duolingo, *How we built a personalized Year-in-Review*: https://blog.duolingo.com/year-in-review-behind-the-scenes/
- Duolingo, *How Duolingo animates its world characters (visemes)*: https://blog.duolingo.com/world-character-visemes/
- Rive, *Duolingo creative technologists*: https://rive.app/blog/creative-technologists-duolingo-s-solution-to-the-designer-to-developer-handoff
- UX Collective, *Duolingo wrapped*: https://uxdesign.cc/duolingo-wrapped-your-year-in-languages-streaks-and-progress-43f7f95c3eac
- Duolingo Instagram, YIR learner-style Duos: https://www.instagram.com/p/CXMKZS9r_xS/
- Spotify, *Designing 2025 Wrapped*: https://spotifyselects.substack.com/p/designing-2025-wrapped-turning-a
- Envato, *Spotify Wrapped design aesthetic 2025*: https://elements.envato.com/learn/spotify-wrapped-design-aesthetic
- svgapp.ai, *Wumpus: the character system behind Discord's playful brand*: https://svgapp.ai/app-mascots/discord-wumpus/
- EPIC agency, *Brand mascots are back*: https://www.epic.net/en/article/when-brands-get-their-faces-back/
- Envato, *The return of the brand mascot*: https://elements.envato.com/learn/the-return-of-the-brand-mascot-and-how-to-create-your-own
- Moody Creative, *Why Gen Z treats brands like characters*: https://moodycreativemedia.com/2025/09/24/why-gen-z-treats-brands-like-characters/
- Basic Apple Guy, *Lil Finder Guy updates*: https://basicappleguy.com/basicappleblog/lil-finder-guy-updates
- BP&O, *Mascot and character design*: https://bpando.org/guides/mascots-and-characters/
- Blush, *Karen Hong on Headspace illustrations*: https://blush.design/blog/post/headspace-mindfulness-app
- It's Nice That, *Headspace visual identity*: https://www.itsnicethat.com/articles/italic-studio-headspace-graphic-design-project-250424
- Finch: https://finchcare.com/ and https://dishabhatia.substack.com/p/the-self-care-bird-app-finch
- Walt Disney Family Museum, *Shape Language* (PDF): https://www.waltdisney.org/sites/default/files/2020-04/T%26T_ShapeLang_v9.pdf
