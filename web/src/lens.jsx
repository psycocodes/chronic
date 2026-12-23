// Now and then a bubble drifts up in front of the landing page and bends whatever is behind it.
import { useEffect, useRef, useState } from 'react';
import { bendMap, canBend, canCopy } from './lib/bend.js';

const between = (low, high) => low + Math.random() * (high - low);

// Red and green say how far each point looks towards the middle: a little at the centre, a lot at the rim.
let map;
const lensMap = () => map ??= bendMap((x, y) => {
  const r = Math.min(1, Math.hypot(x, y)), pull = .26 + .7 * r ** 5;
  return [-x * pull, -y * pull];
});

// Each colour bends by a slightly different amount, which gives the rim its rainbow.
const colors = [['1 0 0 0 0  0 0 0 0 0  0 0 0 0 0', 1.06], ['0 0 0 0 0  0 1 0 0 0  0 0 0 0 0', 1], ['0 0 0 0 0  0 0 0 0 0  0 0 1 0 0', .94]];

export function LensBubble() {
  const node = useRef(null);
  const copy = useRef(null);
  const [bubble, setBubble] = useState(null);
  const seen = useRef(false);
  useEffect(() => {
    if (!bubble) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const timer = setTimeout(() => {
        seen.current = true;
        const size = Math.round(between(.75, 1.25) * Math.min(190, innerWidth * .34));
        setBubble({ size, left: between(4, 96) });
      }, seen.current ? between(8000, 18000) : 3000);
      return () => clearTimeout(timer);
    }
    // The bubble lets every click through to the page, and pops on the way.
    const pop = (event) => {
      const box = node.current.getBoundingClientRect();
      if (Math.hypot(event.clientX - box.x - box.width / 2, event.clientY - box.y - box.height / 2) < box.width / 2) node.current.classList.add('is-popped');
    };
    addEventListener('pointerdown', pop);
    let request = 0;
    const follow = () => {
      const page = document.querySelector('.ref-site');
      if (page && copy.current) {
        page.id = 'page';
        const from = page.getBoundingClientRect(), box = node.current.getBoundingClientRect();
        // Above the bent page, the sections further down can't cover the bubble, so it is cut off where they start.
        const start = document.querySelector('.hero')?.getBoundingClientRect().bottom ?? Infinity;
        node.current.style.clipPath = `inset(0 0 ${Math.max(0, box.bottom - start)}px)`;
        copy.current.style.backgroundPosition = `${from.x - box.x - (box.width - bubble.size) / 2}px ${from.y - box.y - (box.height - bubble.size) / 2}px`;
      }
      request = requestAnimationFrame(follow);
    };
    if (canCopy) follow();
    return () => { removeEventListener('pointerdown', pop); cancelAnimationFrame(request); };
  }, [bubble]);
  if (!bubble) return null;
  const { size, left } = bubble;
  return <>
    {(canBend || canCopy) && <svg className="lens-filter" width="0" height="0" aria-hidden="true"><filter id="lens" x="0" y="0" width={size} height={size} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
      <feImage href={lensMap()} x="0" y="0" width={size} height={size} preserveAspectRatio="none" result="map" />
      {colors.map(([only, by], i) => [
        <feDisplacementMap key={`bend${i}`} in="SourceGraphic" in2="map" scale={size * by} xChannelSelector="R" yChannelSelector="G" result={`bent${i}`} />,
        <feColorMatrix key={`only${i}`} in={`bent${i}`} values={`${only}  0 0 0 1 0`} result={`c${i}`} />,
      ])}
      <feBlend in="c0" in2="c1" mode="screen" result="c01" /><feBlend in="c01" in2="c2" mode="screen" />
    </filter></svg>}
    <i ref={node} className={`lens${canBend ? ' can-bend' : canCopy ? ' can-copy' : ''}`} style={{ '--size': `${size}px`, '--left': left }} aria-hidden="true"
      onAnimationEnd={(event) => { if (event.target === node.current || event.animationName === 'pop') setBubble(null); }}>{canCopy && <b ref={copy} />}</i>
  </>;
}
