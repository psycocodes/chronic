// Draws a low-poly cat (made by tools/cats) and, for the slide, the UFO that brings it.
import { poseOf } from './lib/cat-moves.js';

const LANDED = 3.05, PARTS = 18;
const CARD = 16 / 9;
// How tall each one stands on the slide, as a share of its width. The ones with something beside them are a little smaller.
const SIZE = { 'binge-watcher': .52, '3-am-regular': .53, 'light-sleeper': .54, 'pacer': .56, 'group-chat-mvp': .54, 'main-character': .58, 'night-owl': .57 };
// Room to open its wings.
const SPOT = { 'night-owl': .62 };
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const span = (t, a, b) => smooth((t - a) / (b - a));

const quadVertex = `#version 300 es
in vec2 at; uniform vec4 box; uniform float turn; uniform float tall; out vec2 uv;
void main() { uv = at; vec2 p = (at - .5) * box.zw; p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p + box.xy; gl_Position = vec4(p.x * 2. - 1., 1. - p.y / tall * 2., 0., 1.); }`;

const skyFragment = `#version 300 es
precision highp float; in vec2 uv; out vec4 color; uniform float time, on, shadow, tall; uniform vec2 ufo; uniform vec3 beam; uniform vec3 foot;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 p = vec2(uv.x, uv.y * tall);
  vec2 cell = floor(p * 430.);
  float grain = hash(cell + floor(time * 9.) * 17.);
  float still = hash(cell + 7.);
  float haze = .05 + .2 * smoothstep(.0, 1., p.x) * smoothstep(1.5, .1, p.y) + .1 * smoothstep(.9, 1.7, p.y);
  vec3 c = vec3(.082, .07, .078) + step(1. - haze, still) * vec3(.3, .28, .3);
  float top = ufo.y + .052, t = (p.y - top) / (foot.y - top);
  float axis = mix(ufo.x, foot.x, clamp(t, 0., 1.));
  float d = abs(p.x - axis) / mix(.05, .235, clamp(t, 0., 1.));
  float ring = .5 + .5 * sin(t * 34. + time * 7.);
  float inside = smoothstep(1.12, .5, d) * step(0., t) * step(t, 1.) * on;
  float body = inside * mix(1.15, .62 + .16 * ring, smoothstep(0., .8, t));
  c = mix(c, beam * (.88 + .22 * (1. - d) * inside), step(grain, body));
  c += beam * smoothstep(1.7, .2, d) * step(0., t) * step(t, 1.03) * on * .14;
  vec2 g = (p - foot.xy) / vec2(foot.z, foot.z * .12);
  float pool = smoothstep(1.25, .62, length(g)) * on;
  c = mix(c, beam * 1.05, step(grain * .96, pool));
  float under = length((p - foot.xy) / vec2(foot.z * .66, foot.z * .085));
  c *= 1. - shadow * smoothstep(1., .25, under);
  color = vec4(c, 1.);
}`;

const ufoFragment = `#version 300 es
precision highp float; in vec2 uv; out vec4 color; uniform sampler2D art; uniform float time, on; uniform vec3 beam;
void main() {
  vec4 a = texture(art, uv);
  vec3 c = a.rgb * .92 + beam * smoothstep(.55, 1., uv.y) * .28 * on * a.a;
  float glow = 0.;
  for (int i = 0; i < 9; i++) {
    float f = (float(i) + .5) / 9.;
    vec2 at = vec2(mix(.1, .9, f), .705 + .055 * sin(f * 3.1416));
    float lit = .28 + .72 * step(.5, fract(float(i) / 3. - time * 1.3));
    float r = length((uv - at) * vec2(3.05, 1.));
    glow += lit * (smoothstep(.036, .024, r) * 1.5 + smoothstep(.16, .0, r) * .34);
  }
  c += mix(beam, vec3(1., .86, .7), .45) * glow * (a.a * .8 + .2) * on;
  color = vec4(c, max(a.a, min(1., glow * .35 * on)));
  color.rgb *= color.a;
}`;

const catVertex = `#version 300 es
in vec3 at; in vec4 look; in float part; uniform mat4 pose[${PARTS}]; uniform vec3 place; uniform vec2 squash; uniform float yaw, pitch, tall; out vec4 skin; out vec3 spot;
void main() {
  mat3 y = mat3(cos(yaw), 0., -sin(yaw), 0., 1., 0., sin(yaw), 0., cos(yaw));
  mat3 x = mat3(1., 0., 0., 0., cos(pitch), sin(pitch), 0., -sin(pitch), cos(pitch));
  vec3 p = (y * (pose[int(part)] * vec4(at, 1.)).xyz) * vec3(squash, squash.x);
  p = (x * (p - vec3(0., .45, 0.)) + vec3(0., .45, 0.)) * place.z;
  skin = look; spot = p;
  float w = 1. - p.z * .55;
  vec2 s = place.xy + vec2(p.x, -(p.y - .45 * place.z) / w - .45 * place.z);
  s.x = place.x + p.x / w;
  gl_Position = vec4(s.x * 2. - 1., 1. - s.y / tall * 2., -p.z * .5, 1.);
}`;

// look: a spot on the photo skin (w = 0), a plain colour (1) or one that glows (2). Each face gets one normal, so the facets show.
const catFragment = `#version 300 es
precision highp float; in vec4 skin; in vec3 spot; out vec4 color; uniform sampler2D art; uniform float glow, plain; uniform vec3 beam;
void main() {
  vec3 c = skin.w < .5 ? texture(art, skin.xy).rgb : skin.rgb;
  vec3 n = normalize(cross(dFdx(spot), dFdy(spot))); n *= sign(n.z + 1e-6);
  if (skin.w > 1.5) { color = vec4(c * (.9 + .1 * n.z), 1.); return; }
  float key = max(0., dot(n, normalize(vec3(-.42, .55, .72))));
  float above = max(0., dot(n, normalize(vec3(.05, 1., .32))));
  float below = max(0., dot(n, normalize(vec3(0., -1., .25))));
  float rim = pow(1. - clamp(n.z, 0., 1.), 2.2);
  // The photos were lit once already, so they get less of our light than the plain parts.
  float own = skin.w < .5 ? .36 : 1.;
  vec3 lit = c * mix(.9, mix(.44, .52, plain) + key * .6, own);
  lit += (c * .75 + .06) * beam * glow * .6 * (above * .95 + below * .5 + rim * .8);
  color = vec4(lit, 1.);
}`;

const load = (src) => new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src; });

/** Everything the cat is made of, in one list of triangles. */
function sew({ parts }) {
  const at = [], look = [], part = [], index = [];
  parts.forEach((p, i) => {
    const first = at.length / 3;
    for (const v of p.at) at.push(v);
    for (const v of p.look) look.push(v);
    for (let k = 0; k < p.at.length / 3; k++) part.push(i);
    for (const v of p.tri) index.push(first + v);
  });
  return { at: new Float32Array(at), look: new Float32Array(look), part: new Float32Array(part), index: new Uint16Array(index) };
}

// Column by column, the way WebGL wants them.
function bend(pivot, [rx = 0, ry = 0, rz = 0, x = 0, y = 0, z = 0, size = 1] = []) {
  const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  const m = [c * e + d * b * f, a * f, -d * e + c * b * f, -c * f + d * b * e, a * e, d * f + c * b * e, d * a, -b, c * a].map((v) => v * size);
  const [px, py, pz] = pivot;
  return [m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, px + x - m[0] * px - m[3] * py - m[6] * pz, py + y - m[1] * px - m[4] * py - m[7] * pz, pz + z - m[2] * px - m[5] * py - m[8] * pz, 1];
}
function times(a, b) {
  const out = [];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out.push(a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]);
  return out;
}

// The plain picture: where the feet are, how large, and how far we look down.
const PORTRAIT = [[.5, .84, .66], .06];
/** Where a point of the cat lands in that picture, as shares of it. */
export function seen([x, y, z], angle) {
  const [[left, foot, size], tilt] = PORTRAIT, c = Math.cos(angle), s = Math.sin(angle), p = Math.cos(tilt), q = Math.sin(tilt);
  const far = c * z - s * x, up = y - .45, w = 1 - (q * up + p * far) * size * .55;
  return [left + (c * x + s * z) * size / w, foot - ((p * up - q * far) / w + .45) * size];
}

/**
 * stage: true draws the whole 9:16 UFO scene; false draws only the cat on a transparent square, seen from `angle`.
 * `at` is the moment a still shows, or where in its moves a moving cat starts.
 * Resolves once the first frame is on the canvas. Rejects when WebGL 2 is missing, so callers can keep their flat image.
 */
export async function mountCat(canvas, { name, stage = false, animate = false, ufoSrc, angle = -.2, at = 0 }) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL 2 is not available');
  const [model, img, ufoImg] = await Promise.all([
    fetch(`/assets/room/cats/${name}.json`).then((r) => { if (!r.ok) throw new Error('No cat'); return r.json(); }),
    load(`/assets/room/cats/${name}.webp`), stage ? load(ufoSrc) : null]);
  const build = (vertex, fragment) => {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'Shader failed');
    const set = (name, ...v) => gl[`uniform${v.length}f`](gl.getUniformLocation(program, name), ...v);
    return { program, set };
  };
  const texture = (image) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const buffers = (program, attributes, index) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    for (const [name, data, size] of attributes) {
      const where = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(where);
      gl.vertexAttribPointer(where, size, gl.FLOAT, false, 0, 0);
    }
    if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); }
    return vao;
  };
  const mesh = sew(model), index = new Map(model.parts.map((part, i) => [part.name, i]));
  const cat = build(catVertex, catFragment);
  const catBuffers = buffers(cat.program, [['at', mesh.at, 3], ['look', mesh.look, 4], ['part', mesh.part, 1]], mesh.index);
  const reach = Math.max(...model.parts.filter((part) => !/^note/.test(part.name)).flatMap((part) => part.at.filter((_, i) => i % 3 === 0)));
  const poses = gl.getUniformLocation(cat.program, 'pose');
  const pose = (t) => {
    const moves = poseOf(name, t, !stage), body = bend([0, 0, 0], moves.all), all = [];
    // A parent always comes before its children.
    model.parts.forEach((part, i) => { all[i] = times(part.parent ? all[index.get(part.parent)] : body, bend(part.pivot, moves[part.name])); });
    return new Float32Array(all.flat());
  };
  const catArt = texture(img);
  const corners = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
  const sky = stage && build(quadVertex, skyFragment), ship = stage && build(quadVertex, ufoFragment);
  const skyBuffers = stage && buffers(sky.program, [['at', corners, 2]]), shipBuffers = stage && buffers(ship.program, [['at', corners, 2]]);
  const shipArt = stage && texture(ufoImg);
  const tall = stage ? CARD : 1;
  const beam = [.95, .13, .06];
  const pointer = { x: 0, eased: 0 };
  const follow = (event) => { const box = canvas.getBoundingClientRect(); pointer.x = Math.max(-1, Math.min(1, (event.clientX - box.left - box.width / 2) / innerWidth * 2.4)); };
  if (animate) addEventListener('pointermove', follow, { passive: true });

  function draw(t) {
    const width = Math.round(Math.min(1080, canvas.clientWidth * Math.min(2, devicePixelRatio)) || 400);
    if (canvas.width !== width) { canvas.width = width; canvas.height = Math.round(width * tall); }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const live = animate ? 1 : 0;
    pointer.eased = mix(pointer.eased, pointer.x, .06);
    // Arrive, switch the beam on, lower the cat, then hover.
    const arrive = animate ? 1 - (1 - clamp(t / 1.1)) ** 3 : 1;
    const flick = t < 1.15 ? 0 : t < 1.5 ? +(Math.sin(t * 71) > -.1) * .8 : 1;
    const on = animate ? flick * (.95 + .05 * Math.sin(t * 11) + .04 * Math.sin(t * 27)) : 1;
    const down = animate ? span(t, 1.45, LANDED) : 1;
    const settled = animate ? span(t, 3, 4) : 0;
    const land = animate && t > LANDED ? Math.sin((t - LANDED) * 15) * Math.exp((LANDED - t) * 5) * .1 : 0;
    const hover = settled * live;
    const ufo = [mix(1.35, .655, arrive) + hover * Math.sin(t * .8) * .018, mix(-.12, .172, arrive) + live * Math.sin(t * 1.7) * .008];
    const foot = [.665, 1.592, .3];
    let [place, pitch] = PORTRAIT, yaw = angle + pointer.eased * .7, squash = [1, 1];
    if (stage) {
      const scale = SIZE[name] ?? .6;
      yaw = mix(-6.6, -.2, down) + pointer.eased * .5 * settled;
      pitch = mix(.6, .1, down);
      const small = scale * mix(.12, 1, down);
      place = [mix(ufo[0], Math.min(SPOT[name] ?? .69, .985 - reach * scale), down), mix(ufo[1] + .1 + small * .5, foot[1] + .03, down), small];
      squash = [1 + land, 1 - land];

      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(sky.program);
      gl.bindVertexArray(skyBuffers);
      sky.set('box', .5, tall / 2, 1, tall); sky.set('turn', 0); sky.set('tall', tall);
      sky.set('time', animate ? t : 3); sky.set('on', on); sky.set('ufo', ...ufo); sky.set('beam', ...beam); sky.set('foot', ...foot);
      sky.set('shadow', span(down, .6, 1) * .72);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (!stage || !animate || t > 1.45) {
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(cat.program);
      gl.bindVertexArray(catBuffers);
      gl.bindTexture(gl.TEXTURE_2D, catArt);
      cat.set('place', ...place); cat.set('squash', ...squash); cat.set('yaw', yaw); cat.set('pitch', pitch); cat.set('tall', tall);
      cat.set('glow', stage ? on * (1 + (1 - down) * .9) : 0); cat.set('beam', ...beam); cat.set('plain', stage ? 0 : 1);
      gl.uniformMatrix4fv(poses, false, pose(animate ? t - (stage ? LANDED : 0) + at : at));
      gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0);
    }
    if (stage) {
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(ship.program);
      gl.bindVertexArray(shipBuffers);
      gl.bindTexture(gl.TEXTURE_2D, shipArt);
      const w = .52;
      ship.set('box', ufo[0], ufo[1], w, w * ufoImg.height / ufoImg.width); ship.set('tall', tall);
      ship.set('turn', (1 - arrive) * -.5 + live * Math.sin(t * 1.1) * .045 * arrive);
      ship.set('time', animate ? t : 0); ship.set('on', animate ? Math.max(.35, on) : 1); ship.set('beam', ...beam);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  let raf = 0, start = 0;
  const tick = (now) => {
    start ||= now;
    const t = (now - start) / 1000;
    draw(t);
    raf = requestAnimationFrame(tick);
  };
  if (animate) raf = requestAnimationFrame(tick);
  else draw(0);
  return () => {
    cancelAnimationFrame(raf);
    removeEventListener('pointermove', follow);
  };
}
