// Fish that swim: the tail sweeps from side to side, so seen from the side it narrows and widens, and they turn, drift and dart.
const KINDS = 22, FRAME = 1000 / 30;
const between = (low, high) => low + Math.random() * (high - low);

/** Draws a right-facing fish with its body bent by `beat` (radians). `sweep` is how hard it's swimming, 0 to 1. */
export function drawFish(ctx, image, beat, sweep) {
  const { width, height } = image, strip = 3;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  let x = width;
  for (let from = width - strip; from > -strip; from -= strip) {
    const back = 1 - Math.max(0, from) / width; // 0 at the nose, 1 at the tip of the tail
    const reach = sweep * (.06 + back ** 2 * .95), wave = beat - back * 3.4;
    const wide = Math.cos(Math.atan(Math.cos(wave) * reach * 1.5)) * strip, near = 1 + Math.sin(wave) * reach * .16;
    x -= wide;
    ctx.drawImage(image, Math.max(0, from), 0, strip, height, x, (height - height * near) / 2 + Math.sin(wave) * reach * 5, wide + .7, height * near);
  }
}

/** Fills `host` with `count` different fish and returns a function that takes them out. Lanes are the heights they keep to, 0 to 1. */
export function stockTank(host, count, lanes) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kinds = Array.from({ length: KINDS }, (_, i) => i + 1).sort(() => Math.random() - .5);
  let wide = host.clientWidth, tall = host.clientHeight, request = 0, last = 0, seen = true;
  const pointer = { x: -999, y: -999 };

  const enter = (one, first) => {
    const kind = kinds.shift(); kinds.push(kind); // The one that swam past longest ago comes next.
    const image = new Image(); image.src = `/assets/fish/${kind}.webp`;
    Object.assign(one, { image: null, way: Math.random() < .5 ? 1 : -1, size: between(wide < 620 ? 58 : 76, wide < 620 ? 96 : 168), beat: between(0, 6), hurry: 0, turn: 0 });
    one.pace = between(.16, .3) * (150 / one.size) ** .4; // body lengths a second, near enough
    one.x = first ? between(0, 1) * wide : one.way > 0 ? -one.size : wide + one.size;
    one.y = one.to = lane(one) * tall;
    one.face = one.way;
    one.node.style.opacity = 0;
    image.decode().then(() => {
      if (image.src !== one.wanted) return;
      one.node.width = image.width; one.node.height = image.height + 24;
      one.image = image; one.node.style.width = `${one.size}px`; one.node.style.opacity = 1;
      if (still) drawFish(one.ctx, image, 1, .3);
      place(one);
    }).catch(() => {});
    one.wanted = image.src;
  };
  const lane = (one) => { const [low, high] = lanes[one.lane]; return between(low, high); };
  const place = (one) => { one.node.style.transform = `translate(${one.x.toFixed(1)}px, ${one.y.toFixed(1)}px) translate(-50%, -50%) rotate(${(one.tilt ?? 0).toFixed(3)}rad) scaleX(${one.face.toFixed(3)})`; };

  const school = Array.from({ length: count }, (_, i) => {
    const node = document.createElement('canvas');
    node.className = 'scenery-fish'; host.append(node);
    const one = { node, ctx: node.getContext('2d'), lane: i % lanes.length };
    enter(one, true);
    return one;
  });

  const step = (now) => {
    request = requestAnimationFrame(step);
    if (now - last < FRAME - 2) return;
    const time = Math.min(.1, (now - last) / 1000); last = now;
    for (const one of school) {
      if (!one.image) continue;
      // A pointer that comes close scares it off.
      const dx = one.x - pointer.x, dy = one.y - pointer.y;
      if (one.hurry < .3 && Math.hypot(dx, dy) < one.size * .75) { one.hurry = 1; one.way = dx < 0 ? -1 : 1; one.to = Math.max(tall * .05, Math.min(tall * .92, one.y + Math.sign(dy || 1) * 70)); }
      one.hurry *= .35 ** time;
      if (Math.random() < time * .16) one.to = lane(one) * tall;
      if (Math.random() < time * .02 && one.x > wide * .2 && one.x < wide * .8) one.way *= -1;
      const speed = one.size * one.pace * (1 + one.hurry * 7) * (1 + .25 * Math.sin(one.beat));
      one.face += (one.way - one.face) * Math.min(1, time * (3 + one.hurry * 9));
      one.x += one.face * speed * time;
      const rise = (one.to - one.y) * Math.min(1, time * (.35 + one.hurry * 2)); one.y += rise;
      one.tilt = (one.tilt ?? 0) * .9 + Math.max(-.3, Math.min(.3, rise / time / 90)) * one.way * .1;
      one.beat += time * (4.2 + one.hurry * 15) * (110 / one.size) ** .3;
      drawFish(one.ctx, one.image, one.beat, .62 + one.hurry * .38);
      place(one);
      if (one.x < -one.size * 1.2 || one.x > wide + one.size * 1.2) enter(one);
    }
  };
  const start = () => { if (!still && seen && !request) { last = performance.now(); request = requestAnimationFrame(step); } };
  const stop = () => { cancelAnimationFrame(request); request = 0; };
  const move = ({ clientX, clientY }) => { const box = host.getBoundingClientRect(); pointer.x = clientX - box.x; pointer.y = clientY - box.y; };
  const size = new ResizeObserver(() => { wide = host.clientWidth; tall = host.clientHeight; });
  const watcher = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) start(); else stop(); });
  size.observe(host); watcher.observe(host);
  addEventListener('pointermove', move, { passive: true });
  start();
  return () => { stop(); size.disconnect(); watcher.disconnect(); removeEventListener('pointermove', move); school.forEach(({ node }) => node.remove()); };
}
