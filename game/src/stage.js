// The 3D stage: a 16:9 frame, the table, the lights and the render loop.
import * as THREE from 'three';
import { RoomEnvironment } from 'three';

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

// Lighting moods, one per stretch of a life. The room moves through a single day.
const MOODS = {
  morning:   { sun: 0xfff0d8, sunI: 3.0, sunPos: [-3.2, 4.2, 1.6], hemiSky: 0xfdf4e6, hemiGround: 0x5a4a3c, hemiI: 1.25, env: 0.45, lamp: 0, bg: 0x2a231d, exposure: 1.08 },
  noon:      { sun: 0xfffaf0, sunI: 3.4, sunPos: [-1.2, 5.0, 1.8], hemiSky: 0xf4f7fb, hemiGround: 0x5b5044, hemiI: 1.3, env: 0.5, lamp: 0, bg: 0x2b2621, exposure: 1.08 },
  afternoon: { sun: 0xffe7c4, sunI: 2.9, sunPos: [2.6, 4.0, 2.2], hemiSky: 0xf3e6d2, hemiGround: 0x56463a, hemiI: 1.15, env: 0.42, lamp: 0, bg: 0x29211b, exposure: 1.05 },
  golden:    { sun: 0xffb877, sunI: 3.0, sunPos: [3.8, 2.4, 1.4], hemiSky: 0xf0cfa8, hemiGround: 0x4a3428, hemiI: 0.95, env: 0.35, lamp: 0, bg: 0x261b15, exposure: 1.05 },
  lamp:      { sun: 0x8fa3d6, sunI: 0.45, sunPos: [-3.0, 3.0, -1.5], hemiSky: 0x6c789c, hemiGround: 0x241c16, hemiI: 0.5, env: 0.14, lamp: 6.5, bg: 0x13110f, exposure: 1.1 },
  dark:      { sun: 0x6f7fa8, sunI: 0.15, sunPos: [-3.0, 3.0, -1.5], hemiSky: 0x303850, hemiGround: 0x0c0a09, hemiI: 0.12, env: 0.05, lamp: 0, bg: 0x070606, exposure: 0.9 },
};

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

    const sun = this.sun = new THREE.DirectionalLight(MOODS.morning.sun, MOODS.morning.sunI);
    sun.position.set(...MOODS.morning.sunPos);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -2.2; sc.right = 2.2; sc.top = 2.0; sc.bottom = -2.0; sc.near = 0.5; sc.far = 14;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.012;
    sun.shadow.radius = 3;
    scene.add(sun, sun.target);

    // A bedside lamp for the last act.
    const lamp = this.lamp = new THREE.PointLight(0xffc77a, 0, 6, 1.6);
    lamp.position.set(1.9, 1.5, -0.6);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.bias = -0.002;
    scene.add(lamp);

    this.mood = Object.assign({}, MOODS.morning);
    this._buildTable();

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
      ctx.filter = 'saturate(0.5) sepia(0.25) brightness(1.18) contrast(0.9)';
      ctx.drawImage(img, 0, 0);
      t.image = c;
      t.needsUpdate = true;
    }));
    diff.colorSpace = THREE.SRGBColorSpace;
    const nor = wrap(loader.load('assets/tex/wood_nor.jpg'));
    const mat = new THREE.MeshStandardMaterial({ map: diff, normalMap: nor, roughness: 0.78, color: 0xf2e6d6, normalScale: new THREE.Vector2(0.5, 0.5), envMapIntensity: 0.6 });
    const table = this.table = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), mat);
    table.rotation.x = -Math.PI / 2;
    table.receiveShadow = true;
    this.scene.add(table);
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    let fw = w, fh = Math.round(w * 9 / 16);
    if (fh > h) { fh = h; fw = Math.round(h * 16 / 9); }
    Object.assign(this.frame.style, { width: fw + 'px', height: fh + 'px', left: Math.round((w - fw) / 2) + 'px', top: Math.round((h - fh) / 2) + 'px' });
    this.frame.style.setProperty('--u', (fw / 1920).toFixed(5) + 'px');
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(fw, fh, false);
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
      for (const k of ['sunI', 'hemiI', 'env', 'lamp', 'exposure']) m[k] = lerp(from[k], to[k], t);
      for (const k of ['sun', 'hemiSky', 'hemiGround', 'bg']) m[k] = mixHex(from[k], to[k], t);
      m.sunPos = from.sunPos.map((v, i) => lerp(v, to.sunPos[i], t));
      this._applyMood();
    });
  }
  _applyMood() {
    const m = this.mood;
    this.sun.color.set(m.sun); this.sun.intensity = m.sunI; this.sun.position.set(...m.sunPos);
    this.hemi.color.set(m.hemiSky); this.hemi.groundColor.set(m.hemiGround); this.hemi.intensity = m.hemiI;
    this.scene.environmentIntensity = m.env;
    this.lamp.intensity = m.lamp;
    this.scene.background.set(m.bg); this.scene.fog.color.set(m.bg);
    this.renderer.toneMappingExposure = m.exposure;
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

  _tick() {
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
    this.renderer.render(this.scene, this.camera);
  }
}
