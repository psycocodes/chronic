import { useEffect, useRef } from 'react';

const POINTS = 20;
const STOPS = [['#d9ff58', 0], ['#ff9ed0', .45], ['#b9a6ff', .8], ['#b9a6ff', 1]];

/** Moves each point towards the one ahead of it. `time` is in seconds, so it flows the same on any screen. */
export function flow(chain, time) {
  let moving = false;
  for (let i = 1; i < chain.length; i++) {
    const ease = 1 - Math.exp(-time * 34), dx = chain[i - 1].x - chain[i].x, dy = chain[i - 1].y - chain[i].y;
    chain[i].x += dx * ease; chain[i].y += dy * ease;
    moving ||= Math.abs(dx) + Math.abs(dy) > .3;
  }
  return moving;
}

// A ribbon that flows after the mouse. The arrow itself is a CSS cursor, so it never lags behind the hand.
export function Trail() {
  const canvas = useRef(null);
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    const node = canvas.current, ctx = node.getContext('2d');
    let chain = null, request = 0, last = 0;
    const size = () => { const dpr = Math.min(2, devicePixelRatio); node.width = innerWidth * dpr; node.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const side = (edge, first) => {
      ctx[first ? 'moveTo' : 'lineTo'](...edge[0]);
      for (let i = 1; i < edge.length - 1; i++) ctx.quadraticCurveTo(...edge[i], (edge[i][0] + edge[i + 1][0]) / 2, (edge[i][1] + edge[i + 1][1]) / 2);
      ctx.lineTo(...edge.at(-1));
    };
    const draw = (now) => {
      const moving = flow(chain, Math.min(.05, (now - last) / 1000)); last = now;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      request = moving ? requestAnimationFrame(draw) : 0;
      const head = chain[0], tail = chain.at(-1), long = Math.hypot(head.x - tail.x, head.y - tail.y);
      if (!moving || long < 2) return;
      const left = [], right = [];
      chain.forEach((p, i) => {
        const a = chain[Math.max(0, i - 1)], b = chain[Math.min(POINTS - 1, i + 1)], far = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const half = Math.sin(Math.PI * Math.min(1, (i + 1.2) / POINTS) ** .55) * Math.min(7, long / 14);
        const nx = (a.y - b.y) / far * half, ny = (b.x - a.x) / far * half;
        left.push([p.x + nx, p.y + ny]); right.unshift([p.x - nx, p.y - ny]);
      });
      const paint = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
      for (const [color, at] of STOPS) paint.addColorStop(at, color + (at === 1 ? '00' : 'e6'));
      ctx.beginPath(); side(left, true); side(right); ctx.closePath();
      ctx.fillStyle = paint; ctx.fill();
      ctx.strokeStyle = '#251b4b40'; ctx.stroke(); // Keeps the lime end visible on cream.
    };
    const move = ({ clientX, clientY, pointerType }) => {
      if (pointerType !== 'mouse') return;
      const x = clientX + 7, y = clientY + 8; // the middle of the arrow
      chain ??= Array.from({ length: POINTS }, () => ({ x, y }));
      chain[0].x = x; chain[0].y = y;
      if (!request) { last = performance.now(); request = requestAnimationFrame(draw); }
    };
    // Coming back in from the other side of the window shouldn't draw a line across the page.
    const leave = () => { chain = null; cancelAnimationFrame(request); request = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); };
    size();
    addEventListener('resize', size); addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', leave);
    return () => { leave(); removeEventListener('resize', size); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); };
  }, []);
  return <canvas ref={canvas} className="trail" aria-hidden="true" />;
}
