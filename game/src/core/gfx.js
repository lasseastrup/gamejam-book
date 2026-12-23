// Draws the world. Every frame: the sun's shadows, the lamp's shadows, the
// shapes at half size, the light that papers pass to each other, the picture,
// and then the lens: focus, glow, grade, eyelids.
import * as THREE from 'three';
import { U, setTaps } from './material.js';
import { BALL, COMMON, FULL_VERT, IN_AIR, LIGHT_PARS, ROOM } from './glsl.js';
import { Ultra, SQ } from './ultra.js';
import { View } from './view.js';

const HALF = THREE.HalfFloatType;
export const SOLID = 0, CASTS = 1, CLEAR = 2;          // what a mesh takes part in

export const TIERS = [
  { name: 'low',    h: 620,  block: 4,  soft: 6,  sun: 1024, lamp: 512,  dirs: 2, steps: 3, dof: 14, msaa: 2, air: 7 },
  { name: 'phone',  h: 760,  block: 5,  soft: 9,  sun: 1536, lamp: 768,  dirs: 2, steps: 4, dof: 20, msaa: 4, air: 9 },
  { name: 'good',   h: 960,  block: 7,  soft: 12, sun: 2048, lamp: 1024, dirs: 2, steps: 5, dof: 28, msaa: 4, air: 14 },
  { name: 'best',   h: 1300, block: 7,  soft: 12, sun: 2560, lamp: 1024, dirs: 2, steps: 5, dof: 28, msaa: 4, air: 14 },      // the same programs as 'good', so the step up costs nothing but pixels
  { name: 'ultra',  h: 2160, block: 6,  soft: 8,  sun: 3072, lamp: 2048, dirs: 2, steps: 5, dof: 28, msaa: 2, air: 12, ultra: true },      // light gathered over many pictures (ultra.js). How small they may be drawn is worked out for every machine (scale)
];
export const BEST = 3, ULTRA = 4;

const GI_FRAG = /* glsl */`
${COMMON}
uniform highp sampler2D uPre, uLast; uniform vec4 uProj; uniform vec2 uSize; uniform mat4 uInvView, uLastVP; uniform float uRadius, uBleed;
varying vec2 vUv;
vec3 posAt(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0) * uProj.xy * z, -z); }
float arc(float h, float g, float cg, float sg) { return 0.25 * (-cos(2.0 * h - g) + cg + 2.0 * h * sg); }
vec3 colourAt(vec3 vp) {
  vec4 c = uLastVP * (uInvView * vec4(vp, 1.0)); vec2 uv = c.xy / c.w * 0.5 + 0.5;
  return any(greaterThan(abs(uv - 0.5), vec2(0.5))) ? vec3(0.0) : min(texture(uLast, uv).rgb, vec3(6.0));
}
void main() {
  vec4 g = texture(uPre, vUv);
  if (g.w > 30.0 || g.w <= 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float z = g.w; vec3 N = normalize(g.xyz), P = posAt(vUv, z), V = normalize(-P);
  float pix = min(uRadius / (z * uProj.y * 2.0), 0.28) * uSize.y;      // the radius, in pixels
  float rnd = ign(gl_FragCoord.xy), rnd2 = ign(gl_FragCoord.yx + 31.7);
  float open = 0.0; vec3 bounce = vec3(0.0);
  for (int d = 0; d < DIRS; d++) {
    float a = (float(d) + rnd) * PI / float(DIRS);
    vec2 om = vec2(cos(a), sin(a));
    vec3 sd = vec3(om, 0.0), T = sd - V * dot(sd, V), ax = normalize(cross(T, V));
    vec3 pn = N - ax * dot(N, ax); float pl = length(pn);
    float cg = clamp(dot(pn, V) / max(pl, 1e-4), -1.0, 1.0), gm = sign(dot(T, pn)) * acos(cg), sg = sin(gm);
    float h[2]; h[0] = gm + max(-PI * 0.5, -PI * 0.5 - 0.0); h[1] = gm + PI * 0.5;
    h[0] = max(h[0], -PI * 0.5 + min(gm, 0.0)); h[1] = min(h[1], PI * 0.5 + max(gm, 0.0));
    for (int s = 0; s < 2; s++) {
      float sn = s == 0 ? -1.0 : 1.0, hh = h[s];
      for (int k = 0; k < STEPS; k++) {
        float t = (float(k) + 0.25 + 0.75 * rnd2) / float(STEPS); t *= t;
        vec2 uv = vUv + om * sn * max(t * pix, 1.0 + float(k)) / uSize;
        if (any(greaterThan(abs(uv - 0.5), vec2(0.5)))) continue;
        vec4 q = texture(uPre, uv); if (q.w <= 0.0) continue;
        vec3 S = posAt(uv, q.w), D = S - P; float l = length(D);
        float fall = clamp(1.6 - 1.6 * l / uRadius, 0.0, 1.0); if (fall <= 0.0) continue;
        float c = dot(D / l, V); float ha = sn * acos(clamp(c, -1.0, 1.0));
        ha = mix(hh, ha, fall);
        if (s == 0 ? ha > hh : ha < hh) {
          float w = max(abs(arc(hh, gm, cg, sg) - arc(ha, gm, cg, sg)), 0.0) * pl;
          float face = dot(q.xyz, -D) > 0.0 ? 1.0 : 0.3;                 // its lit side, or what shines through it
          bounce += colourAt(S) * w * face * step(0.015, l);
          hh = ha;
        }
      }
      h[s] = hh;
    }
    open += pl * (arc(h[0], gm, cg, sg) + arc(h[1], gm, cg, sg));
  }
  gl_FragColor = vec4(bounce / float(DIRS) * uBleed, clamp(open / float(DIRS), 0.0, 1.0));
}`;

const BLUR_FRAG = /* glsl */`
uniform highp sampler2D uTex, uPre; uniform vec2 uStep; varying vec2 vUv;
void main() {
  vec4 c = texture(uPre, vUv), sum = texture(uTex, vUv) * 1.0; float ws = 1.0;
  if (c.w <= 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  for (int i = -3; i <= 3; i++) {
    if (i == 0) continue;
    vec2 uv = vUv + uStep * float(i); vec4 g = texture(uPre, uv); if (g.w <= 0.0) continue;
    float w = exp(-float(i * i) * 0.14) * exp(-abs(g.w - c.w) * 90.0 / c.w) * pow(max(dot(g.xyz, c.xyz), 0.0), 10.0);
    sum += texture(uTex, uv) * w; ws += w;
  }
  gl_FragColor = sum / ws;
}`;

const DOWN_FRAG = /* glsl */`
${COMMON}
uniform highp sampler2D uTex; uniform vec2 uPx; uniform float uFirst; varying vec2 vUv;
vec3 at(vec2 o) { vec3 c = texture(uTex, vUv + o * uPx).rgb; return uFirst > 0.5 ? min(dec(c), vec3(24.0)) : c; }
void main() {
  if (uFirst > 0.5) { gl_FragColor = vec4((at(vec2(-0.5, -0.5)) + at(vec2(0.5, -0.5)) + at(vec2(-0.5, 0.5)) + at(vec2(0.5, 0.5))) * 0.25, 1.0); return; }
  vec3 c = at(vec2(0.0)) * 0.125;
  c += (at(vec2(-2.0, -2.0)) + at(vec2(2.0, -2.0)) + at(vec2(-2.0, 2.0)) + at(vec2(2.0, 2.0))) * 0.03125;
  c += (at(vec2(0.0, -2.0)) + at(vec2(-2.0, 0.0)) + at(vec2(2.0, 0.0)) + at(vec2(0.0, 2.0))) * 0.0625;
  c += (at(vec2(-1.0, -1.0)) + at(vec2(1.0, -1.0)) + at(vec2(-1.0, 1.0)) + at(vec2(1.0, 1.0))) * 0.125;
  gl_FragColor = vec4(c, 1.0);
}`;
const UP_FRAG = /* glsl */`
uniform highp sampler2D uTex, uAdd; uniform vec2 uPx; uniform float uK; varying vec2 vUv;
void main() {
  vec3 c = texture(uTex, vUv).rgb * 0.25;
  c += (texture(uTex, vUv + vec2(-1.0, 0.0) * uPx).rgb + texture(uTex, vUv + vec2(1.0, 0.0) * uPx).rgb + texture(uTex, vUv + vec2(0.0, -1.0) * uPx).rgb + texture(uTex, vUv + vec2(0.0, 1.0) * uPx).rgb) * 0.125;
  c += (texture(uTex, vUv + vec2(-1.0, -1.0) * uPx).rgb + texture(uTex, vUv + vec2(1.0, -1.0) * uPx).rgb + texture(uTex, vUv + vec2(-1.0, 1.0) * uPx).rgb + texture(uTex, vUv + vec2(1.0, 1.0) * uPx).rgb) * 0.0625;
  gl_FragColor = vec4(mix(texture(uAdd, vUv).rgb, c, uK), 1.0);
}`;

// a real lens: things blur into discs by how far they are from the focus
const DOF_FRAG = /* glsl */`
${COMMON}
uniform highp sampler2D uTex, uPre; uniform vec2 uPx; uniform vec4 uLens; varying vec2 vUv;
float coc(float z) { z = z <= 0.0 ? 40.0 : z; float c = (z - uLens.x) / z * uLens.y; return clamp(c < 0.0 ? c * uLens.w : c, -uLens.z, uLens.z); }   // in half-size pixels, near is negative
void main() {
  float z = texture(uPre, vUv).w, c0 = coc(z);
  vec3 sum = texture(uTex, vUv).rgb; float ws = 1.0, near = 0.0, rot = ign(gl_FragCoord.xy) * 6.2831853;
  float R = uLens.z;
  for (int i = 0; i < TAPS; i++) {
    vec2 o = vogel(i, float(TAPS), rot); float r = length(o) * R; vec2 uv = vUv + o * R * uPx;
    float c = coc(texture(uPre, uv).w);
    float a = abs(c); if (c > c0) a = min(a, abs(c0) * 1.5);             // what lies behind may not smear over what is sharp
    float w = smoothstep(r - 1.0, r + 1.0, a);
    vec3 t = texture(uTex, uv).rgb; w *= 1.0 + luma(t) * 0.25;
    sum += t * w; ws += w;
    if (c < -0.7) near += smoothstep(r - 1.0, r + 1.0, -c);
  }
  gl_FragColor = vec4(sum / ws, max(smoothstep(0.5, 1.8, abs(c0)), clamp(near * 3.0 / float(TAPS), 0.0, 1.0)));
}`;

// the world as tired eyes see it: every point a disc, and every bright point a coin
const FAR_FRAG = /* glsl */`
${COMMON}
uniform highp sampler2D uTex; uniform vec2 uPx; uniform float uR; varying vec2 vUv;
void main() {
  vec3 s = vec3(0.0); float w = 0.0, rot = ign(gl_FragCoord.xy) * 6.2831853;
  for (int i = 0; i < TAPS; i++) { vec3 t = texture(uTex, vUv + vogel(i, float(TAPS), rot) * uR * uPx).rgb; float l = luma(t), k = 1.0 + l * l * 0.9; s += t * k; w += k; }
  gl_FragColor = vec4(s / w, 1.0);
}`;

// evens out the grain that a small number of samples leaves in the blur: gently where the picture is sharp, wide where it is soft anyway (and there it doesn't let the sharp things in)
const TENT_FRAG = /* glsl */`
uniform highp sampler2D uTex; uniform vec2 uPx; varying vec2 vUv;
void main() {
  vec4 m = texture(uTex, vUv), c = m; float w = 1.0, b = smoothstep(0.70, 1.0, m.a), R = mix(1.7, 4.2, b);
  for (int i = 0; i < 14; i++) {
    float a = float(i) * 2.399963, r = sqrt((float(i) + 0.8) / 14.0); vec4 t = texture(uTex, vUv + vec2(cos(a), sin(a)) * r * R * uPx);
    float k = (1.0 - 0.55 * r) * mix(1.0, smoothstep(0.25, 0.95, t.a), b); c += t * k; w += k;
  }
  gl_FragColor = c / w;
}`;

// The air of the room. A little dust hangs in it, so the light on its way to the paper can be seen: a few steps along every line of sight,
// and at each of them the question whether the sun, the lamp or the mirror ball gets there. The paper cuts its own shape out of the beams.
const AIR_FRAG = /* glsl */`
${COMMON}
${LIGHT_PARS}
uniform vec4 uProj; uniform mat4 uCamWorld; uniform float uTime, uTurn; varying vec2 vUv;
${IN_AIR}
vec3 inBall(vec3 P) { vec3 d = P - uBall.xyz; return ballLight(P, -normalize(d)); }
void main() {
  float z = texture(uPre, vUv).w; z = z <= 0.0 ? 5.2 : min(z, 5.2);
  vec3 q = vec3((vUv * 2.0 - 1.0) * uProj.xy, -1.0), D = mat3(uCamWorld) * q, C = uCamWorld[3].xyz; float len = length(q); vec3 dir = D / len;
  float n = ign(turned(gl_FragCoord.xy, uTurn)), st = z / float(AIR); vec3 s = vec3(0.0);
  vec3 sun = uSunColor * uSunOn * ahead(dot(dir, uSunDir)); bool lamp = uLampOn > 0.5, ball = uBall.w > 0.002;
  for (int i = 0; i < AIR; i++) {
    vec3 P = C + D * (float(i) + n) * st; if (P.y < 0.0) break;
    float w = 0.72 + 0.28 * sin(P.x * 2.3 + sin(P.z * 1.9 + uTime * 0.05) * 1.4 + uTime * 0.07) * sin(P.y * 2.9 - uTime * 0.06 + P.z * 1.3); w *= exp(-P.y * 0.30);
    if (uSunOn > 0.5) s += sun * inSun(P) * cookie(P) * shafts(P) * w;
    if (lamp) { vec3 l = uLampPos - P; float r2 = dot(l, l); s += 0.45 * uLampColor / (r2 + 0.10) * inLamp(P) * ahead(dot(dir, l / sqrt(r2))) * w; }
    if (ball) s += inBall(P) * 4.0 * w;
    for (int k = 0; k < 4; k++) { vec3 l = uGlowPos[k].xyz - P; float R = uGlowPos[k].w, r2 = dot(l, l), f = max(1.0 - r2 / (R * R), 0.0); s += uGlowColor[k] * f * f / (1.0 + r2 * 22.0) * 0.3 * w; }
  }
  gl_FragColor = vec4(s * st * len, 1.0);
}`;

const FINAL_FRAG = /* glsl */`
${COMMON}
uniform highp sampler2D uTex, uBloom, uDof; uniform vec4 uGrade; uniform vec3 uShadowTint, uHighTint; uniform vec2 uRes; uniform float uTime, uExpo, uLid, uEmber, uFade, uBloomK, uSoft, uDream;
uniform highp sampler2D uFar, uAir; uniform float uAirK; uniform vec4 uSpecs, uEyes;     // how far down, how big, how tilted, how far apart; how much there is of them, how bad the eyes are without, wet eyes
varying vec2 vUv;
float rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float lens(vec2 p) { float a = uSpecs.w; return rbox(vec2(abs(p.x) - mix(0.385, 0.445, a), p.y), vec2(mix(0.478, 0.372, a), mix(0.452, 0.335, a)), mix(0.37, 0.30, a)); }
// The soft edges of shadows are drawn with a handful of samples, turned a little differently at every point. The turns repeat in
// such a way that any nine neighbours together have all of them: so there, and only there, the nine are laid together, as far as they lie on one sheet.
uniform highp sampler2D uPre; uniform vec2 uPx;
#ifdef ULTRA
uniform highp sampler2D uVel, uTile, uDust; uniform float uShut, uWide, uCrisp, uTurn;
// a touch sharper, but never past what lies next to it
vec3 crisp(vec2 uv) {
  vec3 e = texture(uTex, uv).rgb, a = texture(uTex, uv + vec2(0.0, uPx.y)).rgb, b = texture(uTex, uv - vec2(0.0, uPx.y)).rgb, c = texture(uTex, uv + vec2(uPx.x, 0.0)).rgb, d = texture(uTex, uv - vec2(uPx.x, 0.0)).rgb, lo = min(min(a, b), min(c, d)), hi = max(max(a, b), max(c, d));
  vec3 p = -lo / (4.0 * hi + 1e-4), q = (1.0 - hi) / (4.0 * lo - 4.0 - 1e-4), r = max(p, q); float k = max(-0.1875, min(max(r.r, max(r.g, r.b)), 0.0)) * uCrisp; return max((k * (a + b + c + d) + e) / (4.0 * k + 1.0), vec3(0.0));
}
// What moves while the shutter is open draws a little. Two questions, sixteen looks: what is here, drawn along its own way? And of the fastest thing around:
// how much of the time does it come past in front of this? What stands still beside something fast stays as sharp as it is, and the squares in which
// the fastest thing was looked for run into each other
float reach(float l, float d) { return smoothstep(d - 1.0, d + 1.0, l * 0.5); }          // does something that goes so far get as far as here?
vec3 pic(vec2 uv) {
  vec3 here = dec(crisp(uv)); vec2 fc = turned(gl_FragCoord.xy, uTurn); float n = ign(fc), m = ign(fc.yx + 19.1), M = 0.045 / uPx.y;
  ivec2 tp = ivec2(floor(uv * vec2(textureSize(uVel, 0)) / float(SQ) + vec2(n, m) - 0.5)); vec2 a = texelFetch(uTile, clamp(tp, ivec2(0), textureSize(uTile, 0) - 1), 0).xy / uPx * uShut; float L = length(a); if (L < 1.2) return here;
  if (L > M) { a *= M / L; L = M; }
  vec4 me = textureLod(uVel, uv, 0.0); vec2 h = 1.0 / vec2(textureSize(uVel, 0));                       // an edge goes with whatever is nearest
  for (int i = 0; i < 4; i++) { vec4 q = textureLod(uVel, uv + h * vec2(i < 2 ? -1.0 : 1.0, (i & 1) == 0 ? -1.0 : 1.0), 0.0); if (q.w > 0.0 && (me.w <= 0.0 || q.w < me.w * 0.995)) me = q; }
  vec2 b = me.xy / uPx * uShut; float l0 = length(b), z0 = me.w <= 0.0 ? 40.0 : me.w; if (l0 > M) { b *= M / l0; l0 = M; }
  bool still = l0 < 1.0, same = !still && distance(a, b) < 0.25 * L, both = !still && !same; vec3 s = vec3(0.0), o = vec3(0.0); float ws = 0.0, wo = 0.0, ns = 0.0, no = 0.0;
  for (int i = 0; i < 16; i++) {
    int e = i & 1; float t = (both ? float(i - e) + 2.0 * n : float(i) + n) / 16.0 - 0.5; bool own = same || (both && e == 1); vec2 g = own ? b : a, p = uv + g * t * uPx; vec4 q = textureLod(uVel, p, 0.0); vec3 c = dec(textureLod(uTex, p, 0.0).rgb);
    float d = abs(t) * (own ? l0 : L), z = q.w <= 0.0 ? 40.0 : q.w, l = min(length(q.xy / uPx) * uShut, M), f = clamp(0.5 + (z0 - z) / z0 * 60.0, 0.0, 1.0), k = f * reach(l, d);
    if (own) { k += (1.0 - f) * reach(l0, d); o += c * k; wo += k; no += 1.0; } else { s += c * k; ws += k; ns += 1.0; }
  }
  if (no > 0.0) here = mix(here, o / no + here * (1.0 - wo / no), smoothstep(1.0, 2.5, l0));
  return ns > 0.0 ? s / ns + here * (1.0 - ws / ns) : here;
}
#endif
vec3 clean(vec2 uv) {
  vec4 c = texture(uTex, uv); float q = min(min(texture(uTex, uv + uPx * vec2(-0.5, -0.5)).a, texture(uTex, uv + uPx * vec2(0.5, -0.5)).a), min(texture(uTex, uv + uPx * vec2(-0.5, 0.5)).a, texture(uTex, uv + uPx * vec2(0.5, 0.5)).a));
  if (q > 0.985) return c.rgb;
  float z = texture(uPre, uv).w, w = 0.0, m = 0.0; vec3 s = vec3(0.0), h = c.rgb / (dot(c.rgb, vec3(1.0)) + 1e-3);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = uv + vec2(i, j) * uPx; vec4 t = texture(uTex, o); float k = exp(-abs(texture(uPre, o).w - z) / max(z, 0.05) * 110.0) * (1.0 - smoothstep(0.18, 0.32, length(t.rgb / (dot(t.rgb, vec3(1.0)) + 1e-3) - h)));
    s += t.rgb * k; m += (1.0 - t.a) * k; w += k;
  }
  if (w < 0.01) return c.rgb; s /= w; m /= w; float d = abs(luma(c.rgb) - luma(s)) / max(luma(s), 0.01);      // and a point that got it wrong all alone goes with the others
  return mix(c.rgb, s, max(smoothstep(0.05, 0.18, m), smoothstep(0.004, 0.02, m) * smoothstep(0.14, 0.30, d)));
}
vec3 neutral(vec3 c) {                    // keeps the dyed papers their own colour, and lets white go softly
  float s = 0.66; float p = max(c.r, max(c.g, c.b)); if (p < s) return c;
  float d = 1.0 - s, np = 1.0 - d * d / (p + d - s); c *= np / p;
  float g = 1.0 - 1.0 / (0.10 * (p - np) + 1.0); return mix(c, vec3(np), g);
}
void main() {
  vec2 uv = vUv; float gone = 0.0, rim = 0.0; vec3 rimc = vec3(0.0);
  if (uEyes.x > 0.001) {                  // your glasses: sharp through them, soft past them
    vec2 p = (vUv - 0.5) * vec2(1.7778, 1.0); p.y -= uSpecs.x; float cr = cos(uSpecs.z), sr = sin(uSpecs.z), a = uSpecs.w; p = vec2(cr * p.x + sr * p.y, cr * p.y - sr * p.x) / uSpecs.y;
    float d = lens(p), e = 0.004, w = mix(0.024, 0.0155, a), s = mix(0.030, 0.007, a); vec2 g = vec2(lens(p + vec2(e, 0.0)) - d, lens(p + vec2(0.0, e)) - d); g /= max(length(g), 1e-5);
    float b = abs(length(p - vec2(0.0, 0.010)) - 0.086); b = max(b, 0.045 - p.y); vec2 gb = normalize(p - vec2(0.0, 0.010) + 1e-5) * sign(length(p - vec2(0.0, 0.010)) - 0.086);
    float db = mix(9.0, b, step(0.5, a)); gone = smoothstep(-s * 0.6, s * 0.6, d); uv -= g * smoothstep(-0.16, 0.0, d) * (1.0 - gone) * 0.012 * uSpecs.y * mix(smoothstep(0.0, 0.16, abs(p.x)), 1.0, a);
    float q = abs(d); if (db < q) { q = db; d = db; g = gb; }
    rim = smoothstep(w + s, w - s, q) * uEyes.x; float k = clamp(d / w, -1.0, 1.0); vec3 n = vec3(g * k, sqrt(max(0.0, 1.0 - k * k))), L = normalize(vec3(-0.55, 0.75, 0.45));
    rimc = vec3(0.17, 0.018, 0.013) * (0.22 + 1.5 * max(dot(n, L), 0.0)) + vec3(1.0, 0.78, 0.55) * pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 18.0) * mix(0.10, 0.5, a);
    gone *= uEyes.y;
  }
#ifdef ULTRA
  vec3 c = pic(uv);
#else
  vec4 df = texture(uDof, uv);
  vec3 c = mix(dec(clean(uv)), df.rgb, clamp(df.a + uSoft, 0.0, 1.0));
#endif
  float fz = max(gone, uEyes.z); if (fz > 0.001) c = mix(c, texture(uFar, vUv).rgb, fz);
#ifdef ULTRA
  c += texture(uDust, uv).rgb;
#else
  if (uAirK > 0.0) c += texture(uAir, uv).rgb * uAirK;
#endif
  vec3 bl = texture(uBloom, vUv).rgb;
  c = mix(c, bl, uBloomK) + bl * uDream;
  c = mix(c, rimc, rim);
  c *= uExpo;
  vec2 q = vUv - 0.5; q.x *= 1.12;
  float vg = 1.0 - smoothstep(0.32, 0.98, length(q)) * uGrade.w; c *= vg;
  float l = luma(c);
  c *= mix(uShadowTint, uHighTint, smoothstep(0.0, 0.7, l));
  c = mix(vec3(luma(c)), c, uGrade.x);
  c = neutral(c);
  c = clamp(c, 0.0, 1.0);
  vec3 sc = c * c * (3.0 - 2.0 * c); c = mix(c, sc, uGrade.y);
#ifdef ULTRA
  // a screen that can show more colours gets them: everything keeps its colour, only the deepest papers (the red strip most of all) go as deep as that screen goes
  if (uWide > 0.5) { float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)); vec3 p = mat3(0.8224621, 0.0331941, 0.0170827, 0.1775380, 0.9668058, 0.0723974, 0.0, 0.0, 0.9105199) * c; c = mix(p, c, 0.7 * smoothstep(0.55, 0.97, (mx - mn) / max(mx, 1e-4))); }
#endif
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  if (uLid > 0.001) {                     // eyelids
    float x = (vUv.x - 0.5) * 2.0, gap = (1.0 - uLid) * 0.75, y = vUv.y - 0.5;
    float up = gap - 0.18 * x * x * (0.3 + uLid) , lo = -gap * 0.86 + 0.10 * x * x * (0.3 + uLid), f = 0.03 + 0.12 * uLid;
    float o = smoothstep(up + f, up - f, y) * smoothstep(lo - f, lo + f, y);
    float wake = uLid > 0.995 ? 0.0 : mix(1.0, o, smoothstep(0.0, 0.15, uLid)); c *= wake;
    // behind shut eyelids it isn't black: a little of the light comes through them, and it is red
    if (uEmber > 0.0) { vec2 z = (vUv - vec2(0.5, 0.55)) * vec2(1.25, 1.0); float k = uEmber * exp(-dot(z, z) * 5.0); c += (1.0 - wake) * (vec3(0.300, 0.066, 0.030) * k + vec3(0.070, 0.066, 0.026) * k * k); }
  }
  c *= 1.0 - uFade;
  float gr = fract(sin(dot(gl_FragCoord.xy + fract(uTime * 7.13) * 511.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  c += gr * uGrade.z * (0.35 + 0.65 * (1.0 - luma(c))) + (ign(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;

const FIBER_FRAG = /* glsl */`
varying vec2 vUv;
float h21(vec2 p, float per) { p = mod(p, per); vec3 q = fract(vec3(p.xyx) * 0.1031 + 0.071); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i, per), h21(i + vec2(1, 0), per), f.x), mix(h21(i + vec2(0, 1), per), h21(i + vec2(1, 1), per), f.x), f.y); }
float fib(vec2 uv) {                      // short hairs lying every way
  float s = 0.0;
  for (int k = 0; k < 4; k++) {
    float n = 26.0 + float(k) * 9.0; vec2 p = uv * n; vec2 c = floor(p);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 o = c + vec2(i, j); float r1 = h21(o + float(k) * 17.0, n), r2 = h21(o + 5.3 + float(k), n), r3 = h21(o + 9.1, n);
      vec2 d = p - o - vec2(r1, r2); float a = r3 * 6.2831; vec2 t = vec2(cos(a), sin(a));
      float along = dot(d, t), off = dot(d, vec2(-t.y, t.x)) + 0.18 * sin(along * 3.0 + r1 * 9.0);
      s += (r2 > 0.45 ? 1.0 : -0.7) * smoothstep(0.075, 0.0, abs(off)) * smoothstep(0.75, 0.3, abs(along)) * 0.5;
    }
  }
  return s;
}
float hgt(vec2 uv) { return vn(uv * 64.0, 64.0) * 0.45 + vn(uv * 128.0, 128.0) * 0.42 + vn(uv * 220.0, 220.0) * 0.35 + fib(uv) * 0.42; }
void main() {
  float e = 1.0 / 512.0, h = hgt(vUv), hx = hgt(vUv + vec2(e, 0.0)), hy = hgt(vUv + vec2(0.0, e));
  float cl = vn(vUv * 6.0, 6.0) * 0.5 + vn(vUv * 13.0, 13.0) * 0.3 + vn(vUv * 29.0, 29.0) * 0.2;
  gl_FragColor = vec4(clamp((h - hx) * 1.1 + 0.5, 0.0, 1.0), clamp((h - hy) * 1.1 + 0.5, 0.0, 1.0), clamp(h * 0.62 + 0.12, 0.0, 1.0), cl);
}`;

const SKY_FRAG = /* glsl */`
${COMMON}
${BALL}
uniform sampler2D uEnv; uniform float uEnvTurn; uniform vec3 uGain; uniform float uBlur; varying vec3 vD;
#ifdef ULTRA
uniform float uTime;
${ROOM}
#endif
void main() {
  vec3 d = normalize(vD); float u = atan(d.z, d.x) / (2.0 * PI) + 0.5 + uEnvTurn, v = asin(clamp(d.y, -1.0, 1.0)) / PI + 0.5;
  float b = dot(cameraPosition, d), t = -b + sqrt(max(b * b - dot(cameraPosition, cameraPosition) + 11.5, 0.0)); vec3 P = cameraPosition + d * t;   // the walls, about as far as walls are
  vec3 c = min(textureLod(uEnv, vec2(u, v), uBlur).rgb, vec3(14.0)) * uGain;
#ifdef ULTRA
  if (uViewOn > 0.5) { vec4 w = roomLook(cameraPosition, d, 1.0); c = mix(c, w.rgb, w.a); }
#endif
  gl_FragColor = vec4(enc(c + ballLight(P, -normalize(P)) * vec3(1.9, 1.7, 1.5)), 1.0);
}`;

export class Gfx {
  constructor(canvas, tier = 2) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setPixelRatio(1);
    r.shadowMap.enabled = false; r.sortObjects = true;
    // A page in the air covers what lies on its far side, point by point, and not only because it is nearer: however thin the paper under it and however rough
    // the numbers for its distance, nothing of it can show through. hides(eye) says which spread is behind which pages, as bits (veil() in book.js)
    const gl = r.getContext(), paint = r.renderBufferDirect; this.hides = null; this.veil = null;
    r.renderBufferDirect = (c, s, g, m, o, q) => {
      const V = c === this.cam ? this.veil : null, bit = V ? o.userData.veil ?? 0 : 0, n = V && !bit ? Math.round((o.matrixWorld.elements[15] - 1) * 1048576) : 0, under = n > 0 ? V[n - 1] : 0; if (!bit && !under) return paint.call(r, c, s, g, m, o, q);
      gl.enable(gl.STENCIL_TEST); gl.stencilFunc(bit ? gl.ALWAYS : gl.EQUAL, bit, bit || under); gl.stencilOp(gl.KEEP, gl.KEEP, bit ? gl.REPLACE : gl.KEEP); gl.stencilMask(bit); paint.call(r, c, s, g, m, o, q); gl.disable(gl.STENCIL_TEST); gl.stencilMask(255);
    };
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = true;
    this.cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.03, 60);
    this.cam.layers.set(SOLID); this.cam.layers.enable(CLEAR);
    this.sunCam = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 7); this.sunCam.layers.set(CASTS);
    this.lampCam = new THREE.PerspectiveCamera(100, 1, 0.12, 7); this.lampCam.layers.set(CASTS);
    this.sunAt = new THREE.Vector3(0, 0.3, 0); this.sunWide = 2.15; this.lampAim = new THREE.Vector3(0, 0, 0);
    this.focus = 3; this.aperture = 0; this.nearK = 1; this.time = 0;
    this.look = { air: 1, expo: 1, sat: 1.04, contrast: 0.22, grain: 0.035, vig: 0.42, bloom: 0.055, shadow: new THREE.Color(0.97, 1.0, 1.05), high: new THREE.Color(1.02, 1.0, 0.97), lid: 0, fade: 0, soft: 0, dream: 0, specs: null, wet: 0, bleed: 1.15, radius: 0.5, ember: 0 };
    this.others = [];                  // whoever else looks different in ultra
    this.list = []; this.quadScene = new THREE.Scene(); this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.quadScene.add(this.quad);
    const q = (frag, u, defines = {}) => new THREE.ShaderMaterial({ vertexShader: FULL_VERT, fragmentShader: frag, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])) });
    const V2 = () => new THREE.Vector2(), V4 = () => new THREE.Vector4();
    this.m = {
      gi: q(GI_FRAG, { uPre: null, uLast: null, uProj: V4(), uSize: V2(), uInvView: new THREE.Matrix4(), uLastVP: new THREE.Matrix4(), uRadius: 0.5, uBleed: 1 }, { DIRS: 2, STEPS: 4 }),
      blur: q(BLUR_FRAG, { uTex: null, uPre: null, uStep: V2() }),
      down: q(DOWN_FRAG, { uTex: null, uPx: V2(), uFirst: 0 }),
      up: q(UP_FRAG, { uTex: null, uAdd: null, uPx: V2(), uK: 0.6 }),
      dof: q(DOF_FRAG, { uTex: null, uPre: null, uPx: V2(), uLens: V4() }, { TAPS: 24 }),
      far: q(FAR_FRAG, { uTex: null, uPx: V2(), uR: 12 }, { TAPS: 40 }),
      air: q(AIR_FRAG, { uTurn: 0, uProj: V4(), uCamWorld: new THREE.Matrix4() }, { AIR: 12, BLOCK_TAPS: 1, SOFT_TAPS: 1 }),
      tent: q(TENT_FRAG, { uTex: null, uPx: V2() }),
      final: q(FINAL_FRAG, { uTex: null, uPre: null, uPx: V2(), uBloom: null, uDof: null, uGrade: V4(), uShadowTint: new THREE.Color(), uHighTint: new THREE.Color(), uRes: V2(), uTime: 0, uExpo: 1, uLid: 0, uEmber: 0, uFade: 0, uBloomK: 0.05, uSoft: 0, uDream: 0, uFar: null, uAir: null, uAirK: 0, uSpecs: new THREE.Vector4(0, 1, 0, 0), uEyes: V4() }),
      fiber: q(FIBER_FRAG, {}),
    }; this.q = q;
    for (const k of ['uSunDir', 'uSunColor', 'uSunVP', 'uSunMap', 'uSunDepth', 'uSunInfo', 'uSunOn', 'uLampPos', 'uLampColor', 'uLampVP', 'uLampMap', 'uLampDepth', 'uLampInfo', 'uLampOn', 'uLampSize', 'uGlowPos', 'uGlowColor', 'uCookie', 'uWin', 'uBall', 'uBallCol', 'uTime', 'uPre', 'uGI', 'uSH', 'uBounce', 'uScreen', 'uGIOn']) this.m.air.uniforms[k] = U[k];
    // the paper's grain, made once
    const f = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    f.texture.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
    this.once(this.m.fiber, f); U.uFiber.value = f.texture;
    this.stamp = new THREE.WebGLRenderTarget(64, 36, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.stampBuf = new Uint8Array(64 * 36 * 4); this.behind = null; this.where = null;
    // the room far behind everything
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      uniforms: { uEnv: U.uEnv, uEnvTurn: U.uEnvTurn, uGain: { value: new THREE.Color(1, 1, 1) }, uBlur: { value: 1.2 }, uBall: U.uBall, uBallCol: U.uBallCol, uView: U.uView, uViewOn: U.uViewOn, uViewIn: U.uViewIn, uViewOut: U.uViewOut, uViewLamp: U.uViewLamp, uTime: U.uTime },
      vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); }', fragmentShader: SKY_FRAG }));
    this.sky.frustumCulled = false; this.sky.renderOrder = 100; this.sky.layers.set(CLEAR); this.scene.add(this.sky);
    this.setTier(tier);
  }

  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.quadScene, this.quadCam); }
  ask(mat) { this.quad.material = mat; this.r.compile(this.quadScene, this.quadCam); }
  // something that is drawn a single time: its program is asked for now, and it is drawn just before the next picture
  once(mat, target, done) { this.ask(mat); (this.firsts ??= []).push(() => { this.pass(mat, target); done?.(); }); }

  // what a quality changes in the programs themselves
  dress(t) {
    const def = (m, o) => { if (Object.keys(o).some(k => m.defines[k] !== o[k])) { Object.assign(m.defines, o); m.needsUpdate = true; } }, sky = this.sky.material, u = !!t.ultra;
    setTaps(t.block, t.soft, u); def(this.m.gi, { DIRS: t.dirs, STEPS: t.steps }); def(this.m.dof, { TAPS: t.dof }); def(this.m.air, { AIR: t.air });
    if (u !== (sky.defines?.ULTRA !== undefined)) { sky.defines = u ? { ULTRA: '' } : {}; sky.needsUpdate = true; } this.others.forEach(f => f(u));
  }
  setTier(i) {
    const r = this.r, was = this.t;
    this.tier = Math.max(0, Math.min(TIERS.length - 1, i)); const t = this.t = TIERS[this.tier];
    this.dress(t); if (!!t.ultra !== !!was?.ultra) { this.view?.dispose(); this.view = t.ultra ? new View(this, 'assets/room/view.webp') : null;
      // a screen that can show deeper reds than most gets them
      const gl = r.getContext(); if ('drawingBufferColorSpace' in gl) { const p3 = !!t.ultra && matchMedia('(color-gamut: p3)').matches; gl.drawingBufferColorSpace = p3 ? 'display-p3' : 'srgb'; this.wide = p3 && gl.drawingBufferColorSpace === 'display-p3'; } }
    if (t.ultra && !this.x) { this.x = new Ultra(this, this.q); const F = this.m.final; this.m.finalU = this.q(FINAL_FRAG, { uVel: null, uTile: null, uDust: null, uShut: 0, uWide: 0, uCrisp: 0.35, uTurn: 0 }, { ULTRA: '', SQ }); Object.assign(this.m.finalU.uniforms, F.uniforms); } if (!t.ultra && was?.ultra) { this.x.dispose(); this.x = null; this.sunRT2?.dispose(); this.sunRT2 = null; this.m.air.uniforms.uTurn.value = 0; U.uFrame.value = 0; }
    const shadow = n => {
      const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
      const rt = new THREE.WebGLRenderTarget(n, n, { type: HALF, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: d, generateMipmaps: false });
      r.setClearColor(0xffffff, 1); r.setRenderTarget(rt); r.clear(); return rt;        // give it to the graphics card before anything asks for it
    };
    for (const k of ['sunRT', 'lampRT']) this[k]?.dispose();
    this.sunRT = shadow(t.sun); this.lampRT = shadow(t.lamp);
    U.uSunMap.value = this.sunRT.depthTexture; U.uSunDepth.value = this.sunRT.texture;
    U.uLampMap.value = this.lampRT.depthTexture; U.uLampDepth.value = this.lampRT.texture;
    if (t.ultra) { this.sunRT2?.dispose(); this.sunRT2 = shadow(2560); U.uSunMap2.value = this.sunRT2.depthTexture; U.uSunDepth2.value = this.sunRT2.texture; }
    if (this.cssW) this.resize(this.cssW, this.cssH, this.dpr, true);
  }

  resize(w, h, dpr = 1, force = false) {
    this.cssW = w; this.cssH = h; this.dpr = dpr;
    // budget: how many million points this computer may draw for one picture (pace.js, only in ultra). If the screen has more, every picture is gathered from several smaller ones, down to three fifths of its size; below that it is shown smaller too
    let high = Math.min(h * dpr, this.t.h); if (this.t.ultra && this.budget) { const k = Math.sqrt(this.budget * 1e6 / (high * high * w / h)); this.scale = Math.min(1, Math.max(0.6, Math.round(k * 20) / 20)); if (k < 0.6) high = Math.max(480, high * k / 0.6); }
    const H = Math.max(180, Math.round(high / 2) * 2), W = Math.round(H * w / h / 2) * 2;
    if (!force && W === this.W && H === this.H && this.scale === this.was) return; this.was = this.scale;
    this.W = W; this.H = H; let hw = this.hw = W >> 1, hh = this.hh = H >> 1;
    this.r.setSize(W, H, false);
    for (const t of [this.main, this.pre, this.gi1, this.gi2, this.dof, this.dof2, this.far1, this.far2, this.air1, this.air2, ...(this.mips || []), ...(this.ups || [])]) t?.dispose();
    this.mips = []; this.ups = []; this.fresh = !this.x || !this.x.t || this.x.W !== W || this.x.H !== H;
    if (this.x) { this.main = this.pre = this.gi1 = this.gi2 = this.dof = this.dof2 = this.far1 = this.far2 = this.air1 = this.air2 = null; const k = this.scale ?? 1, w4 = v => Math.max(4, Math.round(v * k / 4) * 4), w = w4(W), h = w4(H); this.x.size(W, H, w, h, this.t.msaa); U.uScreen.value.set(w, h, w >> 1, h >> 1); U.uMip.value = Math.log2(w / W) - 0.4; return; } U.uMip.value = 0;
    const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: HALF, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o });
    this.main = rt(W, H, { depthBuffer: true, stencilBuffer: true, resolveDepthBuffer: false, resolveStencilBuffer: false, samples: this.t.msaa });
    this.pre = rt(hw, hh, { depthBuffer: true, stencilBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.gi1 = rt(hw, hh); this.gi2 = rt(hw, hh); this.dof = rt(hw, hh); this.dof2 = rt(hw, hh);
    this.far1 = rt(hw >> 1, hh >> 1); this.far2 = rt(hw >> 1, hh >> 1); this.air1 = rt(hw >> 1, hh >> 1); this.air2 = rt(hw >> 1, hh >> 1);
    for (let i = 0, a = hw, b = hh; i < 6 && b >= 4; i++, a >>= 1, b >>= 1) { this.mips.push(rt(a, b)); this.ups.push(rt(a, b)); }
    U.uScreen.value.set(W, H, hw, hh);
  }

  // The sun as a camera: it sees whatever it shines on. at, w: the middle of what it looks at, and half how wide. jx, jy: a part of a point aside
  sunPass(k, at, w, rt, vp, info, jx = 0, jy = 0) {
    const r = this.r, d = U.uSunDir.value, e = 2 * w / rt.width;
    k.left = -w + jx * e; k.right = w + jx * e; k.top = w + jy * e; k.bottom = -w + jy * e; k.near = 0.1; k.far = 6.4; k.up.set(0, Math.abs(d.y) > 0.98 ? 0 : 1, Math.abs(d.y) > 0.98 ? 1 : 0);
    k.position.copy(at).addScaledVector(d, 3.4); k.lookAt(at); k.updateMatrixWorld(); k.updateProjectionMatrix();
    vp.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); info.set(1 / rt.width, w * 2, k.far - k.near, info.w);
    r.setClearColor(0xffffff, 1); this.swap('depth'); r.setRenderTarget(rt); r.clear(); r.render(this.scene, k);
  }
  lampPass(jx = 0, jy = 0) {
    const r = this.r, k = this.lampCam, n = this.t.lamp; k.position.copy(U.uLampPos.value); k.up.set(0, 0, -1); k.lookAt(this.lampAim); k.updateMatrixWorld(); k.updateProjectionMatrix(); k.projectionMatrix.elements[8] += 2 * jx / n; k.projectionMatrix.elements[9] += 2 * jy / n;
    U.uLampVP.value.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); U.uLampInfo.value.set(1 / n, Math.tan(k.fov * Math.PI / 360), k.near, k.far);
    r.setClearColor(0xffffff, 1); this.swap('depth'); r.setRenderTarget(this.lampRT); r.clear(); r.render(this.scene, k);
  }

  // hand every mesh the material this pass wants
  swap(kind) { for (const [o, m] of this.list) o.material = kind ? m.userData.pair[kind] : m; }

  render(dt = 0) {
    const r = this.r, s = this.scene, c = this.cam, L = this.look, M = this.m; this.time += dt;
    if (this.firsts) { this.firsts.forEach(f => f()); this.firsts = null; } s.updateMatrixWorld(); c.updateMatrixWorld(); c.updateProjectionMatrix();
    this.list.length = 0; this.veil = this.hides?.(c.position) ?? null;
    s.traverseVisible(o => { if (o.isMesh && o.material.userData?.pair) this.list.push([o, o.material]); });
    if (this.x) { this.x.render(dt); this.fresh = false; return; }
    if (U.uSunOn.value > 0.5) this.sunPass(this.sunCam, this.sunAt, this.sunWide, this.sunRT, U.uSunVP.value, U.uSunInfo.value);
    if (U.uLampOn.value > 0.5) this.lampPass();
    // shapes, at half size
    this.swap('pre'); r.setClearColor(0x000000, 0); c.layers.set(SOLID); r.setRenderTarget(this.pre); r.clear(); r.render(s, c);
    c.layers.set(SOLID); c.layers.enable(CLEAR);
    this.swap(null);
    // light from paper to paper
    U.uGIOn.value = 0;
    if (!this.noGI) {
      const u = M.gi.uniforms, p = c.projectionMatrix.elements; u.uPre.value = this.pre.texture; u.uLast.value = this.mips[0].texture;
      u.uProj.value.set(1 / p[0], 1 / p[5], 0, 0); u.uSize.value.set(this.hw, this.hh); u.uInvView.value.copy(c.matrixWorld); u.uLastVP.value.copy(this.lastVP ?? c.projectionMatrix); u.uRadius.value = L.radius; u.uBleed.value = this.fresh ? 0 : L.bleed;
      this.pass(M.gi, this.gi1);
      const b = M.blur.uniforms; b.uPre.value = this.pre.texture;
      b.uTex.value = this.gi1.texture; b.uStep.value.set(1 / this.hw, 0); this.pass(M.blur, this.gi2);
      b.uTex.value = this.gi2.texture; b.uStep.value.set(0, 1 / this.hh); this.pass(M.blur, this.gi1);
      U.uGI.value = this.gi1.texture; U.uPre.value = this.pre.texture; U.uGIOn.value = 1;
    }
    // the picture
    r.setClearColor(0x000000, 1); r.setRenderTarget(this.main); r.clear(); r.render(s, c);
    (this.lastVP ??= new THREE.Matrix4()).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    // the lens
    let src = this.main; const D = M.down.uniforms;
    this.mips.forEach((m, i) => { D.uTex.value = src.texture; D.uPx.value.set(1 / src.width, 1 / src.height); D.uFirst.value = i ? 0 : 1; this.pass(M.down, m); src = m; });
    let up = this.mips[this.mips.length - 1]; const P = M.up.uniforms;
    for (let i = this.mips.length - 2; i >= 0; i--) { P.uTex.value = up.texture; P.uAdd.value = this.mips[i].texture; P.uPx.value.set(1 / up.width, 1 / up.height); P.uK.value = i ? 0.62 : 0.86; this.pass(M.up, this.ups[i]); up = this.ups[i]; }
    const f = M.dof.uniforms; f.uTex.value = this.mips[0].texture; f.uPre.value = this.pre.texture; f.uPx.value.set(1 / this.hw, 1 / this.hh);
    f.uLens.value.set(this.focus, this.aperture * this.hh, Math.min(0.05, this.aperture * 1.2 + 0.004) * this.hh, this.nearK); this.pass(M.dof, this.dof);
    const T = M.tent.uniforms; T.uTex.value = this.dof.texture; T.uPx.value.set(1 / this.hw, 1 / this.hh); this.pass(M.tent, this.dof2);
    // the light on its way through the air
    const F = M.final.uniforms, airK = this.noAir ? 0 : L.air * 0.030; F.uAirK.value = airK; F.uAir.value = this.air2.texture;
    if (airK > 0) { const p = c.projectionMatrix.elements, A = M.air.uniforms; U.uPre.value = this.pre.texture; A.uProj.value.set(1 / p[0], 1 / p[5], 0, 0); A.uCamWorld.value.copy(c.matrixWorld); this.pass(M.air, this.air1); T.uTex.value = this.air1.texture; T.uPx.value.set(1 / this.air1.width, 1 / this.air1.height); this.pass(M.tent, this.air2); }
    F.uDof.value = this.dof2.texture; this.finish({ tex: this.main.texture, bloom: up.texture, pre: this.pre.texture, far1: this.far1, far2: this.far2, mip: this.mips[1], dt });
    this.fresh = false;
  }
  // the last step: glasses, glow, colours, eyelids
  finish({ tex, bloom, pre, vel, tile, dust, far1, far2, mip, dt }) {
    const L = this.look, M = this.m, F = M.final.uniforms, T = M.tent.uniforms, last = vel ? M.finalU : M.final; if (vel) { const u = last.uniforms; u.uVel.value = vel; u.uTile.value = tile; u.uDust.value = dust; u.uWide.value = this.wide ? 1 : 0; u.uShut.value = dt > 0 && !this.noDrag ? Math.min(1, (this.shutter ?? 1 / 66) / dt) : 0; u.uTurn.value = U.uFrame.value; }
    F.uTex.value = tex; F.uPre.value = pre; F.uPx.value.set(1 / this.W, 1 / this.H); F.uBloom.value = bloom; F.uGrade.value.set(L.sat, L.contrast, L.grain, L.vig);
    F.uShadowTint.value.copy(L.shadow); F.uHighTint.value.copy(L.high); F.uTime.value = this.time; F.uExpo.value = L.expo; F.uLid.value = L.lid; F.uEmber.value = L.ember; F.uFade.value = L.fade; F.uBloomK.value = L.bloom; F.uSoft.value = L.soft; F.uDream.value = L.dream;
    const G = L.specs, k = G?.k ?? 0; F.uEyes.value.set(k, G?.blur ?? 1, L.wet, 0); if (k > 0) F.uSpecs.value.set(G.y, G.z, G.roll, G.apart); F.uFar.value = far2.texture;
    if (k > 0.001 || L.wet > 0.001) { const W = far1.width, H = far1.height, E = M.far.uniforms; E.uTex.value = mip.texture; E.uPx.value.set(1 / W, 1 / H); E.uR.value = H * 0.046 * (G?.far ?? 1); this.pass(M.far, far1); T.uTex.value = far1.texture; T.uPx.value.set(1 / W, 1 / H); this.pass(M.tent, far2); }
    this.pass(last, null);
    if (!this.peeking && (this.peekAt = (this.peekAt ?? 0) - Math.max(dt, 0.016)) <= 0) this.peek(last);
  }
  // The kinds of programs a sheet of paper is drawn with, and a list of meshes that wear one of them for as long as f takes
  kinds(t = this.t) { return t.ultra ? ['depth', 'vel', 'flux', null] : ['depth', 'pre', null]; }
  wear(L, kind, f) { const was = L.map(o => o.material); L.forEach(o => { const p = o.material.userData.pair; if (kind && p) o.material = p[kind]; }); try { f(); } finally { L.forEach((o, i) => { o.material = was[i]; }); } }
  get eye() { return this.warmCam ??= (() => { const c = new THREE.PerspectiveCamera(); c.layers.enableAll(); return c; })(); }
  built() { return this.r.info.programs.every(p => p.isReady()); }
  // Every program the picture needs, handed over at once: the browser builds them side by side, and the page goes on meanwhile. Left to itself it
  // builds each one when it is first drawn, one after the other, and everything stands still until the last is done: on some computers that takes very long.
  // tier: for another quality than this one, before going there. on(k): how far it is, 0..1
  async build(tier = this.tier, on) {
    const r = this.r, M = this.m, t = TIERS[tier]; for (const o of this.soon ?? []) if (!o.alive()) this.soon.delete(o);
    this.dress(t); try {
      for (const root of [this.scene, ...[...this.soon ?? []].map(o => o.root)]) { const L = []; root.traverse(o => { if (o.isMesh && o.material) L.push(o); }); for (const kind of this.kinds(t)) this.wear(L, kind, () => r.compile(root, this.eye, this.scene)); }
      for (const m of t.ultra ? [...Object.values(this.x.m), M.blur, M.down, M.up, M.tent, M.air, M.finalU] : [M.gi, M.blur, M.down, M.up, M.dof, M.tent, M.air, M.final]) this.ask(m);
    } finally { this.dress(this.t); }
    for (const t0 = performance.now(); ;) { const P = r.info.programs, n = P.filter(p => p.isReady()).length; on?.(n / P.length); if (n === P.length || performance.now() - t0 > 90000) return; await new Promise(f => setTimeout(f, 25)); }
  }
  // To another quality without standing still: its programs first, beside the picture that is running
  async change(tier) { if (this.changing) return; this.changing = true; try { await this.build(tier); } finally { this.changing = false; } if (!TIERS[tier].ultra) this.budget = undefined; this.setTier(tier); }

  // What comes next is handed to the graphics card in the quiet moments, a little in every frame: its programs, its pictures, its paper.
  // By the time a hand takes hold of the page nothing is missing any more. alive: is it still wanted?
  warm(root, alive = () => true) {
    const M = [], T = new Set(), r = this.r, q = this.jobs ??= []; root.traverse(o => { if (!o.isMesh || !o.material?.uniforms) return; M.push(o); for (const u of Object.values(o.material.uniforms)) if (u.value?.isTexture && !u.value.isRenderTargetTexture && !u.value.isDepthTexture && u.value.image) T.add(u.value); });
    const cam = this.eye, tiny = this.tiny ??= new THREE.WebGLRenderTarget(4, 4, { type: HALF, depthBuffer: true, generateMipmaps: false }), job = (f, after = false) => q.push(Object.assign(() => { if (alive()) f(); }, { after }));
    for (let k = 0; k < 4; k++) job(() => { const K = this.kinds(); if (k < K.length) this.wear(M, K[k], () => r.compile(root, cam, this.scene)); });
    const S = this.soon ??= new Set(); for (const o of S) if (o.root === root || !o.alive()) S.delete(o); S.add({ root, alive });        // the pages beside the book: a change of quality is for them too
    for (const t of T) job(() => r.initTexture(t));
    const size = g => { let n = g.index?.array.byteLength ?? 0; for (const k in g.attributes) n += g.attributes[k].array?.byteLength ?? 0; return n; }; let L = [], n = 0; const flush = () => { if (!L.length) return; const l = L; L = []; n = 0; job(() => this.wear(l, this.t.ultra ? 'vel' : 'pre', () => { r.setRenderTarget(tiny); for (const o of l) { const v = o.visible, f = o.frustumCulled, k = o.children; o.visible = true; o.frustumCulled = false; o.children = []; r.render(o, cam); o.visible = v; o.frustumCulled = f; o.children = k; } r.setRenderTarget(null); }), true); };
    for (const o of M) { L.push(o); n += size(o.geometry); if (n > 4e5 || L.length > 9) flush(); } flush();
  }
  // (after: what would have to wait for a program that is still being built is left for later)
  work(ms = 2.5) { const q = this.jobs; if (!q?.length) return; const t = performance.now(); do { if (q[0].after && ms < 1e6 && !this.built()) return; q.shift()(); } while (q.length && performance.now() - t < ms); }

  // how bright it is where the words float (0..1): the finished picture once more, small as a postage stamp,
  // read back a few times a second and without ever waiting for the graphics card
  peek(last = this.m.final) {
    const W = 64, H = 36, r = this.r; this.peekAt = 0.22; this.pass(last, this.stamp); r.setRenderTarget(null); this.peeking = true;
    r.readRenderTargetPixelsAsync(this.stamp, 0, 0, W, H, this.stampBuf).then(b => {
      let s = 0, n = 0; for (const [x0, y0, x1, y1] of this.where?.() ?? [[0.3, 0.04, 0.7, 0.16]]) for (let y = Math.max(0, Math.floor(y0 * H)); y < Math.min(H, Math.ceil(y1 * H)); y++) for (let x = Math.max(0, Math.floor(x0 * W)); x < Math.min(W, Math.ceil(x1 * W)); x++) { const i = ((H - 1 - y) * W + x) * 4; s += b[i] * 0.30 + b[i + 1] * 0.59 + b[i + 2] * 0.11; n++; }
      if (n) this.behind = s / n / 255;
    }).catch(() => { this.noPeek = true; }).finally(() => { this.peeking = !!this.noPeek; });
  }
}
