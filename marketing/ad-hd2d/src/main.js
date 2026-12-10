// FLIPNOVA — 2.5D Pixel Art ad, 1080x1920, one continuous camera over a tabletop of pixel dioramas
import * as THREE from 'three';
import { makePost } from './post_ts.js';
import { buildWorld } from './world.js';
import { drawOverlay, TEXTS } from './ui.js';

const W = 1080, H = 1920, Q = new URLSearchParams(location.search);
const SS = +(Q.get('ss') ?? 1);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
renderer.domElement.style.width = W + 'px'; renderer.domElement.style.height = H + 'px';
const camera = new THREE.PerspectiveCamera(50, W / H, .3, 2000);
const S = buildWorld();
const post = makePost(renderer, S.scene, camera, W, H, { ssaa: SS });
post.bloom.strength = .6; post.bloom.radius = .75; post.bloom.threshold = .82;
const V = post.vig.uniforms; V.amt.value = .55; V.warm.value = .08; V.contrast.value = .26; V.sat.value = 1.18;
post.dof.tiltAmt = 17; post.dof.tiltF = .3;
window.DUR = 26; window.TEXTS = TEXTS;
window.render = t => {
  post.vig.uniforms.fade.value = 1;
  const r = S.update(t, camera, post, renderer);
  if (Q.has('nodof')) { post.dof.maxCoc = 0; post.dof.tiltAmt = 0; }
  post.composer.render();
  drawOverlay(t, r);
};
window.READY = true;
