// The slides that are painted on a canvas: a wall of keys, a puzzle, a claw machine and a desk calendar.
import { useEffect, useRef } from 'react';
import { keysFiles, keysScene } from './keys.js';
import { puzzleFiles, puzzleScene } from './puzzle.js';
import { clawFiles, clawScene } from './claw.js';
import { calendarFiles, mountCalendar } from './calendar.js';
import { short } from '../lib/fit-name.js';
import { number } from '../lib/reference-deck.js';

const pictures = new Map();
const picture = (src) => {
  if (!pictures.has(src)) pictures.set(src, (async () => { const img = new Image(); img.src = src; await img.decode(); return img; })().catch((error) => { pictures.delete(src); throw error; }));
  return pictures.get(src);
};

/** `make(data, images)` returns `draw(ctx, ms)`; ms is Infinity for the finished picture. */
export function Painted({ files, make, data, width, height, animate, onReady, className = 'ref-full', fps = 60 }) {
  const canvas = useRef(null);
  useEffect(() => {
    let frame = 0, alive = true;
    Promise.all([Promise.all(files.map(picture)), document.fonts.load('80px Pixelta'), document.fonts.load("700 20px 'DM Sans'")]).then(([images]) => {
      if (!alive) return;
      const ctx = canvas.current.getContext('2d'), draw = make(data, images);
      draw(ctx, animate ? 0 : Infinity);
      onReady?.();
      if (!animate) { canvas.current.addEventListener('contextrestored', () => make(data, images)(ctx, Infinity)); return; }
      let start, last = 0;
      const step = (now) => {
        start ??= now;
        if (now - last >= 1000 / fps - 3) { draw(ctx, now - start); last = now; }
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }).catch(() => { if (alive) onReady?.(); });
    return () => { alive = false; cancelAnimationFrame(frame); };
  }, [animate]);
  return <canvas ref={canvas} className={className} width={width} height={height} />;
}

export function Keys({ data, animate, onReady }) {
  const days = data.dayCount >= 2, hours = number(Math.round(data.total / 3600));
  return <div className="ref-full scene-keys">
    <img className="ref-plate ref-full" src={keysFiles[0]} alt="" />
    <Painted files={keysFiles} make={keysScene} data={{ value: days ? data.dayCount : hours }} width={936} height={1664} {...{ animate, onReady }} />
    <b className="keycap" style={{ left: '6.8%', top: '13.5%' }}>{days ? `${hours} hours added up` : 'The hours added up'}</b>
    {[[days ? 'Days' : 'Hours', 15.4], ['Of', 34.4], ['Screen', 49.4], ['Time', 71.4]].map(([word, left], i) => <b key={word} className="keycap" style={{ left: left + '%', top: '74.4%', '--i': i }}>{word}</b>)}
  </div>;
}

export function Puzzle({ data, animate, onReady }) {
  return <>
    <Painted files={puzzleFiles} make={puzzleScene} data={{ total: data.count == null ? null : number(data.count), daily: number(data.daily), words: 'notifications' }} width={942} height={1670} {...{ animate, onReady }} />
    <div className="ref-copy"><h2>Notification<br />magnet.</h2><p>All those little pings added up.</p></div>
  </>;
}

export function Claw({ data, animate, onReady }) {
  const name = short(data.app, 26);
  return <>
    <div className="ref-copy"><span>Your top app for mobile data</span><h2 style={{ fontSize: Math.min(13.3, 178 / name.length) + 'cqw', whiteSpace: 'nowrap' }}>{name}</h2><p>The claw goes for your biggest data user.</p></div>
    <Painted files={clawFiles} make={clawScene} data={data} width={960} height={1230} className="scene-claw" {...{ animate, onReady }} />
    <div className="scene-tape"><img src="/assets/deck/tape.webp" alt="" /><b>{data.usage}</b><span>of mobile data from this app</span></div>
  </>;
}

export function Calendar({ data, animate, onReady }) {
  const canvas = useRef(null);
  useEffect(() => {
    let alive = true, stop;
    Promise.all([Promise.all(calendarFiles(data).map(picture)), document.fonts.load('80px Pixelta'), document.fonts.load("700 20px 'DM Sans'")])
      .then(([images]) => { if (alive) { stop = mountCalendar(canvas.current, data, images, animate); onReady?.(); } })
      .catch(() => { if (alive) onReady?.(); });
    return () => { alive = false; stop?.(); };
  }, [animate]);
  return <>
    <canvas ref={canvas} className="ref-full" width="1074" height="1902" />
    <div className="ref-copy scene-peak"><span>{data.eyebrow}</span><h2>{data.headline}</h2><p>{data.subtitle}</p></div>
  </>;
}
