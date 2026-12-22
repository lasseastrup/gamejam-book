// Shader pieces shared by everything that is lit: one sun with soft,
// contact-hardening shadows, one lamp, small glows, sky light, and the light
// that paper passes on to other paper.
export const COMMON = /* glsl */`
#define PI 3.14159265359
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec2 vogel(int i, float n, float a) { float r = sqrt((float(i) + 0.5) / n); float t = float(i) * 2.39996323 + a; return r * vec2(cos(t), sin(t)); }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// where light is gathered over many pictures, every one of them has to look somewhere else
vec2 turned(vec2 p, float frame) { return p + 5.588238 * frame; }
// colours are squeezed before the edges are smoothed, so bright paper against
// the dark gets clean edges, and opened out again afterwards
vec3 enc(vec3 c) { c = max(c, vec3(0.0)); return c / (1.0 + max(c.r, max(c.g, c.b))); }
vec3 dec(vec3 c) { return c / max(1.0 - max(c.r, max(c.g, c.b)), 0.004); }
`;

export const BALL = /* glsl */`
uniform vec4 uBall, uBallCol;     // where it hangs and how bright; its colour and how far it has turned
// a mirror ball: every little mirror sends its own soft spot of light out into the room
vec3 ballLight(vec3 P, vec3 n) {
  if (uBall.w < 0.002) return vec3(0.0);
  vec3 d = P - uBall.xyz; float r = length(d); d /= max(r, 1e-4); float nl = -dot(n, d); if (nl <= 0.0) return vec3(0.0);
  float v = (asin(clamp(d.y, -1.0, 1.0)) / PI + 0.5) * 19.0, row = floor(v), n0 = floor(38.0 * max(cos((row + 0.5) / 19.0 * PI - PI * 0.5), 0.1));
  float a = fract(atan(d.z, d.x) / (2.0 * PI) + uBallCol.w + row * 0.137) * n0, i = floor(a); vec2 h = fract(sin(vec2(row * 12.9898 + i * 78.233, row * 39.346 + i * 11.135)) * 43758.5453);
  vec2 f = vec2(fract(a), fract(v)) - 0.5 - (h - 0.5) * 0.46; float s = 0.15 + 0.10 * h.x, k = 1.0 - smoothstep(s * 0.62, s, length(f));
  return uBallCol.rgb * uBall.w * k * nl * (0.35 + 0.9 * h.y) / (0.30 + r * r * 0.55);
}

`;

export const WINDOW = /* glsl */`
// what the window does to the sun: its frame (kept off the book), and the
// shade of leaves moving outside
float cookie(vec3 P) {
  float k = 1.0;
  vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), uSunDir)), u = cross(uSunDir, r);
  vec3 q = P - vec3(0.0, 0.25, 0.0);
  vec2 w = vec2(dot(q, r), dot(q, u));
  if (uWin.x > 0.0) {
    vec2 s = uWin.xy; if (w.y > 0.0) s.y += uCookie.w;                      // a taller window, for a page on which somebody flies high
    vec2 e = smoothstep(vec2(-uWin.z), vec2(uWin.z), s - abs(w));
    vec2 b = smoothstep(vec2(0.02), vec2(0.02 + uWin.z * 1.4), abs(abs(w) - s * 0.74));   // glazing bars, well outside the book
    k = e.x * e.y * mix(1.0, b.x * b.y, uWin.w);
  }
  if (uCookie.x > 0.001) {
    vec2 c = w * uCookie.y; float t = uCookie.z, n = 0.0;
    n += sin(c.x * 2.1 + sin(c.y * 1.7 + t * 0.23) * 1.3 + t * 0.11);
    n += sin(c.y * 2.7 + sin(c.x * 2.3 - t * 0.19) * 1.1);
    n += 0.6 * sin((c.x + c.y) * 4.3 + sin(c.x * 3.9 + t * 0.31) * 1.4);
    k *= mix(1.0, 0.42 + 0.58 * smoothstep(-0.9, 1.3, n * 0.62), uCookie.x);
  }
  return k;
}
`;

// The air between the window and the paper: does the light get there, and how is it parted on its way?
export const IN_AIR = /* glsl */`
float inSun(vec3 P) { vec4 s = uSunVP * vec4(P, 1.0); vec3 p = s.xyz * 0.5 + 0.5; return any(greaterThan(abs(p - 0.5), vec3(0.5))) ? 1.0 : texture(uSunMap, vec3(p.xy, p.z - 0.001)); }
float inLamp(vec3 P) { vec4 s = uLampVP * vec4(P, 1.0); if (s.w <= 0.05) return 0.0; vec3 p = s.xyz / s.w * 0.5 + 0.5; return any(greaterThan(abs(p.xy - 0.5), vec2(0.5))) ? 0.0 : texture(uLampMap, vec3(p.xy, p.z - 0.0008)); }
float ahead(float c) { return 0.45 + min(0.32 / pow(max(1.64 - 1.6 * c, 0.05), 1.5), 2.1); }        // dust throws most of the light on, not back
// the panes of the window and the leaves outside part the light into shafts: soft ones, that have long run into each other where they reach the paper
float shafts(vec3 P) {
  vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), uSunDir)), u = cross(uSunDir, r), q = P - vec3(0.0, 0.25, 0.0); vec2 w = vec2(dot(q, r), dot(q, u)); float t = uTime;
  float a = 0.5 + 0.5 * sin(w.x * 3.3 + 0.5 * sin(w.y * 1.3 + t * 0.09) + t * 0.022 + 2.9), b = 0.5 + 0.5 * sin(w.x * 7.9 - 0.9 * sin(w.y * 1.9 - t * 0.07) - t * 0.08 + 1.3), c = 0.5 + 0.5 * sin(w.y * 2.7 + 0.6 * sin(w.x * 1.7 + t * 0.06) + 0.6);
  return 0.10 + 2.4 * a * a * (0.35 + 0.65 * b * b) * (0.30 + 0.70 * c);
}
`;

// light from all round, as the room has it
export const SKYLIGHT = /* glsl */`
uniform vec3 uSH[9];
vec3 skyLight(vec3 n) {
  vec3 r = uSH[0] * 0.886227 + uSH[1] * 1.023328 * n.y + uSH[2] * 1.023328 * n.z + uSH[3] * 1.023328 * n.x
    + uSH[4] * 0.858086 * n.x * n.y + uSH[5] * 0.858086 * n.y * n.z + uSH[6] * (0.743125 * n.z * n.z - 0.247708)
    + uSH[7] * 0.858086 * n.x * n.z + uSH[8] * 0.429043 * (n.x * n.x - n.y * n.y);
  return max(r, vec3(0.0)) / PI;
}
`;

export const LIGHT_PARS = /* glsl */`
${BALL}${SKYLIGHT}
vec3 vFwd() { return -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); }
uniform vec3 uSunDir, uSunColor;
uniform mat4 uSunVP;
uniform highp sampler2DShadow uSunMap;
uniform highp sampler2D uSunDepth;
uniform vec4 uSunInfo;            // 1/size, width of the lit area (units), depth range (units), light size (radians)
uniform float uSunOn;
uniform vec3 uLampPos, uLampColor;
uniform mat4 uLampVP;
uniform highp sampler2DShadow uLampMap;
uniform highp sampler2D uLampDepth;
uniform vec4 uLampInfo;           // 1/size, tan(half angle), near, far
uniform float uLampOn, uLampSize;
uniform vec4 uGlowPos[4];         // xyz, radius
uniform vec3 uGlowColor[4];
uniform vec3 uBounce;             // light coming back up off the open pages
uniform highp sampler2D uGI;      // rgb: light from other paper, a: how open to the sky
uniform highp sampler2D uPre;     // view normal, distance
uniform vec4 uScreen;             // full size, half size
uniform float uGIOn;
uniform vec4 uCookie;             // leaf shade: strength, scale, time; how much taller the window is
uniform vec4 uWin;                // the window's light on the table: half width, half height, softness, bars

#ifdef ULTRA
uniform float uFrame, uMip;       // counts the pictures; how much finer than usual the pictures on the paper are read
uniform mat4 uSunVP2;             // the sun's shadows once more, close up: only what the picture shows, and that much finer
uniform highp sampler2DShadow uSunMap2;
uniform highp sampler2D uSunDepth2;
uniform vec4 uSunInfo2;
uniform highp sampler2D uFluxA;   // what the light falls on first: its colour, and how thin it is
uniform mat4 uFluxVP;
float gXi = 0.5;                  // moves the rings of samples in and out from picture to picture
vec2 ring(int i, float n, float a) { float r = sqrt((float(i) + gXi) / n); float t = float(i) * 2.39996323 + a; return r * vec2(cos(t), sin(t)); }
float spin(float k) { vec2 p = turned(gl_FragCoord.xy + k, uFrame); gXi = ign(p.yx + 71.3); return ign(p) * 6.2831853; }
#else
#define ring vogel
float spin(float k) { return ign(gl_FragCoord.xy + k) * 6.2831853; }
#endif

// some of the samples found something in the way and some did not: the edge of a shadow may run here
float gEdge = 0.0;
// slope is how the paper itself tilts away from the sun, so a sheet the light only grazes is never mistaken for its own shadow
float pcss(highp sampler2DShadow map, highp sampler2D dep, vec3 p, vec2 slope, float texel, float searchR, float perUnit, float bias, float rot) {
  float sum = 0.0, n = 0.0;
  for (int i = 0; i < BLOCK_TAPS; i++) {
    vec2 o = ring(i, float(BLOCK_TAPS), rot) * searchR;
    float d = texture(dep, p.xy + o).r, z = p.z + dot(o, slope);
    if (d < z - bias * 1.5) { sum += d - z; n += 1.0; }
  }
  if (n < 0.5) return 1.0;
  if (n < float(BLOCK_TAPS) - 0.5) gEdge = 1.0;
  float pen = clamp(-sum / n * perUnit, 1.1 * texel, searchR);
  float s = 0.0;
  for (int i = 0; i < SOFT_TAPS; i++) { vec2 o = ring(i, float(SOFT_TAPS), rot) * pen; s += texture(map, vec3(p.xy + o, p.z + dot(o, slope) - bias)); }
  return s / float(SOFT_TAPS);
}

// how much of the sun reaches a point; n is the true face of the paper there. cutEdge: 1 on the narrow side of a sheet,
// which ends long before the light's softness does, so it can not be taken for a plane that goes on
float sunShadow(vec3 P, vec3 n, float ndl, float cutEdge) {
  if (uSunOn < 0.5) return 1.0;
#ifdef ULTRA
  {
    float a = spin(0.0), size = uSunInfo.w, sr = size * 0.5 / uSunInfo2.y; vec4 s = uSunVP2 * vec4(P, 1.0); vec2 e = abs(s.xy);
    if (max(e.x, e.y) < 0.985 - sr * 2.0 - 0.10 * ign(gl_FragCoord.yx + 5.588238 * uFrame)) {
      float w = uSunInfo2.y * uSunInfo2.x; vec3 q = P + n * sign(ndl) * w * (1.2 + 1.6 * (1.0 - abs(ndl))) * (1.0 - 0.6 * cutEdge), p = (uSunVP2 * vec4(q, 1.0)).xyz * 0.5 + 0.5;
      vec3 rt = normalize(vec3(uSunVP2[0][0], uSunVP2[1][0], uSunVP2[2][0])), up = normalize(vec3(uSunVP2[0][1], uSunVP2[1][1], uSunVP2[2][1]));
      float k = dot(n, uSunDir); k = (k < 0.0 ? -1.0 : 1.0) * max(abs(k), 0.10); vec2 slope = vec2(dot(n, rt), dot(n, up)) * uSunInfo2.y / (uSunInfo2.z * k) * (1.0 - cutEdge);
      return pcss(uSunMap2, uSunDepth2, p, slope, uSunInfo2.x, sr, size * uSunInfo2.z / uSunInfo2.y, 0.0009 / uSunInfo2.z, a);
    }
  }
#endif
  float w = uSunInfo.y * uSunInfo.x;
  vec3 q = P + n * sign(ndl) * w * (1.2 + 1.6 * (1.0 - abs(ndl))) * (1.0 - 0.6 * cutEdge);
  vec4 s = uSunVP * vec4(q, 1.0);
  vec3 p = s.xyz * 0.5 + 0.5;
  if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float size = uSunInfo.w;
  float edge = smoothstep(0.0, 0.04, min(min(p.x, 1.0 - p.x), min(p.y, 1.0 - p.y)));
  vec3 rt = normalize(vec3(uSunVP[0][0], uSunVP[1][0], uSunVP[2][0])), up = normalize(vec3(uSunVP[0][1], uSunVP[1][1], uSunVP[2][1]));
  float k = dot(n, uSunDir); k = (k < 0.0 ? -1.0 : 1.0) * max(abs(k), 0.10);
  vec2 slope = vec2(dot(n, rt), dot(n, up)) * uSunInfo.y / (uSunInfo.z * k) * (1.0 - cutEdge);
  float sh = pcss(uSunMap, uSunDepth, p, slope, uSunInfo.x, size * 0.5 / uSunInfo.y, size * uSunInfo.z / uSunInfo.y, 0.0012 / uSunInfo.z, spin(0.0));
  return mix(1.0, sh, edge);
}

float lampShadow(vec3 P, vec3 n) {
  vec3 q = P + n * 0.006;
  vec4 s = uLampVP * vec4(q, 1.0);
  if (s.w <= 0.0) return 1.0;
  vec3 p = s.xyz / s.w * 0.5 + 0.5;
  if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) return 1.0;
  float nr = uLampInfo.z, fr = uLampInfo.w;
  float z = s.w;                                     // distance along the lamp's axis
  float sum = 0.0, c = 0.0, rot = spin(17.0);
  float sr = uLampSize / (z * uLampInfo.y) * 0.5;
  for (int i = 0; i < BLOCK_TAPS; i++) {
    float d = texture(uLampDepth, p.xy + ring(i, float(BLOCK_TAPS), rot) * sr).r;
    float dz = nr * fr / (fr - d * (fr - nr));
    if (dz < z - 0.012) { sum += dz; c += 1.0; }
  }
  if (c < 0.5) return 1.0;
  if (c < float(BLOCK_TAPS) - 0.5) gEdge = 1.0;
  float zb = sum / c;
  float pen = clamp((z - zb) / zb * uLampSize / (z * uLampInfo.y) * 0.5, 1.2 * uLampInfo.x, sr * 1.5);
  float sh = 0.0;
  for (int i = 0; i < SOFT_TAPS; i++) sh += texture(uLampMap, vec3(p.xy + ring(i, float(SOFT_TAPS), rot) * pen, p.z - 0.0006));
  return sh / float(SOFT_TAPS);
}

${WINDOW}
// light from the papers around, worked out at half size and fetched back so
// that it keeps to the surface it belongs to
vec4 gather(float z, vec3 nv) {
  if (uGIOn < 0.5) return vec4(0.0, 0.0, 0.0, 1.0);
  vec2 p = gl_FragCoord.xy * uScreen.zw / uScreen.xy - 0.5;
  ivec2 b = ivec2(floor(p)), top = ivec2(uScreen.zw) - 1; vec2 f = p - vec2(b);
  vec4 sum = vec4(0.0); float ws = 0.0;
  for (int i = 0; i < 4; i++) {
    ivec2 o = ivec2(i & 1, i >> 1), c = clamp(b + o, ivec2(0), top);
    vec4 g = texelFetch(uPre, c, 0); if (g.w <= 0.0) continue;
    float w = (o.x == 0 ? 1.0 - f.x : f.x) * (o.y == 0 ? 1.0 - f.y : f.y) + 0.02;
    w *= exp(-abs(g.w - z) * 60.0 / z) * (0.05 + pow(max(dot(g.xyz, nv), 0.0), 8.0)) + 1e-5;
    sum += texelFetch(uGI, c, 0) * w; ws += w;
  }
  return ws > 0.0 ? sum / ws : vec4(0.0, 0.0, 0.0, 1.0);
}
`;

// ro, rd: a ray from somewhere near the table. lod: how soft. The same for the eye and for whatever mirrors the room
export const ROOM = /* glsl */`
uniform sampler2D uView; uniform float uViewOn; uniform vec3 uViewIn, uViewOut, uViewLamp;
float gust(float t) { float g = 0.5 + 0.5 * sin(t * 0.31 + 1.7 * sin(t * 0.13)); return g * g * (3.0 - 2.0 * g); }
vec4 roomLook(vec3 ro, vec3 rd, float lod) {
  const float c = 0.961262, s = 0.275637;                                   // the wall with the window isn't quite across: 16 degrees
  vec3 o = ro - vec3(0.0, 1.45, 2.3), p = vec3(c * o.x + s * o.z, o.y, c * o.z - s * o.x), d = vec3(c * rd.x + s * rd.z, rd.y, c * rd.z - s * rd.x); d += step(abs(d), vec3(1e-5)) * 1e-5;
  vec3 far = (mix(vec3(-18.7, -6.95, -11.9), vec3(21.0, 8.6, 12.0), step(0.0, d)) - p) / d; float t = min(far.x, min(far.y, far.z)); vec3 h = p + d * t;
  vec2 ae = vec2(atan(h.x, -h.z) + 0.279253, atan(h.y, length(h.xz))), q = ae / vec2(2.513274, 1.326450) + 0.5;
  float in_ = smoothstep(0.5, 0.475, abs(q.x - 0.5)) * smoothstep(0.5, 0.47, abs(q.y - 0.5)); if (in_ <= 0.0) return vec4(0.0);
  float T = uTime, G = gust(T); bool wall = far.z <= t && d.z < 0.0;
  // the wind in the trees behind the glass
  float glass = textureLod(uView, q, lod + 3.0).a;
  if (glass > 0.7) {
    float tree = smoothstep(0.2, 1.4, h.y), a = smoothstep(0.7, 0.98, glass) * (0.35 + 0.65 * G);
    q += a * mix(0.0004, 0.0019, tree) * vec2(sin(T * 0.83 + h.x * 1.1) + 0.55 * sin(T * 2.1 + h.x * 5.3 + h.y * 3.9) + 0.25 * sin(T * 4.3 - h.x * 13.0 + h.y * 11.0), 0.45 * sin(T * 1.6 + h.y * 4.1 + h.x * 2.3) + 0.3 * sin(T * 3.7 + h.x * 9.0));
  }
  vec4 v = textureLod(uView, q, lod), near = textureLod(uView, q, max(lod, 5.0));
  // in the dark the eye sees no colours: a lawn at two in the morning is grey, and so is what stands in the window. In the room the lamp may give some back
  float dusk = smoothstep(0.30, 0.06, uViewOut.g) * mix(0.75, 0.92, smoothstep(0.02, 0.25, max(near.a, v.a))); v.rgb = mix(v.rgb, vec3(dot(v.rgb, vec3(0.24, 0.55, 0.21))), dusk); near.rgb = mix(near.rgb, vec3(dot(near.rgb, vec3(0.24, 0.55, 0.21))), dusk);
  // what stands next to the window has the light of the garden on it, and at night everything a little of the lamp's
  vec3 room = uViewIn + (uViewOut * 0.30 - uViewIn * 0.35) * clamp(near.a * 1.6, 0.0, 0.9) + uViewLamp;
  vec3 col = v.rgb * mix(room, uViewOut, v.a);
  if (wall && h.y < 5.95 && h.y > -3.6 && h.x > -5.5 && h.x < 0.6) {
    float rod = smoothstep(0.075, 0.045, abs(h.y - 5.74 - 0.035 * sin(h.x * 1.9))) * smoothstep(-5.45, -5.4, h.x) * smoothstep(0.55, 0.5, h.x); col = mix(col, vec3(0.20, 0.12, 0.065) * room, rod);
    float drop = (5.72 - h.y) / 8.75;
    for (int i = 0; i < 2; i++) {
      // one half is drawn a good way over the glass and moves with every breath of air; the other hangs beside it
      float a = i == 0 ? -5.18 : 0.30, e = i == 0 ? -2.75 + drop * (0.26 * sin(T * 0.47 + drop * 2.6) + 0.95 * G * drop) : -0.62 - drop * (0.14 * sin(T * 0.53 + 1.0 + drop * 2.2) + 0.34 * G * drop), k = (h.x - a) / (e - a), hem = 1.0 + 0.012 * sin(k * 21.0 + T * 0.5) - 0.02 * G * k;
      if (k <= 0.0 || k >= 1.0 || drop < 0.0 || drop > hem) continue;
      float f = 0.5 + 0.5 * cos(k * (i == 0 ? 44.0 : 25.0) + 1.1 * sin(drop * 3.1 + T * 0.42 + k * 5.0) + 0.9 * sin(k * 3.3 - T * 0.23)); f = f * f * (3.0 - 2.0 * f);
      vec3 glow = near.rgb * mix(room, uViewOut, near.a), cloth = glow * mix(0.50, 1.12, f) + room * 0.075;
      col = mix(col, cloth, mix(0.95, 0.60, f) * smoothstep(0.0, 0.012, k) * smoothstep(1.0, 0.992, k) * smoothstep(hem, hem - 0.006, drop));
    }
  }
  return vec4(col, in_ * uViewOn);
}`;

export const FULL_VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
