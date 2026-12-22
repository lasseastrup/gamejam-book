// A phone is held in the hand, and so is the book in it: tilt it, and you look round the paper.
import * as THREE from 'three';

const D = Math.PI / 180, E = new THREE.Euler(), BACK = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), OUT = new THREE.Vector3(0, 0, 1), S = new THREE.Quaternion(), R = new THREE.Quaternion();
// how the screen is turned in the world, from the three angles a phone gives and the way the picture stands on it.
// Held sideways, those angles jump about; a rotation doesn't
export const turned = (a, b, g, o, q = new THREE.Quaternion()) => q.setFromEuler(E.set(b * D, a * D, -g * D, 'YXZ')).multiply(BACK).multiply(S.setFromAxisAngle(OUT, -o * D));
const soft = (x, lim) => lim * Math.tanh(x / lim);

export class Tilt {
  constructor(hands) { Object.assign(this, { hands, x: 0, y: 0, now: new THREE.Quaternion(), base: null, o: null }); }
  // is there anything to tilt, and may we feel it? (inside another page only if that page lets us)
  get can() {
    if (!('DeviceOrientationEvent' in window) || !matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const P = document.featurePolicy; return P?.allowsFeature ? P.allowsFeature('gyroscope') && P.allowsFeature('accelerometer') : window.top === window.self;
  }
  // an iPhone wants to ask first, and only in the middle of a tap
  async ask() { if (!this.can) return; try { const T = DeviceOrientationEvent; if (T.requestPermission && await T.requestPermission() !== 'granted') return; } catch { return; } this.feel(); }
  feel() {
    if (this.f) return; addEventListener('deviceorientation', this.f = e => {
      if (e.beta === null || e.gamma === null) return; const o = window.orientation ?? screen.orientation?.angle ?? 0; turned(e.alpha ?? 0, e.beta, e.gamma, o, this.now); if (o !== this.o) { this.o = o; this.base = null; } this.base ??= this.now.clone();
    });
  }
  // x, y: how far the eyes go to the side and up, as a share of how far away they are
  tick(dt) {
    if (!this.base || this.hands.held) return;          // while somebody pulls at something, it holds still
    R.copy(this.base).invert().multiply(this.now); const s = R.w < 0 ? -2 : 2, w = Math.abs(R.w), yaw = Math.atan2(R.y * s / 2, w) * 2, pitch = Math.atan2(R.x * s / 2, w) * 2;
    // straight ahead is how it has been held for the last few seconds
    this.base.slerp(this.now, 1 - Math.exp(-dt / (Math.hypot(yaw, pitch) > 0.6 ? 1.2 : 7))); const k = 1 - Math.exp(-dt * 8);
    this.x += (soft(-0.55 * yaw, 0.13) - this.x) * k; this.y += (soft(0.35 * pitch, 0.06) - this.y) * k;
  }
}
