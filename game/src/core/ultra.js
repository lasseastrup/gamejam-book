// Ultra: the picture as a good camera would take it of a real book. What it does differently from the other tiers:
//   light    is gathered over many pictures. Every picture asks for light in other places, and what was found so far moves along with the
//            paper it lies on (each point knows where it was one picture ago). So shadows go smooth and nothing has grain or teeth any more
//   colour   comes back from everything the sun falls on, also from what stands outside the picture or shows it only its back
//   shadows  are drawn a second time, close up: only what is in the picture, and that much finer
//   the lens has a hundred times the samples, and what moves fast draws a little, as in every film
// The picture may be drawn smaller than it is shown (scale): the many pictures together still have all the points of the large one.
import * as THREE from 'three';
import { U } from './material.js';
import { COMMON, FULL_VERT, SKYLIGHT } from './glsl.js';

const HALF = THREE.HalfFloatType, BYTE = THREE.UnsignedByteType;
export const LATE = 3;                                    // the layer of what floats in the air. It is drawn when the pictures have been laid together, so that no speck of dust leaves a trail
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

const HEAD = /* glsl */`
layout(location = 0) out highp vec4 o0; layout(location = 1) out highp vec4 o1;
`;
// Light between papers. Once from what the picture shows (it knows what is in the way), and once from what the sun (or the lamp) falls on:
// that also knows what is outside the picture or turns its back to it
const GI = /* glsl */`
${COMMON}
${SKYLIGHT}
uniform highp sampler2D uPre, uVel, uLast, uFluxA, uFluxB, uFluxC; uniform vec4 uProj, uFlux, uFluxAt; uniform vec2 uSize; uniform mat4 uInvView, uSeen, uFluxVP; uniform vec3 uFluxCol; uniform float uRadius, uBleed, uFrame;
varying vec2 vUv;
vec3 posAt(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0) * uProj.xy * z, -z); }
float arc(float h, float g, float cg, float sg) { return 0.25 * (-cos(2.0 * h - g) + cg + 2.0 * h * sg); }
vec3 colourAt(vec2 uv) { vec2 q = uv - textureLod(uVel, uv, 0.0).xy; return any(greaterThan(abs(q - 0.5), vec2(0.5))) ? vec3(0.0) : min(textureLod(uLast, q, 0.0).rgb, vec3(6.0)); }
void main() {
  vec4 g = textureLod(uPre, vUv, 0.0);
  if (g.w > 30.0 || g.w <= 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float z = g.w; vec3 N = normalize(g.xyz), P = posAt(vUv, z), V = normalize(-P);
  float pix = min(uRadius / (z * uProj.y * 2.0), 0.34) * uSize.y;
  vec2 fc = turned(gl_FragCoord.xy, uFrame); float rnd = ign(fc), rnd2 = ign(fc.yx + 31.7);
  float open = 0.0; vec3 bounce = vec3(0.0), bent = vec3(0.0);
  for (int d = 0; d < DIRS; d++) {
    float a = (float(d) + rnd) * PI / float(DIRS);
    vec2 om = vec2(cos(a), sin(a));
    vec3 sd = vec3(om, 0.0), T = sd - V * dot(sd, V), ax = normalize(cross(T, V));
    vec3 pn = N - ax * dot(N, ax); float pl = length(pn);
    float cg = clamp(dot(pn, V) / max(pl, 1e-4), -1.0, 1.0), gm = sign(dot(T, pn)) * acos(cg), sg = sin(gm);
    float h0 = max(gm - PI * 0.5, -PI * 0.5 + min(gm, 0.0)), h1 = min(gm + PI * 0.5, PI * 0.5 + max(gm, 0.0));
    for (int s = 0; s < 2; s++) {
      float sn = s == 0 ? -1.0 : 1.0, hh = s == 0 ? h0 : h1;
      for (int k = 0; k < STEPS; k++) {
        float t = (float(k) + 0.15 + 0.85 * rnd2) / float(STEPS); t *= t;
        vec2 uv = vUv + om * sn * max(t * pix, 1.0 + float(k)) / uSize;
        if (any(greaterThan(abs(uv - 0.5), vec2(0.5)))) continue;
        vec4 q = textureLod(uPre, uv, 0.0); if (q.w <= 0.0) continue;
        vec3 S = posAt(uv, q.w), D = S - P; float l = length(D);
        float fall = clamp(1.6 - 1.6 * l / uRadius, 0.0, 1.0); if (fall <= 0.0) continue;
        float ha = sn * acos(clamp(dot(D / l, V), -1.0, 1.0)); ha = mix(hh, ha, fall);
        if (s == 0 ? ha > hh : ha < hh) {
          float w = max(abs(arc(hh, gm, cg, sg) - arc(ha, gm, cg, sg)), 0.0) * pl;
          bounce += colourAt(uv) * w * (dot(q.xyz, -D) > 0.0 ? 1.0 : 0.22) * step(0.012, l);
          hh = ha;
        }
      }
      if (s == 0) h0 = hh; else h1 = hh;
    }
    float o = pl * (arc(h0, gm, cg, sg) + arc(h1, gm, cg, sg)), b = 0.5 * (h0 + h1);
    open += o; bent += (V * cos(b) + normalize(T) * sin(b)) * o;
  }
  open = clamp(open / float(DIRS), 0.0, 1.0); bounce *= uBleed / float(DIRS);
  // where most of the open sky is seen from here: next to something tall the light only comes from the other side
  mat3 W = mat3(uInvView); vec3 Nw = W * N;
  if (dot(bent, bent) > 1e-6) bounce += (skyLight(W * normalize(bent + N * 0.05)) - skyLight(Nw)) * open * 0.9;
  if (uFlux.z > 0.5) {
    vec3 Pw = (uInvView * vec4(P, 1.0)).xyz; vec4 s = uFluxVP * vec4(Pw, 1.0); vec2 c = s.xy / s.w * 0.5 + 0.5; float R = uFlux.x / s.w; vec3 e = vec3(0.0);
    for (int i = 0; i < FLUX; i++) {
      float q = (float(i) + rnd2) / float(FLUX), t = float(i) * 2.39996323 + rnd * 6.2831853; vec2 o = c + vec2(cos(t), sin(t)) * q * R;
      vec4 b = textureLod(uFluxB, o, 0.0); if (b.w < 0.5) continue;
      vec3 d = b.xyz - Pw; float r2 = dot(d, d), l = sqrt(r2 + 1e-7); d /= l; float cr = dot(Nw, d); if (cr <= 0.0) continue;
      vec3 Nx = normalize(textureLod(uFluxC, o, 0.0).xyz * 2.0 - 1.0); vec4 a = textureLod(uFluxA, o, 0.0); a.rgb *= a.rgb;
      float cx = dot(Nx, -d), k = 1.0; vec3 m = uFluxAt.xyz - b.xyz; vec3 E = uFluxAt.w > 0.5 ? uFluxCol / (dot(m, m) + 0.05) : uFluxCol;
      vec4 v = uSeen * vec4(b.xyz, 1.0); vec2 u = v.xy / v.w * 0.5 + 0.5;       // what the picture shows of it has had its say above
      if (v.w > 0.02 && all(lessThan(abs(u - 0.5), vec2(0.5)))) { vec4 p = textureLod(uPre, u, 0.0); if (p.w > 0.0 && abs(p.w - v.w) < 0.02 * v.w + 0.005 && dot(W * p.xyz, Nx) * cx > 0.0) k = 1.0 - clamp(1.6 - 1.6 * l / uRadius, 0.0, 1.0); }
      e += E * (cx > 0.0 ? a.rgb * cx : pow(a.rgb, vec3(1.5)) * a.a * -cx) * cr * k * q / (r2 + 0.003);
    }
    bounce += e * 2.0 * uFlux.y * uFlux.y / float(FLUX) * uBleed;
  }
  gl_FragColor = vec4(bounce, open);
}`;

// What was gathered so far, taken along to where the paper is now, and this picture's share added to it
const KEEP = /* glsl */`
${HEAD}
uniform highp sampler2D uTex, uOld, uOldN, uPre, uVel; uniform vec2 uPx; uniform float uFresh, uCap; varying vec2 vUv;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(uPre, 0) - 1; vec4 g = texelFetch(uPre, p, 0), v = texelFetch(uVel, p, 0), c = texelFetch(uTex, p, 0);
  if (g.w <= 0.0) { o0 = vec4(0.0, 0.0, 0.0, 1.0); o1 = vec4(0.0); return; }
  vec4 m1 = vec4(0.0), m2 = vec4(0.0); float mw = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 q = clamp(p + ivec2(i, j) * 2, ivec2(0), top); vec4 s = texelFetch(uTex, q, 0); float w = abs(texelFetch(uPre, q, 0).w - g.w) < 0.05 * g.w ? 1.0 : 0.0; m1 += s * w; m2 += s * s * w; mw += w; }
  m1 /= mw; vec4 sd = sqrt(max(m2 / mw - m1 * m1, vec4(0.0)));
  vec2 h = vUv - v.xy; float n = 0.0; vec4 old = c;
  if (uFresh < 0.5 && all(lessThan(abs(h - 0.5), vec2(0.5)))) {
    vec2 q = h / uPx - 0.5; ivec2 b = ivec2(floor(q)); vec2 f = q - vec2(b); vec4 s = vec4(0.0); float ws = 0.0;
    for (int i = 0; i < 4; i++) { ivec2 o = ivec2(i & 1, i >> 1), k = clamp(b + o, ivec2(0), top); vec2 N = texelFetch(uOldN, k, 0).xy; float w = (o.x == 0 ? 1.0 - f.x : f.x) * (o.y == 0 ? 1.0 - f.y : f.y); w *= N.y > 0.0 && abs(N.y - v.w) < 0.04 * v.w ? 1.0 : 0.0; s += texelFetch(uOld, k, 0) * w; n += N.x * w; ws += w; }
    if (ws > 0.03) { old = s / ws; n /= ws; } else n = 0.0;
  }
  vec4 e = sd * 1.8 + 0.035 * abs(m1) + 0.006, r = clamp(old, m1 - e, m1 + e); float off = dot(abs(r - old), vec4(1.0)) / (dot(e, vec4(1.0)) + 1e-4);       // light that has gone away doesn't stay behind
  n = min(n, mix(uCap, 5.0, clamp(off * 1.5, 0.0, 1.0))); if (v.z > 0.5) n = min(n, 5.0);
  o0 = mix(r, c, 1.0 / (n + 1.0)); o1 = vec4(n + 1.0, g.w, 0.0, 1.0);
}`;

// how far out of focus something is, in half-size points; near is negative. A real lens would blur a little everywhere but in one spot:
// this one is kind to whatever stands almost in focus and only then lets go
const COC = /* glsl */`float coc(float z) { z = z <= 0.0 ? 40.0 : z; float c = (z - uLens.x) / z * uLens.y; c = c < 0.0 ? c * uLens.w : c; c *= abs(c) / (abs(c) + uKind); return clamp(c, -uLens.z, uLens.z); }`;
// how fast things go and how far out of focus they are at most, square by square
const TILE = /* glsl */`
uniform highp sampler2D uPre, uVel; uniform vec4 uLens; uniform float uKind; varying vec2 vUv;
${COC}
void main() {
  ivec2 size = textureSize(uPre, 0), a = ivec2(gl_FragCoord.xy) * SQ; vec2 v = vec2(0.0); float vm = 0.0, c = 0.0;
  for (int j = 0; j < SQ; j += 2) for (int i = 0; i < SQ; i += 2) { ivec2 p = min(a + ivec2(i, j), size - 1); vec2 q = texelFetch(uVel, p, 0).xy, qp = q * vec2(size); float l = dot(qp, qp); if (l > vm) { vm = l; v = q; } c = max(c, abs(coc(texelFetch(uPre, p, 0).w))); }
  gl_FragColor = vec4(v, c, 1.0);
}`;

// and the same for a square with its neighbours: two squares around for what moves, and for the lens as far as its blur reaches from there
const NEAR = /* glsl */`
uniform highp sampler2D uTile; varying vec2 vUv;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), size = textureSize(uTile, 0); vec2 v = vec2(0.0); float vm = 0.0, c = 0.0;
  for (int j = -4; j <= 4; j++) for (int i = -4; i <= 4; i++) {
    vec3 q = texelFetch(uTile, clamp(p + ivec2(i, j), ivec2(0), size - 1), 0).xyz; int d = max(abs(i), abs(j)); if (q.z + 1.0 > float((d - 1) * SQ)) c = max(c, q.z);
    if (d < 3) { vec2 qp = q.xy * vec2(size); float l = dot(qp, qp); if (l > vm) { vm = l; v = q.xy; } }
  }
  gl_FragColor = vec4(v, c, 1.0);
}`;

// The lens: things blur into discs by how far they are from the focus. The samples are only spread as wide as something around here is blurred
const DOF = /* glsl */`
${COMMON}
uniform highp sampler2D uTex, uPre, uTile; uniform vec2 uPx; uniform vec4 uLens; uniform float uFrame, uKind; varying vec2 vUv;
${COC}
void main() {
  float R = texelFetch(uTile, min(ivec2(gl_FragCoord.xy) / SQ, textureSize(uTile, 0) - 1), 0).z;
  vec3 sum = textureLod(uTex, vUv, 0.0).rgb; if (R < 0.35) { gl_FragColor = vec4(sum, 0.0); return; }
  float c0 = coc(textureLod(uPre, vUv, 0.0).w), ws = 1.0, near = 0.0; vec2 fc = turned(gl_FragCoord.xy, uFrame); float rot = ign(fc) * 6.2831853, xi = ign(fc.yx + 13.7); R = max(R, 1.0);
  ws += luma(sum) * 0.25; sum *= ws;
  for (int i = 0; i < TAPS; i++) {
    float r = sqrt((float(i) + xi) / float(TAPS)) * R, t = float(i) * 2.39996323 + rot; vec2 uv = vUv + vec2(cos(t), sin(t)) * r * uPx;
    float c = coc(textureLod(uPre, uv, 0.0).w), a = abs(c); if (c > c0) a = min(a, abs(c0) * 1.5);
    float w = smoothstep(r - 1.0, r + 1.0, a); vec3 s = textureLod(uTex, uv, 0.0).rgb; w *= 1.0 + luma(s) * 0.25; sum += s * w; ws += w;
    if (c < -0.35) near += smoothstep(r - 1.0, r + 1.0, -c) * smoothstep(0.35, 1.5, -c);
  }
  gl_FragColor = vec4(sum / ws, max(smoothstep(0.35, 1.5, abs(c0)), clamp(near * 2.4 / float(TAPS), 0.0, 1.0) * smoothstep(0.35, 1.5, R)));
}`;

// sharp and soft together, and the light in the air: all of it still as grainy as one picture is
const LENS = /* glsl */`
${COMMON}
uniform highp sampler2D uTex, uDof, uAir; uniform float uAirK, uSoft; varying vec2 vUv;
void main() { vec4 d = texture(uDof, vUv); vec3 c = mix(dec(texture(uTex, vUv).rgb), d.rgb, clamp(d.a + uSoft, 0.0, 1.0)); if (uAirK > 0.0) c += texture(uAir, vUv).rgb * uAirK; gl_FragColor = vec4(enc(c), 1.0); }`;

// All the pictures so far laid together. Each was drawn a hair aside from the last, so together they have more points than any of them
const LAY = /* glsl */`
uniform highp sampler2D uCur, uPre, uVel, uOld, uOldN; uniform vec4 uIn, uOut, uProj; uniform vec2 uJit; uniform float uFresh, uCap; uniform mat4 uInvView, uVP0; varying vec2 vUv;
vec3 ycc(vec3 c) { return vec3(dot(c, vec3(0.25, 0.5, 0.25)), dot(c, vec3(0.5, 0.0, -0.5)), dot(c, vec3(-0.25, 0.5, -0.25))); }
vec3 rgb(vec3 c) { float t = c.x - c.z; return vec3(t + c.y, c.x + c.z, t - c.y); }
vec3 cubic(vec2 uv) {                                     // fetches from the old picture without making it softer every time
  vec2 p = uv * uOut.xy, c = floor(p - 0.5) + 0.5, f = p - c, w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w12 = w1 + w2;
  vec2 a = (c - 1.0) * uOut.zw, b = (c + w2 / w12) * uOut.zw, d = (c + 2.0) * uOut.zw;
  vec4 s = vec4(textureLod(uOld, vec2(b.x, a.y), 0.0).rgb, 1.0) * (w12.x * w0.y) + vec4(textureLod(uOld, vec2(a.x, b.y), 0.0).rgb, 1.0) * (w0.x * w12.y) + vec4(textureLod(uOld, b, 0.0).rgb, 1.0) * (w12.x * w12.y) + vec4(textureLod(uOld, vec2(d.x, b.y), 0.0).rgb, 1.0) * (w3.x * w12.y) + vec4(textureLod(uOld, vec2(b.x, d.y), 0.0).rgb, 1.0) * (w12.x * w3.y);
  return max(s.rgb / s.a, vec3(0.0));
}
void main() {
  ivec2 hs = textureSize(uPre, 0), hp = ivec2(vUv * vec2(hs)), b = hp; float zb = 1e9;      // an edge goes with whatever is nearest
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 q = clamp(hp + ivec2(i, j), ivec2(0), hs - 1); float z = texelFetch(uPre, q, 0).w; if (z > 0.0 && z < zb) { zb = z; b = q; } }
  vec4 v; bool far = zb > 1e8;                                                                       // nothing there but the wall of the room, that far away
  if (far) { vec4 c = uVP0 * (uInvView * vec4(vec3((vUv * 2.0 - 1.0) * uProj.xy, -1.0) * 13.5, 1.0)); v = vec4(vUv - (c.xy / c.w * 0.5 + 0.5), 0.0, 13.5); } else v = texelFetch(uVel, b, 0);
  vec2 pin = vUv * uIn.xy; ivec2 c0 = ivec2(pin), top = ivec2(uIn.xy) - 1; float q = uOut.x / uIn.x, wa = 0.0; vec3 m1 = vec3(0.0), m2 = vec3(0.0), acc = vec3(0.0), lo = vec3(9.0), hi = vec3(-9.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    ivec2 k = clamp(c0 + ivec2(i, j), ivec2(0), top); vec3 s = ycc(texelFetch(uCur, k, 0).rgb); vec2 d = (vec2(k) + 0.5 - uJit - pin) * q; float w = exp(-2.1 * dot(d, d));
    acc += s * w; wa += w; m1 += s; m2 += s * s; lo = min(lo, s); hi = max(hi, s);
  }
  m1 /= 9.0; vec3 sd = sqrt(max(m2 / 9.0 - m1 * m1, vec3(0.0))), now = wa > 1e-4 ? acc / wa : m1, old = now;
  vec2 h = vUv - v.xy; float n = 0.0;
  if (uFresh < 0.5 && all(lessThan(abs(h - 0.5), vec2(0.5)))) {
    old = ycc(cubic(h)); n = textureLod(uOld, h, 0.0).a;
    if (!far) { float zo = textureLod(uOldN, h, 0.0).y; if (zo <= 0.0 || abs(zo - v.w) > 0.08 * v.w) n = min(n, 1.5); }       // what was hidden until now has no past
    float go = length(v.xy * uOut.xy), g = mix(1.75, 1.05, clamp(go * 0.25, 0.0, 1.0)); vec3 e = sd * g + 0.0025, d = old - m1, a = abs(d / e); float mx = max(a.x, max(a.y, a.z));
    if (mx > 1.0) { old = m1 + d / mx; n = min(n, mix(uCap * 0.6, 3.0, clamp((mx - 1.0) * 0.45, 0.0, 1.0))); }                   // nor may anything stay that this picture shows no sign of
    if (v.z > 0.5) n = min(n, 5.0);
  }
  n = min(n, uCap); vec3 r = mix(old, now, wa / (n + wa + 1e-5)); gl_FragColor = vec4(clamp(rgb(r), vec3(0.0), vec3(0.9999)), n + wa);
}`;

export const SQ = 16;
export class Ultra {
  constructor(G, q) {
    this.G = G; this.n = 0; this.now = 0; this.j = new THREE.Vector2(); this.m4 = new THREE.Matrix4(); this.at2 = new THREE.Vector3(); this.f = new THREE.Vector3(); this.sunCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 6.4); this.sunCam.layers.mask = G.sunCam.layers.mask;
    const V2 = () => new THREE.Vector2(), V3 = () => new THREE.Vector3(), V4 = () => new THREE.Vector4(), M4 = () => new THREE.Matrix4(), q3 = (frag, u, d) => { const m = q(frag, u, d); m.glslVersion = THREE.GLSL3; return m; };
    this.m = {
      gi: q(GI, { uPre: null, uVel: null, uLast: null, uFluxA: null, uFluxB: null, uFluxC: null, uProj: V4(), uFlux: V4(), uFluxAt: V4(), uSize: V2(), uInvView: M4(), uSeen: M4(), uFluxVP: M4(), uFluxCol: V3(), uRadius: 0.5, uBleed: 1, uFrame: 0 }, { DIRS: 2, STEPS: 5, FLUX: 10 }),
      keep: q3(KEEP, { uTex: null, uOld: null, uOldN: null, uPre: null, uVel: null, uPx: V2(), uFresh: 1, uCap: 24 }),
      tile: q(TILE, { uPre: null, uVel: null, uLens: V4(), uKind: 0 }, { SQ }),
      near: q(NEAR, { uTile: null }, { SQ }),
      dof: q(DOF, { uTex: null, uPre: null, uTile: null, uPx: V2(), uLens: V4(), uFrame: 0, uKind: 0 }, { TAPS: 26, SQ }),
      lens: q(LENS, { uTex: null, uDof: null, uAir: null, uAirK: 0, uSoft: 0 }),
      lay: q(LAY, { uCur: null, uPre: null, uVel: null, uOld: null, uOldN: null, uIn: V4(), uOut: V4(), uProj: V4(), uJit: V2(), uFresh: 1, uCap: 22, uInvView: M4(), uVP0: M4() }),
    };
    this.m.gi.uniforms.uSH = U.uSH;
    // one of the things being drawn: where was it one picture ago?
    const X = this; this.hook = function (r, s, c, g, m) { if (!m.userData.vel) return; const d = this.userData, ok = d.pn === X.now - 1, u = m.uniforms; u.uPM.value.copy(ok ? d.pm : this.matrixWorld); u.uReact.value = !ok || d.pv !== g.attributes.position.version ? 1 : 0; m.uniformsNeedUpdate = true; };
  }
  // W, H: how large the picture is shown. w, h: how large it is drawn
  size(W, H, w, h, msaa) {
    // when only the drawing size changes, the finished picture stays, and the next ones carry on from it
    const same = this.t && this.W === W && this.H === H; if (!same) this.drop(); else for (const t of this.t.splice(this.whole)) t.dispose();
    const hw = w >> 1, hh = h >> 1, T = this.t ??= [], rt = (a, b, o = {}) => { const t = new THREE.WebGLRenderTarget(a, b, { type: HALF, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o }); T.push(t); return t; }, near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    Object.assign(this, { W, H, w, h, hw, hh });
    if (!same) {
      this.old = [rt(W, H), rt(W, H)]; this.dust = rt(W >> 1, H >> 1); this.far1 = rt(W >> 2, H >> 2); this.far2 = rt(W >> 2, H >> 2);
      this.mips = []; this.ups = []; for (let i = 0, a = W >> 1, b = H >> 1; i < 7 && b >= 4; i++, a >>= 1, b >>= 1) { this.mips.push(rt(a, b)); this.ups.push(rt(a, b)); } this.whole = T.length;
    }
    this.main = rt(w, h, { depthBuffer: true, stencilBuffer: true, resolveDepthBuffer: false, resolveStencilBuffer: false, samples: msaa }); this.lens = rt(w, h); this.pre = rt(hw, hh, { depthBuffer: true, stencilBuffer: true, count: 2, ...near }); this.gi1 = rt(hw, hh); this.gi2 = rt(hw, hh); this.gi = [0, 1].map(() => rt(hw, hh, { count: 2 })); for (const g of this.gi) { g.textures[1].minFilter = g.textures[1].magFilter = THREE.NearestFilter; }
    this.half = rt(hw, hh); this.dof1 = rt(hw, hh); this.dof2 = rt(hw, hh); this.air1 = rt(hw >> 1, hh >> 1); this.air2 = rt(hw >> 1, hh >> 1); this.tile = rt(Math.ceil(hw / SQ), Math.ceil(hh / SQ), near); this.near = rt(Math.ceil(hw / SQ), Math.ceil(hh / SQ), near);
    if (same) this.anew = true; else this.fresh = true; this.fluxRT ??= (() => { const f = new THREE.WebGLRenderTarget(512, 512, { count: 3, type: HALF, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false }); f.textures[0].type = f.textures[2].type = BYTE; f.textures[0].minFilter = f.textures[0].magFilter = THREE.LinearFilter; return f; })();
  }
  drop() { for (const t of this.t ?? []) t.dispose(); this.t = null; }
  dispose() { this.drop(); this.fluxRT?.dispose(); this.fluxRT = null; for (const m of Object.values(this.m)) m.dispose(); }

  render(dt) {
    const G = this.G, r = G.r, s = G.scene, c = G.cam, L = G.look, M = G.m, X = this.m, fresh = this.fresh || G.fresh; this.n++; this.now++; const frame = this.n % 64, { W, H, w, h, hw, hh } = this;
    U.uFrame.value = frame; const auto = s.matrixWorldAutoUpdate; s.matrixWorldAutoUpdate = false;
    for (const [o] of G.list) if (o.onBeforeRender !== this.hook) o.onBeforeRender = this.hook;
    const P = c.projectionMatrix.elements, VP = this.m4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), proj = [1 / P[0], 1 / P[5]]; U.uVP1.value.copy(VP); U.uVP0.value.copy(fresh ? VP : this.lastVP);
    if (fresh) { U.uAir.value.forEach((a, i) => U.uAir0.value[i].copy(a)); U.uGut0.value.copy(U.uGut.value); this.now += 2; }
    // shadows: all of the table, and once more what we look at. Every time a hair aside, so that the points of the map run into each other
    const jx = halton(1 + this.n % 16, 2) - 0.5, jy = halton(1 + this.n % 16, 3) - 0.5, sun = U.uSunOn.value > 0.5, lamp = U.uLampOn.value > 0.5;
    if (sun) {
      G.sunPass(G.sunCam, G.sunAt, G.sunWide, G.sunRT, U.uSunVP.value, U.uSunInfo.value, jx, jy);
      const d = Math.min(G.focus, 4), wide = Math.min(G.sunWide, Math.max(0.34, d * Math.tan(c.fov * Math.PI / 360) * Math.max(1, c.aspect) * 1.12 + 0.05)); c.getWorldDirection(this.f); this.at2.copy(c.position).addScaledVector(this.f, d); this.at2.y = Math.max(this.at2.y, 0);
      G.sunPass(this.sunCam, this.at2, wide, G.sunRT2, U.uSunVP2.value, U.uSunInfo2.value, jy, jx); U.uSunInfo2.value.w = U.uSunInfo.value.w;
    }
    if (lamp) G.lampPass(jx, jy);
    // what the light falls on: the sun if it shines, or else the lamp
    const gu = X.gi.uniforms, S = U.uSunColor.value, bright = sun ? Math.max(S.r, S.g, S.b) : 0, useLamp = lamp && bright < 0.35; gu.uFlux.value.set(0, 0.62, sun || lamp ? 1 : 0, 0);
    if (sun || lamp) {
      const k = useLamp ? G.lampCam : G.sunCam; G.swap('flux'); r.setClearColor(0x000000, 0); r.setRenderTarget(this.fluxRT); r.clear(); r.render(s, k);
      const V = gu.uFluxVP.value.copy(useLamp ? U.uLampVP.value : U.uSunVP.value); U.uFluxVP.value.copy(sun ? U.uSunVP.value : V); if (useLamp) { gu.uFluxAt.value.set(U.uLampPos.value.x, U.uLampPos.value.y, U.uLampPos.value.z, 1); { const l = U.uLampColor.value; gu.uFluxCol.value.set(l.r, l.g, l.b); } gu.uFlux.value.x = 0.62 * 0.5 * k.projectionMatrix.elements[0]; } else { gu.uFluxAt.value.set(0, 0, 0, 0); gu.uFluxCol.value.set(S.r, S.g, S.b).multiplyScalar(0.85); gu.uFlux.value.x = 0.62 / (2 * G.sunWide); }
      const F = this.fluxRT.textures; gu.uFluxA.value = U.uFluxA.value = F[0]; gu.uFluxB.value = F[1]; gu.uFluxC.value = F[2];
    }
    // from here on the camera stands a hair aside
    const phases = Math.max(16, Math.ceil(16 * (W / w) * (W / w))), k = 1 + this.n % phases, J = this.j.set(halton(k, 2) - 0.5, halton(k, 3) - 0.5); P[8] -= 2 * J.x / w; P[9] -= 2 * J.y / h;
    // shapes, and where they were
    U.uVS.value.set(hw, hh); G.swap('vel'); r.setClearColor(0x000000, 0); c.layers.set(0); r.setRenderTarget(this.pre); r.clear(); r.render(s, c); c.layers.enable(2); G.swap(null);
    const [pre, vel] = this.pre.textures, iw = this.now & 1, giNew = this.gi[iw], giOld = this.gi[1 - iw], cut = fresh ? 1 : 0, anew = this.anew || fresh; this.anew = false; U.uGIOn.value = 0;
    if (!G.noGI) {
      gu.uPre.value = pre; gu.uVel.value = vel; gu.uLast.value = this.half.texture; gu.uProj.value.set(proj[0], proj[1], 0, 0); gu.uSize.value.set(hw, hh); gu.uInvView.value.copy(c.matrixWorld); gu.uSeen.value.copy(VP); gu.uRadius.value = L.radius * 1.3; gu.uBleed.value = anew ? 0 : L.bleed; gu.uFrame.value = frame; G.pass(X.gi, this.gi1);
      const b = M.blur.uniforms; b.uPre.value = pre; b.uTex.value = this.gi1.texture; b.uStep.value.set(1 / hw, 0); G.pass(M.blur, this.gi2); b.uTex.value = this.gi2.texture; b.uStep.value.set(0, 1 / hh); G.pass(M.blur, this.gi1);
      const a = X.keep.uniforms; a.uTex.value = this.gi1.texture; a.uOld.value = giOld.textures[0]; a.uOldN.value = giOld.textures[1]; a.uPre.value = pre; a.uVel.value = vel; a.uPx.value.set(1 / hw, 1 / hh); a.uFresh.value = anew ? 1 : 0; G.pass(X.keep, giNew);
      U.uGI.value = giNew.textures[0]; U.uPre.value = pre; U.uGIOn.value = 1;
    }
    // the picture
    r.setClearColor(0x000000, 1); r.setRenderTarget(this.main); r.clear(); r.render(s, c); P[8] += 2 * J.x / w; P[9] += 2 * J.y / h;
    const D = M.down.uniforms, T = M.tent.uniforms; D.uTex.value = this.main.texture; D.uPx.value.set(1 / w, 1 / h); D.uFirst.value = 1; G.pass(M.down, this.half);
    const f = X.dof.uniforms, l = f.uLens.value.set(G.focus, G.aperture * hh, Math.min(0.05, G.aperture * 1.2 + 0.004) * hh, G.nearK), t = X.tile.uniforms; t.uPre.value = pre; t.uVel.value = vel; t.uLens.value.copy(l); t.uKind.value = f.uKind.value = 0.005 * hh; G.pass(X.tile, this.tile); X.near.uniforms.uTile.value = this.tile.texture; G.pass(X.near, this.near);
    f.uTex.value = this.half.texture; f.uPre.value = pre; f.uTile.value = this.near.texture; f.uPx.value.set(1 / hw, 1 / hh); f.uFrame.value = frame; G.pass(X.dof, this.dof1); T.uTex.value = this.dof1.texture; T.uPx.value.set(0.6 / hw, 0.6 / hh); G.pass(M.tent, this.dof2);
    const E = X.lens.uniforms; E.uAirK.value = G.noAir ? 0 : L.air * 0.030;
    if (E.uAirK.value > 0) { const A = M.air.uniforms; U.uPre.value = pre; A.uTurn.value = frame; A.uProj.value.set(proj[0], proj[1], 0, 0); A.uCamWorld.value.copy(c.matrixWorld); G.pass(M.air, this.air1); T.uTex.value = this.air1.texture; T.uPx.value.set(1 / this.air1.width, 1 / this.air1.height); G.pass(M.tent, this.air2); }
    E.uTex.value = this.main.texture; E.uDof.value = this.dof2.texture; E.uAir.value = this.air2.texture; E.uSoft.value = L.soft; G.pass(X.lens, this.lens);
    const y = X.lay.uniforms, to = this.old[iw]; y.uCur.value = this.lens.texture; y.uPre.value = pre; y.uVel.value = vel; y.uOld.value = this.old[1 - iw].texture; y.uOldN.value = (anew ? giNew : giOld).textures[1]; y.uIn.value.set(w, h, 1 / w, 1 / h); y.uOut.value.set(W, H, 1 / W, 1 / H); y.uProj.value.set(proj[0], proj[1], 0, 0); y.uJit.value.copy(J); y.uFresh.value = cut; y.uInvView.value.copy(c.matrixWorld); y.uVP0.value.copy(U.uVP0.value); G.pass(X.lay, to);
    // the dust, on its own
    U.uPre.value = pre; c.layers.set(LATE); r.setClearColor(0x000000, 0); r.setRenderTarget(this.dust); r.clear(); r.render(s, c); c.layers.set(0); c.layers.enable(2);
    // glow
    let src = to; this.mips.forEach((m, i) => { D.uTex.value = src.texture; D.uPx.value.set(1 / src.width, 1 / src.height); D.uFirst.value = i ? 0 : 1; G.pass(M.down, m); src = m; });
    let up = this.mips[this.mips.length - 1]; const Q = M.up.uniforms; for (let i = this.mips.length - 2; i >= 0; i--) { Q.uTex.value = up.texture; Q.uAdd.value = this.mips[i].texture; Q.uPx.value.set(1 / up.width, 1 / up.height); Q.uK.value = i ? 0.62 : 0.86; G.pass(M.up, this.ups[i]); up = this.ups[i]; }
    G.finish({ tex: to.texture, bloom: up.texture, pre, vel, tile: this.near.texture, dust: this.dust.texture, far1: this.far1, far2: this.far2, mip: this.mips[1], dt });
    // remember where everything is
    for (const [o, m] of G.list) { const d = o.userData; (d.pm ??= new THREE.Matrix4()).copy(o.matrixWorld); d.pv = o.geometry.attributes.position.version; d.pn = this.now; const u = m.uniforms; if (u.uBend0) u.uBend0.value.copy(u.uBend.value); if (u.uCrease0) u.uCrease0.value = u.uCrease.value; }
    U.uAir.value.forEach((a, i) => U.uAir0.value[i].copy(a)); U.uGut0.value.copy(U.uGut.value); (this.lastVP ??= new THREE.Matrix4()).copy(VP); this.fresh = false; s.matrixWorldAutoUpdate = auto;
  }
}
