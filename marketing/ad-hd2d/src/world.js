// FLIPNOVA — one tabletop of twelve pixel dioramas (2.5D Pixel Art). Everything lives in one scene so the camera can
// crane from the run on the rooftop to the whole map, dive into the volcano and settle at the save point without a cut.
import * as THREE from 'three';
import { PX, ramp, h2, fbm, texOf, billboard, glow, blob, hex } from './px.js';
import { mat, mesh, box } from './kit.js';
import { sky, stars, particles, flick } from './fx.js';
import { track, seg, ss, eio, eo, lerp, clamp } from '/core/lib.js';
import DATA from './pixels.js';

export const WORLDS = ['NEON ROOFTOPS', 'CLOCKWORK LAB', 'MIRROR VOID', 'CANDY CIRCUIT', 'GLITCH ARCADE', 'VOLCANO CORE', 'DEEP OCEAN', 'SKY TEMPLE', 'FROZEN PEAKS', 'SANDSTORM DUNES', 'NEBULA DRIFT', 'JUNGLE RUINS'];
export const WCOL = ['#27d7ff', '#ffb347', '#8fb8ff', '#ff7ac8', '#3dff9a', '#ff5a2a', '#3fd0ff', '#ffd23f', '#bfe9ff', '#ffb35c', '#b48cff', '#7dd66b'];
// island centres: a 4 x 3 grid; the rooftop (0) sits front-left of centre, the volcano (5) at the back
const GX = [-28, 0, 28], GZ = [-31.5, -10.5, 10.5, 31.5];
const SLOT = [[1, 3], [0, 3], [2, 3], [0, 2], [1, 2], [1, 0], [2, 2], [0, 1], [1, 1], [2, 1], [0, 0], [2, 0]];
export const ISL = SLOT.map(([c, r]) => new THREE.Vector3(GX[c], 0, GZ[r]));
export const HUB = new THREE.Vector3(0, 0, 70);   // the skins stage + save point, in front of the map
export const CRYSTAL = new THREE.Vector3(HUB.x + 15, 0, HUB.z);
export const MAPC = new THREE.Vector3(0, 0, 0);

// ——— the game's own sprite pixels → pixel canvases ———
function skinCanvas(id, flipY = false) {
  const k = DATA.skins.find(s => s.id === id), P = new PX(28, 32);
  for (const [x, y, c] of k.px) P.set(x, flipY ? 31 - y : y, c);
  return P.done();
}
const BOSS = ['..##........##..', '..###......###..', '...##########...', '..############..', '.##############.', '.###....##....##', '.##.EE..##..EE.#', '.##.EE..##..EE.#', '.###....##....##', '.##############.', '.#.M.M.M.M.M.M#.', '.##############.', '..#.M.M.M.M.M...', '...##########...'];
function bossCanvases() {
  const P = new PX(18, 16), E = new PX(18, 16), R = ramp(['#2a0710', '#5a0f1c', '#8c1a26', '#b8323a'], .4);
  BOSS.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    if (ch === 'E') { P.set(x + 1, y + 1, '#ffe08a'); E.set(x + 1, y + 1, '#ffd060'); return; }
    if (ch === 'M') { P.set(x + 1, y + 1, '#ff6a2a'); E.set(x + 1, y + 1, '#ff4a1a'); return; }
    P.set(x + 1, y + 1, R(.3 + (1 - y / 14) * .5 + (h2(x, y, 4) - .5) * .3, x, y));
  }));
  P.outline(.35, [20, 4, 8]);
  return [P.done(), E.done()];
}

// ——— surfaces ———
const tiles = (col, seed) => { const c = hex(col), P = new PX(48, 48), R = ramp(['#07061a', '#0f0d2a', '#17163a', '#22214c']);
  P.fill((x, y) => { const e = x % 12 === 0 || y % 12 === 0; if (e) return (x + y) % 24 < 2 ? c : [c[0] * .35 | 0, c[1] * .35 | 0, c[2] * .35 | 0]; return R(.35 + fbm(x * .2, y * .2, seed) * .5 + (h2(x >> 2, y >> 2, seed) - .5) * .2, x, y); }); return P.done(); };
const stone = (seed, cols) => { const P = new PX(64, 64), R = ramp(cols ?? ['#0b0a16', '#15132a', '#211e3c', '#2e2a4e', '#3d3862']);
  P.fill((x, y) => { const row = y >> 3, xx = (x + (row % 2) * 8) % 16, yy = y % 8; let v = .45 + (fbm(x * .15, y * .15, seed) - .5) * .5 + (h2((x + (row % 2) * 8) >> 4, row, seed) - .5) * .3; if (yy === 0 || xx === 0) v = .08; return R(v, x, y); }); return P.done(); };
const windows = (seed, col) => { const P = new PX(32, 64), E = new PX(32, 64), c = hex(col), R = ramp(['#06051a', '#0d0b28', '#151236']);
  P.fill((x, y) => { const wx = x % 8, wy = y % 10, win = wx > 1 && wx < 6 && wy > 2 && wy < 8; if (win && h2(x >> 3, (y / 10) | 0, seed) > .45) { const cc = h2(x >> 3, (y / 10) | 0, seed + 3) > .7 ? c : [255, 200, 120]; E.set(x, y, cc); return cc; } return R(.4 + h2(x, y, seed) * .3, x, y); });
  return [P.done(), E.done()]; };
const lavaTex = () => { const P = new PX(64, 64), E = new PX(64, 64), R = ramp(['#3a0a04', '#8a1e06', '#e0520e', '#ff9a2a', '#ffe08a'], .35);
  P.fill((x, y) => { const v = fbm(x * .09, y * .09, 21, 4), c = R(clamp(v * 1.4 - .1), x, y); E.set(x, y, c); return c; }); return [P.done(), E.done()]; };

function emissiveStrip(len, col, axis = 'x') { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2.2), fog: false }); const g = axis === 'x' ? new THREE.BoxGeometry(len, .08, .08) : new THREE.BoxGeometry(.08, .08, len); return new THREE.Mesh(g, m); }
function spike(col = '#ff3355', s = .7, down = false) { const g = new THREE.ConeGeometry(s * .42, s, 4); g.rotateY(Math.PI / 4); g.translate(0, s / 2, 0); if (down) g.rotateX(Math.PI); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: .5, emissive: new THREE.Color(col), emissiveIntensity: .35, flatShading: true })); m.castShadow = true; return m; }

export function buildWorld() {
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#120a2c', .02);
  const SK = sky({ top: '#05031a', mid: '#1a0f3e', hor: '#4a2a6a', moonDir: new THREE.Vector3(-.4, .45, -1), moonCol: '#e8dcff' }); scene.add(SK.mesh);
  const ST = stars(700, 5); scene.add(ST);
  const moon = new THREE.DirectionalLight('#9a8cff', 1.0); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -.0006;
  Object.assign(moon.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 140 }); scene.add(moon, moon.target);
  const hemi = new THREE.HemisphereLight('#5a4c9a', '#0a0612', .85); scene.add(hemi);
  // the table everything stands on
  const T = new PX(64, 64), TR = ramp(['#06041a', '#0b0824', '#120e30']); T.fill((x, y) => (x % 32 === 0 || y % 32 === 0) ? [40, 30, 90] : TR(.3 + fbm(x * .1, y * .1, 3) * .6, x, y));
  const tableM = mat(T.done()); tableM.userData.tile = 16;
  const table = mesh(new THREE.BoxGeometry(600, 1, 600).translate(22, -2.5, 20), tableM, { cast: false }); scene.add(table);

  // ——— twelve islands ———
  const isl = [];
  ISL.forEach((p, i) => {
    const col = WCOL[i], g = new THREE.Group(); g.position.copy(p); scene.add(g);
    const plinth = mesh(new THREE.BoxGeometry(24, 2, 12).translate(0, -1, 0), mat(stone(i + 2)), {}); g.add(plinth);
    const top = mesh(new THREE.BoxGeometry(23.4, .25, 11.4).translate(0, .125, 0), mat(tiles(col, i))); g.add(top);
    for (const z of [5.8, -5.8]) { const s = emissiveStrip(24, col); s.position.set(0, .06, z); g.add(s); }
    const L = new THREE.PointLight(col, 0, 36, 1.6); L.position.set(0, 6, 4); g.add(L);
    const halo = glow(col, 9, 1.2); halo.position.set(0, 5, 0); g.add(halo);
    theme(i, g, col);
    isl.push({ g, L, halo, col });
  });
  isl[0].g.visible = true;

  // ——— the rooftop corridor (island 0): floor, ceiling, spikes, skyline ———
  const R0 = isl[0].g;
  const ceilM = mat(tiles('#b45cff', 9));
  const ceil = mesh(new THREE.BoxGeometry(23, .5, 4).translate(0, 3.65, -1), ceilM); R0.add(ceil);
  const cRail = emissiveStrip(23, '#b45cff'); cRail.position.set(0, 3.38, 1); R0.add(cRail);
  for (const x of [-11, -3.5, 4, 11]) { const post = box(.35, 3.4, .35, mat(stone(30, ['#0a0818', '#141030', '#1e1844']))); post.position.set(x, 0, -2.8); R0.add(post); }
  const floorSpikes = [2.6, 3.3, 4.0, 4.7].map(x => { const s = spike(); s.position.set(x, .25, .2); R0.add(s); return s; });
  [8.4, 9.1, 9.8].forEach(x => { const s = spike('#ff3355', .7, true); s.position.set(x, 3.4, -.4); R0.add(s); });
  for (let k = 0; k < 9; k++) {   // skyline behind
    const [wc, we] = windows(k + 4, k % 2 ? '#27d7ff' : '#ff7ac8'), h = 4.5 + h2(k, 1, 2) * 5, w = 3 + h2(k, 2, 2) * 3;
    const m = mat(wc, { em: we, emI: 1.6 }); m.userData.tile = 32 / 24 * 3;
    const b = mesh(new THREE.BoxGeometry(w, h, 3).translate(0, h / 2, 0), m); b.position.set(-11 + k * 2.75, 0, -8 - h2(k, 3, 2) * 4); R0.add(b);
  }
  const neon = [['#ff7ac8', -8, 9], ['#27d7ff', 7, 11]].map(([c, x, y]) => { const s = glow(c, 4, 1.4); s.position.set(x, y, -9); R0.add(s); return s; });

  // ——— the hero: Flippo, a flat pixel card (+ an upside-down copy for the ceiling) ———
  const PPM_S = 14, SW = 28 / PPM_S, SH = 32 / PPM_S;
  const heroUp = billboard(texOf(skinCanvas('flippo')), SW, SH, { ay: 14 / 32, ax: 9.75 / 28 });
  const heroDn = billboard(texOf(skinCanvas('flippo', true)), SW, SH, { ay: 18 / 32, ax: 9.75 / 28 });
  heroUp.userData.char = 'hero'; heroDn.userData.char = 'hero';
  scene.add(heroUp, heroDn);
  const heroBlob = blob(.6, .55); scene.add(heroBlob);
  const heroLight = new THREE.PointLight('#ff6a4a', 2.2, 7, 2); scene.add(heroLight);
  const front = new THREE.PointLight('#c8b8ff', 1.6, 9, 2); scene.add(front);   // front fill: a billboard lit from behind stays black
  const trail = particles(60, (i, t, o) => { const a = ((t * 30 + i) % 60) / 60, p = trailAt(t - a * .35); o.x = p.x - .2; o.y = p.y + .2 + (h2(i, 1) - .5) * .5; o.z = p.z + .1 + (h2(i, 2) - .5) * .4; o.a = (1 - a) * p.k * .8; o.s = .06 * (1 - a); o.r = 1; o.g = .45; o.b = .3; }, { soft: 1 });
  scene.add(trail);

  // ——— volcano (island 5): lava pool, boss, sparks ———
  const V = isl[5].g;
  const [lc, le] = lavaTex(); const lavaM = new THREE.MeshStandardMaterial({ map: texOf(lc, { repeat: [3, 1] }), emissiveMap: texOf(le, { repeat: [3, 1] }), emissive: '#ffffff', emissiveIntensity: 1.6, roughness: .8 });
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(24, 6), lavaM); lava.rotation.x = -Math.PI / 2; lava.position.set(0, .27, -1.5); V.add(lava);
  const [bc, be] = bossCanvases();
  const boss = billboard(texOf(bc), 9, 8, { em: texOf(be), emCol: '#ffffff', emI: 2.5 }); boss.position.set(0, .2, -3.6); V.add(boss);
  const bossLight = new THREE.PointLight('#ff4a1a', 0, 26, 1.5); bossLight.position.set(0, 3, 2); V.add(bossLight);
  const bossFront = new THREE.PointLight('#ffb080', 0, 18, 2); bossFront.position.set(0, 4, 4); V.add(bossFront);
  const sparks = particles(160, (i, t, o) => { const L = 2 + h2(i, 7) * 2, a = ((t + h2(i, 1) * L) % L) / L; o.x = V.position.x + (h2(i, 2) - .5) * 22; o.y = .3 + a * 9; o.z = V.position.z - 1.5 + (h2(i, 3) - .5) * 5; o.a = (1 - a) * 1.2; o.s = .05 + h2(i, 4) * .05; o.r = 1; o.g = .5 + h2(i, 5) * .3; o.b = .15; }, {});
  scene.add(sparks);

  // ——— the hub: a stage of skins, and the save crystal ———
  const H = new THREE.Group(); H.position.copy(HUB); scene.add(H);
  H.add(mesh(new THREE.BoxGeometry(38, 2, 12).translate(0, -1, 0), mat(stone(77, ['#120c06', '#22180c', '#3a2a14', '#54401e', '#6e5628']))));
  H.add(mesh(new THREE.BoxGeometry(37.4, .25, 11.4).translate(0, .125, 0), mat(tiles('#ffd23f', 41))));
  for (const z of [5.8, -5.8]) { const s = emissiveStrip(38, '#ffd23f'); s.position.set(0, .06, z); H.add(s); }
  const SKINS = ['neon', 'ninja', 'phoenix', 'robo', 'alien', 'gold', 'ghost', 'candy'];
  const stage = SKINS.map((id, i) => {
    const x = -15 + i * 3.2, ped = box(1.6, .9, 1.6, mat(stone(90 + i, ['#140e22', '#22183a', '#32244e', '#443262']))); ped.position.set(x, .25, 0); H.add(ped);
    const s = billboard(texOf(skinCanvas(id)), SW, SH, { ay: 14 / 32 }); s.position.set(x, 1.15, 0); H.add(s);
    const L = new THREE.PointLight('#ffe6a0', 0, 9, 1.6); L.position.set(x, 3.2, 1.8); H.add(L);
    const g = glow('#ffd88a', 1.4, 1); g.position.set(x, 3.4, .4); H.add(g);
    return { s, L, g };
  });
  const crystalM = new THREE.MeshStandardMaterial({ color: '#7ff0ff', emissive: '#27d7ff', emissiveIntensity: .4, roughness: .2, metalness: .1, flatShading: true });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(.9, 0), crystalM); crystal.scale.set(1, 1.6, 1); crystal.position.set(15, 2.2, 0); crystal.castShadow = true; H.add(crystal);
  const cPed = box(2.2, .6, 2.2, mat(stone(120))); cPed.position.set(15, .25, 0); H.add(cPed);
  const cLight = new THREE.PointLight('#27d7ff', 0, 20, 1.6); cLight.position.set(15, 2.6, 1.2); H.add(cLight);
  const cGlow = glow('#7ff0ff', 3, .8); cGlow.position.set(15, 2.2, .2); H.add(cGlow);
  const hubFill = new THREE.PointLight('#ffd8c0', 0, 6, 2); hubFill.position.set(13.1, 1.6, 3.6); H.add(hubFill);
  const heroHub = billboard(texOf(skinCanvas('flippo')), SW, SH, { ay: 14 / 32 }); heroHub.position.set(13.1, .25, 1.6); heroHub.userData.char = 'hero'; H.add(heroHub);
  const dust = particles(120, (i, t, o) => { o.x = HUB.x + 15 + (h2(i, 1) - .5) * 8; const L = 4 + h2(i, 2) * 3, a = ((t * .6 + h2(i, 3) * L) % L) / L; o.y = .4 + a * 6; o.z = HUB.z + (h2(i, 4) - .5) * 5; o.a = Math.sin(a * Math.PI) * K.crystal * .9; o.s = .05; o.r = .5; o.g = .95; o.b = 1; }, { soft: 1 });
  scene.add(dust);

  // ——— the run: where Flippo is at time t (floor → flip → ceiling) ———
  const RUN0 = .2, FLIP = 3.3, FLIPD = .26;
  function heroAt(t) {
    const x = -10.5 + Math.max(0, t - RUN0) * 4.0, up = seg(t, FLIP, FLIP + FLIPD);
    const y = lerp(.25, 3.4, eio(up));
    return { x, y, up, k: t > FLIP - .05 && t < 4.6 ? 1 : 0 };
  }
  function trailAt(t) { const p = heroAt(t); return { x: p.x + ISL[0].x, y: p.y, z: ISL[0].z + .3, k: p.k }; }

  const K = { crystal: 0 };
  // camera keys (world space)
  const cam1 = t => { const p = heroAt(Math.min(t, 4.4)); return { pos: [p.x + .4, 2.5, 9.6], look: [p.x + .4, 1.85, 0] }; };
  const RI = ISL[0], add0 = v => [v[0] + RI.x, v[1], v[2] + RI.z];
  const P2 = track([[4.4, add0(cam1(4.4).pos)], [5.6, [RI.x + 2, 14, RI.z + 30]], [7.4, [0, 70, RI.z + 52]], [9.0, [0, 104, RI.z + 46]]]);
  const L2 = track([[4.4, add0(cam1(4.4).look)], [5.6, [RI.x + 3, 1, RI.z - 6]], [7.4, [0, 0, 8]], [9.0, [0, 0, 2]]]);
  const VP = ISL[5];
  const P3 = track([[9.0, [0, 104, RI.z + 46]], [10.2, [VP.x + 2, 16, VP.z + 34]], [11.4, [VP.x + 1, 6.5, VP.z + 22]], [14.0, [VP.x - 1.5, 6.2, VP.z + 23]]]);
  const L3 = track([[9.0, [0, 0, 2]], [10.2, [VP.x, 2, VP.z - 2]], [11.4, [VP.x, 2.6, VP.z - 3.6]], [14.0, [VP.x, 2.8, VP.z - 3.6]]]);
  const P4 = track([[14.0, [HUB.x - 16.5, 3.0, HUB.z + 6.5]], [19.0, [HUB.x + 5.5, 2.9, HUB.z + 6.5]]]);
  const L4 = track([[14.0, [HUB.x - 15.5, 1.5, HUB.z]], [19.0, [HUB.x + 6.5, 1.6, HUB.z]]]);
  const P5 = track([[19.0, [CRYSTAL.x, 46, CRYSTAL.z + 58]], [22.0, [CRYSTAL.x, 17, CRYSTAL.z + 30]], [26.0, [CRYSTAL.x, 8.5, CRYSTAL.z + 20]]]);
  const L5 = track([[19.0, [CRYSTAL.x, 0, CRYSTAL.z - 30]], [22.0, [CRYSTAL.x, 3, CRYSTAL.z - 20]], [26.0, [CRYSTAL.x, 3.5, CRYSTAL.z - 16]]]);

  const _v = new THREE.Vector3();
  function update(t, cam, post, renderer, ov) {
    // camera per section
    let pos, look, fov = 52;
    if (t < 4.4) { const c = cam1(t); pos = c.pos.map((v, i) => v + [ISL[0].x, 0, ISL[0].z][i]); look = c.look.map((v, i) => v + [ISL[0].x, 0, ISL[0].z][i]); }
    else if (t < 9.0) { pos = P2(t); look = L2(t); }
    else if (t < 14.0) { pos = P3(t); look = L3(t); fov = lerp(52, 44, seg(t, 10, 12)); }
    else if (t < 19.0) { pos = P4(t); look = L4(t); }
    else { pos = P5(t); look = L5(t); fov = 46; }
    cam.position.set(...pos); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(...look);
    const dist = cam.position.distanceTo(_v.set(...look));
    scene.fog.density = Math.min(.03, .5 / Math.max(10, dist) * .5);

    // shadows follow the focus
    moon.target.position.set(...look); moon.position.set(look[0] - 14, look[1] + 30, look[2] + 10);
    const sz = clamp(dist * .5, 12, 60); Object.assign(moon.shadow.camera, { left: -sz, right: sz, top: sz, bottom: -sz }); moon.shadow.camera.updateProjectionMatrix();

    // island lights: the rooftop is lit from the start; the others pop on one by one during the crane
    isl.forEach((I, i) => {
      const on = i === 0 ? 1 : seg(t, 5.6 + (i - 1) * .27, 5.6 + (i - 1) * .27 + .08), pop = i === 0 ? 0 : Math.max(0, 1 - (t - (5.6 + (i - 1) * .27)) / .5) * (t > 5.6 + (i - 1) * .27 ? 1 : 0);
      const lv = on * flick(t, i) ;
      I.L.intensity = (i === 5 && t > 9 && t < 14 ? 3.5 : 6) * Math.pow(lv, 1.3) * (1 + pop * 1.5);
      I.halo.material.opacity = .55 * lv + pop * .6; I.halo.scale.setScalar(9 * (1 + pop * .6));
    });

    isl[8].g.visible = !(t > 9.9 && t < 14.1);   // the island under the dive camera
    // the hero on the rooftop
    const h = heroAt(Math.min(t, 6)), stepUp = Math.floor(t * 9) % 2;   // sprites step: a 2-frame bob at 9 fps
    const hx = ISL[0].x + h.x, hz = ISL[0].z + .3, showUp = h.up < .5;
    heroUp.visible = showUp && t < 9; heroDn.visible = !showUp && t < 9;
    heroUp.position.set(hx, h.y + (h.up > 0 ? 0 : stepUp * .07), hz); heroDn.position.set(hx, h.y - (stepUp * .07), hz);
    for (const s of [heroUp, heroDn]) s.rotation.y = Math.atan2(cam.position.x - s.position.x, cam.position.z - s.position.z);
    heroBlob.position.set(hx, h.up < .5 ? .27 : 3.38, hz); heroBlob.rotation.x = h.up < .5 ? -Math.PI / 2 : Math.PI / 2; heroBlob.visible = t < 9 && (h.up < .05 || h.up > .95);
    heroLight.position.set(hx, h.y + (h.up < .5 ? .7 : -.7), hz + .9); heroLight.intensity = t < 9 ? 2.4 : 0;
    front.position.set(hx + 1.2, 1.8, hz + 3); front.intensity = t < 6 ? 1.6 : 0;
    trail.userData.update(t);
    neon.forEach((n, k) => n.material.opacity = .6 + .4 * flick(t * 2, k * 3));

    // volcano: lightning flash curve (strike, dip, re-strike, decay) at 10.0, boss lights up
    const lt = t - 10.0, flash = lt < 0 ? 0 : lt < .06 ? 1 : lt < .14 ? .25 : lt < .2 ? .85 : Math.max(0, .85 * Math.exp(-(lt - .2) * 5));
    const bossOn = seg(t, 10.0, 10.3);
    bossLight.intensity = 5 * bossOn * flick(t, 9) + flash * 30; bossFront.intensity = 2.4 * bossOn;
    boss.material.emissiveIntensity = 2.5 * bossOn * (1 + .25 * Math.sin(t * 6));
    boss.scale.setScalar(1 + .015 * Math.sin(t * 2.2));
    lavaM.emissiveIntensity = 1.2 + .3 * Math.sin(t * 3); if (lavaM.emissiveMap) lavaM.emissiveMap.offset.x = t * .02;
    sparks.userData.update(t);
    hemi.intensity = .85 + flash * 2.5; SK.u.k.value = 1 + flash * 2.2;

    // hub: lamps over the skins pop on one by one, then the crystal ignites
    stage.forEach((S, i) => { const a = 14.3 + i * .55, on = seg(t, a, a + .06), pop = t > a ? Math.max(0, 1 - (t - a) / .4) : 0;
      S.L.intensity = 9 * on * flick(t, i + 20) * (1 + pop); S.g.material.opacity = on * (.7 + pop * .5); S.s.rotation.y = Math.atan2(cam.position.x - (HUB.x + S.s.position.x), cam.position.z - HUB.z); });
    K.crystal = seg(t, 20.0, 20.35);
    const pulse = 1 + .12 * Math.sin(t * 3.2);
    cLight.intensity = 6 * K.crystal * pulse + Math.max(0, 1 - Math.abs(t - 20.05) / .25) * 30; cGlow.material.opacity = K.crystal * .55; cGlow.scale.setScalar(3 * pulse * (1 + Math.max(0, 1 - (t - 20) / .6) * K.crystal));
    crystalM.emissiveIntensity = .4 + 1.3 * K.crystal * pulse; crystal.rotation.y = t * .6; crystal.position.y = 2.2 + .12 * Math.sin(t * 1.8);
    heroHub.rotation.y = Math.atan2(cam.position.x - (HUB.x + heroHub.position.x), cam.position.z - HUB.z); heroHub.position.y = .25 + (Math.floor(t * 2) % 2) * .05;
    dust.userData.update(t); hubFill.intensity = 4 * seg(t, 19, 20);
    ST.material.uniforms.t.value = t;

    // depth of field: focus on the subject of the section
    let subj;
    if (t < 4.4) subj = _v.set(hx, 1.5, hz);
    else if (t < 9.0) subj = _v.set(lerp(hx, MAPC.x, ss(seg(t, 4.4, 7.5))), 0, lerp(hz, MAPC.z, ss(seg(t, 4.4, 7.5))));
    else if (t < 14.0) subj = _v.set(VP.x, 3.5, VP.z - 3.6);
    else if (t < 19.0) { const l = L4(t); subj = _v.set(l[0], 1.5, l[2]); }
    else subj = _v.set(CRYSTAL.x, 1.8, CRYSTAL.z);
    post.dof.focus = cam.position.distanceTo(subj); post.dof.aper = t < 4.4 ? 260 : t < 9 ? 450 : t < 14 ? 380 : t < 19 ? 420 : 700; post.dof.maxCoc = 20;
    // tilt band: on the subject's projected height
    subj.project(cam); post.dof.tiltC = clamp(subj.y * .5 + .5, .2, .8);
    post.dof.tiltW = t >= 19 ? lerp(.09, .05, ss(seg(t, 19, 23))) : t > 4.4 && t < 9.6 ? lerp(.08, .2, ss(seg(t, 5, 8))) : .08;
    post.bloom.strength = .6 + flash * .6 + (t > 20 ? .15 : 0);
    // fades between sets (short fades to black)
    post.vig.uniforms.fade.value = Math.min(1, seg(t, 0, .25) + 0, 1 - seg(t, 13.75, 14.0) + seg(t, 14.0, 14.3), 1 - seg(t, 18.75, 19.0) + seg(t, 19.0, 19.3));
    return { flash };
  }
  return { scene, update };
}

// small themed props so each island reads as its world from above
function theme(i, g, col) {
  const C = new THREE.Color(col), M = (c, e = .25) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, emissive: new THREE.Color(c), emissiveIntensity: e, flatShading: true });
  const add = (geo, m, x, y, z, s = 1) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.scale.setScalar(s); me.castShadow = me.receiveShadow = true; g.add(me); return me; };
  const R = k => h2(i, k, 9);
  if (i === 0) return;
  for (let k = 0; k < 7; k++) {
    const x = -13 + k * 4.3 + (R(k) - .5), z = -3 + (R(k + 10) - .5) * 3, s = .8 + R(k + 20) * .9;
    switch (i) {
      case 1: { const m = add(new THREE.CylinderGeometry(1.2, 1.2, .5, 10), M('#c8893a', .2), x, 1.6 * s, z, s); m.rotation.x = Math.PI / 2; break; }
      case 2: add(new THREE.BoxGeometry(1.2, 3, 1.2), M('#9fc0ff', .5), x, 1.5 * s, z, s); break;
      case 3: add(new THREE.SphereGeometry(.9, 8, 6), M(k % 2 ? '#ff7ac8' : '#ffd0ec', .35), x, 2.2 * s, z, s); add(new THREE.CylinderGeometry(.12, .12, 2.2, 5), M('#ffffff', .1), x, 1.1 * s, z, s); break;
      case 4: add(new THREE.BoxGeometry(1.2, 2.2, 1), M('#1a2a22', .1), x, 1.1 * s, z, s); add(new THREE.PlaneGeometry(.9, .6), M('#3dff9a', 1.4), x, 1.6 * s, z + .51 * s, s); break;
      case 5: add(new THREE.ConeGeometry(1.6, 3.6, 5), M('#2a1210', .05), x, 1.8 * s, z - 2.5, s); break;
      case 6: add(new THREE.ConeGeometry(.5, 2.4, 5), M(k % 2 ? '#ff7a6a' : '#3fd0ff', .4), x, 1.2 * s, z, s); break;
      case 7: add(new THREE.CylinderGeometry(.35, .4, 3.4, 8), M('#f2e3b0', .15), x, 1.7 * s, z, s); break;
      case 8: add(new THREE.ConeGeometry(1.4, 3.6, 6), M('#e6f4ff', .2), x, 1.8 * s, z, s); break;
      case 9: add(new THREE.ConeGeometry(1.8, 2.4, 4), M('#d9a05a', .12), x, 1.2 * s, z, s); break;
      case 10: if (k === 3) { add(new THREE.SphereGeometry(2.2, 12, 8), M('#8a6cff', .45), x, 3.4, z, 1); const r = add(new THREE.TorusGeometry(3.2, .12, 4, 24), M('#d8c8ff', .8), x, 3.4, z, 1); r.rotation.x = 1.2; } else add(new THREE.SphereGeometry(.4, 6, 4), M('#d8c8ff', .9), x, 2.5 + R(k) * 2, z, 1); break;
      case 11: add(new THREE.ConeGeometry(1.1, 2.6, 6), M('#3a7a30', .15), x, 2.2 * s, z, s); add(new THREE.CylinderGeometry(.2, .25, 1.2, 5), M('#4a3020', .05), x, .6 * s, z, s); break;
    }
  }
  // floor + ceiling rails on every island: the game's signature
  const ce = emissiveStrip(28, col); ce.position.set(0, 4.6, -4.6); g.add(ce);
}
