// Slide 8: a claw machine full of the person's own apps. The cabinet, the claw and its coiled hose are photos; the cable, the trolley and the pillows are drawn here.
import { drawPillow, pillowSpec } from '../lib/pillow.js';

export const clawFiles = ['claw-machine', 'claw', 'claw-finger', 'claw-hose'].map((name) => `/assets/deck/${name}.webp`);
export const clawTimes = { slide: 250, drop: 1300, grip: 2500, lift: 3100, end: 4700 };

const lerp = (a, b, t) => a + (b - a) * t;
const part = (ms, from, to) => { const t = Math.max(0, Math.min(1, (ms - from) / (to - from))); return t * t * (3 - 2 * t); };
const ring = (ms, from, period, decay) => (ms < from ? 0 : Math.sin((ms - from) / period) * Math.exp(-(ms - from) / decay));

// Centre, size, turn. Back row first.
const PILE = [[127, 662, 104, -18], [219, 676, 102, 13], [556, 652, 100, 9], [408, 664, 98, -8], [474, 694, 112, -15], [70, 738, 108, 10], [160, 752, 110, -9], [560, 748, 114, 14], [262, 758, 112, 8], [366, 756, 114, -12], [466, 768, 110, 11]];
const TARGET = [317, 632, 142];
const HOSE = 56; // How far right of the cable the hose hangs.
const SHOT = .53; // One pixel of the claw photo, on this stage.

/** `part` picks rows of the photo: the paddle at its foot goes behind the prize, everything else in front. */
function claw(ctx, img, [from, to]) {
  ctx.drawImage(img, 0, from, img.width, to - from, -113 * SHOT, (from - 58) * SHOT, img.width * SHOT, (to - from) * SHOT);
}
function fingers(ctx, img, grip) {
  for (const side of [1, -1]) {
    ctx.save(); ctx.translate(-5 * SHOT, 284 * SHOT); ctx.scale(side * SHOT, SHOT); ctx.translate(-101, 0); ctx.rotate(lerp(.1, -.03, grip));
    ctx.drawImage(img, -73, -20); ctx.restore();
  }
}
function tube(ctx, cx, y, w, h, r) {
  const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  [[0, 96], [.1, 150], [.24, 232], [.36, 196], [.58, 150], [.8, 118], [.9, 164], [1, 88]].forEach(([at, v]) => g.addColorStop(at, `rgb(${v},${v - 3},${v - 7})`));
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(cx - w / 2, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(38,36,34,.5)'; ctx.lineWidth = .8; ctx.stroke();
}

export function clawScene({ app, pile = [] }, [cabinet, body, finger, coils]) {
  // Real logos first; a pillow with only a letter on it fills in when there are too few.
  const others = pile.filter((name) => name !== app), known = others.filter((name) => pillowSpec(name).path), names = known.length > 5 ? known : others;
  const heap = names.length ? PILE.map(([x, y, size, turned], i) => ({ x, y, size: size * 1.1, turned, img: drawPillow(names[i % names.length], { size: size * 1.8, turn: turned, seed: i + 2 }) })) : [];
  const prize = drawPillow(app, { size: TARGET[2] * 1.9, wide: 1.24, seed: 1 });
  const cushion = (ctx, img, size, wide = 1) => {
    ctx.shadowColor = 'rgba(28,30,48,.42)'; ctx.shadowBlur = 12; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 7;
    ctx.drawImage(img, -size * wide / 2, -size / 2, size * wide, size); ctx.shadowColor = 'transparent';
  };
  return (ctx, time) => {
    const still = !Number.isFinite(time), ms = still ? 1e5 : time, T = clawTimes;
    const rest = still ? 0 : part(ms, T.end, T.end + 900);
    const across = lerp(-112, 0, part(ms, T.slide, T.slide + 900)) + ring(ms, T.slide + 900, 90, 240) * 5;
    const drop = part(ms, T.drop, T.grip - 60), grip = part(ms, T.grip, T.grip + 420), lift = part(ms, T.lift, T.end);
    const y = 102 + 258 * drop - 228 * lift + ring(ms, T.end, 95, 260) * 5 + rest * Math.sin(ms / 1500) * 3;
    const swing = (ring(ms, T.slide + 900, 210, 620) * (1 - drop) * 5 + ring(ms, T.lift, 330, 1500) * part(ms, T.lift, T.lift + 700) * 5 + rest * Math.sin(ms / 1050) * 1.5) * Math.PI / 180;
    const x = TARGET[0] + across, held = ms >= T.lift;
    ctx.save(); ctx.scale(1.5, 1.5);
    // The stylesheet rounds the corners too, but a film only sees the canvas.
    ctx.clearRect(0, 0, 640, 820); ctx.beginPath(); ctx.roundRect(0, 0, 640, 820, 24.3); ctx.clip();
    ctx.drawImage(cabinet, 0, 0, 640, 820);
    ctx.save(); ctx.beginPath(); ctx.rect(57, 0, 559, 796); ctx.clip();

    // Trolley.
    const g = ctx.createLinearGradient(x - 42, 0, x + 42, 0);
    [[0, '#7d868a'], [.14, '#f7f9f9'], [.36, '#a9b1b4'], [.56, '#f1f4f4'], [.8, '#89928f'], [1, '#c9cfd0']].forEach((stop) => g.addColorStop(...stop));
    ctx.fillStyle = 'rgba(30,40,46,.25)'; ctx.beginPath(); ctx.roundRect(x - 40, 66, 84, 28, 5); ctx.fill();
    const post = () => { ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x - 41, 61, 82, 28, 6); ctx.fill(); ctx.strokeStyle = '#6d7678'; ctx.lineWidth = 1; ctx.stroke(); tube(ctx, x + HOSE, 68, 19, 20, 3); };

    // Everything below hangs from the trolley and swings with it.
    ctx.save(); ctx.translate(x, 80); ctx.rotate(swing); ctx.translate(-x, -80);
    ctx.strokeStyle = '#22272a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x, 80); ctx.lineTo(x, y - 29); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(x - .7, 80); ctx.lineTo(x - .7, y - 29); ctx.stroke();
    // The hose is paid out from the trolley: whole lengths of the same photo, stacked up from where the claw's own picture ends.
    ctx.save(); ctx.beginPath(); ctx.rect(x, 80, 100, 720); ctx.clip();
    for (let top = y + (200 - 58) * SHOT; top > 80;) { top -= coils.height * SHOT; ctx.drawImage(coils, x + HOSE - 23 * SHOT, top, coils.width * SHOT, coils.height * SHOT + .4); }
    ctx.restore();
    ctx.restore();
    post();

    // The pile shifts when the claw digs in and again when the prize comes out.
    heap.forEach((c, i) => {
      const nudge = ring(ms, T.grip - 60 + i % 4 * 25, 80, 170) * 2.6 + ring(ms, T.lift + 60 + i % 5 * 45, 95, 260) * (i > 5 ? 6 : 4);
      ctx.save(); ctx.translate(c.x, c.y - nudge); ctx.rotate((c.turned + nudge * (i % 2 ? .8 : -.8)) * Math.PI / 180); cushion(ctx, c.img, c.size); ctx.restore();
      if (i === 3 && !held) carry();
    });
    if (held || !heap.length) carry();

    ctx.save(); ctx.translate(x, 80); ctx.rotate(swing); ctx.translate(-x, -80);
    ctx.translate(x, y); claw(ctx, body, [0, 442]); fingers(ctx, finger, grip);
    ctx.restore();

    // Glass.
    ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.beginPath(); ctx.moveTo(57, 104); ctx.lineTo(130, 104); ctx.lineTo(616, 560); ctx.lineTo(616, 660); ctx.lineTo(57, 150); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(63, 60, 2.5, 736); ctx.fillRect(607, 60, 3, 736);
    ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.fillRect(57, 770, 559, 4);
    ctx.restore();
    ctx.restore();

    function carry() {
      const squeeze = grip * (1 - .45 * lift), pull = ring(ms, T.lift, 120, 330) * .06;
      ctx.save();
      if (held) { ctx.translate(x, 80); ctx.rotate(swing); ctx.translate(-x, -80); }
      ctx.save(); ctx.translate(held ? TARGET[0] : x, y); claw(ctx, body, [442, body.height]); ctx.restore();
      ctx.translate(TARGET[0], held ? y + 272 : TARGET[1]);
      ctx.rotate((lerp(-5, 0, grip) + ring(ms, T.lift, 260, 900) * 5 + rest * Math.sin(ms / 1050 + .7) * 1.4) * Math.PI / 180);
      ctx.scale(1 - .07 * squeeze, 1 + .035 * squeeze + pull);
      cushion(ctx, prize, TARGET[2], 1.24);
      ctx.restore();
    }
  };
}
