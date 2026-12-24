// Slide 2: a desk calendar in WebGL. Pages swing over the rings to the peak month, then a star hops to its place.
const FW = 872, FH = 660, K = FW / 1090;
const art = (name) => `/assets/deck/cal-${name}.webp`;
const two = (n) => String(n).padStart(2, '0');
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
// Ink, column rule, headline, star, month name.
export const inks = [['#20374e', '#536e84', '#f8eaff', '#fff084', '#20374e'], ['#502643', '#82536d', '#f8eaff', '#fff084', '#502643'], ['#2e4327', '#5b7150', '#fff2c2', '#fff1ab', '#2e4327'], ['#492c42', '#866851', '#fff2c2', '#fff1ab', '#492c42'],
  ['#3e3059', '#6e608d', '#f8eaff', '#fff084', '#3e3059'], ['#532c2a', '#8a5b4e', '#fff2c2', '#fff1ab', '#532c2a'], ['#243f43', '#45716f', '#f8eaff', '#fff084', '#243f43'], ['#472d2b', '#805a35', '#fff2c2', '#fff1ab', '#472d2b'],
  ['#4c2c32', '#7c4d4b', '#f8eaff', '#fff1ab', '#4c2c32'], ['#222713', '#545a2f', '#fff0a2', '#ffe581', '#ffe783'], ['#482e29', '#755341', '#fff2c2', '#fff1ab', '#482e29'], ['#362b46', '#665774', '#f8eaff', '#fff084', '#362b46']];

/** The pages to flip through, oldest first: a whole riffle for a month, a short one when a single day is waiting. */
const run = ({ month, year, peakDay }) => Array.from({ length: peakDay ? 4 : 8 }, (_, i, all = peakDay ? 3 : 7) => { const m = month - 1 - (all - i); return { m: (m + 24) % 12, y: year + Math.floor(m / 12) }; });
export const calendarFiles = (data) => ['binder', 'rings', 'back', ...run(data).map(({ m }) => `page-${two(m + 1)}`)].map(art);
export const calendarPaper = (month) => art(`paper-${two(month)}`);

/** When each page leaves and how long it takes: slow, then a riffle, then one last heavy page. */
export function flips(data) {
  const n = run(data).length - 1;
  let at = 260;
  return Array.from({ length: n }, (_, i) => {
    const flip = { at, for: i === n - 1 ? 980 : i === 0 ? 820 : 640 };
    at += i === n - 2 ? 330 : 240 - 95 * Math.sin(Math.PI * i / n);
    return flip;
  });
}
export const settled = (data) => { const last = flips(data).at(-1); return last.at + last.for * .62; };
export const hops = (data) => Array.from({ length: 5 }, (_, i) => settled(data) + 180 + i * 330);

function print(img, { m, y }) {
  const c = Object.assign(document.createElement('canvas'), { width: FW, height: FH }), ctx = c.getContext('2d'), [ink, rule, , , side] = inks[m];
  ctx.drawImage(img, 0, 0, FW, FH); ctx.scale(K, K);
  const say = (value, x, yy, font, color, align = 'center') => { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(value, x, yy); };
  const first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  weekdays.forEach((name, i) => {
    ctx.strokeStyle = rule; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(218 + i * COL, 89); ctx.lineTo(218 + i * COL, 194 + (Math.ceil((first + days) / 7) - 1) * 108); ctx.stroke();
    say(name, 218 + (i + .5) * COL, 112, "400 22px 'DM Sans'", ink);
  });
  for (let day = 1; day <= days; day++) { const [x, yy] = spot(y, m, day); say(two(day), x, yy, "700 57px 'DM Sans'", ink); }
  say(String(y), 1014, 762, '55px Pixelta', ink, 'right');
  ctx.save(); ctx.translate(68, 741); ctx.rotate(-Math.PI / 2); say(months[m], 0, 0, '108px Pixelta', side, 'left'); const wide = ctx.measureText(months[m]).width; ctx.restore();
  return { canvas: c, wide };
}
const COL = 817 / 7;
const spot = (y, m, day) => { const n = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7 + day - 1; return [218 + (n % 7 + .5) * COL, 190 + Math.floor(n / 7) * 108]; };

function starArt(color, ink, label) {
  const c = Object.assign(document.createElement('canvas'), { width: 192, height: 192 }), ctx = c.getContext('2d');
  ctx.translate(96, 96); ctx.beginPath();
  for (let k = 0; k < 16; k++) { const r = k % 2 ? 60 : 90; ctx.lineTo(Math.sin(k * Math.PI / 8) * r, -Math.cos(k * Math.PI / 8) * r); }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  if (label) { ctx.font = "700 86px 'DM Sans'"; ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, 4); }
  return c;
}

// The camera that took the calendar photo, worked out from the four corners of its front page.
const vertex = `#version 300 es
in vec2 at; uniform vec4 box; uniform float theta, bend, slip, lift, spin; uniform int kind; out vec2 uv; out float lie; out float reach;
const vec3 A = vec3(0.869768, -0.320094, 0.436384), B = vec3(0.161622, 0.901110, 0.338844), N = vec3(-0.501692, -0.224187, 0.835491), T = vec3(-0.524024, 0.058457, 3.693858);
void main() {
  uv = at; lie = 0.; reach = at.y;
  if (kind == 0) { gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0., 1.); return; }
  float x = at.x, s = at.y;
  if (kind == 2) { vec2 q = (at - .5) * 2. * box.z; q = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * q; x = box.x + q.x / 1090.; s = box.y + q.y / 825.; }
  float k = abs(bend) < .001 ? .001 : bend, a = theta + k * s;
  float y = (sin(a) - sin(theta)) / k, z = (cos(theta) - cos(a)) / k + lift;
  lie = kind == 2 ? 0. : a;
  vec3 p = T + A * x * ${(1090 / 825).toFixed(5)} + B * (y - slip * .05) - N * (z - slip * .16);
  gl_Position = vec4((1769. * p.x + 358. * p.z) / 358. - p.z, p.z - (1769. * p.y + 634. * p.z) / 634., (p.z - 3.7) / 2.6 * p.z, p.z);
}`;
const fragment = `#version 300 es
precision highp float; precision highp int; in vec2 uv; in float lie; in float reach; out vec4 color;
uniform sampler2D front, back; uniform int kind; uniform float cover, dark, fade;
void main() {
  if (kind == 0) { color = texture(front, uv); return; }
  if (kind == 2) { vec4 c = texture(front, uv); color = (dark > 0. ? vec4(0., 0., 0., c.a * dark) : c) * fade; return; }
  bool face = !gl_FrontFacing;
  vec3 c = face ? texture(front, uv).rgb : texture(back, vec2(1. - uv.x, uv.y)).rgb * vec3(.97, .95, .92);
  float light = dot(vec2(-sin(lie), cos(lie)) * (face ? 1. : -1.), vec2(-.48, .88));
  c *= clamp(.56 + .5 * light, .3, 1.2) + pow(max(0., light), 24.) * .05 * step(.02, abs(lie));
  float s = cover > 9. ? 0. : (1. - smoothstep(cos(cover) + .62 * sin(cover) - .3, cos(cover) + .62 * sin(cover) + .12, reach)) * .42 * (1. - smoothstep(1.4, 2.6, cover));
  c *= 1. - s;
  float edge = min(min(uv.x, 1. - uv.x) * 872., (1. - uv.y) * 660.);
  color = vec4(mix(c * .82 + .1, c, smoothstep(.4, 1.8, edge)), 1.);
}`;

const clamp = (t) => Math.max(0, Math.min(1, t));
const ease = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };

export function mountCalendar(canvas, data, images, animate) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  const list = run(data), last = list.at(-1), turns = flips(data), land = settled(data);
  const pages = list.map((page, i) => print(images[3 + i], page));
  if (!gl) throw new Error('No WebGL');
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s); }
  gl.bindAttribLocation(program, 0, 'at'); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u = Object.fromEntries(['box', 'theta', 'bend', 'slip', 'lift', 'spin', 'kind', 'front', 'back', 'cover', 'dark', 'fade'].map((name) => [name, gl.getUniformLocation(program, name)]));
  const ROWS = 26, strip = [];
  for (let i = 0; i <= ROWS; i++) strip.push(0, i / ROWS, 1, i / ROWS);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const texture = (img) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const [binder, rings, back] = images.slice(0, 3).map(texture), faces = pages.map((page) => texture(page.canvas));
  const [ink, , , gold] = inks[last.m], star = texture(starArt(gold)), marked = texture(starArt(gold, ink, data.peakDay && two(data.peakDay)));
  gl.uniform1i(u.front, 0); gl.uniform1i(u.back, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, back); gl.activeTexture(gl.TEXTURE0);
  gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0);

  const draw = (kind, front, values = {}) => {
    const all = { theta: 0, bend: 0, slip: 0, lift: 0, spin: 0, cover: 10, dark: 0, fade: 1, ...values };
    gl.uniform1i(u.kind, kind); gl.bindTexture(gl.TEXTURE_2D, front);
    if (all.box) gl.uniform4fv(u.box, all.box);
    for (const name of ['theta', 'bend', 'slip', 'lift', 'spin', 'cover', 'dark', 'fade']) gl.uniform1f(u[name], all[name]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, (ROWS + 1) * 2);
  };

  // Where the star touches down: across the days to the peak one, or along the last week and up beside the month's name.
  const days = new Date(Date.UTC(last.y, last.m + 1, 0)).getUTCDate(), day = data.peakDay;
  const stops = (day ? [0, .3, .55, .8, 1].map((f) => spot(last.y, last.m, Math.max(1, Math.round(1 + (day - 1) * f)))) : [...[0, 2, 4].map((n) => spot(last.y, last.m, days - n)).map(([x, y]) => [x, y + 62]), [150, 742], [74, 741 - pages.at(-1).wide - 62]])
    .map(([x, y]) => [x / 1090, y / 825]);
  const touch = hops(data);

  function paint(ms) {
    const still = !Number.isFinite(ms), now = still ? 0 : ms;
    const leaves = turns.map(({ at, for: long }, i) => {
      const p = still ? 1 : clamp((ms - at) / long), swing = Math.sin(Math.PI * p);
      return { i, p, theta: ease(p) * 5.1, bend: -1.55 * swing * (1 - p) ** .6 + 1.1 * swing * p ** 2, slip: ease((ease(p) * 5.1 - 2.3) / 1.7) };
    });
    const moving = leaves.filter(({ p }) => p > 0 && p < 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    for (const leaf of moving) if (leaf.theta > 3.75) draw(1, faces[leaf.i], leaf);
    gl.disable(gl.DEPTH_TEST);
    draw(0, binder);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    const waiting = leaves.findIndex(({ p }) => p <= 0), top = waiting < 0 ? faces.length - 1 : waiting, above = moving.at(-1);
    // The resting page keeps breathing a little.
    const calm = still ? 0 : clamp((now - land) / 1200) * (1 - Math.cos((now - land) / 1500)) * .5;
    draw(1, faces[top], { theta: .012 * calm, bend: .085 * calm, cover: above ? above.theta : 10 });
    for (const leaf of [...moving].reverse()) if (leaf.theta <= 3.75) { const next = leaves[leaf.i - 1]; gl.clear(gl.DEPTH_BUFFER_BIT); draw(1, faces[leaf.i], { ...leaf, cover: next && next.p < 1 ? next.theta - leaf.theta : 10 }); }
    gl.disable(gl.DEPTH_TEST);

    if (still || ms > touch[0] - 420) {
      const next = still ? touch.length : touch.findIndex((at) => ms < at), done = next < 0 || still;
      const i = done ? stops.length - 1 : next, from = i && !done ? stops[i - 1] : [stops[0][0] + .1, stops[0][1] - .3], span = i ? 330 : 420;
      const p = done ? 1 : clamp(1 - (touch[i] - ms) / span), e = p, up = Math.sin(Math.PI * p) * (i ? .3 : 0) + (i ? 0 : (1 - p) * 1.4);
      const x = done ? stops[i][0] : from[0] + (stops[i][0] - from[0]) * e, y = done ? stops[i][1] : from[1] + (stops[i][1] - from[1]) * e;
      const since = done ? now - touch.at(-1) : 1e4, pop = still ? 0 : Math.exp(-since / 170) * Math.sin(since / 48);
      const size = (day ? 54 : 46) * (1 + pop * .35 + (done && !still ? Math.sin(since / 620) * .035 : 0)) * (1 + up * .5);
      const spin = done ? (still ? 0 : (day ? Math.sin(since / 1100) * .12 : since / 2600)) : p * 1.4 + i;
      const page = { theta: .012 * calm, bend: .085 * calm };
      if (up > .01) draw(2, star, { ...page, box: [x + up * .06, y + up * .12, size * .9, 0], spin, dark: .34 * (1 - Math.min(.8, up)) });
      if (done && !still && since < 520) draw(2, star, { ...page, box: [x, y, size * (1 + since / 260), 0], spin, fade: .5 * (1 - since / 520) });
      draw(2, done && day ? marked : star, { ...page, box: [x, y, size, 0], spin: done && day ? spin * .4 : spin, lift: up });
    }
    draw(0, rings);
  }

  let frame = 0;
  paint(animate ? 0 : Infinity);
  if (animate) {
    let start;
    const step = (now) => { start ??= now; paint(now - start); frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
  }
  return () => { cancelAnimationFrame(frame); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
