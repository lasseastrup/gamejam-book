// The room behind the book, as it is (only in ultra; the others see it as a blur, room.jpg). A tall window stands between two tree
// trunks, and behind it lies a garden: the trees move in the wind, and so does the thin curtain. What is behind the glass has a light of its own,
// so the evening can be red out there while the room is already dark. The photo was taken from one spot, but the room is a box: a camera that
// moves sees the wall move against it, as it should. What a ray sees of it: ROOM in glsl.js. How the picture was made: tools/room/view.py
import * as THREE from 'three';
import { U } from './material.js';
import { FULL_VERT } from './glsl.js';


const DECODE = /* glsl */`
uniform sampler2D uTex; varying vec2 vUv;
void main() { vec2 p = vec2(vUv.x, 1.0 - vUv.y) * vec2(2048.0, 1080.0); gl_FragColor = vec4(pow(texture(uTex, vec2(p.x, p.y) / vec2(2048.0, 1628.0)).rgb, vec3(3.2)) * 16.0, texture(uTex, vec2(p.x * 0.5, 1088.0 + p.y * 0.5) / vec2(2048.0, 1628.0)).r); }`;

export class View {
  constructor(gfx, url) { this.gfx = gfx; this.ready = this.load(url).catch(() => {}); }      // without it the room is what it is for everybody else
  async load(url) {
    const img = new Image(); img.decoding = 'async'; img.src = url; await img.decode(); if (this.off) return; const G = this.gfx, r = G.r, t = new THREE.Texture(img); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    const rt = this.rt = new THREE.WebGLRenderTarget(2048, 1080, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    const m = new THREE.ShaderMaterial({ vertexShader: FULL_VERT, fragmentShader: DECODE, uniforms: { uTex: { value: t } }, depthTest: false, depthWrite: false }); G.pass(m, rt); r.setRenderTarget(null); m.dispose(); t.dispose(); U.uView.value = rt.texture; U.uViewOn.value = 1;
  }
  dispose() { this.off = true; this.rt?.dispose(); this.rt = null; U.uView.value = null; U.uViewOn.value = 0; }
}
