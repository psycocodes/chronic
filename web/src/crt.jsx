import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { bendMap, canBend, canCopy } from './lib/bend.js';
import { Icon, usePath } from './ui.jsx';

// The CRT shader from psycocodes/portfolio (components/gamedev/crt-shader.ts), split in two:
// `glass` lays its lines, vignette and curved edge over the page, which a browser won't let a shader read,
// and `screen` runs the whole thing, bend included, on a picture we draw ourselves.
const common = `precision highp float;
uniform vec2 uResolution; uniform vec2 lines; uniform float uTime; uniform sampler2D uMainSampler;
const float PI = 3.14159265359;
vec2 curveRemapUV(vec2 uv, float curvature) {
  uv = uv * 2.0 - 1.0;
  vec2 offset = abs(uv.yx) / curvature;
  return (uv + uv * offset * offset) * 0.5 + 0.5;
}
float scanLine(float uv, float count, float opacity) {
  return pow((0.5 * sin(uv * count * PI * 2.0) + 0.5) * 0.9 + 0.1, opacity);
}
float vignette(vec2 uv, float opacity) {
  uv *= 1.0 - uv.yx;
  return pow(max(uv.x * uv.y * 15.0, 0.0), opacity);
}
bool outside(vec2 uv) { return uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0; }
`;
// How flat the tube is. The glass and the page behind it have to agree. The same curve looks far rounder across a phone's narrow top, so phones get a flatter one.
const curveOf = (width, height) => (Math.min(width, height) < 600 ? 7 : 5);
const flatGlass = `${common}
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0 - scanLine(uv.x, lines.x, 0.02) * scanLine(uv.y, lines.y, 0.09));
}`;
const glass = `${common}
uniform float curve;
void main() {
  vec2 uv = curveRemapUV(gl_FragCoord.xy / uResolution, curve);
  float light = outside(uv) ? 0.0 : scanLine(uv.x, lines.x, 0.02) * scanLine(uv.y, lines.y, 0.09) * vignette(uv, 0.07) * 1.1;
  gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0 - min(light, 1.0));
}`;
const screen = `${common}
float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = curveRemapUV(gl_FragCoord.xy / uResolution, 3.4);
  if (outside(uv)) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float band = smoothstep(0.12, 0.0, abs(uv.y - 1.2 + fract(uTime * 0.13) * 1.4));
  vec2 at = vec2(uv.x + band * 0.004 * sin(uv.y * 90.0 + uTime * 9.0), uv.y);
  vec3 color = vec3(texture2D(uMainSampler, at + vec2(0.0022, 0.0)).r, texture2D(uMainSampler, at).g, texture2D(uMainSampler, at - vec2(0.0022, 0.0)).b);
  color += band * 0.07 + (noise(uv * 400.0 + fract(uTime)) - 0.5) * 0.07;
  color *= scanLine(uv.x, lines.x, 0.06) * scanLine(uv.y, lines.y, 0.3) * vignette(uv, 0.3) * 1.35;
  gl_FragColor = vec4(color, 1.0);
}`;

/** Returns draw(seconds, picture?, box?), or null where WebGL isn't available. Phones wipe WebGL when you switch apps, so it sets itself up again. */
function shade(canvas, fragment) {
  let paint = program(canvas, fragment);
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { paint = program(canvas, fragment); });
  return paint && ((...args) => paint?.(...args));
}

function program(canvas, fragment) {
  const gl = canvas.getContext('webgl');
  if (!gl) return null;
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.bindAttribLocation(made, 0, 'p');
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) return null;
  gl.useProgram(made);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const at = (name) => gl.getUniformLocation(made, name);
  return (time = 0, picture = null, box = canvas) => {
    const ratio = Math.min(devicePixelRatio, 2), width = Math.round(box.clientWidth * ratio), height = Math.round(box.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    gl.viewport(0, 0, width, height);
    gl.uniform2f(at('uResolution'), width, height);
    gl.uniform2f(at('lines'), box.clientWidth / 3, box.clientHeight / 3); // One line every three pixels at any size.
    gl.uniform1f(at('uTime'), time);
    gl.uniform1f(at('curve'), curveOf(box.clientWidth, box.clientHeight));
    if (picture) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// Whether people want the bend. Someone who turned it on keeps it, even where it runs slowly.
// Firefox starts flat every time: it paints its copy of the page without the graphics card, which is slow, and leaves pictures out of it.
const KEY = 'chronic.bend', subs = new Set();
let chosen = localStorage.getItem(KEY), bent = canBend && chosen !== 'off' && (chosen === 'on' || !sessionStorage.getItem(KEY));
const setBent = (next) => { bent = next; subs.forEach((notify) => notify()); };
const choose = (next) => { chosen = next ? 'on' : 'off'; localStorage.setItem(KEY, chosen); setBent(next); };
const useBent = () => useSyncExternalStore((notify) => { subs.add(notify); return () => subs.delete(notify); }, () => bent);
// In the studio things are dragged by their corners, so what you see has to be where the pointer is.
const mayBend = (path) => (canBend || canCopy) && path !== '/keepsake';

/** Flattens the screen, or curves it again. Not there where the page is always flat. */
export function BendButton() {
  const on = useBent();
  if (!mayBend(usePath())) return null;
  return <button type="button" className="nav-sound" aria-label="Curved screen" aria-pressed={on} title={on ? 'Flatten the screen' : 'Curve the screen'} onClick={() => choose(!on)}><Icon name={on ? 'tv' : 'tvFlat'} /></button>;
}

/** The glass the whole site sits behind: a curved one over the bent page, and a flat one for whenever the page is flat (site.css picks). */
export const CrtGlass = () => <><Glass shape={glass} className="is-curved" /><Glass shape={flatGlass} className="is-flat" /></>;

/** Redrawn only when the window changes size, so it costs nothing while scrolling. */
function Glass({ shape, className }) {
  const canvas = useRef(null);
  useEffect(() => {
    // Drawn out of sight and copied over: a phone may wipe the WebGL one, but not the copy people see.
    const seen = canvas.current;
    const redraw = () => {
      if (document.hidden || !seen.clientWidth) return; // Of the curved and the flat glass, one is always put away.
      const hidden = document.createElement('canvas'), draw = shade(hidden, shape);
      if (!draw) return;
      draw(0, null, seen);
      Object.assign(seen, { width: hidden.width, height: hidden.height });
      seen.getContext('2d').drawImage(hidden, 0, 0);
      hidden.getContext('webgl').getExtension('WEBGL_lose_context')?.loseContext();
    };
    const watcher = new ResizeObserver(redraw);
    watcher.observe(seen);
    document.addEventListener('visibilitychange', redraw);
    return () => { watcher.disconnect(); document.removeEventListener('visibilitychange', redraw); };
  }, [shape]);
  return <canvas ref={canvas} className={'crt-glass ' + className} aria-hidden="true" />;
}

const onResize = (notify) => { addEventListener('resize', notify); return () => removeEventListener('resize', notify); };

/** Bends the page itself to the shape of the tube, so it bulges with the glass instead of lying flat behind it. */
export function CrtBend() {
  const width = useSyncExternalStore(onResize, () => document.documentElement.clientWidth);
  const height = useSyncExternalStore(onResize, () => innerHeight);
  const path = usePath();
  const long = Math.max(width, height);
  // The same sums as curveRemapUV. One pass bends both ways, so the shorter side moves by its own share.
  // A phone's address bar changes the height a little on every scroll. The map stretches to fit that; loading a new one would blink.
  const [shape, setShape] = useState({ width, height });
  if (width !== shape.width || Math.abs(height - shape.height) > 140) setShape({ width, height });
  const map = useMemo(() => { const side = Math.max(shape.width, shape.height); return bendMap((x, y) => [x * y * y * shape.width / side, y * x * x * shape.height / side]); }, [shape]);
  const copy = useRef(null);
  const on = useBent() && mayBend(path);
  useEffect(() => {
    if (!on) return;
    // The whole page is redrawn through this every frame that something moves. If a device can't keep up, a flat page beats a slow one.
    let request = 0, frames = 0, since = 0, strikes = 0;
    const follow = (now) => {
      const page = canCopy && document.querySelector('.ref-site');
      if (page && copy.current) {
        page.id = 'page';
        copy.current.style.backgroundPosition = `0 ${page.getBoundingClientRect().y}px`;
      }
      if (now - since > 1500) {
        strikes = since && chosen !== 'on' && !document.hidden && frames / (now - since) < .012 ? strikes + 1 : 0;
        if (strikes === 4) { sessionStorage.setItem(KEY, 'slow'); setBent(false); return; }
        frames = 0; since = now;
      }
      frames++;
      request = requestAnimationFrame(follow);
    };
    request = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(request);
  }, [on, path]);
  if (!on) return null;
  const box = { x: 0, y: 0, width, height };
  return <>
    <svg className="lens-filter" width="0" height="0" aria-hidden="true"><filter id="crt" {...box} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
      <feImage href={map} {...box} preserveAspectRatio="none" result="map" />
      <feDisplacementMap in="SourceGraphic" in2="map" scale={long / curveOf(width, height) ** 2} xChannelSelector="R" yChannelSelector="G" />
    </filter></svg>
    <div className={`crt-bend${canBend ? ' can-bend' : ''}`} aria-hidden="true">{canCopy && <b ref={copy} />}</div>
  </>;
}

const W = 640, H = 480;
function paint(ctx, { code, error, focused, words }, time) {
  const text = (value, y, font, color) => { ctx.font = font; ctx.fillStyle = color; ctx.fillText(value, W / 2, y); };
  ctx.fillStyle = '#2a2394';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  text(error ? 'NO SIGNAL' : words.title, 128, '40px "Share Tech Mono"', error ? '#ff9fd0' : '#fffbea');
  for (let i = 0; i < 6; i++) {
    const x = 95 + i * 90;
    const cursor = focused && i === Math.min(code.length, 5) && time % 1 < .55;
    // Dots, not dashes: the bend moves things by whole pixels, and a long thin line shows every step.
    ctx.fillStyle = cursor ? '#d9ff58' : '#fffbea8c';
    ctx.beginPath();
    if (cursor) ctx.rect(x - 23, 196, 46, 72); else if (!code[i]) ctx.arc(x, 236, 11, 0, 7);
    ctx.fill();
    ctx.font = '104px Pixelta';
    ctx.fillStyle = cursor ? '#2a2394' : '#d9ff58';
    ctx.fillText(code[i] ?? '', x, 268);
  }
  text(error ? words.wrong : code.length === 6 ? words.ready : focused ? 'SIX CHARACTERS' : 'TYPE IT HERE', 372, '30px "Share Tech Mono"', '#fffbea');
}

/** A television you type on. The input is real and sits, unseen, over the picture of what's in it. */
const roomWords = { label: 'Room code', title: 'ROOM CODE', wrong: 'CHECK YOUR INVITE', ready: 'PRESS JOIN' };
export function CodeScreen({ code, error, onChange, words = roomWords }) {
  const [ready, setReady] = useState(false); // The set comes first, then what's on it: never a screen hanging in the air.
  const canvas = useRef(null);
  const input = useRef(null);
  const state = useRef({});
  const redraw = useRef(() => {});
  useEffect(() => {
    state.current = { ...state.current, code, error, words };
    redraw.current();
  }, [code, error, words]);
  useEffect(() => {
    const draw = shade(canvas.current, screen);
    if (!draw) { input.current.classList.add('is-plain'); return; }
    const picture = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const ctx = picture.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const frame = (time) => { paint(ctx, state.current, still.matches ? 0 : time); draw(still.matches ? 0 : time, picture); };
    let request = 0;
    const loop = (ms) => { frame(ms / 1000); request = still.matches ? 0 : requestAnimationFrame(loop); };
    redraw.current = () => { if (!request) frame(0); };
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(request);
      request = entry.isIntersecting ? requestAnimationFrame(loop) : 0;
    });
    watcher.observe(canvas.current);
    Promise.all(['104px Pixelta', '40px "Share Tech Mono"'].map((font) => document.fonts.load(font))).then(() => redraw.current(), () => {});
    return () => { watcher.disconnect(); cancelAnimationFrame(request); redraw.current = () => {}; };
  }, []);
  const focus = (focused) => { state.current = { ...state.current, focused }; redraw.current(); };
  return <div className={ready ? 'tv is-ready' : 'tv'}>
    <img src="/assets/reference/room-tv.webp" alt="" fetchPriority="high" onLoad={() => setReady(true)} onError={() => setReady(true)} />
    <canvas ref={canvas} aria-hidden="true" />
    <input ref={input} type="text" aria-label={words.label} autoComplete="off" autoCapitalize="characters" spellCheck="false" maxLength={6} required value={code}
      onFocus={() => focus(true)} onBlur={() => focus(false)} onChange={(event) => onChange(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
  </div>;
}
