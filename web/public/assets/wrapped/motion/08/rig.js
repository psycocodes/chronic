const SVG = 'http://www.w3.org/2000/svg';
export const DUR = 7400;
export const asset = (f) => new URL('assets/' + f, import.meta.url).href;
export const svgNode = (name, attrs) => { const e = document.createElementNS(SVG, name); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.max(0, Math.min(1, t));
const segment = (ms, from, to) => { const t = clamp((ms - from) / (to - from)); return t * t * (3 - 2 * t); };
const ring = (ms, from, period, decay) => ms < from ? 0 : Math.sin((ms - from) / period) * Math.exp(-(ms - from) / decay);

// Where the pile sits: centre x, centre y, size, turn. Back row first.
const PILE = [
  [62, 338, 62, -14], [113, 341, 60, 9], [216, 340, 62, -7], [267, 336, 60, 15], [290, 362, 58, -10],
  [45, 372, 66, 12], [94, 374, 64, -8], [240, 374, 66, 10], [193, 381, 60, -16], [146, 382, 62, 6], [286, 392, 56, 18],
];
const TARGET = { x: 165, y: 328, size: 86 };
const PIVOT = 43;
const HOSE = { x: 195, y: 34 };

// The pile is made of the person's own apps; when there are only a few, they repeat, as they would in a real machine.
export function stock(svg, { app, pile = [], pillow }) {
  const image = (name, size, turn, seed) => svgNode('image', {
    href: pillow(name, { size: size > 70 ? 320 : 210, turn, seed }).toDataURL(), x: -size / 2, y: -size / 2, width: size, height: size,
  });
  const names = pile.filter((name) => name !== app);
  const heap = svg.querySelector('.arcade-back-pile');
  PILE.forEach(([x, y, size, turn], i) => {
    if (!names.length) return;
    const spot = svgNode('g', { transform: `translate(${x} ${y}) rotate(${turn}) scale(1 .93)`, class: 'arcade-cushion' });
    const bounce = svgNode('g', {});
    bounce.append(image(names[i % names.length], size, turn, i + 2));
    spot.append(bounce);
    heap.append(spot);
  });
  svg.querySelector('.arcade-target').append(image(app, TARGET.size, 0, 1));
}

export function rig(stage) {
  const svg = stage.querySelector('.arcade-glass');
  const find = (name) => svg.querySelector(name);
  const hoist = find('.arcade-hoist'), target = find('.arcade-target'), cable = find('.arcade-cable'), trolley = find('.arcade-trolley'), left = find('.actual-jaw-left'), right = find('.actual-jaw-right');
  const heap = [...svg.querySelectorAll('.arcade-back-pile > g > g')];
  stage.classList.add('cme-motion');
  for (const e of [hoist, target, cable, trolley, left, right]) { e.style.animation = 'none'; e.style.transform = 'none'; e.style.transformOrigin = '0 0'; }
  left.style.transformOrigin = '207px 342px';
  right.style.transformOrigin = '409px 343px';
  const shadow = svgNode('ellipse', { cx: TARGET.x, cy: 372, rx: 40, ry: 6, fill: '#20232d' });
  find('.arcade-back-pile').after(shadow);
  // The photographed hose is cut off at the top, so a drawn coil carries it up to the trolley and stretches with the drop.
  const coil = svgNode('g', { fill: 'none', 'stroke-linecap': 'round' });
  const strands = [['#17191c', 3], ['#6d7378', .8]].map(([stroke, width]) => svgNode('path', { stroke, 'stroke-width': width }));
  coil.append(...strands);
  hoist.before(coil);
  let raf = 0;

  function paint(ms) {
    const across = lerp(-58, 0, segment(ms, 250, 1150)) + ring(ms, 1150, 90, 240) * 3;
    const drop = segment(ms, 1250, 2350), grip = segment(ms, 2380, 2800), lift = segment(ms, 3000, 4500);
    const y = 9 + 150 * drop - 126 * lift + ring(ms, 4500, 95, 260) * 3;
    // The whole load swings from the trolley, then settles.
    const swing = ring(ms, 1150, 210, 620) * (1 - drop) * 5 + ring(ms, 3000, 330, 1500) * segment(ms, 3000, 3700) * 6.5;
    const hang = `translate(${TARGET.x}px,${PIVOT}px) rotate(${swing}deg) translate(${-TARGET.x}px,${-PIVOT}px)`;
    trolley.style.transform = `translate(${across}px,0)`;
    hoist.style.transform = `translate(${across}px,0) ${hang} translate(0,${y}px)`;
    cable.setAttribute('d', `M165 ${PIVOT} L165 ${32 + y}`);
    cable.setAttribute('stroke', '#282d31');
    cable.setAttribute('stroke-width', '2.35');
    cable.style.transform = hang;
    const [topX, topY, endX, endY] = [180, PIVOT + 1, HOSE.x, HOSE.y + y];
    let wire = `M${topX} ${topY - 4}`;
    for (let i = 0; i <= 168; i++) {
      const f = i / 168, turn = f * Math.PI * 28, ease = f * f * (3 - 2 * f);
      wire += `L${(lerp(topX, endX, ease) + Math.sin(turn) * 3.3).toFixed(1)} ${(lerp(topY, endY, f) + Math.cos(turn) * 1.1).toFixed(1)}`;
    }
    strands.forEach((strand) => strand.setAttribute('d', wire));
    coil.style.transform = `translate(${across}px,0) ${hang}`;
    left.style.transform = `rotate(${lerp(27, 1, grip)}deg)`;
    right.style.transform = `rotate(${lerp(-28, -1, grip)}deg)`;
    // Squeezed by the jaws, stretched as it comes free, turning a little on the way up.
    const squeeze = grip * (1 - .45 * lift), pull = ring(ms, 3000, 120, 330) * .06;
    const spin = ring(ms, 3100, 420, 1700) * .13;
    const [w, h] = [1 - .07 * squeeze - Math.abs(spin), 1 + .035 * squeeze + pull];
    const held = ms >= 3000 ? `${hang} translate(${TARGET.x}px,${TARGET.y - 126 * lift + ring(ms, 4500, 95, 260) * 3}px)` : `translate(${TARGET.x}px,${TARGET.y}px)`;
    target.style.transform = `${held} rotate(${lerp(-5, 0, grip) + ring(ms, 3000, 260, 900) * 5}deg) scale(${w},${h}) skewY(${spin * 22}deg)`;
    shadow.setAttribute('opacity', (.3 * (1 - lift)).toFixed(2));
    heap.forEach((e, i) => {
      const nudge = ring(ms, 2360 + i % 4 * 25, 80, 170) * 1.6 + ring(ms, 3060 + i % 5 * 45, 95, 260) * (i > 7 ? 3.2 : 2.2);
      e.style.transform = `translate(0,${-nudge}px) rotate(${nudge * (i % 2 ? .9 : -.9)}deg)`;
    });
  }
  function seek(ms) { cancelAnimationFrame(raf); paint(Math.max(0, Math.min(ms, DUR))); }
  function play() {
    seek(0);
    let start = 0;
    const tick = (now) => {
      start ||= now;
      paint(Math.min(now - start, DUR));
      if (now - start < DUR && stage.isConnected) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  seek(0);
  return { seek, play, destroy: () => cancelAnimationFrame(raf) };
}
