// MIZAN lookdev page: inspect clay assets under lighting presets and camera views.
// URL: lookdev.html?asset=pip,moxie&preset=studio&view=game|close|face|turn&quality=high&anim=idle
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Stage } from '../render/stage.js';
import { clayify, makeClayMaterial, clayGlobals } from '../render/clayMaterial.js';

const q = new URLSearchParams(location.search);
const stage = new Stage(document.getElementById('c'), { quality: q.get('quality') || 'high' });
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
    const g = await loader.loadAsync(`models/${assets[i]}.glb`);
    const root = g.scene;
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
  render: () => stage.render(1 / 60, t += 1 / 60),
  stats: () => { let tris = 0, calls = 0; S.traverse((o) => { if (o.isMesh) { calls++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return { tris, calls }; },
};
window.addEventListener('resize', () => stage.resize());
if (q.get('loop') !== '0') {
  const loop = () => { if (q.get('view') === 'turn') models.forEach((m) => (m.rotation.y += 0.01)); stage.render(1 / 60, t += 1 / 60); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
load().catch((e) => { document.getElementById('hud').textContent = 'ERR ' + e.message; console.error(e); });
