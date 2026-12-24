// A small path tracer for thin paper, foil and satin: one soft window, a pale room, and the board behind that only catches the shadow.
//   trace scene.bin out.rgba width height samples      (build.py writes the scene and reads the picture)
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <vector>
#include <atomic>
using namespace std;
typedef float F;
struct V { F x, y, z; };
static V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static V operator*(V a, F s) { return {a.x * s, a.y * s, a.z * s}; }
static V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static F dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static V unit(V a) { return a * (1 / sqrtf(max(dot(a, a), 1e-20f))); }
struct Mat { V color; F gloss, power, metal, thin; };  // gloss: how much the coat mirrors head on; power: how sharply; metal: share that mirrors in its own colour; thin: share of light that comes through
struct Tri { V p[3], n[3]; int32_t mat; };
struct Box { V lo, hi; int left, from, count; };
static vector<Tri> tris; static vector<Mat> mats; static vector<Box> nodes; static F boardZ;
struct Rng { uint64_t s; F operator()() { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return (s >> 40) * (1.f / (1 << 24)); } };

static int build(int from, int count) {
  int id = nodes.size(); nodes.push_back({}); V lo{1e9, 1e9, 1e9}, hi{-1e9, -1e9, -1e9};
  for (int i = from; i < from + count; i++) for (V p : tris[i].p) { lo = {min(lo.x, p.x), min(lo.y, p.y), min(lo.z, p.z)}; hi = {max(hi.x, p.x), max(hi.y, p.y), max(hi.z, p.z)}; }
  nodes[id] = {lo, hi, -1, from, count}; if (count <= 4) return id;
  V d = hi - lo; int axis = d.x > d.y && d.x > d.z ? 0 : d.y > d.z ? 1 : 2, half = count / 2;
  auto mid = [axis](const Tri &t) { V c = t.p[0] + t.p[1] + t.p[2]; return axis == 0 ? c.x : axis == 1 ? c.y : c.z; };
  nth_element(tris.begin() + from, tris.begin() + from + half, tris.begin() + from + count, [&](const Tri &a, const Tri &b) { return mid(a) < mid(b); });
  build(from, half); int right = build(from + half, count - half); nodes[id].left = right; nodes[id].count = 0; return id;  // the first child always comes next
}
struct Hit { F t; int tri; F u, v; };
static bool hit(V o, V d, F most, Hit &h, bool any) {
  V inv{1 / d.x, 1 / d.y, 1 / d.z}; int stack[64], top = 0; stack[top++] = 0; h.t = most; h.tri = -1;
  while (top) {
    int id = stack[--top]; const Box &b = nodes[id];
    F x0 = (b.lo.x - o.x) * inv.x, x1 = (b.hi.x - o.x) * inv.x, y0 = (b.lo.y - o.y) * inv.y, y1 = (b.hi.y - o.y) * inv.y, z0 = (b.lo.z - o.z) * inv.z, z1 = (b.hi.z - o.z) * inv.z;
    F in = max(max(min(x0, x1), min(y0, y1)), max(min(z0, z1), 0.f)), out = min(min(max(x0, x1), max(y0, y1)), min(max(z0, z1), h.t));
    if (in > out) continue;
    if (!b.count) { stack[top++] = b.left; stack[top++] = id + 1; continue; }
    for (int i = b.from; i < b.from + b.count; i++) {
      const Tri &t = tris[i]; V e1 = t.p[1] - t.p[0], e2 = t.p[2] - t.p[0], p = cross(d, e2); F det = dot(e1, p); if (fabsf(det) < 1e-12f) continue;
      V s = o - t.p[0]; F u = dot(s, p) / det; if (u < 0 || u > 1) continue; V q = cross(s, e1); F v = dot(d, q) / det; if (v < 0 || u + v > 1) continue;
      F far = dot(e2, q) / det; if (far > 1e-4f && far < h.t) { h = {far, i, u, v}; if (any) return true; }
    }
  }
  return h.tri >= 0;
}
static const V lampAt{-9, 13, 15}, lampU = V{5.5f, 1.2f, 2.5f}, lampV = V{0, 4.6f, -4.2f}, lampLight{7.4f, 7.1f, 6.6f};
static V sky(V d) { F up = .5f + .5f * d.y, front = .5f + .5f * d.z; F a = (.18f + .5f * up) * (.35f + .65f * front); return V{a * 1.0f, a * 1.02f, a * 1.06f}; }
static void axes(V n, V &a, V &b) { a = unit(fabsf(n.x) > .6f ? cross(n, {0, 1, 0}) : cross(n, {1, 0, 0})); b = cross(n, a); }
static V lobe(V n, F power, Rng &r) { V a, b; axes(n, a, b); F c = powf(r(), 1 / (power + 1)), s = sqrtf(max(0.f, 1 - c * c)), t = 6.2831853f * r(); return a * (s * cosf(t)) + b * (s * sinf(t)) + n * c; }
/** Light from the window on a point, for a matt surface. */
static F window(V p, V n, Rng &r, bool &open) {
  V q = lampAt + lampU * (2 * r() - 1) + lampV * (2 * r() - 1), d = q - p; F far = sqrtf(dot(d, d)); d = d * (1 / far); V ln = cross(lampU, lampV); F size = sqrtf(dot(ln, ln)); F c = dot(n, d); open = false;
  if (c <= 0) return 0; Hit h; open = !hit(p + n * 2e-3f, d, far, h, true); return c * fabsf(dot(ln, d)) / size * (4 * size) / (far * far) / 3.14159265f;
}
static bool meets(V o, V d, F most) { V n = cross(lampU, lampV); F t = dot(lampAt - o, n) / dot(d, n); if (t <= 0 || t > most) return false; V p = o + d * t - lampAt; return fabsf(dot(p, lampU)) < dot(lampU, lampU) && fabsf(dot(p, lampV)) < dot(lampV, lampV); }
static V light(V o, V d, Rng &r) {
  V sum{0, 0, 0}, through{1, 1, 1}; bool mirror = true;
  for (int depth = 0; depth < 7; depth++) {
    Hit h; bool any = hit(o, d, 1e9f, h, false); F board = d.z < 0 ? (boardZ - o.z) / d.z : 1e9f;
    if (mirror && meets(o, d, min(any ? h.t : 1e9f, board))) return sum + through * lampLight;
    if (!any && board > 1e8f) return sum + through * sky(d);
    V p, n; Mat m;
    if (any && h.t < board) {
      const Tri &t = tris[h.tri]; p = o + d * h.t; V g = cross(t.p[1] - t.p[0], t.p[2] - t.p[0]); n = unit(t.n[0] * (1 - h.u - h.v) + t.n[1] * h.u + t.n[2] * h.v); if (dot(g, n) < 0) g = g * -1;
      if (dot(g, d) > 0) n = n * -1; if (dot(n, d) > -.02f) n = unit(n - d * (dot(n, d) + .02f)); m = mats[t.mat];
    } else { p = o + d * board; n = {0, 0, 1}; m = {{.42f, .27f, .15f}, 0, 1, 0, 0}; }
    F c = -dot(n, d), fresnel = m.gloss + (1 - m.gloss) * powf(1 - c, 5) * (m.gloss > 0 ? .6f : 0); F pick = r();
    if (pick < fresnel || pick < fresnel + m.metal) {
      if (pick >= fresnel) through = through * m.color;
      V half = lobe(n, m.power, r); d = unit(d - half * (2 * dot(d, half))); if (dot(d, n) <= 0) return sum; mirror = true;
    } else {
      through = through * m.color; if (r() < m.thin) n = n * -1;
      bool open; F w = window(p, n, r, open); if (open) sum = sum + through * lampLight * w; d = lobe(n, 1, r); mirror = false;
    }
    o = p + n * 2e-3f; F keep = max(through.x, max(through.y, through.z)); if (depth > 2) { if (r() > keep) return sum; through = through * (1 / keep); }
  }
  return sum;
}
int main(int, char **a) {
  FILE *f = fopen(a[1], "rb"); int32_t n[2]; F view[4]; if (!f || fread(n, 4, 2, f) != 2 || fread(view, 4, 4, f) != 4) return 1; // view: left, top, width of the picture, where the board is
  mats.resize(n[0]); tris.resize(n[1]); if (fread(mats.data(), sizeof(Mat), n[0], f) != (size_t)n[0] || fread(tris.data(), sizeof(Tri), n[1], f) != (size_t)n[1]) return 1; fclose(f);
  int w = atoi(a[3]), h = atoi(a[4]), many = atoi(a[5]); boardZ = view[3]; build(0, tris.size()); vector<F> out(w * h * 4); atomic<int> next{0}; vector<thread> all; F step = view[2] / w;
  for (unsigned k = 0; k < thread::hardware_concurrency(); k++) all.emplace_back([&] { for (int y; (y = next++) < h;) for (int x = 0; x < w; x++) {
    Rng r{(uint64_t)(y * w + x + 1) * 0x9E3779B97F4A7C15ull}; for (int i = 0; i < 8; i++) r(); V sum{0, 0, 0}; F solid = 0, lit = 0, full = 0;
    for (int s = 0; s < many; s++) {
      V o{view[0] + (x + r()) * step, view[1] - (y + r()) * step, 30}, d{0, 0, -1}; Hit t;
      if (hit(o, d, 1e9f, t, false)) { V c = light(o, d, r); F top = max(c.x, max(c.y, c.z)); if (top > 6) c = c * (6 / top); sum = sum + c; solid++; continue; }
      V p{o.x, o.y, boardZ}, up{0, 0, 1}; bool open; F got = window(p, up, r, open) * lampLight.y; V e = lobe(up, 1, r); F from = sky(e).y; full += got + from; lit += (open ? got : 0) + (hit(p, e, 1e9f, t, true) ? 0 : from);
    }
    F c = solid / many, shade = full > 0 ? (1 - lit / full) * (1 - c) : 0, alpha = c + max(0.f, shade); F *q = &out[(y * w + x) * 4]; F k2 = alpha > 0 ? 1 / (many * alpha) : 0; q[0] = sum.x * k2; q[1] = sum.y * k2; q[2] = sum.z * k2; q[3] = alpha;
  } });
  for (auto &t : all) t.join(); f = fopen(a[2], "wb"); fwrite(out.data(), 4, out.size(), f); fclose(f); return 0;
}
