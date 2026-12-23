# Slide 08: Claw machine
`mount(host, { app, pile, pillow, usage, footer })` renders the photographed machine with live text and a pile of pillows made from the person's own apps.

- `pillow` is `drawPillow` from `src/lib/pillow.js`. It draws a felt pillow for any app name: a known logo from `src/lib/app-icons.js`, or the app's initial.
- `scene.js` holds the cabinet, claw and tape photos. `rig.js` fills the machine and runs the pickup.
- Returns `ready`, `seek(ms)` and `destroy()`.
