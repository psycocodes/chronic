# Slide 08: Claw machine
`mount(host, {app:"Spotify", usage:"36 GB", label:"DEMO"})` renders the approved photographic machine with live headings, stat tape, and an interchangeable prize. `appKey` can explicitly select an included plush; supported: YouTube, Twitch, Telegram, Pinterest, Spotify, TikTok, Messenger, Facebook, WhatsApp, Instagram, Snapchat. Unknown apps get a monogram instead of someone else's logo. Add a new tile to `atlas.js` if you have custom art.

The embedded SVG layout in `scene.js` references separate WebP cabinet, metal/claw and tape pieces. PNG files in `assets/` provide real plush silhouettes and fibers. From back to front: cabinet, rear plush pile, trolley/cable and jaws, moving prize, front glass, then the translucent tape with live data. `rig.js` sequences the motion; prize compression is zero until jaw contact. `index.js` populates the artwork from data. No three-dimensional mesh, MP4 or per-user rendering.

Optional fields: `appKey`, `subtitle`, `usageNote`, `footer`, `label`, `autoplay`, `reducedMotion`. Result provides `replay()`, `seek(ms)`, and `destroy()`.
