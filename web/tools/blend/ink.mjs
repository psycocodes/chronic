// Runs the water of the blend (src/lib/room-blend.js) to its end and prints both inks as one grey picture, for the still card. Run it again after any change to the water:
//   node tools/blend/ink.mjs | python3 -c "import sys, io; from PIL import Image; Image.open(io.BytesIO(sys.stdin.buffer.read())).save('public/assets/room/blend-ink.webp', quality=92, method=6)"
import { MOST, STEPS, water } from '../../src/lib/room-blend.js';

const sea = water(), [w, h] = sea.size;
for (let i = 0; i < STEPS; i++) sea.step();
process.stdout.write(`P5 ${w} ${h * 2} 255\n`);
process.stdout.write(Buffer.from(sea.ink().flatMap((ink) => [...ink].map((n) => Math.min(255, Math.round(n / MOST * 255))))));
