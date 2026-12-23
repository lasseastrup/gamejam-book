// Everything in the world is drawn with one of two materials:
//   paper()  matte, thin, lets light through, bends, glows with what's near it
//   solid()  the real things in the room: wood, cloth, brass, china, glass
// Both share one set of light uniforms (U), so a change of light reaches all.
import * as THREE from 'three';
import { COMMON, LIGHT_PARS, ROOM } from './glsl.js';

const v3 = () => new THREE.Vector3();
export const U = {
  uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.45).normalize() }, uSunColor: { value: new THREE.Color(3, 2.8, 2.5) },
  uSunVP: { value: new THREE.Matrix4() }, uSunMap: { value: null }, uSunDepth: { value: null },
  uSunInfo: { value: new THREE.Vector4(1 / 2048, 4, 6, 0.05) }, uSunOn: { value: 1 },
  uLampPos: { value: new THREE.Vector3(0, 2, 1) }, uLampColor: { value: new THREE.Color(0, 0, 0) },
  uLampVP: { value: new THREE.Matrix4() }, uLampMap: { value: null }, uLampDepth: { value: null },
  uLampInfo: { value: new THREE.Vector4(1 / 1024, 1, 0.1, 8) }, uLampOn: { value: 0 }, uLampSize: { value: 0.09 },
  uGlowPos: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -100, 0, 0.001)) },
  uGlowColor: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) },
  uSH: { value: Array.from({ length: 9 }, v3) },
  uBounce: { value: new THREE.Color(0.2, 0.19, 0.17) },
  uGI: { value: null }, uPre: { value: null }, uScreen: { value: new THREE.Vector4(1, 1, 1, 1) }, uGIOn: { value: 0 },
  uCookie: { value: new THREE.Vector4(0, 1, 0, 0) }, uWin: { value: new THREE.Vector4(2.3, 1.75, 0.05, 1) },
  uBall: { value: new THREE.Vector4(0, 1, 0, 0) }, uBallCol: { value: new THREE.Vector4(1, 0.95, 0.85, 0) },
  uTime: { value: 0 },
  uFiber: { value: null },
  uEnv: { value: null }, uEnvGain: { value: 1 }, uEnvTurn: { value: 0 },
  uAge: { value: 0 },
  // only in ultra (see ultra.js): the fine shadows, what the light falls on first, and where the pages in the air were one picture ago
  uFrame: { value: 0 }, uSunVP2: { value: new THREE.Matrix4() }, uSunMap2: { value: null }, uSunDepth2: { value: null }, uSunInfo2: { value: new THREE.Vector4(1 / 2048, 4, 6, 0) },
  uFluxA: { value: null }, uFluxVP: { value: new THREE.Matrix4() }, uVP0: { value: new THREE.Matrix4() }, uVP1: { value: new THREE.Matrix4() }, uVS: { value: new THREE.Vector2(1, 1) },
  uMip: { value: 0 },                             // the pictures on the paper may be a little finer than one drawing shows, because ultra lays many on top of each other
  uView: { value: null }, uViewOn: { value: 0 }, uViewIn: { value: new THREE.Color(0, 0, 0) }, uViewOut: { value: new THREE.Color(0, 0, 0) }, uViewLamp: { value: new THREE.Color(0, 0, 0) },      // the room behind the book (view.js)
  uAir0: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uGut0: { value: new THREE.Vector4(0, 1.3, 0.9, 0.0043) },
  uAir: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uGut: { value: new THREE.Vector4(0, 1.3, 0.9, 0.0043) },      // the pages in the air (book.js)
  uExposureAll: { value: 1 },
};

export const Q = { block: 8, soft: 16, ultra: false };       // shadow samples (gfx.js sets them)
const taps = () => ({ BLOCK_TAPS: Q.block, SOFT_TAPS: Q.soft, ULTRA: Q.ultra ? '' : false });      // always all of them and in this order: another order would be another program

// ---- the shared vertex work: where a point of a sheet really is once it bends
const BEND = /* glsl */`
#ifdef BEND
uniform vec4 uBend;     // direction (radians, in the sheet), curvature, where it starts, flutter
#endif
void bendSheet(inout vec3 p, inout vec3 n) {
#ifdef BEND
  float k = uBend.y;
  if (abs(k) > 1e-4) {
    vec2 d = vec2(cos(uBend.x), sin(uBend.x));
    float s = dot(p.xy, d) - uBend.z;
    if (s > 0.0) {
      float a = s * k;
      float z0 = p.z;
      float along = sin(a) / k, up = (1.0 - cos(a)) / k;
      p.xy += d * (along - s - z0 * sin(a));
      p.z = up + z0 * cos(a);
      float nd = dot(n.xy, d);
      vec2 rest = n.xy - d * nd;
      n = vec3(rest + d * (nd * cos(a) - n.z * sin(a)), nd * sin(a) + n.z * cos(a));
    }
  }
#endif
}
`;

// Paper never comes through paper. A page that goes over lies down on everything under it and presses it flat: whatever stands in a spread stays
// on its own side of the two pages it stands between, and what is too thick for the room that is left ends just inside the page, where nobody sees it.
// Which spread something belongs to is written in the corner of its matrix that is always 1 (see mark() in book.js): the room and the pages themselves are in none
const PRESS = /* glsl */`
uniform vec4 uAir[8];     // a page in the air: which way it points from the gutter (cos, sin), its number + 1 (0: it isn't in the air), how deep it dips into the fold
uniform vec4 uGut;        // the height of the gutter, how wide a page is, half of how high, half of how thick
float room = 1.0;         // how much room the last point has under a page that lies between it and the eye
vec4 pressed(vec4 q) {
  vec3 w = q.xyz; room = 1.0; int n = int(floor((modelMatrix[3][3] - 1.0) * 1048576.0 + 0.5));
  if (n > 0) for (int s = 0; s < 2; s++) {
    int j = n - 1 + s; vec4 A = uAir[j & 7]; if (int(A.z + 0.5) != j + 1) continue;      // the page on its left, the page on its right
    vec2 m = s == 0 ? vec2(A.y, -A.x) : vec2(-A.y, A.x), p = w.xy - vec2(0.0, uGut.x); float x = dot(p, A.xy); bool on = m.y < 0.0; if (x < (on ? -0.3 : -0.012) || x > uGut.y + (on ? 0.1 : 0.0) || abs(w.z) > uGut.z + (on ? 0.1 : 0.0)) continue;      // what lies on top presses a little further than its own edges: nothing may lap over them
    float d = 1.0 - clamp(x / 0.075, 0.0, 1.0), mid = uGut.w * A.x * A.x + 0.0105 * d * d * A.w;
    float gap = dot(p, m) - (on ? mid : -mid) - uGut.w + 0.0005; w.xy -= m * (on ? 1.0 : clamp(A.y * 6.0 - 0.2, 0.0, 1.0)) * min(gap, 0.0);      // what lies under a thing lifts it only once it is up itself
    if (dot(cameraPosition.xy - vec2(0.0, uGut.x), m) < 0.0) room = min(room, gap);
  }
  return vec4(w, 1.0);
}
`;
// Paper that is seen exactly from its side is a line without any width: every cut edge now and then, and whatever stands up in a spread while a page lies down on it. How far away
// such a line is can come out wildly wrong, and single points of it would show through the page on top. Nobody can see it, so it steps back: not on the picture, only in depth
const SLIVER = /* glsl */`
void sliver(float edge, vec3 w, vec3 n) { gl_Position.z += projectionMatrix[3][2] * projectionMatrix[2][3] * 0.06 * max(edge > 0.5 ? 1.0 - smoothstep(0.02, 0.10, abs(dot(normalize(w - cameraPosition), normalize(n)))) : 0.0, 1.0 - smoothstep(0.02, 0.04, room)); }
`;

// how a normal turns with paper that is pressed flat or slanted, not only moved
const TURN = /* glsl */`
vec3 turnN(vec3 n) { mat3 m = mat3(modelMatrix); vec3 a = cross(m[1], m[2]); return (n.x * a + n.y * cross(m[2], m[0]) + n.z * cross(m[0], m[1])) * (dot(m[0], a) < 0.0 ? -1.0 : 1.0); }
`;
// Somebody cut in two along a fold (x = 0), each half with a face that stands out of the paper. While the fold is flat they are round right up to it;
// as soon as it folds, the paper lies down flat towards the crease, so that the two halves stay together there instead of tearing open
const CREASE = /* glsl */`
#ifdef CREASE
uniform float uCrease;
void crease(inout vec3 p, inout vec3 n) { float k = min(abs(p.x) / 0.055, 1.0), f = mix(1.0, k * k * (3.0 - 2.0 * k), uCrease); p.z *= f; n = vec3(n.xy * f, n.z * f + (n.z < 0.0 ? f - 1.0 : 1.0 - f)); }
#else
void crease(inout vec3 p, inout vec3 n) {}
#endif
`;

const PAPER_VERT = /* glsl */`
attribute vec4 color;         // a: how thin the paper is there
#ifdef EDGE
attribute float aEdge;
varying float vEdge;
#endif
#ifdef ULTRA
attribute float aFold;        // 1 on the line where a sheet is folded, and less by one for every unit away from it (0 for sheets without a fold)
varying float vFold;
#endif
#ifdef RELIEF
attribute vec2 aArt;
varying vec2 vArt;
varying vec3 vT;
#endif
#ifdef LEAF
varying vec4 vLeaf;         // a page of the book: where this would be if it didn't dip into the fold, and how far it is from it
#endif
varying vec3 vP, vN;
varying vec4 vC;
varying vec2 vU;
${BEND}${CREASE}${TURN}${PRESS}${SLIVER}
void main() {
  vec3 p = position, n = normal;
  crease(p, n); bendSheet(p, n);
  vec4 w = pressed(modelMatrix * vec4(p, 1.0));
  vP = w.xyz;
  vN = turnN(n);
  vC = color;
  vU = uv;
#ifdef EDGE
  vEdge = aEdge;
#endif
#ifdef ULTRA
  vFold = aFold;
#endif
#ifdef RELIEF
  vArt = aArt; vT = mat3(modelMatrix) * vec3(1.0, 0.0, 0.0);
#endif
#ifdef LEAF
  { float q = 1.0 - min(position.x / 0.075, 1.0); vec3 f = position + vec3(0.0, 0.0, 0.0105 * q * q), fn = vec3(0.0, 0.0, 1.0); bendSheet(f, fn); vLeaf = vec4((modelMatrix * vec4(f, 1.0)).xyz, position.x); }
#endif
  gl_Position = projectionMatrix * viewMatrix * w;
#ifdef EDGE
  sliver(aEdge, vP, vN);
#else
  sliver(0.0, vP, vN);
#endif
}`;

const PAPER_FRAG = /* glsl */`
${COMMON}
${LIGHT_PARS}
uniform sampler2D uFiber;
uniform vec3 uTint;
uniform float uThin, uRough, uAge, uLift, uGrain;
uniform vec3 uGlowIn;       // light from inside, behind the paper
#ifdef SLICE
uniform vec2 uSlice;        // only the stretch x +- y of a long strip is out in the open; the rest is inside the page
#endif
#ifdef RELIEF
uniform sampler2D uArt, uArtN;
uniform float uFlip, uPale;  // pale: people who are only paper to you
varying vec2 vArt;
varying vec3 vT;
#endif
#ifdef PRINT
uniform sampler2D uPrint;
#endif
#ifdef EDGE
varying float vEdge;
#endif
#ifdef ULTRA
varying float vFold;
#endif
#ifdef LEAF
varying vec4 vLeaf;
#endif
varying vec3 vP, vN;
varying vec4 vC;
varying vec2 vU;

void main() {
#ifdef SLICE
  if (abs(vU.x - uSlice.x) > uSlice.y) discard;
#endif
  vec3 Ng = normalize(vN);
  if (!gl_FrontFacing) Ng = -Ng;
  vec3 V = normalize(cameraPosition - vP);
  float cutE = 0.0, cutK = 0.0, core = 0.0, soft = 0.0; vec3 Pl = vP;
#ifdef LEAF
  Pl = vLeaf.xyz;       // the valley at the fold is too small for the shadow map: its own shade is painted in at the end
#endif
#ifdef EDGE
  // The narrow side of a sheet. Where it is thinner than a point of the screen it would break up into dashes,
  // so there it takes on the look of the sheet it belongs to, more and more the thinner it gets.
  {
    cutE = clamp(vEdge, 0.0, 1.0); vec3 d1 = dFdx(vP), d2 = dFdy(vP); float e1 = dFdx(vEdge), e2 = dFdy(vEdge), wide = 1.0 / max(length(vec2(e1, e2)), 1e-4);
    cutK = cutE * clamp((wide - 0.35) / 1.15, 0.0, 1.0); core = cutE * clamp((wide - 1.1) / 2.2, 0.0, 1.0);
    if (cutE > 0.5 && cutK < 0.999) {
      vec3 c1 = cross(d2, Ng), c2 = cross(Ng, d1), G = (c1 * e1 + c2 * e2) / dot(d1, c1); float l = length(G);      // which way it goes from the front of the sheet to its back, and how fast
      if (l > 1.0 && l < 1e5) { G /= l; bool back = dot(G, V) > 0.0; vec3 F = back ? G : -G; Pl += F * (back ? 2.0 - vEdge : vEdge - 1.0) / l * (1.0 - cutK); Ng = normalize(mix(F, Ng, cutK) + Ng * 1e-3); }
    }
  }
#endif
  vec3 N = Ng;
  vec3 alb = vC.rgb * uTint;
  float cav = 1.0;
#ifdef RELIEF
  if (vArt.x >= 0.0) {
#ifdef ULTRA
    vec3 pa = texture(uArt, vArt, uMip).rgb, tn = texture(uArtN, vArt, uMip).xyz * 2.0 - 1.0; tn.x *= uFlip;
#else
    vec3 pa = texture(uArt, vArt).rgb, tn = texture(uArtN, vArt).xyz * 2.0 - 1.0; tn.x *= uFlip;
#endif
    alb *= mix(pa, vec3(0.92, 0.885, 0.83) * (0.50 + 0.52 * dot(pa, vec3(0.30, 0.59, 0.11))), uPale);
    vec3 T = normalize(vT), B = cross(Ng, T);
    N = normalize(T * tn.x + B * tn.y + Ng * max(tn.z, 0.05));
  }
#endif
#ifdef PRINT
  { vec4 pr = texture(uPrint, vU); alb *= mix(vec3(1.0), pr.rgb, pr.a); }
#endif
  // the grain of the paper: a little tooth, a little unevenness in its colour
  vec4 fb = texture(uFiber, vU * 1.9);
  vec4 fb2 = texture(uFiber, vU * 0.37 + 0.31);
  float tooth = fb.b - 0.5, cloud = fb2.a - 0.5;
#ifdef ULTRA
  // up close there are hairs in it, each a tenth of a millimetre
  vec4 fb3 = texture(uFiber, vU * 9.1 + 0.17); fb.rg += (fb3.rg - 0.5) * 0.8; tooth += (fb3.b - 0.5) * 0.7;
#endif
  alb *= 1.0 + (tooth * 0.10 + cloud * 0.09) * uGrain;
  vec3 up = abs(N.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 tx = normalize(cross(up, N)), ty = cross(N, tx);
  vec2 g = (fb.rg - 0.5) * uGrain;
#ifdef ULTRA
  // no large sheet ever lies quite flat
  g += 0.040 * vec2(sin(vU.x * 4.7 - vU.y * 1.6 + 1.3 * sin(vU.y * 2.3)), sin(vU.y * 5.3 + vU.x * 2.1 + 1.7 * sin(vU.x * 1.9)));
#endif
  N = normalize(N + (tx * g.x + ty * g.y) * 0.34);
#ifdef ULTRA
  // a fold is pressed round, and the skin of the paper cracks on it: the white inside shows, here more, there less
  {
    float fd = (1.0 - vFold) * 230.0, hair = fb3.b * 0.6 + fb.b * 0.7 - 0.62;       // millimetres away from the line
    if (fd < 3.0) {
      float rnd = 1.0 - smoothstep(0.0, 1.5, fd), crack = (1.0 - smoothstep(0.12, 0.42 + hair * 0.9, fd)) * smoothstep(-0.12, 0.25, hair + cloud * 0.8);
      N.x *= 1.0 - rnd * 0.85; N = normalize(N + 1e-4); Ng = normalize(vec3(Ng.x * (1.0 - rnd * 0.7), Ng.yz) + 1e-4);
      alb = mix(alb * (1.0 - 0.10 * rnd), vec3(0.95, 0.93, 0.89), crack * 0.62);
    }
  }
#endif
#ifdef EDGE
  alb = mix(alb, vec3(0.93, 0.91, 0.87), 0.72 * core);   // the white core shows where it's cut, and wide enough to be seen
#ifdef ULTRA
  if (core > 0.01) {      // card is many thin layers pressed together, and the blade has pulled at them
    vec4 lay = texture(uFiber, vec2(vU.x * 0.9, vEdge * 0.052 + vU.x * 0.004)), nib = texture(uFiber, vec2(vU.x * 6.1, vEdge * 0.045 + 0.4)); float q = (lay.b - 0.5) * 0.62 + (nib.b - 0.5) * 0.34;
    alb *= 1.0 + core * (q - 0.10 * smoothstep(0.32, 0.5, abs(vEdge - 1.5))); N = normalize(N + (tx * (nib.r - 0.5) + ty * (lay.g - 0.5)) * core * 0.7);
  }
#endif
#endif
  // old paper: warmer, a little brown at the edges of things
  alb *= mix(vec3(1.0), vec3(0.985, 0.94, 0.83) * (1.0 + cloud * 0.16), uAge);

  float ndl = dot(N, uSunDir), ngl = dot(Ng, uSunDir);
  float ck = cookie(vP);
  float sh = 0.0;
  vec3 lit = vec3(0.0);
  float thin = uThin * vC.a;
#ifdef ULTRA
  thin *= 0.60 + 0.42 * fb2.a + 0.38 * texture(uFiber, vU * 1.33 + 0.63).a;      // held against the light, paper is cloudy
#endif
  vec3 through = pow(alb, vec3(1.5)) * thin;
  if (luma(uSunColor) > 0.001) {
    sh = sunShadow(Pl, Ng, ngl, step(0.5, cutE)); soft = max(soft, 4.0 * sh * (1.0 - sh)); sh *= ck;
    float wrap = max((ndl + 0.10) / 1.10, 0.0);
    float face = smoothstep(-0.02, 0.10, ngl);
    lit += uSunColor * sh * mix(through * max(-ngl, 0.0) * 1.0, alb * wrap, face);
    // what gets through a sheet in the way
#ifdef ULTRA
    { vec2 f = (uFluxVP * vec4(vP, 1.0)).xy * 0.5 + 0.5; float turn = spin(61.7); vec3 got = vec3(0.0); for (int i = 0; i < 4; i++) { vec4 b = textureLod(uFluxA, f + ring(i, 4.0, turn) * 0.0055, 0.0); got += pow(b.rgb * b.rgb, vec3(1.35)) * b.a; } lit += uSunColor * (1.0 - sh) * alb * got * 0.04; }      // and that is its own colour, with soft edges like a shadow's
#else
    lit += uSunColor * (1.0 - sh) * alb * 0.035;
#endif
  }
  if (uLampOn > 0.5) {
    vec3 d = uLampPos - vP; float r2 = dot(d, d); vec3 L = d / sqrt(r2);
    float nl = dot(N, L), nlg = dot(Ng, L);
    float ls = lampShadow(Pl, Ng * sign(nlg)); soft = max(soft, 4.0 * ls * (1.0 - ls));
    float face = smoothstep(-0.02, 0.10, nlg);
    lit += uLampColor / (r2 + 0.05) * ls * mix(through * max(-nlg, 0.0), alb * max((nl + 0.12) / 1.12, 0.0), face);
  }
  for (int i = 0; i < 4; i++) {
    vec3 d = uGlowPos[i].xyz - vP; float R = uGlowPos[i].w; float r2 = dot(d, d);
    float f = max(1.0 - r2 / (R * R), 0.0); f *= f;
    if (f > 0.0) {
      vec3 L = d / sqrt(r2 + 1e-5); float nl = dot(N, L);
      lit += uGlowColor[i] * f / (1.0 + r2 * 22.0) * (alb * max(nl * 0.7 + 0.3, 0.0) + through * max(-nl, 0.0) * 1.6);
    }
  }
  vec4 gi = gather(dot(vP - cameraPosition, vFwd()), normalize((viewMatrix * vec4(Ng, 0.0)).xyz));
  float ao = gi.a;
  vec3 mb = max(vec3(ao), ao / (1.0 - alb * 0.82 * (1.0 - ao)));      // white paper lights its own corners
  vec3 sky = skyLight(N) + 0.35 * skyLight(-Ng) * thin;
  float low = exp(-max(vP.y - 0.05, 0.0) * 1.5);
  vec3 bounce = uBounce * (0.5 - 0.5 * N.y) * (0.35 + 0.65 * low);
  lit += (sky + bounce) * alb * mb + gi.rgb * alb;
  lit += ballLight(vP, N) * alb;
#ifdef EDGE
  lit += uGlowIn * alb * (1.0 + 0.76 * min(vEdge, 0.0));      // the light is between the turns of a roll, not in the edge of its paper (that one is -1)
#else
  lit += uGlowIn * alb;
#endif
  // the faint sheen of paper seen edge-on
  float fr = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  lit += skyLight(reflect(-V, N)) * fr * 0.10 * ao;
#ifdef LEAF
  lit *= mix(0.50, 1.0, smoothstep(0.0, 0.05, vLeaf.w));
#endif
  gl_FragColor = vec4(enc(lit * (1.0 + uLift)), 1.0 - max(soft, gEdge * 0.05));      // the last number says: here is the soft edge of a shadow (see clean() in gfx.js)
}`;

const SOLID_VERT = /* glsl */`
varying vec3 vP, vN, vT;
varying vec2 vU;
${TURN}${PRESS}${SLIVER}
void main() {
  vec4 w = pressed(modelMatrix * vec4(position, 1.0));
  vP = w.xyz; vN = turnN(normal); vU = uv;
  gl_Position = projectionMatrix * viewMatrix * w; sliver(0.0, vP, vN);
}`;

const SOLID_FRAG = /* glsl */`
${COMMON}
${LIGHT_PARS}
uniform sampler2D uEnv; uniform float uEnvGain, uEnvTurn, uTime;
#ifdef FILM
uniform float uFilm;
#endif
uniform vec3 uColor, uEmit; uniform float uRough, uMetal, uSpec, uSheen, uNormalK;
#ifdef MAP
uniform sampler2D uMap;
#endif
#ifdef NMAP
uniform sampler2D uNMap;
#endif
#ifdef RMAP
uniform sampler2D uRMap;
#endif
#ifdef FOIL
uniform sampler2D uFoil; uniform vec3 uFoilColor; uniform vec3 uFoilLit;
#endif
uniform vec4 uUV;
varying vec3 vP, vN;
varying vec2 vU;

#ifdef ULTRA
${ROOM}
float gFoot = 0.0;      // how much of the room one point of the screen mirrors
#endif
vec3 env(vec3 d, float rough) {
  float u = atan(d.z, d.x) / (2.0 * PI) + 0.5 + uEnvTurn;
  float v = asin(clamp(d.y, -1.0, 1.0)) / PI + 0.5;
  vec3 c = textureLod(uEnv, vec2(u, v), rough * 7.0).rgb * uEnvGain;
#ifdef ULTRA
  if (uViewOn > 0.5 && rough < 0.55) { vec4 w = roomLook(vP, d, clamp(max(0.5 + 10.0 * rough, log2(max(gFoot, 1e-5) * 815.0) + 0.5), 0.0, 9.0)); c = mix(c, w.rgb, w.a * smoothstep(0.55, 0.40, rough)); }
#endif
  return c;
}
float ggx(vec3 N, vec3 V, vec3 L, float a) {
  vec3 H = normalize(V + L); float nh = max(dot(N, H), 0.0), nl = max(dot(N, L), 0.0), nv = max(dot(N, V), 1e-3);
  float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0;
  float k = a * 0.5; float g = 1.0 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k));
  return a2 / (PI * d * d) * g * 0.25 * nl;
}
void main() {
  float soft = 0.0; vec3 Ng = normalize(vN); if (!gl_FrontFacing) Ng = -Ng;
  vec3 N = Ng, V = normalize(cameraPosition - vP);
  vec2 uv = vU * uUV.xy + uUV.zw;
  vec3 alb = uColor; float rough = uRough, metal = uMetal;
#ifdef MAP
  alb *= texture(uMap, uv).rgb;
#endif
#ifdef RMAP
  rough = clamp(rough * texture(uRMap, uv).g * 1.6, 0.05, 1.0);
#endif
#ifdef NMAP
  {
    vec3 tn = texture(uNMap, uv).xyz * 2.0 - 1.0; tn.xy *= uNormalK;
    vec3 dp1 = dFdx(vP), dp2 = dFdy(vP); vec2 du1 = dFdx(uv), du2 = dFdy(uv);
    vec3 T = dp1 * du2.y - dp2 * du1.y, B = dp2 * du1.x - dp1 * du2.x;
    float m = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
    N = normalize(T * m * tn.x + B * m * tn.y + N * tn.z);
  }
#endif
  vec3 emit = uEmit;
#ifdef FOIL
  float gold = 0.0;
  { vec4 f = texture(uFoil, vU); float k = f.r; gold = k; vec2 e = vec2(1.0 / 1080.0, 1.0 / 1520.0) * 1.6; float fx = texture(uFoil, vU + vec2(e.x, 0.0)).r - texture(uFoil, vU - vec2(e.x, 0.0)).r, fy = texture(uFoil, vU + vec2(0.0, e.y)).r - texture(uFoil, vU - vec2(0.0, e.y)).r; alb = mix(alb, uFoilColor, k); metal = mix(metal, 1.0, k); rough = mix(rough, 0.28, k); N = normalize(mix(N, Ng, k * 0.8)); { vec3 d1 = dFdx(vP), d2 = dFdy(vP); vec2 q1 = dFdx(vU), q2 = dFdy(vU); vec3 Tx = normalize(d1 * q2.y - d2 * q1.y + 1e-9), Ty = normalize(d2 * q1.x - d1 * q2.x + 1e-9); N = normalize(N + (Tx * fx + Ty * fy) * 0.55); } float w = f.g / max(f.r, 0.02); emit += uFoilColor * k * dot(uFoilLit, vec3(w > 0.1 && w <= 0.4 ? 1.0 : 0.0, w > 0.4 && w <= 0.8 ? 1.0 : 0.0, w > 0.8 || w <= 0.1 ? 1.0 : 0.0)); }
#endif
  vec3 F0 = mix(vec3(0.04 * uSpec), alb, metal), dif = alb * (1.0 - metal);
  float a = max(rough * rough, 0.004);
  vec3 lit = vec3(0.0), spec = vec3(0.0);
  float ngl = dot(Ng, uSunDir), nl = max(dot(N, uSunDir), 0.0);
  if (luma(uSunColor) > 0.001 && ngl > 0.0) {
    float sh = sunShadow(vP, Ng, ngl, 0.0); soft = max(soft, 4.0 * sh * (1.0 - sh)); sh *= cookie(vP);
    lit += uSunColor * sh * nl * dif;
    spec += uSunColor * sh * ggx(N, V, uSunDir, a) * PI * 0.6;
  }
  if (uLampOn > 0.5) {
    vec3 d = uLampPos - vP; float r2 = dot(d, d); vec3 L = d / sqrt(r2); float k = max(dot(N, L), 0.0);
    if (dot(Ng, L) > 0.0) {
      float ls = lampShadow(vP, Ng); soft = max(soft, 4.0 * ls * (1.0 - ls)); vec3 c = uLampColor / (r2 + 0.05) * ls;
      lit += c * k * dif; spec += c * ggx(N, V, L, a) * PI * 0.6;
    }
  }
  for (int i = 0; i < 4; i++) {
    vec3 d = uGlowPos[i].xyz - vP; float R = uGlowPos[i].w, r2 = dot(d, d), f = max(1.0 - r2 / (R * R), 0.0); f *= f;
    if (f > 0.0) lit += uGlowColor[i] * f / (1.0 + r2 * 22.0) * max(dot(N, normalize(d)) * 0.7 + 0.3, 0.0) * dif;
  }
  vec4 gi = gather(dot(vP - cameraPosition, vFwd()), normalize((viewMatrix * vec4(Ng, 0.0)).xyz));
  float nv = max(dot(N, V), 0.0);
  vec3 F = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - nv, 5.0);
  lit += (skyLight(N) * gi.a + gi.rgb + ballLight(vP, N)) * dif;
  vec3 R = reflect(-V, N);
#ifdef ULTRA
  gFoot = length(fwidth(R));
#endif
  spec += env(R, rough) * mix(1.0, gi.a, 0.8);
#ifdef FOIL
  // gold is a mirror: the tall window at the far end of the room stands in it, a soft bright band that wanders over the letters as the curtain moves and as you do
#ifdef ULTRA
  if (gold > 0.0 && uViewOn > 0.5) {      // the letters lie flat and would only ever mirror the ceiling: the room is tilted down into them, window, curtain and all
    float az = atan(R.x, max(-R.z, 0.05)) * 0.62 - 0.05 - 0.10 * sin(uTime * 0.40), el = (asin(clamp(R.y, -1.0, 1.0)) - 0.80) * 0.62 + 0.08; vec3 w = roomLook(vec3(0.0, 1.45, 2.3), vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el)), 3.2).rgb;
    w = mix(vec3(luma(w)), w, 0.30) * vec3(1.14, 1.0, 0.82); w = w / (1.0 + w * 0.10); spec += gold * (w * 2.1 + skyLight(vec3(0.0, 1.0, 0.0)) * vec3(1.12, 1.0, 0.84) * 0.34 + uSunColor * uSunOn * 0.10);
  } else
#endif
  if (gold > 0.0) { float b = atan(R.x, max(-R.z, 0.05)) + 0.10 - 0.36 * sin(uTime * 0.40); b *= b; spec += gold * (skyLight(vec3(0.0, 1.0, 0.0)) * vec3(1.12, 1.0, 0.84) + uSunColor * uSunOn * 0.26) * (5.0 * exp(-b / 0.005) + 0.95 * exp(-b / 0.20) + 0.22); }
#endif
  vec3 c = lit + spec * F + uSheen * pow(1.0 - nv, 3.0) * skyLight(N) * alb;
#ifdef DECAL
  float da = texture(uMap, uv).a * uFilm; gl_FragColor = vec4(enc(lit) * da, da);
#elif defined(FILM)
  // a film: a little of its own colour, all of its shine, and through it whatever lies behind
  gl_FragColor = vec4(enc(lit * uFilm + min(spec * F, vec3(1.5))), uFilm);
#else
  gl_FragColor = vec4(enc(c + emit), 1.0 - max(soft, gEdge * 0.05));
#endif
}`;

// depth only (shadows), and depth with normals (for the light between papers)
const DEPTH_VERT = /* glsl */`
#ifdef RELIEF
attribute vec2 aArt;
#endif
attribute float aEdge; varying vec3 vN; varying float vZ;
#ifdef SLICE
varying vec2 vU;
#endif
${BEND}${CREASE}${TURN}${PRESS}${SLIVER}
void main() {
#ifdef SLICE
  vU = uv;
#endif
  vec3 p = position, n = normal; crease(p, n); bendSheet(p, n);
#ifdef CARD
  p.z = min(p.z, 0.003);            // a relief throws its shadow as the flat card it is, and never onto itself
#endif
  vec4 w = pressed(modelMatrix * vec4(p, 1.0)), mv = viewMatrix * w; n = turnN(n);
  vN = mat3(viewMatrix) * n; vZ = -mv.z;
  gl_Position = projectionMatrix * mv; sliver(aEdge, w.xyz, n);
}`;
const SLICE = /* glsl */`
#ifdef SLICE
varying vec2 vU; uniform vec2 uSlice;
void slice() { if (abs(vU.x - uSlice.x) > uSlice.y) discard; }
#else
void slice() {}
#endif
`;
// Where a point was one picture ago: the same work again, with last time's numbers. Needed to carry the light that was gathered so far along with the paper
const before = s => [['uBend', 'uBend0'], ['bendSheet', 'bendSheet0'], ['uAir', 'uAir0'], ['uGut', 'uGut0'], ['pressed', 'pressed0'], ['room', 'room0'], ['modelMatrix', 'uPM'], ['uCrease', 'uCrease0'], ['crease', 'crease0']].reduce((t, [a, b]) => t.replace(new RegExp(`\\b${a}\\b`, 'g'), b), s);
const VEL_VERT = /* glsl */`
attribute float aEdge; varying vec3 vN; varying float vZ; varying vec4 vA, vB; uniform mat4 uPM, uVP0, uVP1;
#ifdef SLICE
varying vec2 vU;
#endif
${BEND}${CREASE}${TURN}${PRESS}${SLIVER}${before(BEND)}${before(CREASE)}${before(PRESS)}
void main() {
#ifdef SLICE
  vU = uv;
#endif
  vec3 p = position, n = normal; crease(p, n); bendSheet(p, n); vec4 w = pressed(modelMatrix * vec4(p, 1.0)), mv = viewMatrix * w; vA = uVP1 * w;
  vec3 N = turnN(n); p = position; vN = mat3(viewMatrix) * N; n = normal; crease0(p, n); bendSheet0(p, n); vB = uVP0 * pressed0(uPM * vec4(p, 1.0));
  vZ = -mv.z; gl_Position = projectionMatrix * mv; sliver(aEdge, w.xyz, N);
}`;
const VEL_FRAG = /* glsl */`
layout(location = 0) out highp vec4 o0; layout(location = 1) out highp vec4 o1;
${SLICE}
varying vec3 vN; varying float vZ; varying vec4 vA, vB; uniform float uReact; uniform vec2 uVS;
// Of an edge so thin that it hits a single point, the place can come out wildly wrong. Then it isn't where the point is, and counts as not there
void main() {
  slice(); vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec2 a = vA.xy / vA.w; bool ok = all(lessThan(abs(a - gl_FragCoord.xy / uVS * 2.0 + 1.0) * uVS, vec2(4.0)));
  o0 = vec4(n, ok ? vZ : 0.0); o1 = ok ? vec4((a - vB.xy / vB.w) * 0.5, uReact, vB.w) : vec4(0.0);
}`;

// What the light falls on: its colour, how thin it is, where it is and which way it faces. Every point of it is a small lamp for the paper around it
const FLUX_VERT = /* glsl */`
#ifdef PAPER
attribute vec4 color;
#endif
#ifdef RELIEF
attribute vec2 aArt; varying vec2 vArt;
#endif
varying vec3 vP, vN; varying vec4 vC; varying vec2 vU;
${BEND}${CREASE}${TURN}${PRESS}
void main() {
  vU = uv; vC = vec4(1.0);
#ifdef PAPER
  vC = color;
#endif
#ifdef RELIEF
  vArt = aArt;
#endif
  vec3 p = position, n = normal; crease(p, n); bendSheet(p, n); vec4 w = pressed(modelMatrix * vec4(p, 1.0)); vP = w.xyz; vN = turnN(n); gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FLUX_FRAG = /* glsl */`
layout(location = 0) out highp vec4 o0; layout(location = 1) out highp vec4 o1; layout(location = 2) out highp vec4 o2;
varying vec3 vP, vN; varying vec4 vC; varying vec2 vU;
${SLICE.replace('varying vec2 vU; ', '')}
#ifdef PAPER
uniform vec3 uTint; uniform float uThin;
#else
uniform vec3 uColor; uniform vec4 uUV;
#endif
#ifdef RELIEF
uniform sampler2D uArt; uniform float uPale; varying vec2 vArt;
#endif
#ifdef PRINT
uniform sampler2D uPrint;
#endif
#ifdef MAP
uniform sampler2D uMap;
#endif
void main() {
  slice(); vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec4 c = vec4(1.0);
#ifdef PAPER
  c = vec4(vC.rgb * uTint, uThin * vC.a);
#ifdef RELIEF
  if (vArt.x >= 0.0) { vec3 a = texture(uArt, vArt).rgb; c.rgb *= mix(a, vec3(0.92, 0.885, 0.83) * (0.50 + 0.52 * dot(a, vec3(0.30, 0.59, 0.11))), uPale); }
#endif
#ifdef PRINT
  { vec4 p = texture(uPrint, vU); c.rgb *= mix(vec3(1.0), p.rgb, p.a); }
#endif
#else
  c = vec4(uColor, 0.0);
#ifdef MAP
  c.rgb *= texture(uMap, vU * uUV.xy + uUV.zw).rgb;
#endif
#endif
  o0 = vec4(sqrt(clamp(c.rgb, 0.0, 1.0)), clamp(c.a, 0.0, 1.0)); o1 = vec4(vP, 1.0); o2 = vec4(n * 0.5 + 0.5, 1.0);
}`;
const DEPTH_FRAG = /* glsl */`${SLICE}
void main() { slice(); gl_FragColor = vec4(gl_FragCoord.z, 0.0, 0.0, 1.0); }`;
const PRE_FRAG = /* glsl */`${SLICE}
varying vec3 vN; varying float vZ;
void main() { slice(); vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(n, vZ); }`;

const shared = keys => Object.fromEntries(keys.map(k => [k, U[k]]));
const LIGHTS = ['uSunDir', 'uSunColor', 'uSunVP', 'uSunMap', 'uSunDepth', 'uSunInfo', 'uSunOn', 'uLampPos', 'uLampColor', 'uLampVP', 'uLampMap', 'uLampDepth',
  'uLampInfo', 'uLampOn', 'uLampSize', 'uFrame', 'uSunVP2', 'uSunMap2', 'uSunDepth2', 'uSunInfo2', 'uFluxA', 'uFluxVP', 'uMip', 'uGlowPos', 'uGlowColor', 'uSH', 'uBounce', 'uGI', 'uPre', 'uScreen', 'uGIOn', 'uCookie', 'uWin', 'uBall', 'uBallCol', 'uAir', 'uGut'];

export const ALL = new Set();                  // every material made, so quality changes reach them
function make(frag, vert, uniforms, defines, opts = {}) {
  const m = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, defines: { ...taps(), ...defines }, side: opts.side ?? THREE.DoubleSide });
  ALL.add(m);
  m.addEventListener('dispose', () => { ALL.delete(m); m.userData.pair?.drop(); });
  return m;
}
const depthCache = new Map();
function depthPair(defines, uniforms) {
  // a sheet that bends or slides through a slit needs its own pair; everything else shares
  const key = (defines.BEND !== undefined || defines.SLICE !== undefined || defines.CREASE !== undefined ? 'own' : '') + (defines.RELIEF !== undefined ? 'r' : '');
  const own = key.startsWith('own');
  if (!own && depthCache.has(key)) return depthCache.get(key);
  const d = {}; for (const k of ['BEND', 'RELIEF', 'SLICE', 'CREASE']) if (defines[k] !== undefined) d[k] = '';
  const u = { uAir: U.uAir, uGut: U.uGut }; for (const k of ['uBend', 'uSlice', 'uCrease']) if (uniforms[k]) u[k] = uniforms[k];
  const pair = {
    depth: new THREE.ShaderMaterial({ vertexShader: DEPTH_VERT, fragmentShader: DEPTH_FRAG, uniforms: u, defines: d.RELIEF !== undefined ? { ...d, CARD: '' } : { ...d }, side: THREE.DoubleSide }),
    pre: new THREE.ShaderMaterial({ vertexShader: DEPTH_VERT, fragmentShader: PRE_FRAG, uniforms: u, defines: { ...d }, side: THREE.DoubleSide }),
  };
  for (const m of [pair.depth, pair.pre]) m.defaultAttributeValues.aEdge = [0];      // the table and the like have no cut edges
  // made when they are first asked for: only ultra does
  let vel = null; Object.defineProperty(pair, 'vel', { get: () => { if (vel) return vel; const v = { ...u, uAir0: U.uAir0, uGut0: U.uGut0, uVP0: U.uVP0, uVP1: U.uVP1, uVS: U.uVS, uPM: { value: new THREE.Matrix4() }, uReact: { value: 0 } }; for (const k of ['uBend', 'uCrease']) if (uniforms[k]) v[k + '0'] = uniforms[k + '0']; vel = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VEL_VERT, fragmentShader: VEL_FRAG, uniforms: v, defines: { ...d }, side: THREE.DoubleSide }); vel.userData.vel = true; vel.defaultAttributeValues.aEdge = [0]; return vel; } });
  if (!own) depthCache.set(key, pair);
  return pair;
}
// the shapes a material is drawn as when it isn't itself: for shadows, for the light between papers, and as something that light falls on
function pairOf(defines, u, isPaper) {
  const p = depthPair(isPaper ? defines : {}, u); let flux = null;
  return { get depth() { return p.depth; }, get pre() { return p.pre; }, get vel() { return p.vel; }, get flux() {
    if (flux) return flux; const d = isPaper ? { PAPER: '' } : {}; for (const k of ['BEND', 'RELIEF', 'SLICE', 'CREASE', 'PRINT', 'MAP']) if (defines[k] !== undefined) d[k] = '';
    const v = { uAir: U.uAir, uGut: U.uGut }; for (const k of ['uBend', 'uSlice', 'uCrease', 'uTint', 'uThin', 'uArt', 'uPale', 'uPrint', 'uColor', 'uUV', 'uMap']) if (u[k]) v[k] = u[k];
    return flux = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FLUX_VERT, fragmentShader: FLUX_FRAG, uniforms: v, defines: d, side: THREE.DoubleSide });
  }, drop() { flux?.dispose(); flux = null; } };
}

// opts: tint, thin (how much light it lets through, 0..1), bend, art/artN (relief), print, edge, grain
export function paper(o = {}) {
  const u = {
    ...shared(LIGHTS), uFiber: U.uFiber, uAge: U.uAge,
    uTint: { value: new THREE.Color(o.tint ?? 0xffffff) }, uThin: { value: o.thin ?? 0.34 }, uRough: { value: 1 },
    uLift: { value: 0 }, uGrain: { value: o.grain ?? 1 }, uGlowIn: { value: new THREE.Color(0, 0, 0) },
  };
  const d = {};
  if (o.bend) { d.BEND = ''; u.uBend = { value: new THREE.Vector4(o.bend.dir ?? Math.PI / 2, o.bend.k ?? 0, o.bend.from ?? 0, 0) }; u.uBend0 = { value: u.uBend.value.clone() }; }
  if (o.art) { d.RELIEF = ''; u.uArt = { value: o.art }; u.uArtN = { value: o.artN }; u.uFlip = { value: o.flip ? -1 : 1 }; u.uPale = { value: o.pale ?? 0 }; }
  if (o.slice) { d.SLICE = ''; u.uSlice = { value: new THREE.Vector2(0, o.slice) }; }
  if (o.crease) { d.CREASE = ''; u.uCrease = { value: 0 }; u.uCrease0 = { value: 0 }; }
  if (o.print) { d.PRINT = ''; u.uPrint = { value: o.print }; }
  if (o.edge !== false) d.EDGE = ''; if (o.leaf) d.LEAF = '';
  const m = make(PAPER_FRAG, PAPER_VERT, u, d, o);
  m.userData.pair = pairOf(d, u, true);
  m.userData.paper = true;
  return m;
}

// opts: color, rough, metal, spec, map, nmap, rmap, uv [su, sv, ou, ov], emit, sheen
export function solid(o = {}) {
  const u = {
    ...shared(LIGHTS), uEnv: U.uEnv, uEnvGain: U.uEnvGain, uEnvTurn: U.uEnvTurn, uTime: U.uTime, uView: U.uView, uViewOn: U.uViewOn, uViewIn: U.uViewIn, uViewOut: U.uViewOut, uViewLamp: U.uViewLamp,
    uColor: { value: new THREE.Color(o.color ?? 0xffffff) }, uEmit: { value: new THREE.Color(o.emit ?? 0x000000) },
    uRough: { value: o.rough ?? 0.6 }, uMetal: { value: o.metal ?? 0 }, uSpec: { value: o.spec ?? 1 }, uSheen: { value: o.sheen ?? 0 }, uNormalK: { value: o.nk ?? 1 },
    uUV: { value: new THREE.Vector4(...(o.uv ?? [1, 1, 0, 0])) },
  };
  const d = {};
  if (o.map) { d.MAP = ''; u.uMap = { value: o.map }; }
  if (o.nmap) { d.NMAP = ''; u.uNMap = { value: o.nmap }; }
  if (o.rmap) { d.RMAP = ''; u.uRMap = { value: o.rmap }; }
  if (o.foil) { d.FOIL = ''; u.uFoil = { value: o.foil }; u.uFoilColor = { value: new THREE.Color(o.foilColor ?? 0xf4d9a0) }; u.uFoilLit = { value: new THREE.Vector3() }; }
  if (o.film) { d.FILM = ''; u.uFilm = { value: o.film }; } if (o.decal) d.DECAL = '';
  const m = make(SOLID_FRAG, SOLID_VERT, u, d, o);
  if (o.film) Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  m.userData.pair = pairOf(d, u, false);
  return m;
}

export function setTaps(block, soft, ultra = false) {
  if (block === Q.block && soft === Q.soft && ultra === Q.ultra) return;
  Q.block = block; Q.soft = soft; Q.ultra = ultra;
  for (const m of ALL) if (m.defines.BLOCK_TAPS !== undefined) { m.defines.BLOCK_TAPS = block; m.defines.SOFT_TAPS = soft; m.defines.ULTRA = ultra ? '' : false; m.needsUpdate = true; }
}
