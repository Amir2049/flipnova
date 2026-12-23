// MIZAN lookdev page: inspect clay assets under lighting presets and camera views.
// URL: lookdev.html?asset=pip,moxie&preset=studio&view=game|close|face|turn&quality=high&anim=idle
import { levelOf } from '../render/levels.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Stage } from '../render/stage.js';
import { clayify, makeClayMaterial, clayGlobals } from '../render/clayMaterial.js';

const q = new URLSearchParams(location.search);
const stage = new Stage(document.getElementById('c'), { level: levelOf(q.get('quality') || 'high'), keep: true });
const S = stage.scene;
stage.applyPreset(q.get('preset') || 'studio');
const ground = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.4, 96, 4), makeClayMaterial({ color: 0x8fbf5a, kind: 'ground', worldSpace: true, scale: 1.6 }));
ground.position.y = -0.2; ground.receiveShadow = true; S.add(ground);
const loader = new GLTFLoader();
const assets = (q.get('asset') || 'pip').split(',');
const models = [];
const plain = q.get('plain') === '1';

async function load() {
  for (let i = 0; i < assets.length; i++) {
    const [file, pick] = assets[i].split(':');          // e.g. props:barrel picks one prop from props.glb
    const g = await loader.loadAsync(`models/${file}.glb`);
    let root = g.scene;
    if (pick) { const o = root.getObjectByName(pick); root = new THREE.Group(); o.position.set(0, 0, 0); root.add(o); }
    if (!plain) clayify(root);
    else root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    root.position.x = (i - (assets.length - 1) / 2) * 0.9;
    S.add(root);
    models.push(root);
  }
  setView(q.get('view') || 'game');
  window.MIZAN_LOOKDEV.ready = true;
}

function setView(v) {
  const cam = stage.camera;
  const views = {
    game: [[0, 7.5, 9.5], [0, 0.4, 0], 26],
    close: [[0.9, 1.3, 2.6], [0, 0.6, 0], 32],
    face: [[0.35, 1.0, 1.15], [0, 0.88, 0], 30],
    back: [[-1.2, 1.4, -2.4], [0, 0.6, 0], 32],
    side: [[2.8, 0.9, 0], [0, 0.6, 0], 30],
  };
  const [p, t, fov] = views[v] || views.game;
  cam.position.set(...p); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(...t);
  stage.finish.uniforms.uBlur.value = v === 'game' ? 2.2 : 0.0;
}

let t = 0;
window.MIZAN_LOOKDEV = {
  ready: false, stage, models, setView,
  setPreset: (n) => stage.applyPreset(n),
  setPost: (on) => { stage.post = on; },
  setDetail: (v) => { clayGlobals.uDetailMul.value = v; },
  rotate: (a) => models.forEach((m) => (m.rotation.y = a)),
  /** Clay Visual Inspector metrics for the current view: renders with and without the models to get an
   *  object mask, then measures the object's pixels. Numbers are clues for a human reviewer, not verdicts. */
  measure() {
    const r = stage.renderer, cv = r.domElement, W = 320, H = Math.round(320 * cv.height / cv.width);
    const grab = () => { stage.render(0, t); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(cv, 0, 0, W, H); return x.getImageData(0, 0, W, H).data; };
    models.forEach((m) => (m.visible = false)); const bg = grab();
    models.forEach((m) => (m.visible = true)); const im = grab();
    const N = W * H, L = new Float32Array(N), mask = new Uint8Array(N);
    let n = 0, sumL = 0, sumL2 = 0, hot = 0, dark = 0, sat = 0;
    for (let i = 0; i < N; i++) {
      const k = i * 4, R = im[k] / 255, G = im[k + 1] / 255, B = im[k + 2] / 255;
      L[i] = 0.2126 * R + 0.7152 * G + 0.0722 * B;
      if (Math.abs(im[k] - bg[k]) + Math.abs(im[k + 1] - bg[k + 1]) + Math.abs(im[k + 2] - bg[k + 2]) > 24) {
        mask[i] = 1; n++; sumL += L[i]; sumL2 += L[i] * L[i];
        if (L[i] > 0.93) hot++; if (L[i] < 0.04) dark++;
        const mx = Math.max(R, G, B), mn = Math.min(R, G, B); sat += mx > 0 ? (mx - mn) / mx : 0;
      }
    }
    let lap = 0, ln = 0;                                   // high-frequency surface detail inside the mask
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!mask[i] || !mask[i - 1] || !mask[i + 1] || !mask[i - W] || !mask[i + W]) continue;
      lap += Math.abs(4 * L[i] - L[i - 1] - L[i + 1] - L[i - W] - L[i + W]); ln++;
    }
    const mean = sumL / Math.max(1, n);
    return { coverage: +(n / N).toFixed(3), lumMean: +mean.toFixed(3), lumStd: +Math.sqrt(Math.max(0, sumL2 / Math.max(1, n) - mean * mean)).toFixed(3),
      specular: +(hot / Math.max(1, n)).toFixed(4), crushed: +(dark / Math.max(1, n)).toFixed(4), saturation: +(sat / Math.max(1, n)).toFixed(3),
      detail: +(1000 * lap / Math.max(1, ln)).toFixed(2) };
  },
  render: () => stage.render(1 / 60, t += 1 / 60),
  stats: () => { let tris = 0, calls = 0; S.traverse((o) => { if (o.isMesh) { calls++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return { tris, calls }; },
};
window.addEventListener('resize', () => stage.resize());
if (q.get('loop') !== '0') {
  const loop = () => { if (q.get('view') === 'turn') models.forEach((m) => (m.rotation.y += 0.01)); stage.render(1 / 60, t += 1 / 60); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
load().catch((e) => { document.getElementById('hud').textContent = 'ERR ' + e.message; console.error(e); });
