// Slide 8: a claw machine full of the person's own apps. The claw, its cable and its coiled hose are drawn here; only the empty cabinet is a photo.
import { drawPillow } from '../lib/pillow.js';

export const clawFiles = ['/assets/deck/claw-machine.webp'];
export const clawTimes = { slide: 250, drop: 1300, grip: 2500, lift: 3100, end: 4700 };

const lerp = (a, b, t) => a + (b - a) * t;
const part = (ms, from, to) => { const t = Math.max(0, Math.min(1, (ms - from) / (to - from))); return t * t * (3 - 2 * t); };
const ring = (ms, from, period, decay) => (ms < from ? 0 : Math.sin((ms - from) / period) * Math.exp(-(ms - from) / decay));

// Centre, size, turn. Back row first.
const PILE = [[127, 662, 104, -18], [219, 676, 102, 13], [556, 652, 100, 9], [408, 664, 98, -8], [474, 694, 112, -15], [70, 738, 108, 10], [160, 752, 110, -9], [560, 748, 114, 14], [262, 758, 112, 8], [366, 756, 114, -12], [466, 768, 110, 11]];
const TARGET = [317, 636, 126];
const HOSE = 47;
const RINGS = 86;

function metal(ctx, x, w, dark = 0) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  [[0, 96], [.1, 150], [.24, 232], [.36, 196], [.58, 150], [.8, 118], [.9, 164], [1, 88]].forEach(([at, v]) => g.addColorStop(at, `rgb(${v - dark},${v - dark - 3},${v - dark - 7})`));
  return g;
}
const tube = (ctx, cx, y, w, h, r = 2, dark = 0) => {
  ctx.fillStyle = metal(ctx, cx - w / 2, w, dark); ctx.beginPath(); ctx.roundRect(cx - w / 2, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(38,36,34,.5)'; ctx.lineWidth = .8; ctx.stroke();
};
const collar = (ctx, y, w, h) => {
  tube(ctx, 0, y, w, h, 2.5);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-w / 2 + 2, y + 1, w - 4, 1.2);
  ctx.fillStyle = 'rgba(20,18,18,.3)'; ctx.fillRect(-w / 2 + 1, y + h - 2, w - 2, 2);
};
const bolt = (ctx, x, y) => {
  ctx.fillStyle = '#5c5955'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#e9e7e2'; ctx.beginPath(); ctx.arc(x - .6, y - .7, 1.5, 0, 7); ctx.fill();
};
/** Bent wire with a lit side. */
function wire(ctx, path, width) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [color, w, dx] of [['#4d4a47', width, 0], ['#8f8b86', width * .72, -.4], ['#e8e5df', width * .26, -width * .2]]) {
    ctx.save(); ctx.translate(dx, 0); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(path); ctx.restore();
  }
}
const FINGER = new Path2D('M0 0C10 -8 22 -8 28 2L58 40Q68 53 64 74L53 101');
const PADDLE = new Path2D('M1 0L-2 44L-7 78Q0 84 7 78L4 44L3 0Z');

function claw(ctx, grip) {
  // Steel spring where the cable meets the body.
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 7; i++) {
    const y = -26 + i * 4;
    ctx.strokeStyle = '#55524f'; ctx.beginPath(); ctx.moveTo(-6, y + 1.4); ctx.lineTo(6, y - 1); ctx.stroke();
    ctx.strokeStyle = '#d9d6d1'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-5, y + .6); ctx.lineTo(3, y - .8); ctx.stroke(); ctx.lineWidth = 2.6;
  }
  ctx.fillStyle = metal(ctx, -7, 14); ctx.save(); ctx.translate(6, 170 - grip * 4); ctx.scale(1, .95); ctx.fill(PADDLE); ctx.strokeStyle = '#6b6863'; ctx.lineWidth = .8; ctx.stroke(PADDLE); ctx.restore();
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(side, 1);
    ctx.save(); ctx.translate(48, 158); ctx.rotate(lerp(-.1, .36, grip)); wire(ctx, FINGER, 5.4); ctx.restore();
    // The flat link that works the finger.
    const link = new Path2D('M26 85L43 85Q47 86 47 90L54 154Q52 164 44 161L40 156L34 104L26 104Z');
    ctx.fillStyle = side < 0 ? '#8d8984' : '#a7a39d'; ctx.fill(link); ctx.strokeStyle = '#4c4946'; ctx.lineWidth = 1; ctx.stroke(link);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(43, 88); ctx.lineTo(50, 153); ctx.stroke();
    ctx.strokeStyle = '#7b7772'; ctx.lineWidth = 7; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(14, 163); ctx.quadraticCurveTo(34, 164, 48, 157); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(14, 160.500); ctx.quadraticCurveTo(34, 161, 47, 155); ctx.stroke();
    bolt(ctx, 40, 91); bolt(ctx, 48, 156);
    ctx.restore();
  }
  tube(ctx, 0, 116, 21, 40);
  tube(ctx, 0, 14, 44, 62);
  tube(ctx, 0, 78, 48, 32, 2, 34);
  collar(ctx, 0, 48, 19); collar(ctx, 69, 56, 10); collar(ctx, 107, 55, 11); collar(ctx, 152, 42, 18);
  bolt(ctx, -2, 10);
}

/** One turn of the rubber coil, seen from the side. The whole hose is stamped from it. */
function turn() {
  const c = Object.assign(document.createElement('canvas'), { width: 60, height: 36 }), ctx = c.getContext('2d');
  ctx.scale(2, 2); ctx.translate(15, 9);
  ctx.fillStyle = '#0c0c0d'; ctx.beginPath(); ctx.ellipse(0, 0, 9.6, 4.1, -.16, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(-9, 0, 9, 0);
  [[0, '#1a1a1c'], [.2, '#55565a'], [.34, '#8b8d92'], [.5, '#3b3c40'], [1, '#0d0d0f']].forEach((stop) => g.addColorStop(...stop));
  ctx.strokeStyle = g; ctx.lineWidth = 2.1; ctx.beginPath(); ctx.ellipse(0, -.9, 8.1, 2.5, -.16, 0, 7); ctx.stroke();
  return c;
}
/** Even steps along a curve given as points. */
function along(points, count) {
  const sums = [0];
  for (let i = 1; i < points.length; i++) sums.push(sums[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const total = sums.at(-1), out = [];
  for (let n = 0, i = 1; n < count; n++) {
    const want = total * n / (count - 1);
    while (i < points.length - 1 && sums[i] < want) i++;
    const f = (want - sums[i - 1]) / (sums[i] - sums[i - 1] || 1), [a, b] = [points[i - 1], points[i]];
    out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f), Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2]);
  }
  return out;
}

export function clawScene({ app, pile = [] }, [cabinet]) {
  const names = pile.filter((name) => name !== app);
  const heap = names.length ? PILE.map(([x, y, size, turned], i) => ({ x, y, size, turned, img: drawPillow(names[i % names.length], { size: size * 1.7, turn: turned, seed: i + 2 }) })) : [];
  const prize = drawPillow(app, { size: TARGET[2] * 1.9, wide: 1.24, seed: 1 }), coil = turn();
  const cushion = (ctx, img, size, wide = 1) => {
    ctx.shadowColor = 'rgba(28,30,48,.42)'; ctx.shadowBlur = 12; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 7;
    ctx.drawImage(img, -size * wide / 2, -size / 2, size * wide, size); ctx.shadowColor = 'transparent';
  };
  return (ctx, time) => {
    const still = !Number.isFinite(time), ms = still ? 1e5 : time, T = clawTimes;
    const rest = still ? 0 : part(ms, T.end, T.end + 900);
    const across = lerp(-112, 0, part(ms, T.slide, T.slide + 900)) + ring(ms, T.slide + 900, 90, 240) * 5;
    const drop = part(ms, T.drop, T.grip - 60), grip = part(ms, T.grip, T.grip + 420), lift = part(ms, T.lift, T.end);
    const y = 102 + 283 * drop - 218 * lift + ring(ms, T.end, 95, 260) * 5 + rest * Math.sin(ms / 1500) * 3;
    const swing = (ring(ms, T.slide + 900, 210, 620) * (1 - drop) * 5 + ring(ms, T.lift, 330, 1500) * part(ms, T.lift, T.lift + 700) * 5 + rest * Math.sin(ms / 1050) * 1.5) * Math.PI / 180;
    const x = TARGET[0] + across, held = ms >= T.lift;
    ctx.save(); ctx.scale(1.5, 1.5);
    ctx.drawImage(cabinet, 0, 0, 640, 820);
    ctx.save(); ctx.beginPath(); ctx.rect(57, 0, 559, 796); ctx.clip();

    // Trolley.
    const g = ctx.createLinearGradient(x - 42, 0, x + 42, 0);
    [[0, '#7d868a'], [.14, '#f7f9f9'], [.36, '#a9b1b4'], [.56, '#f1f4f4'], [.8, '#89928f'], [1, '#c9cfd0']].forEach((stop) => g.addColorStop(...stop));
    ctx.fillStyle = 'rgba(30,40,46,.25)'; ctx.beginPath(); ctx.roundRect(x - 40, 66, 84, 28, 5); ctx.fill();
    const post = () => { ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x - 41, 61, 82, 28, 6); ctx.fill(); ctx.strokeStyle = '#6d7678'; ctx.lineWidth = 1; ctx.stroke(); tube(ctx, x + HOSE + 9, 66, 19, 20, 3); };

    // Everything below hangs from the trolley and swings with it.
    ctx.save(); ctx.translate(x, 80); ctx.rotate(swing); ctx.translate(-x, -80);
    // The hose falls straight, loops under the claw and plugs into its base. The same coils are spread over whatever length that takes.
    const hx = x + HOSE + 9, low = y + 176, points = [[hx, 84]], sag = ring(ms, T.grip, 120, 500) * 3 + rest * Math.sin(ms / 900) * 1.5;
    for (let i = 1; i <= 24; i++) { const f = i / 24; points.push([hx + Math.sin(f * Math.PI) * (6 + sag * 2) * (1 - .4 * lift) - f * 2, lerp(84, low - 6, f)]); }
    for (let i = 1; i <= 26; i++) { const a = i / 26 * Math.PI; points.push([hx - 2 - 28.5 + Math.cos(a) * 28.5, low - 6 + Math.sin(a) * (38 + sag)]); }
    points.push([x - 2, y + 160]);
    const hose = along(points, RINGS), tail = hose.length - 26;
    const stamp = (list) => {
      ctx.strokeStyle = '#101012'; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.beginPath(); list.forEach(([a, b]) => ctx.lineTo(a, b)); ctx.stroke();
      for (const [a, b, r] of list) { ctx.save(); ctx.translate(a, b); ctx.rotate(r); ctx.drawImage(coil, -15, -9, 30, 18); ctx.restore(); }
    };
    ctx.strokeStyle = '#22272a'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(x, 80); ctx.lineTo(x, y - 22); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(x - .8, 80); ctx.lineTo(x - .8, y - 24); ctx.stroke();
    stamp(hose.slice(0, tail + 1));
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
    ctx.save(); ctx.translate(x, y); claw(ctx, grip); ctx.restore();
    stamp(hose.slice(tail));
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
      ctx.translate(TARGET[0], held ? y + 251 : TARGET[1]);
      ctx.rotate((lerp(-5, 0, grip) + ring(ms, T.lift, 260, 900) * 5 + rest * Math.sin(ms / 1050 + .7) * 1.4) * Math.PI / 180);
      ctx.scale(1 - .07 * squeeze, 1 + .035 * squeeze + pull);
      cushion(ctx, prize, TARGET[2], 1.24);
      ctx.restore();
    }
  };
}
