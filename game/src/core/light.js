// The light of the room. One number, the hour, moves the sun over, brings the
// night, lights the lamp and brings the morning. Turning a page turns the hour.
import * as THREE from 'three';
import { U } from './material.js';

const C = (r, g, b) => new THREE.Color(r, g, b);
const lerp = (a, b, t) => a + (b - a) * t, D = Math.PI / 180;
export const smooth = t => t * t * (3 - 2 * t), clamp01 = t => Math.min(1, Math.max(0, t));

// h: hour. az: where the sun stands (0 behind the book, -90 left, 90 right,
// 180 in front). sun/sky/lamp: colours in light, not in paint.
const DAY = [
  { h: 0,    az: -28, el: 46, sun: C(0.080, 0.112, 0.208), sky: C(0.034, 0.047, 0.090), room: C(0.016, 0.022, 0.044), lamp: 1.0, expo: 1.3, size: 0.05 },
  { h: 4.6,  az: -40, el: 30, sun: C(0.056, 0.080, 0.160), sky: C(0.052, 0.069, 0.129), room: C(0.026, 0.036, 0.066), lamp: 0.8, expo: 1.3, size: 0.05 },
  { h: 6.0,  az: -98, el: 9,  sun: C(0.528, 0.240, 0.128), sky: C(0.198, 0.189, 0.258), room: C(0.150, 0.140, 0.200), lamp: 0.0, expo: 1.2, size: 0.06 },
  { h: 7.2,  az: -98, el: 19, sun: C(1.136, 0.736, 0.440), sky: C(0.378, 0.378, 0.430), room: C(0.420, 0.390, 0.400), lamp: 0.0, expo: 1.05, size: 0.05 },
  { h: 9.0,  az: -108, el: 34, sun: C(1.216, 1.008, 0.784), sky: C(0.533, 0.550, 0.602), room: C(0.760, 0.740, 0.730), lamp: 0.0, expo: 1.0, size: 0.045 },
  { h: 12.0, az: -140, el: 56, sun: C(1.136, 1.040, 0.912), sky: C(0.602, 0.619, 0.671), room: C(0.920, 0.910, 0.900), lamp: 0.0, expo: 1.0, size: 0.045 },
  { h: 15.0, az: 116, el: 42, sun: C(1.200, 1.008, 0.784), sky: C(0.550, 0.559, 0.602), room: C(0.820, 0.780, 0.730), lamp: 0.0, expo: 1.0, size: 0.045 },
  { h: 17.5, az: 100, el: 21, sun: C(1.328, 0.816, 0.432), sky: C(0.396, 0.378, 0.413), room: C(0.560, 0.450, 0.360), lamp: 0.0, expo: 1.05, size: 0.05 },
  { h: 19.0, az: 92, el: 9,   sun: C(0.992, 0.400, 0.160), sky: C(0.249, 0.215, 0.284), room: C(0.250, 0.180, 0.200), lamp: 0.0, expo: 1.15, size: 0.06 },
  { h: 20.0, az: 90, el: 4,   sun: C(0.208, 0.080, 0.064), sky: C(0.120, 0.129, 0.232), room: C(0.070, 0.070, 0.130), lamp: 0.55, expo: 1.25, size: 0.06 },
  { h: 21.5, az: -20, el: 40, sun: C(0.064, 0.088, 0.176), sky: C(0.043, 0.057, 0.107), room: C(0.020, 0.027, 0.052), lamp: 1.0, expo: 1.3, size: 0.05 },
  { h: 24,   az: -28, el: 46, sun: C(0.080, 0.112, 0.208), sky: C(0.034, 0.047, 0.090), room: C(0.016, 0.022, 0.044), lamp: 1.0, expo: 1.3, size: 0.05 },
];
const blank = () => ({ az: 0, el: 40, sun: C(0, 0, 0), sky: C(0, 0, 0), room: C(0, 0, 0), lamp: 0, expo: 1, size: 0.05,
  lampAt: new THREE.Vector3(1.35, 1.25, 0.35), lampAim: new THREE.Vector3(-0.1, 0.1, 0), lampCol: C(1.5, 0.92, 0.46), leaf: 0.35, tall: 0, air: 1, rain: 0, bloom: 0.055, vig: 0.42, sat: 1.04 });

export function dayAt(hour, out = blank()) {
  const h = ((hour % 24) + 24) % 24;
  let i = 0; while (i < DAY.length - 2 && DAY[i + 1].h <= h) i++;
  const a = DAY[i], b = DAY[i + 1], t = smooth((h - a.h) / (b.h - a.h));
  let da = b.az - a.az; if (da < -180) da += 360; if (da > 180) da -= 360;
  // moon and sun hand over in the dark, so nothing is seen to jump
  const swap = Math.abs(da) > 58 && (a.sun.r < 0.3 || b.sun.r < 0.3);
  const dip = swap ? Math.pow(Math.abs(t * 2 - 1), 1.5) : 1;
  out.az = swap ? (t < 0.5 ? a.az : b.az) : a.az + da * t; out.el = swap ? (t < 0.5 ? a.el : b.el) : lerp(a.el, b.el, t);
  out.sun.lerpColors(a.sun, b.sun, t).multiplyScalar(dip);
  out.sky.lerpColors(a.sky, b.sky, t); out.room.lerpColors(a.room, b.room, t);
  out.lamp = lerp(a.lamp, b.lamp, t); out.expo = lerp(a.expo, b.expo, t); out.size = lerp(a.size, b.size, t);
  return out;
}
// a page can ask for its own light on top of the hour's
export function mixLight(a, b, t, out = blank()) {
  let da = b.az - a.az; if (da < -180) da += 360; if (da > 180) da -= 360;
  out.az = a.az + da * t; for (const k of ['el', 'lamp', 'expo', 'size', 'leaf', 'tall', 'air', 'rain', 'bloom', 'vig', 'sat']) out[k] = lerp(a[k], b[k], t);
  for (const k of ['sun', 'sky', 'room', 'lampCol']) out[k].lerpColors(a[k], b[k], t);
  out.lampAt.lerpVectors(a.lampAt, b.lampAt, t); out.lampAim.lerpVectors(a.lampAim, b.lampAim, t);
  return out;
}
export function lightFor(hour, own) {
  const l = dayAt(hour);
  if (own) for (const [k, v] of Object.entries(own)) { if (Array.isArray(v)) l[k].isVector3 ? l[k].set(...v) : l[k].setRGB(...v); else l[k] = v; }
  return l;
}

// between two of a page's own lights
export const between = (a, b, t) => { const o = {}; for (const k in a) { const q = b[k] ?? a[k]; o[k] = Array.isArray(a[k]) ? a[k].map((x, i) => lerp(x, q[i], t)) : lerp(a[k], q, t); } return o; };

export async function loadRoom(url) {
  const img = new Image(); img.decoding = 'async'; img.src = url; await img.decode();
  const w = img.width, h = img.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, w, h).data, data = new Uint16Array(w * h * 4), sh = Array.from({ length: 9 }, () => new THREE.Vector3());
  const lut = Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 3.2) * 16);
  for (let y = 0; y < h; y++) {
    const lat = (0.5 - (y + 0.5) / h) * Math.PI, dw = Math.cos(lat) * (Math.PI / h) * (2 * Math.PI / w), ny = Math.sin(lat);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4, r = lut[px[i]], gg = lut[px[i + 1]], b = lut[px[i + 2]];
      data[o] = THREE.DataUtils.toHalfFloat(r); data[o + 1] = THREE.DataUtils.toHalfFloat(gg); data[o + 2] = THREE.DataUtils.toHalfFloat(b); data[o + 3] = 15360;
      const a = ((x + 0.5) / w - 0.5) * 2 * Math.PI, nx = Math.cos(lat) * Math.cos(a), nz = Math.cos(lat) * Math.sin(a);
      const Y = [0.282095, 0.488603 * ny, 0.488603 * nz, 0.488603 * nx, 1.092548 * nx * ny, 1.092548 * ny * nz, 0.315392 * (3 * nz * nz - 1), 1.092548 * nx * nz, 0.546274 * (nx * nx - ny * ny)];
      for (let k = 0; k < 9; k++) { sh[k].x += r * Y[k] * dw; sh[k].y += gg * Y[k] * dw; sh[k].z += b * Y[k] * dw; }
    }
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  U.uEnv.value = t;
  return sh;
}

const WHITE = 1.0;
export class Light {
  constructor(gfx, sh) { this.gfx = gfx; this.base = sh; this.turn = 0; this.now = blank(); this.t = 0; this.flicker = 0; }
  // turn the room so its window stands where the sun comes in
  apply(l) {
    const g = this.gfx, el = l.el * D, az = l.az * D; this.now = l;
    U.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    { const g = (l.sun.r + l.sun.g + l.sun.b) / 3; U.uSunColor.value.setRGB(lerp(l.sun.r, g, 0.22), lerp(l.sun.g, g, 0.22), lerp(l.sun.b, g, 0.22)).multiplyScalar(0.84); } U.uSunInfo.value.w = l.size * 2;
    U.uSunOn.value = Math.max(l.sun.r, l.sun.g, l.sun.b) > 0.004 ? 1 : 0;
    // the sky colour, shaped by the room: mostly soft, a little from the window
    const s = U.uSH.value, b = this.base, m = (b[0].x + b[0].y + b[0].z) / 3 * 0.886227 / Math.PI;
    for (let k = 0; k < 9; k++) {
      const grey = (b[k].x + b[k].y + b[k].z) / 3, sat = 0.35, soft = k === 0 ? 1 : k < 4 ? 0.62 : 0.4;
      s[k].set(lerp(grey, b[k].x, sat) * l.sky.r, lerp(grey, b[k].y, sat) * l.sky.g, lerp(grey, b[k].z, sat) * l.sky.b).multiplyScalar(soft / m * WHITE * 0.74);
    }
    const bk = 0.24; U.uBounce.value.setRGB(l.sky.r * bk + l.sun.r * 0.11, l.sky.g * bk + l.sun.g * 0.105, l.sky.b * bk + l.sun.b * 0.10);
    const lp = l.lamp; U.uLampOn.value = lp > 0.003 ? 1 : 0; U.uLampPos.value.copy(l.lampAt); g.lampAim.copy(l.lampAim); U.uLampColor.value.copy(l.lampCol).multiplyScalar(lp * (1 + this.flicker));
    g.sky.material.uniforms.uGain.value.copy(l.room).multiplyScalar(0.8); U.uEnvGain.value = (l.room.r + l.room.g + l.room.b) / 3 * 0.8 + 0.02;
    // the room as ultra shows it (view.js): the garden behind the glass is as bright as the day out there, and after dark a good deal darker than the paper, moon or not; the lamp reaches the walls a little
    U.uViewIn.value.copy(l.room).multiplyScalar(0.8); { const w = 0.06 + 0.29 * clamp01((l.sun.r / Math.max(l.sun.b, 1e-4) - 0.6) / 0.4); U.uViewOut.value.setRGB(l.sky.r * 0.9 + l.sun.r * w, l.sky.g * 0.9 + l.sun.g * w, l.sky.b * 0.9 + l.sun.b * w).multiplyScalar(0.9 - 0.5 * l.lamp); } U.uViewOut.value.multiplyScalar(0.4 + 0.6 * smooth(clamp01(U.uViewOut.value.g / 0.35))); U.uViewLamp.value.copy(l.lampCol).multiplyScalar(lp * 0.012);
    U.uCookie.value.x = l.leaf; U.uCookie.value.w = l.tall; g.look.air = l.air; g.look.expo = l.expo; g.look.bloom = l.bloom; g.look.vig = l.vig; g.look.sat = l.sat;
  }
  tick(dt) { this.t += dt; U.uCookie.value.z = this.t; U.uTime.value = this.t; }
}
export { blank as blankLight };
