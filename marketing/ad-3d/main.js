// FLIPNOVA — 3D cinematic ad (mg-title-sequence-3d + webgl-threejs-animation): the game's own pixel art turned into
// lit voxels (Flippo, the skins, the logo letters are read pixel-by-pixel from the game's sprite and font code), a neon
// corridor with a cyan floor and a purple ceiling, and one device from first frame to last: when Flippo flips, the
// CAMERA ROLLS WITH HIM, so the whole world turns over. 100 BPM grid (beat = 0.6 s); every frame is a pure function
// of t (window.seek), so frames can be captured one by one.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const FF = window.FF, W = 1080, H = 1920, DUR = 21;
const B = 0.6, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const eo = (x) => 1 - Math.pow(1 - cl(x), 3), eio = (x) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }, expo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * cl(x)));
const backOut = (x) => { x = cl(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const CY = 0x27d7ff, PU = 0xb45cff, YE = 0xffd23f, RE = 0xff3355;
const WORLDS = [['NEON ROOFTOPS', 0x27d7ff], ['CLOCKWORK LAB', 0xffb347], ['MIRROR VOID', 0x8fb8ff], ['CANDY CIRCUIT', 0xff7ac8], ['GLITCH ARCADE', 0x3dff9a], ['VOLCANO CORE', 0xff5a2a],
  ['DEEP OCEAN', 0x3fd0ff], ['SKY TEMPLE', 0xffd23f], ['FROZEN PEAKS', 0xbfe9ff], ['SANDSTORM DUNES', 0xffb35c], ['NEBULA DRIFT', 0xb48cff], ['JUNGLE RUINS', 0x7dd66b]];

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.setPixelRatio(1); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x03030a); scene.fog = new THREE.FogExp2(0x03030a, 0.028);
const cam = new THREE.PerspectiveCamera(52, W / H, 0.05, 400);
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.9, 0.45, 0.22); composer.addPass(bloom); composer.addPass(new OutputPass());
scene.add(new THREE.HemisphereLight(0x8899ff, 0x220022, 0.9));
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 6); scene.add(key);
const rim = new THREE.PointLight(PU, 40, 20); scene.add(rim); const rim2 = new THREE.PointLight(CY, 40, 20); scene.add(rim2); const camLight = new THREE.PointLight(0xffffff, 18, 12); scene.add(camLight);

// ------------------------------------------------------------------ voxels from the game's own pixels
function pixelsOf(draw, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x); const d = x.getImageData(0, 0, w, h).data, out = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; if (d[k + 3] > 100) out.push([i, j, (d[k] << 16) | (d[k + 1] << 8) | d[k + 2]]); } return out; }
const BOX = new THREE.BoxGeometry(1, 1, 1);
function voxels(px, size, depth = 1, mat) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [i, j] of px) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  const n = px.length * depth, m = new THREE.InstancedMesh(BOX, mat || new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 }), n), o = new THREE.Object3D(), col = new THREE.Color(); let k = 0;
  for (const [i, j, c] of px) for (let z = 0; z < depth; z++) { o.position.set((i - (x0 + x1) / 2) * size, -(j - (y0 + y1) / 2) * size, (z - (depth - 1) / 2) * size); o.scale.setScalar(size * 0.96); o.updateMatrix(); m.setMatrixAt(k, o.matrix); m.setColorAt(k, col.setHex(c)); k++; }
  m.userData.h = (y1 - y0 + 1) * size; return m;
}
const skinVox = (id, size = 0.075, face = 'joy') => voxels(pixelsOf((x) => FF.drawFlippo(x, 4, 6, { skin: id, face, t: 0 }), 20, 24), size, 3);
const textVox = (str, size, color) => voxels(pixelsOf((x) => FF.font.draw(x, str, 0, 0, { scale: 1, color }), FF.font.width(str, 1) + 1, 8).map(([i, j]) => [i, j, color === undefined ? 0xffffff : parseInt(color.slice(1), 16)]), size, 2);

// ------------------------------------------------------------------ the corridor (floor cyan, ceiling purple)
function gridTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 3); x.fillRect(0, 0, 3, 64); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 160); t.colorSpace = THREE.SRGBColorSpace; return t; }
const floorM = new THREE.MeshBasicMaterial({ map: gridTex(), color: CY, transparent: true }), ceilM = new THREE.MeshBasicMaterial({ map: gridTex(), color: PU, transparent: true });
const RUN = new THREE.Group(); scene.add(RUN);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 320), floorM); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -3, -150); RUN.add(floor);
const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8, 320), ceilM); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3, -150); RUN.add(ceil);
const edgeM = [CY, PU].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true }));
for (const [y, mi] of [[-3, 0], [3, 1]]) for (const x of [-4, 4]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 320), edgeM[mi]); e.position.set(x, y, -150); RUN.add(e); }
// stars around everything
{ const n = 1600, p = new Float32Array(n * 3), c = new Float32Array(n * 3), cols = [new THREE.Color(0xffffff), new THREE.Color(YE), new THREE.Color(PU), new THREE.Color(CY)];
  for (let i = 0; i < n; i++) { const a = hash(i) * Math.PI * 2, r = 9 + hash(i + 7) * 30; p.set([Math.cos(a) * r, Math.sin(a) * r, 20 - hash(i + 3) * 330], i * 3); c.set(cols[i % 4].toArray(), i * 3); }
  const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.BufferAttribute(p, 3)); gm.setAttribute('color', new THREE.BufferAttribute(c, 3)); RUN.add(new THREE.Points(gm, new THREE.PointsMaterial({ size: 0.12, vertexColors: true }))); }

// Flippo + the flips
const hero = skinVox('flippo'); const heroG = new THREE.Group(); heroG.add(hero); scene.add(heroG);
const HALF = hero.userData.h / 2 - 0.2;
const FLIPS = [1.8, 3.0, 3.6, 4.2, 4.8, 5.4, 6.0, 6.6, 7.5, 8.1, 8.7, 9.3, 9.9];
const sideAt = (t) => { let s = 0; FLIPS.forEach((f, k) => { const p = eio(seg(t, f, f + 0.18)); s = k % 2 === 0 ? lerp(s, 1, p) : lerp(s, 0, p); }); return s; };
const zAt = (t) => { const u = Math.max(0, t - 1.8); return -(16 * u - 16 * 0.35 * (1 - Math.exp(-u / 0.35))); };
// spikes on the side he just left, just after each flip
const spikeM = new THREE.MeshStandardMaterial({ color: RE, emissive: RE, emissiveIntensity: 1.4, roughness: 0.3 }), cone = new THREE.ConeGeometry(0.42, 1.1, 4);
FLIPS.slice(1).forEach((f, k) => { const onFloor = (k + 1) % 2 === 0 ? false : true; for (const x of [-1.2, 0, 1.2]) { const s = new THREE.Mesh(cone, spikeM); s.position.set(x, onFloor ? -3 + 0.55 : 3 - 0.55, zAt(f + 0.3)); if (!onFloor) s.rotation.z = Math.PI; RUN.add(s); } });
// portals for the worlds stretch: one ring per world
const rings = WORLDS.map(([, c], i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.16, 8, 48), new THREE.MeshBasicMaterial({ color: c })); r.position.z = zAt(7.2 + i * 0.3); RUN.add(r); return r; });

// ------------------------------------------------------------------ the boss chamber (an original voxel boss)
const BOSSG = new THREE.Group(); BOSSG.position.x = 500; scene.add(BOSSG);
const BOSS = ['..##........##..', '..###......###..', '...##########...', '..############..', '.##############.', '.###....##....##', '.##.EE..##..EE.#', '.##.EE..##..EE.#', '.###....##....##', '.##############.', '.#.M.M.M.M.M.M#.', '.##############.', '..#.M.M.M.M.M...', '...##########...'];
const bpx = [], bEye = [], bJaw = []; BOSS.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '.') return; const c = ch === 'M' ? 0xffffff : j < 2 ? 0x55101c : (i + j) % 2 ? 0x8c1028 : 0xa8142f; (ch === 'E' ? bEye : j >= 10 ? bJaw : bpx).push([i, j, ch === 'E' ? YE : c]); }));
const bossHead = voxels(bpx.concat([[0, 0, 0]]).slice(0, -1), 0.62, 3), bossJaw = voxels(bJaw, 0.62, 3), bossEye = voxels(bEye, 0.62, 3, new THREE.MeshBasicMaterial({ color: 0xffffff }));
// align the three parts on one grid (each voxels() call centres its own pixels)
const cen = (arr) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [i, j] of arr) { a = Math.min(a, i); b = Math.max(b, i); c = Math.min(c, j); d = Math.max(d, j); } return [(a + b) / 2, (c + d) / 2]; };
const [hx, hy] = cen(bpx); for (const [m, arr] of [[bossJaw, bJaw], [bossEye, bEye]]) { const [x, y] = cen(arr); m.position.set((x - hx) * 0.62, -(y - hy) * 0.62, 0.05); }
const bossG = new THREE.Group(); bossG.add(bossHead, bossJaw, bossEye); BOSSG.add(bossG);
const bfloor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ map: gridTex(), color: 0xff3355, transparent: true, opacity: 0.6 })); bfloor.material.map.repeat.set(20, 20); bfloor.rotation.x = -Math.PI / 2; bfloor.position.y = -4; BOSSG.add(bfloor);
const bossLight = new THREE.PointLight(0xff4020, 120, 40); bossLight.position.set(0, 2, 6); BOSSG.add(bossLight);
const bossHero = skinVox('flippo', 0.05, 'focus'); bossHero.position.set(-2.6, -4 + 0.62, 4); BOSSG.add(bossHero);

// ------------------------------------------------------------------ the skins ring
const SKG = new THREE.Group(); SKG.position.x = 1000; scene.add(SKG);
const AVAIL = FF.SKINS.filter((s) => !['owner', 'soon', 'code'].includes(s.unlock)).map((s) => s.id);
const RINGIDS = ['neon', 'cat', 'robo', 'candy', 'ghost', 'slime', 'alien', 'ninja', 'panda', 'bee', 'pengu', 'pumpkin', 'astro', 'dino'].filter((i) => AVAIL.includes(i));
const ringG = new THREE.Group(); SKG.add(ringG);
const ringSk = RINGIDS.map((id, i) => { const m = skinVox(id, 0.06); const a = (i / RINGIDS.length) * Math.PI * 2; m.position.set(Math.cos(a) * 4.2, 0, Math.sin(a) * 4.2); m.rotation.y = -a + Math.PI / 2; ringG.add(m); return m; });
const centerSk = ['flippo', 'phoenix', 'frost', 'gold', 'lava', 'astro', 'pharaoh', 'flippo'].filter((i) => i === 'flippo' || AVAIL.includes(i)).map((id) => { const m = skinVox(id, 0.11); SKG.add(m); return m; });
const skLight = new THREE.PointLight(YE, 140, 30); skLight.position.set(0, 3, 5); SKG.add(skLight);

// ------------------------------------------------------------------ the logo: FLIP (white, falls from the ceiling) / NOVA (gold, rises from the floor)
const LOG = new THREE.Group(); LOG.position.x = 1500; scene.add(LOG);
const letters = [...'FLIPNOVA'].map((ch, i) => { const m = textVox(ch, 0.27, i < 4 ? '#ffffff' : '#ffd23f'); LOG.add(m); return m; });
const lfloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: gridTex(), color: CY, transparent: true, opacity: 0.8 })); lfloor.material.map.repeat.set(14, 14); lfloor.rotation.x = -Math.PI / 2; lfloor.position.y = -5; LOG.add(lfloor);
const lceil = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: gridTex(), color: PU, transparent: true, opacity: 0.8 })); lceil.material.map.repeat.set(14, 14); lceil.rotation.x = Math.PI / 2; lceil.position.y = 5; LOG.add(lceil);
const logLight = new THREE.PointLight(PU, 90, 30); logLight.position.set(0, 0, 6); LOG.add(logLight);
const parade = RINGIDS.slice(0, 9).map((id, i) => { const m = skinVox(id, 0.04); LOG.add(m); return m; });
const paradeLead = skinVox('flippo', 0.05); LOG.add(paradeLead);

// ------------------------------------------------------------------ 2D overlay: the game's pixel font
const ui = document.getElementById('ui').getContext('2d');
function px(str, x, y, sc, col, o = {}) { const w = FF.font.width(str, sc); ui.save(); ui.imageSmoothingEnabled = false; ui.globalAlpha = o.a ?? 1;
  if (o.rgb) { ui.globalCompositeOperation = 'lighter'; FF.font.draw(ui, str, Math.round(x - w / 2 - o.rgb), Math.round(y - 3.5 * sc), { scale: sc, color: '#ff2050' }); FF.font.draw(ui, str, Math.round(x - w / 2 + o.rgb), Math.round(y - 3.5 * sc), { scale: sc, color: '#20c8ff' }); ui.globalCompositeOperation = 'source-over'; }
  if (o.glow) { ui.shadowColor = o.glow; ui.shadowBlur = sc * 4; }
  FF.font.draw(ui, str, Math.round(x - w / 2 + sc * 0.8), Math.round(y - 3.5 * sc + sc), { scale: sc, color: 'rgba(0,0,0,0.6)' });
  FF.font.draw(ui, str, Math.round(x - w / 2), Math.round(y - 3.5 * sc), o.nol ? { scale: sc, color: col } : { scale: sc, color: col, outline: '#05060d' }); ui.restore(); }
function slam(str, t, t0, x, y, sc, col, o = {}) { if (t < t0 || (o.until && t > o.until)) return; const k = seg(t, t0, t0 + 0.22), z = lerp(o.from || 1.9, 1, expo(k)), out = o.until ? seg(t, o.until - 0.15, o.until) : 0;
  ui.save(); ui.translate(x, y); ui.scale(z, z); px(str, 0, 0, sc, col, { a: cl(k * 5) * (1 - out), rgb: (1 - k) * 22, glow: o.glow }); ui.restore(); }

// ------------------------------------------------------------------ the frame
const shakeOf = (t, kicks) => { let x = 0, y = 0; for (const [t0, a] of kicks) { const d = t - t0; if (d < 0 || d > 0.7) continue; const e = a * Math.exp(-d * 8); x += Math.sin(d * 93 + t0) * e; y += Math.cos(d * 71 + t0 * 3) * e; } return [x, y]; };
const KICKS = [[1.8, 0.25], [10.8, 0.1], [11.4, 0.6], [13.2, 0.45], [16.95, 0.25], [17.4, 0.12]];
function show(g) { RUN.visible = g === 'run'; heroG.visible = g === 'run'; BOSSG.visible = g === 'boss'; SKG.visible = g === 'skins'; LOG.visible = g === 'logo'; }
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
window.seek = (t) => {
  ui.clearRect(0, 0, W, H);
  const [sx, sy] = shakeOf(t, KICKS);
  if (t < 10.8) {
    show('run');
    // corridor lights come on with the first flip, recolour per world in the portal stretch
    const on = seg(t, 1.75, 1.95); floorM.opacity = ceilM.opacity = on; edgeM.forEach((m) => (m.opacity = on));
    const wi = t >= 7.2 ? Math.min(11, Math.floor((t - 7.2 + 0.08) / 0.3)) : -1; floorM.color.setHex(wi >= 0 ? WORLDS[wi][1] : CY); edgeM[0].color.setHex(wi >= 0 ? WORLDS[wi][1] : CY);
    const s = sideAt(t), z = zAt(t);
    heroG.position.set(0, t < 1.8 ? Math.sin(t * 3) * 0.15 : lerp(-3 + HALF, 3 - HALF, s), z); heroG.rotation.set(0, t < 1.8 ? 1.1 + t * 1.3 + Math.sin(t * 4) * 0.35 : Math.sin(Math.PI * seg(t, 1.8, 2.3)) * 0.6, Math.PI * s);
    if (t >= 1.8) { const bob = Math.abs(Math.sin(t * 16)) * 0.12 * (1 - Math.abs(s - Math.round(s)) * 2); heroG.position.y += (s > 0.5 ? -bob : bob); }
    // camera: orbit in the hook, then behind him, ROLLING with every flip so his floor is always down
    const roll = Math.PI * sideAt(t - 0.04);
    const run = (r) => { const p = v3(1.9, -1.1, z + 5.6), tg = v3(-0.2, -1.6, z - 7); const rot = (v) => v3(v.x * Math.cos(r) - v.y * Math.sin(r), v.x * Math.sin(r) + v.y * Math.cos(r), v.z); return [rot(p), rot(tg), v3(-Math.sin(r), Math.cos(r), 0)]; };
    let [p, tg, up] = run(roll);
    if (t < 2.3) { const a = 1.1 + t * 1.3, r = lerp(6.5, 3.2, eo(t / 1.8)), hp = v3(Math.sin(a) * r, 0.7, Math.cos(a) * r), k = eio(seg(t, 1.8, 2.3)); p = hp.lerp(p, k); tg = v3(0, 0, 0).lerp(tg, k); up = v3(0, 1, 0).lerp(up, k).normalize(); }
    cam.position.copy(p).add(v3(sx, sy, 0)); cam.up.copy(up); cam.lookAt(tg); cam.fov = 52 + (t > 1.8 ? 10 * Math.min(1, (t - 1.8) / 0.5) : 0) + (wi >= 0 ? 6 : 0); cam.updateProjectionMatrix();
    rim.position.set(2, 2, z + 2); rim2.position.set(-2, -2, z + 2); key.position.set(3 + 0, 5, z + 6); key.target.position.set(0, 0, z); key.target.updateMatrixWorld();
    // overlay
    slam('WHAT IF', t, 0, 540, 300, 20, '#f2f4ff', { until: 1.8 }); slam('UP', t, 0.6, 540, 470, 20, '#f2f4ff', { until: 1.8 }); slam('WAS DOWN?', t, 1.2, 540, 640, 17, '#ffd23f', { until: 1.8, glow: 'rgba(255,210,63,0.6)' });
    slam('ONE TAP.', t, 2.4, 540, 300, 20, '#f2f4ff', { until: 7.1 }); slam('FLIP GRAVITY.', t, 3.0, 540, 460, 13, '#ffd23f', { until: 7.1, glow: 'rgba(255,210,63,0.5)' });
    if (wi >= 0) { slam('12 WORLDS', t, 7.2, 540, 300, 19, '#f2f4ff', { glow: 'rgba(255,255,255,0.4)' }); const nm = WORLDS[wi][0]; px(nm, 540, 1660, 8, '#' + WORLDS[wi][1].toString(16).padStart(6, '0'), { glow: 'rgba(0,0,0,0.6)' }); px(String(wi + 1).padStart(2, '0') + ' / 12', 540, 1760, 5, '#f2f4ff'); }
  } else if (t < 13.8) {
    show('boss'); const lt = t - 10.8, rise = expo(seg(t, 11.4, 11.65)), roar = Math.sin(Math.PI * seg(t, 13.2, 13.75));
    bossG.position.set(0, lerp(-14, 3.2, rise) + Math.sin(t * 2) * 0.15, -6); bossG.rotation.y = Math.sin(t * 0.7) * 0.12; bossJaw.position.y = cen(bJaw)[1] * -0.62 + hy * 0.62 - roar * 1.1;
    bossEye.material.color.setScalar(1 + 2.5 * roar + (Math.sin(t * 10) > 0 ? 0.6 : 0)); bossLight.intensity = 60 + 200 * roar + 80 * (1 - seg(t, 11.4, 11.9)) * (t > 11.4 ? 1 : 0);
    bossHero.rotation.z = Math.PI * eio(seg(t, 13.25, 13.45)); bossHero.position.y = lerp(-4 + 0.62, 4.5, eio(seg(t, 13.25, 13.45)));
    cam.up.set(0, 1, 0); cam.position.set(500 + sx + Math.sin(lt * 0.5) * 1.2, 0.4 + sy, lerp(13, 9.5, eo(lt / 3))); cam.lookAt(500, 2.2, -6); cam.fov = 58; cam.updateProjectionMatrix();
    if (t < 11.4) { ui.fillStyle = 'rgba(0,0,0,' + (1 - seg(t, 11.3, 11.4)) + ')'; ui.fillRect(0, 0, W, H); const str = 'AND THEN...', n = Math.floor(seg(t, 10.8, 11.25) * str.length); px(str.slice(0, n).padEnd(str.length, ' '), 540, 960, 12, '#f2f4ff'); }
    slam('2 BOSSES', t, 12.0, 540, 300, 21, '#ff5a2a', { glow: 'rgba(255,90,42,0.8)' });
  } else if (t < 16.2) {
    show('skins'); const lt = t - 13.8; ringG.rotation.y = lt * 0.9; ringSk.forEach((m, i) => (m.position.y = Math.abs(Math.sin(lt * 6 + i)) * 0.4));
    const ci = Math.min(centerSk.length - 1, Math.floor(lt / 0.3)); centerSk.forEach((m, i) => { m.visible = i === ci; const pk = 1 + 0.3 * Math.exp(-((lt % 0.3) * 20)); m.scale.setScalar(i === centerSk.length - 1 ? 1 + 0.25 * Math.exp(-(lt - ci * 0.3) * 8) : pk); m.rotation.y = Math.sin(lt * 2) * 0.5; m.position.y = 0.3; });
    cam.up.set(0, 1, 0); cam.position.set(1000 + sx, 2.6 + sy, lerp(10.5, 8.5, eo(lt / 2.4))); cam.lookAt(1000, 0.2, 0); cam.fov = 60; cam.updateProjectionMatrix();
    const n = Math.round(40 * eo(seg(t, 13.9, 15.0)));
    if (t < 15.0) px(n + ' SKINS', 540, 300, 18, '#f2f4ff'); else slam('40+ SKINS', t, 15.0, 540, 300, 18, '#ffd23f', { from: 1.5, glow: 'rgba(255,210,63,0.6)' });
    px('UNLOCK THEM ALL', 540, 1620, 8, '#27d7ff', { a: seg(t, 15.2, 15.4) });
  } else {
    show('logo'); const lt = t - 16.2, L0 = 16.8;
    letters.forEach((m, i) => { const up = i >= 4, t0 = L0 + i * 0.06, k = seg(t, t0 - 0.22, t0), row = up ? -1.4 : 1.4, col = (i % 4 - 1.5) * 1.85, sq = t >= t0 ? 1 - 0.3 * Math.exp(-(t - t0) * 10) * Math.cos((t - t0) * 30) : 1;
      m.position.set(col, row + (1 - k * k) * (up ? -9 : 9), 0); m.scale.set(1 / sq, sq, 1); m.visible = t >= t0 - 0.22; m.rotation.x = (1 - k) * (up ? -1.2 : 1.2); });
    const pr = (u) => lerp(-12, 3.2, eo(seg(u, 0, 1.6)));
    paradeLead.position.set(pr(lt), -5 + 0.7 + Math.abs(Math.sin(t * 14)) * 0.15 * (lt < 1.6 ? 1 : 0) + Math.sin(Math.PI * seg(t, 19.2, 19.6)) * 1.4, 2);
    parade.forEach((m, i) => { const u = lt - 0.06 * (i + 1); m.position.set(pr(u) - 1.3 - i * 0.95, -5 + 0.56 + (u < 1.6 ? Math.abs(Math.sin(t * 14 + i)) * 0.12 : 0) + Math.sin(Math.PI * seg(t, 19.25 + i * 0.03, 19.65 + i * 0.03)) * 1.1, 2); });
    cam.up.set(0, 1, 0); const a = Math.sin(lt * 0.35) * 0.22; cam.position.set(1500 + Math.sin(a) * 14 + sx, -0.6 + sy, Math.cos(a) * lerp(16.5, 14.5, eo(lt / 4.8))); cam.lookAt(1500, -1.3, 0); cam.fov = 62; cam.updateProjectionMatrix();
    logLight.intensity = 25 + 90 * Math.exp(-Math.max(0, t - 17.0) * 3) * (t > 17 ? 1 : 0);
    slam('FREE. NO ADS.', t, 18.0, 540, 1400, 11, '#f2f4ff');
    const pk = backOut(seg(t, 18.6, 18.9)); if (pk > 0) { ui.save(); ui.translate(540, 1570); ui.scale(pk, pk); ui.rotate(-0.04); const pw = FF.font.width('PLAY FREE', 10) + 110; ui.fillStyle = '#ffd23f'; ui.shadowColor = 'rgba(255,210,63,0.7)'; ui.shadowBlur = 40; ui.fillRect(-pw / 2, -70, pw, 140); ui.shadowBlur = 0; px('PLAY FREE', 0, 0, 10, '#1a0b00', { nol: true }); ui.restore(); }
    px('WEB + ANDROID', 540, 1710, 7, '#27d7ff', { a: seg(t, 18.9, 19.1) });
  }
  camLight.position.copy(cam.position);
  bloom.strength = t >= 16.2 ? 0.5 : t >= 13.8 ? 0.7 : 0.9;
  composer.render();
  // flashes on the cuts and hits
  let fa = 0; for (const [t0, a] of [[1.8, 0.35], [7.2, 0.25], [10.8, 0.5], [11.4, 0.7], [13.8, 0.45], [16.2, 0.4], [17.0, 0.45], [19.2, 0.15]]) { const d = t - t0; if (d >= 0 && d < 0.25) fa = Math.max(fa, a * (1 - d / 0.25)); }
  if (FLIPS.some((f) => t - f >= 0 && t - f < 0.12 && f > 2)) fa = Math.max(fa, 0.12);
  if (fa > 0) { ui.fillStyle = t >= 11.4 && t < 11.7 ? 'rgba(255,90,40,' + fa + ')' : 'rgba(255,255,255,' + fa + ')'; ui.fillRect(0, 0, W, H); }
  const v = ui.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); ui.fillStyle = v; ui.fillRect(0, 0, W, H);
  return true;
};
window.DUR = DUR; window.ready = true;
