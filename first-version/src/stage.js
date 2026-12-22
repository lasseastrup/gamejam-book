// The 3D stage: a 16:9 frame, the table, the lights and the render loop.
import * as THREE from 'three';
import { RoomEnvironment } from 'three';
import { HDRLoader } from 'three/addons/HDRLoader.js';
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
  morning:   { sun: 0xffe4c4, sunI: 4.3, sunPos: [-2.4, 2.9, 2.7], hemiSky: 0xf7e6cf, hemiGround: 0x3b2a1f, hemiI: 0.68, env: 0.3, lamp: 0, bg: 0x1d140e, exposure: 1.04, glow: 0.14, skyTop: 0xcfe0ee, skyLow: 0xfbe2c6, skyI: 2.2, fairy: 0.35, room: 0.55 },
  noon:      { sun: 0xfff0dc, sunI: 4.4, sunPos: [-0.9, 3.6, 2.7], hemiSky: 0xf2eadb, hemiGround: 0x3e2e22, hemiI: 0.74, env: 0.34, lamp: 0, bg: 0x1e160f, exposure: 1.03, glow: 0.12, skyTop: 0xb7d4ee, skyLow: 0xedf3f6, skyI: 2.6, fairy: 0.25, room: 0.62 },
  afternoon: { sun: 0xffd6a6, sunI: 4.4, sunPos: [2.3, 2.9, 2.6], hemiSky: 0xf3dbbb, hemiGround: 0x3a281c, hemiI: 0.66, env: 0.28, lamp: 0, bg: 0x1c130d, exposure: 1.04, glow: 0.15, skyTop: 0xc5d6e6, skyLow: 0xf6d9b8, skyI: 2.3, fairy: 0.4, room: 0.55 },
  golden:    { sun: 0xffb26e, sunI: 4.8, sunPos: [3.0, 2.2, 2.4], hemiSky: 0xf1c99d, hemiGround: 0x34211a, hemiI: 0.58, env: 0.24, lamp: 0, bg: 0x1a110b, exposure: 1.05, glow: 0.18, skyTop: 0xeab089, skyLow: 0xffc47c, skyI: 2.5, fairy: 0.8, room: 0.48 },
  lamp:      { sun: 0x8f9fd0, sunI: 1.1, sunPos: [-2.5, 2.8, 1.4], hemiSky: 0x7a6c8a, hemiGround: 0x1c140f, hemiI: 0.5, env: 0.12, lamp: 9, bg: 0x0e0b09, exposure: 1.1, glow: 0.22, skyTop: 0x1a2747, skyLow: 0x334067, skyI: 0.45, fairy: 1.4, room: 0.3 },
  dark:      { sun: 0x6f7fa8, sunI: 0.25, sunPos: [-2.6, 2.9, -0.4], hemiSky: 0x303850, hemiGround: 0x0c0a09, hemiI: 0.12, env: 0.05, lamp: 0, bg: 0x070606, exposure: 0.9, glow: 0.1, skyTop: 0x0a0f1e, skyLow: 0x141a2b, skyI: 0.2, fairy: 0.45, room: 0.12 },
};
const SUN_DIST = 7.5;   // how far off the window light sits (it's a spotlight with a window in it)
const SUN_AIM = new THREE.Vector3(0, 0, -0.1);   // where its beam is centred: the middle of the open book
const _sunDir = new THREE.Vector3();

// The sun's cookie. The light comes in through a window, so it falls in panes:
// the glazing bars throw soft shadows across the table and the book, and the
// whole of it fades at the edges into the dimmer room.
function windowCookie() {
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, S, S);
  // a sash window of small panes: their bars throw a soft lattice of shadow
  // over the table and the book
  ctx.filter = `blur(${Math.round(S * 0.008)}px)`;
  ctx.fillStyle = '#fff';
  const n = 4, a = 0.16, b = 0.84, bar = 0.02, step = (b - a) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x0 = a + i * step + bar / 2, y0 = a + j * step + bar / 2;
    ctx.fillRect(x0 * S, y0 * S, (step - bar) * S, (step - bar) * S);
  }
  // light scatters a little into the shadows of the bars
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(0.15 * S, 0.15 * S, 0.7 * S, 0.7 * S);
  // and it fades toward the edge of the beam
  ctx.globalCompositeOperation = 'multiply';
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#fff'); g.addColorStop(0.8, '#9a9a9a'); g.addColorStop(1, '#303030');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return c;
}

// A canvas with a gradient down it (for the sky in the window).
function skyCanvas() {
  const c = document.createElement('canvas');
  c.width = 8; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#fff'); g.addColorStop(1, '#000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 8, 256);
  return c;
}

// Soft plaster: a warm wall with a little mottle in it.
function plasterCanvas() {
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * S, y = Math.random() * S, r = 4 + Math.random() * 22;
    ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '120,100,80' : '255,250,240'},${0.015 + Math.random() * 0.03})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  return c;
}

// Folds of a curtain, lit from the side: light and shade down its length.
function curtainCanvas() {
  const W = 256, c = document.createElement('canvas');
  c.width = W; c.height = 8;
  const ctx = c.getContext('2d');
  for (let x = 0; x < W; x++) {
    const v = 0.78 + 0.22 * Math.sin(x / W * Math.PI * 2 * 7) * Math.sin(x / W * Math.PI * 2 * 2.3 + 1);
    const k = Math.round(255 * v);
    ctx.fillStyle = `rgb(${k},${k},${k})`;
    ctx.fillRect(x, 0, 1, 8);
  }
  return c;
}

// The dust in the air: motes that drift, and only show where the window's
// light falls on them (they look up the sun's cookie). Near and far ones are
// out of focus, so they're bigger and fainter.
const MOTE_VERT = /* glsl */`
uniform float uTime, uScale, uFocus, uAperture;
uniform mat4 uLightMat;
uniform sampler2D uCookie;
attribute float seed;
varying float vBright;
void main() {
  vec3 p = position;
  float t = uTime;
  p.x += sin(t * 0.071 + seed * 61.0) * 0.22 + sin(t * 0.23 + seed * 17.0) * 0.04;
  p.z += cos(t * 0.053 + seed * 41.0) * 0.22;
  p.y = mod(p.y + t * (0.012 + 0.02 * fract(seed * 7.3)) + sin(t * 0.11 + seed * 9.0) * 0.05, 1.9) + 0.03;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vec4 lp = uLightMat * wp;
  vec2 uv = lp.xy / lp.w * 0.5 + 0.5;
  float inBeam = step(0.0, lp.w) * step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  float lit = texture2D(uCookie, uv).r * inBeam;
  vec4 mv = viewMatrix * wp;
  float z = -mv.z;
  float coc = abs(z - uFocus) / z * uAperture;
  float twinkle = 0.65 + 0.35 * sin(t * (1.3 + fract(seed * 13.0)) + seed * 30.0);
  vBright = lit * twinkle / (1.0 + coc * coc * 6.0);
  gl_PointSize = (3.2 + coc * 26.0) * uScale / z;
  gl_Position = projectionMatrix * mv;
}`;
const MOTE_FRAG = /* glsl */`
uniform vec3 uColor;
varying float vBright;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.12, length(q)) * vBright;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor * a, a);
}`;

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
    scene.fog = new THREE.Fog(MOODS.morning.bg, 7, 26);

    const pm = new THREE.PMREMGenerator(r);
    this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = this.envTex;
    // then a real room's light, for what shines (the gold on the cover, the
    // varnish on the table): a photographed interior (Poly Haven, CC0)
    // the room's reflections: a small, warm-graded HDRI ("Kiara Interior", Poly
    // Haven, CC0), kept as base64 text so that any static host will serve it
    fetch('assets/room/kiara_interior-warm.hdr.b64.txt').then(r => r.ok ? r.text() : Promise.reject(new Error(r.status))).then(b64 => {
      const bin = atob(b64.trim()), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const d = new HDRLoader().parse(bytes.buffer);
      const t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type);
      Object.assign(t, { colorSpace: d.colorSpace, minFilter: d.minFilter, magFilter: d.magFilter, generateMipmaps: false, flipY: d.flipY, mapping: THREE.EquirectangularReflectionMapping });
      t.needsUpdate = true;
      const env = pm.fromEquirectangular(t).texture;
      t.dispose();
      scene.environment = env;
      scene.environmentRotation.set(0, 2.2, 0);
      this.envTex = env;
    }).catch(e => console.warn('room reflections:', e.message));
    scene.environmentIntensity = MOODS.morning.env;

    this.camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 40);
    this.camPose = { pos: new THREE.Vector3(0, 2.6, 2.55), look: new THREE.Vector3(0, 0.05, -0.02) };
    this.camera.position.copy(this.camPose.pos);
    this.camera.lookAt(this.camPose.look);

    this.hemi = new THREE.HemisphereLight(MOODS.morning.hemiSky, MOODS.morning.hemiGround, MOODS.morning.hemiI);
    scene.add(this.hemi);

    // the sun, through a window: a spotlight far off, with the window as its cookie
    const sun = this.sun = new THREE.SpotLight(MOODS.morning.sun, MOODS.morning.sunI, 0, 0.5, 0.2, 0);
    const cookie = windowCookie();
    sun.map = new THREE.CanvasTexture(cookie);
    sun.map.colorSpace = THREE.SRGBColorSpace;
    // how bright the window's light is across its beam, to see where its bars fall (lightShiftFor)
    const px = cookie.getContext('2d').getImageData(0, 0, cookie.width, cookie.height).data;
    this.cookie = { S: cookie.width, lum: Uint8Array.from({ length: cookie.width * cookie.height }, (_, i) => px[i * 4]) };
    this.sunShift = new THREE.Vector3();   // how far the beam has been slid along the table
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 3; sun.shadow.camera.far = 14;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.01;
    sun.shadow.radius = 4;
    sun.target.position.copy(SUN_AIM);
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
    this._buildRoom();
    this._buildMotes();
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
    // its far edge, where the table stops and the room begins
    const edgeMat = mat.clone();
    edgeMat.color = new THREE.Color(0x8a6a52);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(14, 0.24, 0.06), edgeMat);
    edge.position.set(0, -0.12, -4.5);
    this.scene.add(edge);
  }

  // The room behind the table, all of it out of focus: a plastered wall with a
  // tall window (its sky follows the time of day), linen curtains, a shelf of
  // books with a plant, and a string of fairy lights.
  _buildRoom() {
    const room = this.room = new THREE.Group();
    this.scene.add(room);
    this.roomMats = [];
    const std = (color, o = {}) => {
      const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.92, metalness: 0 }, o));
      m.userData.base = new THREE.Color(color);
      this.roomMats.push(m);
      return m;
    };
    const box = (w, h, d, m, x, y, z, ry = 0) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(x, y, z); b.rotation.y = ry;
      room.add(b);
      return b;
    };
    const FLOOR = -3.8, WZ = -7.4;
    const plaster = new THREE.CanvasTexture(plasterCanvas());
    plaster.colorSpace = THREE.SRGBColorSpace;
    plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping; plaster.repeat.set(5, 3);
    const wall = std(0xc9b293, { map: plaster });
    // the wall, round a window opening
    const W0 = -5.4, W1 = -1.0, B = -1.4, T = 5.2;
    const rect = (x0, x1, y0, y1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), wall); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, WZ); room.add(m); };
    rect(-18, W0, FLOOR, 12); rect(W1, 18, FLOOR, 12); rect(W0, W1, T, 12); rect(W0, W1, FLOOR, B);
    // the reveal round the opening, and the sill
    const D = 0.36;
    box(0.04, T - B, D, wall, W0, (B + T) / 2, WZ - D / 2); box(0.04, T - B, D, wall, W1, (B + T) / 2, WZ - D / 2);
    box(W1 - W0, 0.04, D, wall, (W0 + W1) / 2, T, WZ - D / 2);
    const paint = std(0xf1ebe1, { roughness: 0.6 });
    box(W1 - W0 + 0.5, 0.1, D + 0.22, paint, (W0 + W1) / 2, B - 0.05, WZ - D / 2 + 0.11);
    // the view: sky over a line of trees, as bright as the hour
    const vc = document.createElement('canvas');
    vc.width = 64; vc.height = 256;
    const vx = vc.getContext('2d');
    vx.fillStyle = '#fff'; vx.fillRect(0, 0, 64, 256);
    vx.fillStyle = 'rgba(0,0,0,0.72)';
    for (let i = 0; i < 9; i++) { vx.beginPath(); vx.arc(i * 8 + (i % 2) * 3, 214 - (i % 3) * 9, 16 + (i % 4) * 4, 0, Math.PI * 2); vx.fill(); }
    vx.fillRect(0, 214, 64, 42);
    const viewTex = new THREE.CanvasTexture(vc);
    const skyGeo = new THREE.PlaneGeometry(W1 - W0, T - B, 1, 2);
    skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(skyGeo.attributes.position.count * 3).fill(1), 3));
    this.sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ map: viewTex, vertexColors: true, fog: false }));
    this.sky.position.set((W0 + W1) / 2, (B + T) / 2, WZ - D - 0.02);
    room.add(this.sky);
    // the frame and its glazing bars
    const fw = 0.13, mid = (W0 + W1) / 2;
    for (const [w, h, x, y] of [[fw, T - B, W0 + fw / 2, (B + T) / 2], [fw, T - B, W1 - fw / 2, (B + T) / 2], [W1 - W0, fw, mid, T - fw / 2], [W1 - W0, fw, mid, B + fw / 2],
      [0.09, T - B, mid, (B + T) / 2], [W1 - W0, 0.08, mid, 0.9], [W1 - W0, 0.08, mid, 3.1]]) box(w, h, 0.07, paint, x, y, WZ - D + 0.06);
    // linen curtains, gathered in folds either side
    const ct = new THREE.CanvasTexture(curtainCanvas());
    ct.colorSpace = THREE.SRGBColorSpace;
    const linen = std(0xe2cdb3, { map: ct, side: THREE.DoubleSide, roughness: 0.96 });
    for (const [x0, x1] of [[W0 - 1.1, W0 + 0.5], [W1 - 0.5, W1 + 1.1]]) {
      const g = new THREE.PlaneGeometry(x1 - x0, 8.6, 40, 1);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.09 * Math.sin(pos.getX(i) * 13) + 0.04 * Math.sin(pos.getX(i) * 31));
      g.computeVertexNormals();
      const c = new THREE.Mesh(g, linen);
      c.position.set((x0 + x1) / 2, B + 4.4 - 0.15, WZ + 0.16);
      room.add(c);
    }
    box(7.4, 0.06, 0.06, std(0x6b5644, { roughness: 0.5 }), mid, B + 8.7, WZ + 0.2);
    // a shelf of books, and a plant
    const wood = std(0x7a5a40, { roughness: 0.7 });
    const colours = [0x8c3b32, 0xc49a4a, 0x3f6b6b, 0xe6dcc8, 0x2f3f5c, 0x8a9a6b, 0xb8643f, 0x5a4a6a, 0xd8c39a, 0x6d2f2a];
    for (const y of [-0.75, 1.15]) {
      box(4.6, 0.12, 0.8, wood, 3.9, y, WZ + 0.42);
      let x = 1.75, k = Math.round((y + 2) * 7);
      while (x < 5.6) {
        const w = 0.16 + ((k * 37) % 13) / 70, h = 0.72 + ((k * 53) % 11) / 30;
        const b = box(w, h, 0.56, std(colours[k % colours.length], { roughness: 0.8 }), x + w / 2, y + 0.06 + h / 2, WZ + 0.4);
        if (k % 7 === 3) { b.rotation.z = -0.22; b.position.x += 0.08; x += 0.12; }
        x += w + 0.015; k++;
        if (k % 5 === 0) x += 0.5;
      }
    }
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.42, 20), std(0xb86e4b, { roughness: 0.85 }));
    pot.position.set(5.75, -0.48, WZ + 0.45);
    room.add(pot);
    const leaf = std(0x557a4a, { roughness: 0.8 });
    for (let i = 0; i < 9; i++) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.2 + (i % 3) * 0.05, 12, 8), leaf);
      l.scale.set(1, 0.55, 1);
      l.position.set(5.75 + Math.cos(i * 2.4) * 0.3, -0.12 + (i % 4) * 0.16, WZ + 0.45 + Math.sin(i * 2.4) * 0.2);
      room.add(l);
    }
    // fairy lights, along the shelf and draped across the bottom of the window
    this.fairyMat = new THREE.MeshBasicMaterial({ color: 0xffb25e, fog: false });
    const bulb = new THREE.SphereGeometry(0.045, 10, 8);
    const string = (x0, x1, y, sag, z, n) => {
      for (let i = 0; i <= n; i++) {
        const t = i / n, b = new THREE.Mesh(bulb, this.fairyMat);
        b.position.set(x0 + (x1 - x0) * t, y - sag * 4 * t * (1 - t) + Math.sin(i * 1.7) * 0.03, z);
        room.add(b);
      }
    };
    string(1.6, 3.9, 1.05, 0.35, WZ + 0.84, 9); string(3.9, 6.1, 1.05, 0.3, WZ + 0.84, 9);
    string(W0 - 0.4, mid, 0.55, 0.55, WZ + 0.3, 10); string(mid, W1 + 0.4, 0.55, 0.5, WZ + 0.3, 10);
    // the floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 16), std(0x4a3426, { roughness: 0.75 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, FLOOR, WZ + 8);
    room.add(floor);
  }

  // Dust in the air of the room, lit where the window's light falls.
  _buildMotes() {
    const N = 240, pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() * 2 - 1) * 2.7;
      pos[i * 3 + 1] = Math.random() * 1.9;
      pos[i * 3 + 2] = -1.5 + Math.random() * 3.6;
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG,
      uniforms: { uTime: { value: 0 }, uScale: { value: 3.4 }, uFocus: { value: 3 }, uAperture: { value: 0.5 }, uLightMat: { value: new THREE.Matrix4() }, uCookie: { value: this.sun.map }, uColor: { value: new THREE.Color() } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.motes = new THREE.Points(g, m);
    this.motes.frustumCulled = false;
    this.scene.add(this.motes);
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
      for (const k of ['sunI', 'hemiI', 'env', 'lamp', 'exposure', 'glow', 'skyI', 'fairy', 'room']) m[k] = lerp(from[k], to[k], t);
      for (const k of ['sun', 'hemiSky', 'hemiGround', 'bg', 'skyTop', 'skyLow']) m[k] = mixHex(from[k], to[k], t);
      m.sunPos = from.sunPos.map((v, i) => lerp(v, to.sunPos[i], t));
      this._applyMood();
    });
  }
  _applyMood() {
    const m = this.mood;
    this.sun.color.set(m.sun); this.sun.intensity = m.sunI;
    this._placeSun();
    this.hemi.color.set(m.hemiSky); this.hemi.groundColor.set(m.hemiGround); this.hemi.intensity = m.hemiI;
    this.scene.environmentIntensity = m.env;
    // the window's sky, the fairy lights, and how much light the room has
    const sc = this.sky.geometry.attributes.color, top = new THREE.Color(m.skyTop), low = new THREE.Color(m.skyLow);
    for (let i = 0; i < sc.count; i++) {
      const y = this.sky.geometry.attributes.position.getY(i), k = y > 0.1 ? 1 : y < -0.1 ? 0 : 0.5;
      const c = low.clone().lerp(top, k).multiplyScalar(m.skyI);
      sc.setXYZ(i, c.r, c.g, c.b);
    }
    sc.needsUpdate = true;
    this.fairyMat.color.set(0xffb25e).multiplyScalar(2.2 * m.fairy);
    for (const rm of this.roomMats) rm.color.copy(rm.userData.base).multiplyScalar(m.room);
    this.motes.material.uniforms.uColor.value.set(m.sun).multiplyScalar(0.3 * m.sunI);
    this.lamp.intensity = m.lamp;
    this.lamp.castShadow = m.lamp > 0.05;      // a cube of shadow maps: only while the lamp is on
    this.scene.background.set(m.bg);
    // a little haze in the air of the room
    this.scene.fog.color.set(m.bg).lerp(new THREE.Color(m.hemiSky), 0.22);
    this.renderer.toneMappingExposure = m.exposure;
    this.post.u.exposure.value = m.exposure;
    this.post.u.glow.value = m.glow ?? 0.15;
  }

  // The sun's beam: from where the mood has it, slid along the table by sunShift.
  _placeSun() {
    this.sun.target.position.copy(SUN_AIM).add(this.sunShift);
    this.sun.position.copy(this.sun.target.position).add(_sunDir.set(...this.mood.sunPos).normalize().multiplyScalar(SUN_DIST));
  }

  // Where to lay the window's light so the shadows of its glazing bars fall
  // between the things that matter on a page, not across them, the way a
  // photographer shifts a book in the light from a window. keys: [{ p (a world
  // point), w (how much it matters) }]; mood: the light it will be in (where its
  // sun is). Returns how far to slide the beam along the table: never more than
  // a pane or so, and no further than it needs to.
  lightShiftFor(keys, mood) {
    if (!keys.length) return new THREE.Vector3();
    const sunPos = (MOODS[mood] || this.mood).sunPos;
    const cam = this._aimCam ||= new THREE.PerspectiveCamera();
    cam.fov = THREE.MathUtils.radToDeg(2 * this.sun.angle); cam.aspect = 1;
    cam.near = this.sun.shadow.camera.near; cam.far = this.sun.shadow.camera.far;
    cam.updateProjectionMatrix();
    cam.position.set(...sunPos).normalize().multiplyScalar(SUN_DIST).add(SUN_AIM);
    cam.lookAt(SUN_AIM);
    cam.updateMatrixWorld();
    // the window's projection (as the light's own camera has it), row by row
    const e = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements;
    const { S, lum } = this.cookie, n = keys.length;
    const kx = new Float32Array(n), ky = new Float32Array(n), kz = new Float32Array(n), kw = new Float32Array(n);
    let W = 0;
    keys.forEach((k, i) => { kx[i] = k.p.x; ky[i] = k.p.y; kz[i] = k.p.z; kw[i] = k.w; W += k.w; });
    // Sliding the beam by s lights a point p the way it now lights p - s, so one
    // projection does for every slide tried.
    const score = (sx, sz) => {
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const x = kx[i] - sx, y = ky[i], z = kz[i] - sz;
        const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
        const u = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w * 0.5 + 0.5;
        const v = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w * 0.5 + 0.5;
        if (u > 0 && u < 1 && v > 0 && v < 1) sum += kw[i] * lum[((1 - v) * S | 0) * S + (u * S | 0)];
      }
      // the light on what matters, and a little against sliding the beam far
      return sum / (255 * W) - 0.06 * Math.hypot(sx, sz);
    };
    let bx = 0, bz = 0, best = score(0, 0);
    for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) {
      const sc = score(i * 0.1, j * 0.1);
      if (sc > best + 1e-6) { best = sc; bx = i * 0.1; bz = j * 0.1; }
    }
    for (const step of [0.04, 0.015]) {
      const cx = bx, cz = bz;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        const sc = score(cx + i * step, cz + j * step);
        if (sc > best + 1e-6) { best = sc; bx = cx + i * step; bz = cz + j * step; }
      }
    }
    return new THREE.Vector3(bx, 0, bz);
  }
  // Slide the window's beam to a shift (from lightShiftFor) over dur seconds.
  slideLight(to, dur = 0) {
    const from = this.sunShift.clone(), tw = this._sliding = {};
    return this.animate(dur, t => {
      if (this._sliding !== tw) return;          // a newer slide has taken over
      this.sunShift.lerpVectors(from, to, t);
      this._placeSun();
    });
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
    // the dust looks up the window's light; the lens focuses on the book
    const focus = this.camera.position.distanceTo(this.camPose.look);
    const mu = this.motes.material.uniforms, sc = this.sun.shadow.camera;
    mu.uTime.value = this.time;
    mu.uLightMat.value.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse);
    mu.uFocus.value = focus;
    mu.uScale.value = 3.4 * this.renderer.getPixelRatio() * this.height / 720;
    this.post.setLens(this.camera, focus);
    this.post.render(this.scene, this.camera, this.time);
  }
}
