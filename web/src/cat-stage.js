// Turns a flat cat cutout into a lit relief that can turn, and (optionally) puts it under a UFO's beam.
// The depth comes from the outline: the further from an edge, the fuller the body. `bumps` push out noses and paws.
const GRID = 110;
const CARD = 16 / 9;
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
in vec3 at; in vec3 normal; in vec2 map; uniform vec3 place; uniform vec2 squash; uniform float yaw, pitch, tall; out vec2 uv; out vec3 n;
void main() {
  mat3 y = mat3(cos(yaw), 0., -sin(yaw), 0., 1., 0., sin(yaw), 0., cos(yaw));
  mat3 x = mat3(1., 0., 0., 0., cos(pitch), sin(pitch), 0., -sin(pitch), cos(pitch));
  vec3 p = x * y * at * vec3(squash, squash.x) * place.z;
  float w = 1. - p.z * .55;
  uv = map; n = x * y * normal;
  vec2 s = place.xy + vec2(p.x, -p.y) / w;
  gl_Position = vec4(s.x * 2. - 1., 1. - s.y / tall * 2., -p.z, 1.);
}`;

const catFragment = `#version 300 es
precision highp float; in vec2 uv; in vec3 n; out vec4 color; uniform sampler2D art; uniform float glow, flat_; uniform vec3 beam;
void main() {
  vec4 a = texture(art, uv);
  if (a.a < .45) discard;
  vec3 c = a.rgb / a.a;
  float luma = dot(c, vec3(.3, .59, .11));
  vec3 m = normalize(normalize(n) + vec3(-dFdx(luma), dFdy(luma), 0.) * 2.2);
  if (!gl_FrontFacing) m = normalize(m * vec3(1., 1., .4));
  float key = max(0., dot(m, normalize(vec3(-.42, .5, .78))));
  float above = max(0., dot(m, normalize(vec3(.05, 1., .32))));
  float below = max(0., dot(m, normalize(vec3(0., -1., .25))));
  float rim = pow(1. - clamp(m.z, 0., 1.), 2.2);
  vec3 half_ = normalize(vec3(-.3, .55, 1.6));
  float shine = pow(max(0., dot(normalize(n), half_)), 420.) * smoothstep(.3, .1, luma);
  vec3 lit = c * (mix(.4, .5, flat_) + key * mix(.68, .74, flat_));
  lit += (c * .75 + .12) * beam * glow * (above * 1.05 + below * .55 + rim * .85);
  lit += mix(vec3(1.), beam, .2) * shine * .65 + vec3(.95, .97, 1.) * rim * .1 * flat_;
  color = vec4(lit, 1.);
}`;

const load = (src) => new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src; });

function relief(img, bumps) {
  const ratio = img.width / img.height;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GRID;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, GRID, GRID);
  const { data } = ctx.getImageData(0, 0, GRID, GRID);
  const solid = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID && data[(y * GRID + x) * 4 + 3] > 110;
  let far = new Float32Array(GRID * GRID).fill(0);
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) far[y * GRID + x] = solid(x, y) ? 1e3 : 0;
  // Two-pass distance to the outline, measured in real proportions.
  const step = [[-1, 0, ratio], [0, -1, 1], [-1, -1, Math.hypot(ratio, 1)], [1, -1, Math.hypot(ratio, 1)]];
  for (const flip of [1, -1]) for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const x = flip > 0 ? i : GRID - 1 - i, y = flip > 0 ? j : GRID - 1 - j, k = y * GRID + x;
    for (const [dx, dy, cost] of step) {
      const a = x + dx * flip, b = y + dy * flip;
      far[k] = Math.min(far[k], (a < 0 || b < 0 || a >= GRID || b >= GRID ? 0 : far[b * GRID + a]) + cost);
    }
  }
  const reach = GRID * .27;
  let high = far.map((d) => { const t = Math.min(1, d / reach); return Math.sqrt(1 - (1 - t) ** 2) * .235; });
  for (let pass = 0; pass < 7; pass++) high = high.map((v, k) => {
    if (!v) return 0;
    const x = k % GRID, y = k / GRID | 0;
    let sum = 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) sum += high[Math.max(0, Math.min(GRID - 1, y + dy)) * GRID + Math.max(0, Math.min(GRID - 1, x + dx))];
    return sum / 5;
  });
  for (const [u, v, r, amount] of bumps) for (let k = 0; k < high.length; k++) {
    const d = Math.hypot((k % GRID / GRID - u) * ratio, (k / GRID | 0) / GRID - v) / r;
    if (high[k]) high[k] += amount * Math.exp(-d * d * 1.8);
  }
  const at = [], normal = [], map = [], index = [];
  const z = (x, y) => high[Math.max(0, Math.min(GRID - 1, y)) * GRID + Math.max(0, Math.min(GRID - 1, x))];
  for (const side of [1, -1]) {
    const first = at.length / 3;
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      const nx = (z(x - 1, y) - z(x + 1, y)) * GRID / 2 / ratio, ny = (z(x, y + 1) - z(x, y - 1)) * GRID / 2;
      const l = Math.hypot(nx, ny, 1);
      at.push((x / (GRID - 1) - .5) * ratio, .5 - y / (GRID - 1), z(x, y) * (side > 0 ? 1 : -.7));
      normal.push(nx / l, ny / l, side / l);
      map.push(x / (GRID - 1), y / (GRID - 1));
    }
    for (let y = 0; y < GRID - 1; y++) for (let x = 0; x < GRID - 1; x++) {
      if (!(z(x, y) || z(x + 1, y) || z(x, y + 1) || z(x + 1, y + 1))) continue;
      const a = first + y * GRID + x, b = a + 1, c = a + GRID, d = c + 1;
      index.push(...(side > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
    }
  }
  return { at: new Float32Array(at), normal: new Float32Array(normal), map: new Float32Array(map), index: new Uint32Array(index) };
}

/**
 * stage: true draws the whole 9:16 UFO scene; false draws only the cat on a transparent square.
 * Resolves once the first frame is on the canvas. Rejects when WebGL 2 is missing, so callers can keep their flat image.
 */
export async function mountCat(canvas, { src, bumps = [], stage = false, animate = false, ufoSrc, onLand }) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL 2 is not available');
  const [img, ufoImg] = await Promise.all([load(src), stage ? load(ufoSrc) : null]);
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
  const mesh = relief(img, bumps);
  const cat = build(catVertex, catFragment);
  const catBuffers = buffers(cat.program, [['at', mesh.at, 3], ['normal', mesh.normal, 3], ['map', mesh.map, 2]], mesh.index);
  const catArt = texture(img);
  const corners = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
  const sky = stage && build(quadVertex, skyFragment), ship = stage && build(quadVertex, ufoFragment);
  const skyBuffers = stage && buffers(sky.program, [['at', corners, 2]]), shipBuffers = stage && buffers(ship.program, [['at', corners, 2]]);
  const shipArt = stage && texture(ufoImg);
  const tall = stage ? CARD : 1;
  const ground = +getComputedStyle(canvas).getPropertyValue('--foot') || 1.592, ceiling = .172 + (1.592 - ground) * .5; // A raised floor lowers the ship too, clear of the player's buttons.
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
    const down = animate ? span(t, 1.45, 3.05) : 1;
    const settled = animate ? span(t, 3, 4) : 0;
    const land = animate && t > 3.05 ? Math.sin((t - 3.05) * 15) * Math.exp((3.05 - t) * 5) * .1 : 0;
    const hover = settled * live;
    const ufo = [mix(1.35, .655, arrive) + hover * Math.sin(t * .8) * .018, mix(-.12, ceiling, arrive) + live * Math.sin(t * 1.7) * .008];
    const foot = [.665, ground, .3];
    let place = [.5, .5, .92], yaw = -.18 + live * (Math.sin(t * .9) * .34) + pointer.eased * .7, pitch = live * Math.sin(t * .7) * .05, squash = [1, 1];
    if (stage) {
      const size = .6;
      const ratio = img.width / img.height;
      const scale = Math.min(size, .56 / ratio * 1.04) * mix(.12, 1, down);
      const lift = hover * (.012 + .012 * Math.sin(t * 1.5));
      place = [mix(ufo[0], .7, down), mix(ufo[1] + .1, foot[1] + .012 - scale * .5, down) - lift, scale];
      yaw = mix(-7.6, -.2, down) + hover * Math.sin((t - 3) * .95) * .42;
      pitch = mix(.5, .02, down) + hover * Math.sin(t * .8) * .04;
      squash = [1 + land, 1 - land];
      place[1] += scale * .5 * land;

      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(sky.program);
      gl.bindVertexArray(skyBuffers);
      sky.set('box', .5, tall / 2, 1, tall); sky.set('turn', 0); sky.set('tall', tall);
      sky.set('time', animate ? t : 3); sky.set('on', on); sky.set('ufo', ...ufo); sky.set('beam', ...beam); sky.set('foot', ...foot);
      sky.set('shadow', span(down, .6, 1) * (.72 - lift * 8));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (!stage || !animate || t > 1.45) {
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(cat.program);
      gl.bindVertexArray(catBuffers);
      gl.bindTexture(gl.TEXTURE_2D, catArt);
      cat.set('place', ...place); cat.set('squash', ...squash); cat.set('yaw', yaw); cat.set('pitch', pitch); cat.set('tall', tall);
      cat.set('glow', stage ? on * (1 + (1 - down) * .9) : 0); cat.set('beam', ...beam); cat.set('flat_', stage ? 0 : 1);
      gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_INT, 0);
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

  let raf = 0, start = 0, landed = false;
  const tick = (now) => {
    start ||= now;
    const t = (now - start) / 1000;
    draw(t);
    if (!landed && t > 2.6) { landed = true; onLand?.(); }
    raf = requestAnimationFrame(tick);
  };
  if (animate) raf = requestAnimationFrame(tick);
  else draw(0);
  return () => {
    cancelAnimationFrame(raf);
    removeEventListener('pointermove', follow);
  };
}
