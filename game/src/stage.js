// The 3D stage: a 16:9 frame, the table, the lights and the render loop.
import * as THREE from 'three';
import { RoomEnvironment } from 'three';
import { Post } from './post.js';

export const ease = {
  linear: t => t,
  in: t => t * t * t,
  out: t => 1 - Math.pow(1 - t, 3),
  inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  pop: t => { const c4 = (2 * Math.PI) / 3; return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 9 - 0.75) * c4) + 1; },
  sine: t => -(Math.cos(Math.PI * t) - 1) / 2,
};

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Lighting moods, one per stretch of a life. The room moves through a single
// day: a low sun comes in through a window at the front, so the book stands in
// warm light with long soft shadows, and the window lays bright panes across
// the table. At night the window gives cool moonlight and a lamp is warm.
// sunPos: where the light comes from (the window), as a direction from the book.
const MOODS = {
  morning:   { sun: 0xffe4c4, sunI: 3.4, sunPos: [-2.4, 2.9, 2.7], hemiSky: 0xf7e6cf, hemiGround: 0x3b2a1f, hemiI: 1.0, env: 0.3, lamp: 0, bg: 0x1d140e, exposure: 1.04, glow: 0.14 },
  noon:      { sun: 0xfff0dc, sunI: 3.5, sunPos: [-0.9, 3.6, 2.7], hemiSky: 0xf2eadb, hemiGround: 0x3e2e22, hemiI: 1.05, env: 0.34, lamp: 0, bg: 0x1e160f, exposure: 1.03, glow: 0.12 },
  afternoon: { sun: 0xffd6a6, sunI: 3.5, sunPos: [2.3, 2.9, 2.6], hemiSky: 0xf3dbbb, hemiGround: 0x3a281c, hemiI: 0.95, env: 0.28, lamp: 0, bg: 0x1c130d, exposure: 1.04, glow: 0.15 },
  golden:    { sun: 0xffb26e, sunI: 3.8, sunPos: [3.0, 2.2, 2.4], hemiSky: 0xf1c99d, hemiGround: 0x34211a, hemiI: 0.85, env: 0.24, lamp: 0, bg: 0x1a110b, exposure: 1.05, glow: 0.18 },
  lamp:      { sun: 0x8f9fd0, sunI: 1.1, sunPos: [-2.5, 2.8, 1.4], hemiSky: 0x7a6c8a, hemiGround: 0x1c140f, hemiI: 0.5, env: 0.12, lamp: 9, bg: 0x0e0b09, exposure: 1.1, glow: 0.22 },
  dark:      { sun: 0x6f7fa8, sunI: 0.25, sunPos: [-2.6, 2.9, -0.4], hemiSky: 0x303850, hemiGround: 0x0c0a09, hemiI: 0.12, env: 0.05, lamp: 0, bg: 0x070606, exposure: 0.9, glow: 0.1 },
};
const SUN_DIST = 7.5;   // how far off the window light sits (it's a spotlight with a window in it)

// The sun's cookie: a soft pool of light that the book sits in, so the table
// falls away into the dark round it.
function poolCookie() {
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, '#fff'); g.addColorStop(0.56, '#fff'); g.addColorStop(0.8, '#6b6b6b'); g.addColorStop(1, '#2a2a2a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return c;
}

// Light through the panes of a window, lying across the table: long soft bars,
// in two groups either side of the book. Drawn along x (the way the light runs).
function windowPatches() {
  const W = 1024, H = 1024, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const u = W / 9;                      // canvas pixels per world unit (the patch plane is 9 x 9)
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.filter = `blur(${Math.round(u * 0.07)}px)`;
  const bars = (y0, widths, gap, x0, x1, skew) => {
    let y = y0;
    for (const w of widths) {
      ctx.beginPath();
      ctx.moveTo((4.5 + x0) * u, (4.5 + y) * u); ctx.lineTo((4.5 + x1) * u, (4.5 + y + skew) * u);
      ctx.lineTo((4.5 + x1) * u, (4.5 + y + skew + w) * u); ctx.lineTo((4.5 + x0) * u, (4.5 + y + w) * u);
      ctx.closePath(); ctx.fill();
      y += w + gap;
    }
  };
  const fade = ctx.createLinearGradient(0, 0, W, 0);
  fade.addColorStop(0, 'rgba(255,255,255,0)'); fade.addColorStop(0.3, 'rgba(255,255,255,0.9)');
  fade.addColorStop(0.75, 'rgba(255,255,255,1)'); fade.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fade;
  bars(-2.7, [0.42, 0.42, 0.3], 0.07, -4.2, 4.2, 0.25);   // one window, three panes
  bars(1.5, [0.5, 0.5], 0.08, -4.2, 4.2, -0.2);           // and another
  return c;
}

export class Stage {
  constructor(canvas, frame) {
    this.canvas = canvas;
    this.frame = frame;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    // the finish (glow, focus, grade, vignette); #nopost turns it off
    this.post = new Post(r);
    this.post.enabled = !new URLSearchParams(location.hash.slice(1)).has('nopost');
    // Quality steps down on a slow device, and never back up (no flicker):
    // 1 draws at a lower resolution, 2 drops the soft-focus and glow pass.
    this.quality = { level: 0, maxPr: 2, last: 0, since: 0, times: [] };
    this.autoQuality = !new URLSearchParams(location.hash.slice(1)).has('fast');

    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color(MOODS.morning.bg);
    scene.fog = new THREE.Fog(MOODS.morning.bg, 7, 15);

    const pm = new THREE.PMREMGenerator(r);
    this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = this.envTex;
    scene.environmentIntensity = MOODS.morning.env;

    this.camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 40);
    this.camPose = { pos: new THREE.Vector3(0, 2.6, 2.55), look: new THREE.Vector3(0, 0.05, -0.02) };
    this.camera.position.copy(this.camPose.pos);
    this.camera.lookAt(this.camPose.look);

    this.hemi = new THREE.HemisphereLight(MOODS.morning.hemiSky, MOODS.morning.hemiGround, MOODS.morning.hemiI);
    scene.add(this.hemi);

    // the sun, through a window: a spotlight far off, with the window as its cookie
    const sun = this.sun = new THREE.SpotLight(MOODS.morning.sun, MOODS.morning.sunI, 0, 0.5, 0.2, 0);
    sun.map = new THREE.CanvasTexture(poolCookie());
    sun.map.colorSpace = THREE.SRGBColorSpace;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 3; sun.shadow.camera.far = 14;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.01;
    sun.shadow.radius = 4;
    sun.target.position.set(0, 0, -0.1);
    scene.add(sun, sun.target);

    // A bedside lamp for the last act.
    const lamp = this.lamp = new THREE.PointLight(0xffc77a, 0, 6, 1.6);
    lamp.position.set(1.75, 1.3, 1.45);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.bias = -0.002;
    scene.add(lamp);

    this.mood = Object.assign({}, MOODS.morning);
    this._buildTable();
    this._applyMood();

    this.tweens = [];
    this.updaters = new Set();
    this.clock = new THREE.Clock();
    this.time = 0;
    this.camSway = 1;
    this.speed = 1;
    this.maxDt = 0.05;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    r.setAnimationLoop(() => this._tick());
  }

  _buildTable() {
    const loader = new THREE.TextureLoader();
    const wrap = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 2.2); t.anisotropy = 8; return t; };
    // the wood photo is very red: calm it down on a canvas first
    const diff = wrap(loader.load('assets/tex/wood_diff.jpg', t => {
      const img = t.image;
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d');
      ctx.filter = 'saturate(0.75) sepia(0.3) brightness(0.62) contrast(1.12)';
      ctx.drawImage(img, 0, 0);
      t.image = c;
      t.needsUpdate = true;
    }));
    diff.colorSpace = THREE.SRGBColorSpace;
    const nor = wrap(loader.load('assets/tex/wood_nor.jpg'));
    const mat = new THREE.MeshStandardMaterial({ map: diff, normalMap: nor, roughness: 0.62, color: 0xffffff, normalScale: new THREE.Vector2(0.5, 0.5), envMapIntensity: 0.5 });
    const table = this.table = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), mat);
    table.rotation.x = -Math.PI / 2;
    table.receiveShadow = true;
    this.scene.add(table);
    // the panes of light on the table (added light, so it only ever brightens)
    const pt = new THREE.CanvasTexture(windowPatches());
    pt.colorSpace = THREE.SRGBColorSpace;
    const patch = this.patches = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: pt, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(0, 0.002, -0.1);
    patch.renderOrder = 1;
    this.scene.add(patch);
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    let fw = w, fh = Math.round(w * 9 / 16);
    if (fh > h) { fh = h; fw = Math.round(h * 16 / 9); }
    Object.assign(this.frame.style, { width: fw + 'px', height: fh + 'px', left: Math.round((w - fw) / 2) + 'px', top: Math.round((h - fh) / 2) + 'px' });
    this.frame.style.setProperty('--u', (fw / 1920).toFixed(5) + 'px');
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.maxPr));
    this.renderer.setSize(fw, fh, false);
    const pr = this.renderer.getPixelRatio();
    this.post.setSize(Math.round(fw * pr), Math.round(fh * pr));
    this.width = fw; this.height = fh;
  }

  // ---- tweens: animate(seconds, t => ..., ease) returns a promise
  animate(dur, fn, e = ease.inOut) {
    return new Promise(resolve => {
      if (dur <= 0) { fn(1); resolve(); return; }
      this.tweens.push({ t: 0, dur, fn, e, resolve });
    });
  }
  wait(sec) { return this.animate(sec, () => {}, ease.linear); }
  every(fn) { this.updaters.add(fn); return () => this.updaters.delete(fn); }

  setMood(name, dur = 2.5) {
    const to = MOODS[name];
    if (!to) return Promise.resolve();
    const from = Object.assign({}, this.mood);
    const c = new THREE.Color(), c2 = new THREE.Color();
    const mixHex = (a, b, t) => c.set(a).lerp(c2.set(b), t).getHex();
    return this.animate(dur, t => {
      const m = this.mood;
      for (const k of ['sunI', 'hemiI', 'env', 'lamp', 'exposure', 'glow']) m[k] = lerp(from[k], to[k], t);
      for (const k of ['sun', 'hemiSky', 'hemiGround', 'bg']) m[k] = mixHex(from[k], to[k], t);
      m.sunPos = from.sunPos.map((v, i) => lerp(v, to.sunPos[i], t));
      this._applyMood();
    });
  }
  _applyMood() {
    const m = this.mood;
    this.sun.color.set(m.sun); this.sun.intensity = m.sunI;
    const d = new THREE.Vector3(...m.sunPos).normalize().multiplyScalar(SUN_DIST);
    this.sun.position.copy(this.sun.target.position).add(d);
    this.hemi.color.set(m.hemiSky); this.hemi.groundColor.set(m.hemiGround); this.hemi.intensity = m.hemiI;
    this.scene.environmentIntensity = m.env;
    // the panes run the way the light does, and are as bright as it is warm
    this.patches.rotation.z = Math.atan2(m.sunPos[2], -m.sunPos[0]);
    this.patches.material.color.set(m.sun).multiplyScalar(0.075 * m.sunI);
    this.lamp.intensity = m.lamp;
    this.lamp.castShadow = m.lamp > 0.05;      // a cube of shadow maps: only while the lamp is on
    this.scene.background.set(m.bg); this.scene.fog.color.set(m.bg);
    this.renderer.toneMappingExposure = m.exposure;
    this.post.u.exposure.value = m.exposure;
    this.post.u.glow.value = m.glow ?? 0.15;
  }

  // Move the camera to a pose: { pos: [x,y,z], look: [x,y,z] }
  moveCamera(pose, dur = 1.6) {
    const p0 = this.camPose.pos.clone(), l0 = this.camPose.look.clone();
    const p1 = new THREE.Vector3(...pose.pos), l1 = new THREE.Vector3(...pose.look);
    return this.animate(dur, t => { this.camPose.pos.lerpVectors(p0, p1, t); this.camPose.look.lerpVectors(l0, l1, t); });
  }

  // Screen position (in frame pixels) of a world point.
  toScreen(v) {
    const p = v.clone().project(this.camera);
    return { x: (p.x + 1) / 2 * this.width, y: (1 - p.y) / 2 * this.height, behind: p.z > 1 };
  }

  // Watch real frame times: if the middle frame time of the last 60 is slow
  // (under about 28 frames a second), take a step down. The median shrugs off
  // the odd long frame while a page is being built.
  _watchQuality() {
    const q = this.quality, now = performance.now(), ft = now - (q.last || now);
    q.last = now;
    if (!this.autoQuality || q.level >= 2 || document.hidden || ft <= 0) return;
    if ((q.since += ft) < 2500) return;          // let things settle after a start or a step
    (q.times ||= []).push(ft);
    if (q.times.length < 60) return;
    const med = q.times.slice().sort((x, y) => x - y)[30];
    q.times.length = 0;
    if (med < 36) return;
    q.level++; q.since = 0;
    if (q.level === 1 && (window.devicePixelRatio || 1) > 1.05) { q.maxPr = 1; this.resize(); }
    else { q.level = 2; this.post.enabled = false; }
    console.info('quality step', q.level, 'median frame', med.toFixed(1), 'ms');
  }

  _tick() {
    this._watchQuality();
    // paused (a phone held upright): keep drawing, but time stands still
    const dt = this.paused ? (this.clock.getDelta(), 0) : Math.min(this.clock.getDelta(), this.maxDt) * this.speed;
    this.time += dt;
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      tw.t = Math.min(tw.dur, tw.t + dt);
      tw.fn(tw.e(tw.t / tw.dur));
      if (tw.t >= tw.dur) { this.tweens.splice(i, 1); tw.resolve(); }
    }
    for (const fn of this.updaters) fn(dt, this.time);
    // A slow breath of camera movement, so the scene never feels frozen.
    const s = this.camSway, t = this.time;
    this.camera.position.set(
      this.camPose.pos.x + Math.sin(t * 0.23) * 0.025 * s,
      this.camPose.pos.y + Math.sin(t * 0.31) * 0.015 * s,
      this.camPose.pos.z + Math.cos(t * 0.19) * 0.02 * s);
    this.camera.lookAt(this.camPose.look);
    this.post.render(this.scene, this.camera, this.time);
  }
}
