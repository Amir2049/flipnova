// PROTOTYPE - NOT FOR PRODUCTION
// Question: Can an arcade 5-a-side football game in the browser feel big, fast and legendary?
// Legend Ball: three.js scene, procedural rigged players, ball physics with spin, team AI
// (dynamic formation, support spots, pressing, keeper prediction), restarts, goal replay.
// Fixed step 1/60, seeded rng(), every tuning value read through tune.X, window.game hooks.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => { const v = window.CONFIG[k]; return v && typeof v === 'object' ? v.value : v; } });
let seed = (+params.get('seed') || window.CONFIG.seed) >>> 0;
function rng() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
let fseed = 12345; function frng() { fseed = fseed * 16807 % 2147483647; return (fseed - 1) / 2147483646; } // looks only
const events = []; let simT = 0;
function emit(type, d) { events.push({ type, t: +simT.toFixed(2), ...(d || {}) }); if (events.length > 500) events.shift(); }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const pick = a => a[Math.floor(frng() * a.length)];

// ---------- pitch ----------
const HL = 52, HW = 34, GW = 3.66, GH = 2.44, GD = 2.0, BR = 0.22;
const PB_D = 16.5, PB_W = 20.16, GA_D = 5.5, GA_W = 9.16, PEN = 11, CC = 9.15; // the real markings
const COARSE = matchMedia('(pointer: coarse)').matches || params.has('touch');
const KITS = [
  { name: 'الصقور', shirt: 0xd7263d, shorts: 0xf4f4f4, socks: 0xd7263d, gk: 0x23d9a0, ring: 0xff4d5e, css: '#d7263d', hair: 0x1b1006 },
  { name: 'الأمواج', shirt: 0x1f6feb, shorts: 0x0d1b2a, socks: 0x1f6feb, gk: 0x9b5cff, ring: 0x4da3ff, css: '#1f6feb', hair: 0x2a1a0c },
  { name: 'النمور', shirt: 0xffb000, shorts: 0x111111, socks: 0x111111, gk: 0x00c2ff, ring: 0xffd23f, css: '#ffb000', hair: 0x120a04 },
  { name: 'الأشباح', shirt: 0xf2f2f2, shorts: 0x5a5a66, socks: 0xf2f2f2, gk: 0xe01e5a, ring: 0xffffff, css: '#f2f2f2', hair: 0x3a2412 },
];
let kits = [KITS[0], KITS[1]];
const FORM = [ // 4-3-3 for the team that attacks +x; kickoff positions in kx,kz
  { role: 'GK', x: -HL + 1.5, z: 0, kx: -HL + 1.5, kz: 0, num: 1 },
  { role: 'DF', x: -36, z: -22, kx: -34, kz: -22, num: 3 }, { role: 'DF', x: -39, z: -8, kx: -37, kz: -8, num: 4 },
  { role: 'DF', x: -39, z: 8, kx: -37, kz: 8, num: 5 }, { role: 'DF', x: -36, z: 22, kx: -34, kz: 22, num: 2 },
  { role: 'MF', x: -22, z: -13, kx: -18, kz: -13, num: 6 }, { role: 'MF', x: -25, z: 0, kx: -20, kz: 0, num: 8 }, { role: 'MF', x: -22, z: 13, kx: -18, kz: 13, num: 7 },
  { role: 'FW', x: -6, z: -20, kx: -3, kz: -20, num: 11 }, { role: 'FW', x: -3, z: 0, kx: -0.6, kz: 0.4, num: 9, st: true }, { role: 'FW', x: -6, z: 20, kx: -3, kz: 20, num: 10 },
];
const NP = FORM.length, ST = 9;
const sgn = team => team === 0 ? 1 : -1; // direction a team attacks

// ---------- renderer ----------
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !COARSE, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('shots') });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, COARSE ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfe3ff, 160, 420);
const camera = new THREE.PerspectiveCamera(42, 1, 0.3, 600);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), tune.bloom, 0.4, 0.93); if (!COARSE) composer.addPass(bloom);
composer.addPass(new OutputPass());
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  bloom.resolution.set(w / 2, h / 2); }
addEventListener('resize', resize); resize();

// sky: an evening gradient dome with a few stars
{ const g = new THREE.SphereGeometry(400, 32, 16); const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {}, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){ float y = vP.y; vec3 top = vec3(0.13,0.42,0.92), mid = vec3(0.38,0.66,0.98), hor = vec3(0.82,0.93,1.0);
        vec3 c = mix(hor, mid, smoothstep(-0.02, 0.18, y)); c = mix(c, top, smoothstep(0.18, 0.7, y));
        vec2 q = floor(vP.xz / max(0.2, y) * 220.0); float s = step(0.997, h(q)) * smoothstep(0.25, 0.6, y); c += s * 0.0;
        gl_FragColor = vec4(c, 1.0); }` });
  scene.add(new THREE.Mesh(g, m)); }
{ const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xbcd6f0, fog: false }); const sg = new THREE.SphereGeometry(1, 12, 8);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + frng() * 0.3, r = 240 + frng() * 60; const cl = new THREE.Group(); cl.position.set(Math.cos(a) * r, 55 + frng() * 45, Math.sin(a) * r);
    for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(sg, cm); b.scale.setScalar(9 + frng() * 9); b.position.set((frng() - 0.5) * 36, (frng() - 0.2) * 8, (frng() - 0.5) * 14); cl.add(b); } cl.lookAt(0, cl.position.y, 0); scene.add(cl); } }
const hemi = new THREE.HemisphereLight(0xffffff, 0x5a8a3a, 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4e0, 2.6); sun.position.set(-40, 80, 45); sun.castShadow = !COARSE; renderer.shadowMap.enabled = !COARSE;
{ const s = COARSE ? Math.min(1024, tune.shadow_quality) : tune.shadow_quality; sun.shadow.mapSize.set(s, s); const c = sun.shadow.camera; c.left = -64; c.right = 64; c.top = 46; c.bottom = -46; c.near = 10; c.far = 220; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; }
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight(0x8fb0ff, 0.5); fill.position.set(30, 25, -40); scene.add(fill);

// grass with stripes and the lines, drawn once on a canvas
function pitchTexture() { const PX = COARSE ? 14 : 20, w = (HL * 2 + 10) * PX, h = (HW * 2 + 10) * PX; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const X = x => (x + HL + 5) * PX, Z = z => (z + HW + 5) * PX;
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#43b52f' : '#52c83a'; g.fillRect(X(-HL - 5 + i * (HL * 2 + 10) / 24), 0, (HL * 2 + 10) / 24 * PX + 1, h); }
  for (let k = 0; k < (COARSE ? 30000 : 80000); k++) { const v = frng(); g.fillStyle = v < 0.5 ? `rgba(20,60,10,${frng() * 0.18})` : `rgba(160,220,110,${frng() * 0.1})`; g.fillRect(frng() * w, frng() * h, 1 + frng() * 2, 1 + frng() * 3); }
  const grd = g.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.7); grd.addColorStop(0, 'rgba(255,255,220,0.06)'); grd.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 0.13 * PX; g.lineCap = 'round';
  const line = (pts) => { g.beginPath(); g.moveTo(X(pts[0][0]), Z(pts[0][1])); for (const p of pts.slice(1)) g.lineTo(X(p[0]), Z(p[1])); g.stroke(); };
  line([[-HL, -HW], [HL, -HW], [HL, HW], [-HL, HW], [-HL, -HW]]); line([[0, -HW], [0, HW]]);
  g.beginPath(); g.arc(X(0), Z(0), CC * PX, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(0), Z(0), 0.25 * PX, 0, 7); g.fill();
  for (const s of [-1, 1]) { const gx = s * HL; line([[gx, -PB_W], [gx - s * PB_D, -PB_W], [gx - s * PB_D, PB_W], [gx, PB_W]]); line([[gx, -GA_W], [gx - s * GA_D, -GA_W], [gx - s * GA_D, GA_W], [gx, GA_W]]);
    g.beginPath(); g.arc(X(gx - s * PEN), Z(0), 0.22 * PX, 0, 7); g.fill();
    g.beginPath(); const a0 = s > 0 ? Math.PI - 0.93 : -0.93, a1 = s > 0 ? Math.PI + 0.93 : 0.93; g.arc(X(gx - s * PEN), Z(0), CC * PX, a0, a1); g.stroke();
    for (const zz of [-HW, HW]) { g.beginPath(); g.arc(X(gx), Z(zz), 1 * PX, 0, 7); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; }
const pitch = new THREE.Mesh(new THREE.PlaneGeometry(HL * 2 + 10, HW * 2 + 10), new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 0.92, metalness: 0 }));
pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; scene.add(pitch);
{ const outer = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), new THREE.MeshStandardMaterial({ color: 0x23451a, roughness: 1 })); outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; outer.receiveShadow = true; scene.add(outer); }

// goals with a net that bulges
const goals = [];
function makeGoal(s) { const grp = new THREE.Group(); const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.2 });
  const post = new THREE.CylinderGeometry(0.07, 0.07, GH, 12); const bar = new THREE.CylinderGeometry(0.07, 0.07, GW * 2 + 0.14, 12);
  for (const z of [-GW, GW]) { const m = new THREE.Mesh(post, white); m.position.set(0, GH / 2, z); m.castShadow = true; grp.add(m); }
  const cb = new THREE.Mesh(bar, white); cb.rotation.x = Math.PI / 2; cb.position.set(0, GH, 0); cb.castShadow = true; grp.add(cb);
  const thin = new THREE.MeshStandardMaterial({ color: 0xdddddd }); const back = new THREE.CylinderGeometry(0.03, 0.03, GW * 2, 8);
  const bb = new THREE.Mesh(back, thin); bb.rotation.x = Math.PI / 2; bb.position.set(s * GD, 0.03, 0); grp.add(bb);
  for (const z of [-GW, GW]) { const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(GD, GH), 8), thin); sb.position.set(s * GD / 2, GH / 2, z); sb.rotation.z = s * Math.atan2(GD, GH); grp.add(sb); }
  const NV = 10, NZ = 24, rest = [], idxs = []; // the back net slopes from the bar down to the back bar
  for (let i = 0; i <= NV; i++) for (let j = 0; j <= NZ; j++) { const u = i / NV; rest.push(s * GD * u, GH * (1 - u), -GW + 2 * GW * j / NZ); const k = i * (NZ + 1) + j; if (j < NZ) idxs.push(k, k + 1); if (i < NV) idxs.push(k, k + NZ + 1); }
  const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(rest.slice(), 3)); ng.setIndex(idxs);
  const backNet = new THREE.LineSegments(ng, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); grp.add(backNet);
  for (const z of [-GW, GW]) { const v = []; const n = 10;
    for (let i = 0; i <= n; i++) { const y = GH * i / n; const d = GD * (1 - y / GH); v.push(0, y, z, s * d, y * 0 + (y), z); }
    for (let i = 0; i <= n; i++) { const x = s * GD * i / n; const top = GH * (1 - i / n); v.push(x, 0, z, x, top, z); }
    const ls = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })); grp.add(ls); }
  grp.position.set(s * HL, 0, 0); scene.add(grp);
  return { grp, backNet, rest: Float32Array.from(rest), s, bulge: 0, bz: 0, by: 0 }; }
goals.push(makeGoal(1), makeGoal(-1)); // goals[0] is at +x (team 0 attacks it)
function updateNets(dt) { for (const gl of goals) { gl.bulge *= Math.pow(0.04, dt); const pos = gl.backNet.geometry.attributes.position; const a = pos.array;
    for (let i = 0; i < a.length; i += 3) { const y = gl.rest[i + 1], z = gl.rest[i + 2]; const d2 = (z - gl.bz) ** 2 + (y - gl.by) ** 2; a[i] = gl.rest[i] + gl.s * gl.bulge * Math.exp(-d2 / 1.6); }
    pos.needsUpdate = true; } }

// stadium: stands, crowd, floodlights, LED boards
const crowdCount = COARSE ? 2400 : 6000;
const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.75, 0.4), new THREE.MeshLambertMaterial(), crowdCount);
const crowdBase = []; const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3(), _e = new THREE.Euler();
{ const standMat = new THREE.MeshStandardMaterial({ color: 0x6b7a99, roughness: 0.9 }); const roofMat = new THREE.MeshStandardMaterial({ color: 0x151925, roughness: 0.6, metalness: 0.4 });
  const sides = [ { cx: 0, cz: -(HW + 10.5), len: HL * 2 + 18, rot: 0, out: [0, -1] }, { cx: 0, cz: HW + 10.5, len: HL * 2 + 18, rot: Math.PI, out: [0, 1] },
    { cx: -(HL + 10.5), cz: 0, len: HW * 2 + 6, rot: Math.PI / 2, out: [-1, 0] }, { cx: HL + 10.5, cz: 0, len: HW * 2 + 6, rot: -Math.PI / 2, out: [1, 0] } ];
  const col = new THREE.Color(); let n = 0; const rows = 14;
  for (const s of sides) { const g = new THREE.Group(); g.position.set(s.cx, 0, s.cz); g.rotation.y = s.rot; scene.add(g);
    for (let r = 0; r < rows; r++) { const step = new THREE.Mesh(new THREE.BoxGeometry(s.len, 0.9 + r * 0.9, 1.05), standMat); step.position.set(0, (0.9 + r * 0.9) / 2, -(-6.5 + r * 1.05)); step.receiveShadow = true; g.add(step); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(s.len + 4, 0.6, 12), roofMat); roof.position.set(0, 21, -(-1 + 10)); g.add(roof);
    const per = Math.floor(crowdCount / 4 / rows);
    for (let r = 0; r < rows; r++) for (let i = 0; i < per && n < crowdCount; i++) { const lx = -s.len / 2 + 1 + (i + frng() * 0.4) * (s.len - 2) / per, ly = 0.9 + r * 0.9 + 0.38, lz = -(-6.5 + r * 1.05);
      const v = new THREE.Vector3(lx, ly, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), s.rot).add(new THREE.Vector3(s.cx, 0, s.cz));
      crowdBase.push({ x: v.x, y: v.y, z: v.z, ph: frng() * 6.28, rot: s.rot + Math.PI, side: s.out });
      const k = frng(); col.set(k < 0.4 ? 0xd7263d : k < 0.8 ? 0x1f6feb : pick([0xf2f2f2, 0x222222, 0xffd23f, 0x3a3a3a])); col.offsetHSL(0, 0, (frng() - 0.5) * 0.15); crowd.setColorAt(n, col); n++; } }
  crowd.count = n; scene.add(crowd);
  // floodlights
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x40485a, metalness: 0.6, roughness: 0.4 }); const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff6dd });
  for (const [x, z] of [[-HL - 14, -HW - 14], [HL + 14, -HW - 14], [-HL - 14, HW + 14], [HL + 14, HW + 14]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 34, 8), towerMat); t.position.set(x, 17, z); scene.add(t);
    const head = new THREE.Group(); head.position.set(x, 35, z); head.lookAt(0, 0, 0); scene.add(head);
    for (let i = 0; i < 12; i++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.55, 12), lampMat); l.position.set(-2.2 + (i % 4) * 1.45, -1 + Math.floor(i / 4) * 1.2, 0.2); head.add(l); }
    }
}
// LED boards with scrolling text
const ledTex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#05060a'; g.fillRect(0, 0, 1024, 64);
  const words = ['كورة الأساطير', '⚽', 'نَفَس الأسطورة', '★', 'الماتش الكبير', '⚽']; g.font = 'bold 40px Cairo, Tahoma, sans-serif'; g.textBaseline = 'middle'; let x = 20;
  for (let i = 0; i < 6; i++) { const w = words[i]; g.fillStyle = i % 2 ? '#ffd23f' : '#ffffff'; g.direction = 'rtl'; g.textAlign = 'left'; g.fillText(w, x, 34); x += g.measureText(w).width + 46; }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
{ const m = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false }); m.color.setScalar(1.6);
  const mk = (len, x, z, ry) => { const tex = ledTex.clone(); tex.repeat.set(len / 26, 1); tex.needsUpdate = true; const mm = m.clone(); mm.map = tex; const b = new THREE.Mesh(new THREE.BoxGeometry(len, 0.9, 0.15), mm); b.position.set(x, 0.45, z); b.rotation.y = ry; scene.add(b); boards.push(tex); };
  var boards = []; mk(HL * 2 + 6, 0, -(HW + 2.5), 0); mk(HL * 2 + 6, 0, HW + 2.5, Math.PI); mk(HW * 2 - GW * 2 - 6, -(HL + 3), 0, Math.PI / 2); mk(HW * 2 - GW * 2 - 6, HL + 3, 0, -Math.PI / 2); window.__boards = boards; }

// ---------- players: a procedural, rigged, stylized footballer ----------
const G = { cap: (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10), sph: r => new THREE.SphereGeometry(r, 16, 12) };
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0xa86b3c];
const geo = { torso: G.cap(0.21, 0.3), arm: G.cap(0.07, 0.22), fore: G.cap(0.06, 0.2), thigh: G.cap(0.1, 0.3), shin: G.cap(0.078, 0.28), head: G.sph(0.185), hair: new THREE.SphereGeometry(0.195, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
  boot: new THREE.BoxGeometry(0.13, 0.1, 0.3), neck: G.cap(0.055, 0.05), hand: G.sph(0.058), eye: G.sph(0.03), spike: new THREE.ConeGeometry(0.06, 0.16, 6), afro: G.sph(0.23), ear: G.sph(0.04) };
// a cartoon look: toon shading in three bands, bright colours, big heads, eyes
const toonGrad = (() => { const t = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
const toon = c => new THREE.MeshToonMaterial({ color: c, gradientMap: toonGrad });
const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const blobGeo = new THREE.PlaneGeometry(1.2, 1.2), blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false });
const BOOTS = [0xff3df0, 0x00e5ff, 0xb6ff00, 0xffffff, 0xff8a00, 0x111111];
function numberTexture(n, fg, bg) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 64, 64); g.fillStyle = fg; g.font = 'bold 46px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeText(String(n), 32, 36); g.fillText(String(n), 32, 36); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function makeModel(kit, gk, num) {
  const shirtC = gk ? kit.gk : kit.shirt; const skin = toon(SKIN[Math.floor(frng() * SKIN.length)]), shirt = toon(shirtC), shorts = toon(kit.shorts), socks = toon(gk ? kit.gk : kit.socks), boot = toon(pick(BOOTS)), hairM = toon(pick([kit.hair, 0x0b0704, 0x4a2c14, 0xd9b26a, 0xff7a1a])), dark = new THREE.MeshBasicMaterial({ color: 0x15100c });
  const root = new THREE.Group(), body = new THREE.Group(), hips = new THREE.Group(); root.add(body); body.add(hips); hips.position.y = 0.92;
  const sh = !COARSE; const m = (g, mt, p) => { const x = new THREE.Mesh(g, mt); x.castShadow = sh; p.add(x); return x; };
  const spine = new THREE.Group(); hips.add(spine); spine.position.y = 0.05;
  const t = m(geo.torso, shirt, spine); t.position.y = 0.3; t.scale.set(1.3, 1, 0.85);
  const neck = m(geo.neck, skin, spine); neck.position.y = 0.6; const headG = new THREE.Group(); spine.add(headG); headG.position.y = 0.8;
  m(geo.head, skin, headG); for (const x of [-1, 1]) { const e = new THREE.Mesh(geo.eye, dark); e.position.set(x * 0.065, 0.02, 0.165); e.scale.set(1, 1.5, 0.6); headG.add(e); const ear = new THREE.Mesh(geo.ear, skin); ear.position.set(x * 0.18, 0, 0); headG.add(ear); }
  const style = Math.floor(frng() * 4);
  if (style === 0 || style === 1) { const hr = m(geo.hair, hairM, headG); hr.position.y = 0.03; hr.rotation.x = -0.3; }
  if (style === 1) for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(geo.spike, hairM); const a = i / 6 * Math.PI * 1.6 - 0.8; sp.position.set(Math.sin(a) * 0.1, 0.17, Math.cos(a) * 0.06 - 0.03); sp.rotation.set(-0.5 + Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.6); headG.add(sp); }
  if (style === 2) { const af = m(geo.afro, hairM, headG); af.position.set(0, 0.07, -0.03); af.scale.set(1, 0.85, 1); }
  if (style === 3) { const hr = m(geo.hair, hairM, headG); hr.position.y = 0.0; hr.scale.set(1, 0.6, 1); }
  const nb = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), new THREE.MeshToonMaterial({ map: numberTexture(num, '#fff', '#' + new THREE.Color(shirtC).getHexString()), gradientMap: toonGrad })); nb.position.set(0, 0.34, -0.185); nb.rotation.y = Math.PI; spine.add(nb);
  const arm = side => { const sh = new THREE.Group(); spine.add(sh); sh.position.set(side * 0.3, 0.5, 0); const u = m(geo.arm, shirt, sh); u.position.y = -0.13;
    const el = new THREE.Group(); sh.add(el); el.position.y = -0.28; const f = m(geo.fore, gk ? shirt : skin, el); f.position.y = -0.12; const h = m(geo.hand, gk ? toon(0xf5f5f5) : skin, el); h.position.y = -0.26; if (gk) h.scale.setScalar(1.6); return { sh, el }; };
  const leg = side => { const th = new THREE.Group(); hips.add(th); th.position.set(side * 0.12, 0, 0); const u = m(geo.thigh, shorts, th); u.position.y = -0.19; u.scale.set(1.2, 1, 1.2);
    const kn = new THREE.Group(); th.add(kn); kn.position.y = -0.43; const s = m(geo.shin, socks, kn); s.position.y = -0.19; const b = m(geo.boot, boot, kn); b.position.set(0, -0.43, 0.06); return { th, kn }; };
  const L = arm(1), R = arm(-1), LL = leg(1), RL = leg(-1);
  const blob = new THREE.Mesh(blobGeo, blobMat); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.025; root.add(blob);
  return { root, body, hips, spine, headG, la: L, ra: R, ll: LL, rl: RL, blob }; }
function newAnim() { return { ph: 0, spd: 0, kick: 0, slide: 0, dive: 0, diveS: 1, fall: 0, cel: 0, jump: 0, hold: 0, tackle: 0, gkReady: 0, sad: 0, throwIn: 0, head: 0 }; }
function pose(M, a, t) { const amp = clamp(a.spd / 7.5, 0, 1); const s = Math.sin(a.ph), c = Math.cos(a.ph);
  let hipY = 0.92 + Math.abs(s) * 0.06 * amp, lean = 0.12 + amp * 0.28, bodyRz = 0, bodyRx = 0, bodyY = 0;
  let lt = -s * 0.85 * amp, rt = s * 0.85 * amp, lk = Math.max(0, c) * 1.3 * amp + 0.1, rk = Math.max(0, -c) * 1.3 * amp + 0.1;
  let ls = s * 0.8 * amp, rs = -s * 0.8 * amp, lsz = 0.12, rsz = -0.12, le = -0.5 - amp * 0.5, re = -0.5 - amp * 0.5;
  if (amp < 0.05) { const br = Math.sin(t * 2.2) * 0.02; lean = 0.08 + br; ls = 0.05; rs = 0.05; }
  if (a.gkReady > 0) { const k = a.gkReady; hipY -= 0.18 * k; lt -= 0.45 * k; rt -= 0.45 * k; lk += 0.8 * k; rk += 0.8 * k; lsz += 0.5 * k; rsz -= 0.5 * k; ls -= 0.4 * k; rs -= 0.4 * k; lean += 0.25 * k; }
  if (a.hold > 0) { ls = rs = -1.25; le = re = -0.4; lsz = 0.25; rsz = -0.25; }
  if (a.throwIn > 0) { ls = rs = -2.9 - a.throwIn * 0.3; le = re = -1.2 * a.throwIn; lsz = 0.1; rsz = -0.1; lean = -0.15; }
  if (a.kick > 0) { const k = 1 - a.kick; // 0 → 1 over the swing
    if (k < 0.35) { const u = k / 0.35; rt = 0.7 * u; rk = 1.6 * u; } else { const u = (k - 0.35) / 0.65; rt = lerp(0.7, -1.5, Math.min(1, u * 1.6)); rk = lerp(1.6, 0.05, Math.min(1, u * 2)); }
    lt = -0.15; lk = 0.35; ls = -0.6; rs = 0.7; lsz = 0.7; rsz = -0.7; lean = 0.05 + k * 0.25; bodyY = -0.25 * Math.sin(k * Math.PI); }
  if (a.tackle > 0) { lean = 0.55; rt = -1.0; rk = 0.2; lk = 0.8; }
  if (a.head > 0) { const k = Math.sin(a.head * Math.PI); bodyY = k * 0.5; lean = -0.4 + (1 - a.head) * 0.9; ls = rs = -0.6; lsz = 0.9; rsz = -0.9; }
  if (a.jump > 0) bodyY = Math.sin(a.jump * Math.PI) * 0.6;
  if (a.cel > 0) { const k = Math.min(1, a.cel); ls = rs = -2.8 * k; lsz = 0.5 * k; rsz = -0.5 * k; le = re = -0.2; bodyY = Math.abs(Math.sin(t * 7)) * 0.35 * k; }
  if (a.sad > 0) { lean = 0.7 * a.sad; ls = rs = 0.1; le = re = -0.1; }
  M.body.rotation.set(0, 0, 0); M.body.position.set(0, 0, 0);
  if (a.slide > 0) { hipY = 0.32; bodyRx = 0; lean = -1.15; rt = -1.45; rk = 0.05; lt = -0.6; lk = 1.6; ls = 0.6; rs = 0.4; lsz = 1.2; rsz = -1.2; }
  if (a.fall > 0) { const k = Math.min(1, a.fall * 2); bodyRx = -1.45 * k; hipY = lerp(hipY, 0.22, k); lt = rt = -0.2; lk = rk = 0.3; ls = rs = -1.6 * k; }
  if (a.dive > 0) { const k = Math.min(1, a.dive); bodyRz = -a.diveS * 1.35 * k; hipY = 0.92 + Math.sin(Math.min(1, a.dive) * Math.PI) * 0.4 * (a.diveH || 1); ls = rs = -0.2; lsz = a.diveS > 0 ? 2.7 : 1.0; rsz = a.diveS > 0 ? -1.0 : -2.7; le = re = 0; lt = -0.3; rt = 0.3; lk = rk = 0.4; lean = 0.1; }
  M.hips.position.y = hipY + bodyY; M.body.rotation.x = bodyRx; M.body.rotation.z = bodyRz;
  M.spine.rotation.x = lean; M.ll.th.rotation.x = lt; M.rl.th.rotation.x = rt; M.ll.kn.rotation.x = lk; M.rl.kn.rotation.x = rk;
  M.la.sh.rotation.set(ls, 0, lsz); M.ra.sh.rotation.set(rs, 0, rsz); M.la.el.rotation.x = le; M.ra.el.rotation.x = re; }

// ---------- entities ----------
const players = []; let human = null; let HUMAN_TEAM = 0; let autoplay = params.has('autoplay');
function makePlayers() { for (const p of players) scene.remove(p.M.root); players.length = 0;
  for (let team = 0; team < 2; team++) for (let slot = 0; slot < NP; slot++) { const f = FORM[slot]; const M = makeModel(kits[team], f.role === 'GK', f.num); scene.add(M.root);
    players.push({ id: team * NP + slot, team, slot, role: f.role, pos: new THREE.Vector3(), vel: new THREE.Vector3(), face: team === 0 ? 0 : Math.PI, M, anim: newAnim(),
      kickCD: 0, stun: 0, slideT: 0, slideDir: new THREE.Vector3(), skillT: 0, skillDir: new THREE.Vector3(), tackleCD: 0, decideT: 0, target: new THREE.Vector3(), sprint: false, gk: { dive: null, react: 0, holdT: 0 }, aiKick: null }); } }
const ball = { pos: new THREE.Vector3(0, BR, 0), vel: new THREE.Vector3(), spin: 0, owner: null, last: null, ownT: 0, legend: false, held: false, inGoal: false, passTo: null, passT: 0, shotBy: null };
const ballMesh = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fafafa'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#111'; for (let i = 0; i < 12; i++) { const x = (i % 6) * 44 + (i > 5 ? 22 : 0) + 10, y = i > 5 ? 86 : 34; g.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); } g.fill(); }
  g.fillStyle = '#ffb300'; g.fillRect(0, 60, 256, 8); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(BR, 24, 16), new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, emissive: 0xff5500, emissiveIntensity: 0 })); m.castShadow = true; scene.add(m); return m; })();
const ballShadow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; })();
const ring = (() => { const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 32), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9, toneMapped: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.03; g.add(r);
  const a = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 3), new THREE.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false })); a.rotation.x = Math.PI; a.position.y = 2.25; g.add(a); g.arrow = a; scene.add(g); return g; })();
const aimLine = (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.18), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return m; })();

// particles: one additive cloud (fire, sparks) and one normal (grass, confetti)
function makeCloud(N, additive) { const g = new THREE.BufferGeometry(); const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, vertexColors: true,
    vertexShader: 'attribute float size; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * 300.0 / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard; float a = ${additive ? 'pow(1.0 - r*2.0, 1.6)' : '1.0 - smoothstep(0.35,0.5,r)'}; gl_FragColor = vec4(vC * ${additive ? '2.2' : '1.0'}, a); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); return { N, pos, col, size, g, list: [], additive }; }
const fxAdd = makeCloud(900, true), fxNorm = makeCloud(900, false);
function spawn(cl, x, y, z, vx, vy, vz, life, r, g, b, size, grav = 9) { if (cl.list.length >= cl.N) cl.list.shift(); cl.list.push({ x, y, z, vx, vy, vz, life, t: 0, r, g, b, size, grav }); }
function updateCloud(cl, dt) { const L = cl.list; let j = 0; for (const p of L) { p.t += dt; if (p.t >= p.life) continue; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.02) { p.y = 0.02; p.vy *= -0.3; p.vx *= 0.7; p.vz *= 0.7; } L[j++] = p; } L.length = j;
  for (let i = 0; i < cl.N; i++) { const p = L[i]; if (p) { const k = 1 - p.t / p.life; cl.pos[i * 3] = p.x; cl.pos[i * 3 + 1] = p.y; cl.pos[i * 3 + 2] = p.z; cl.col[i * 3] = p.r * (cl.additive ? k : 1); cl.col[i * 3 + 1] = p.g * (cl.additive ? k : 1); cl.col[i * 3 + 2] = p.b * (cl.additive ? k : 1); cl.size[i] = p.size * (cl.additive ? (0.4 + k * 0.6) : 1); } else cl.size[i] = 0; }
  cl.g.attributes.position.needsUpdate = cl.g.attributes.color.needsUpdate = cl.g.attributes.size.needsUpdate = true; }
function grassPuff(x, z, n = 8, power = 1) { for (let i = 0; i < n; i++) spawn(fxNorm, x, 0.05, z, (frng() - 0.5) * 3 * power, 1 + frng() * 3 * power, (frng() - 0.5) * 3 * power, 0.5 + frng() * 0.4, 0.25 + frng() * 0.15, 0.45 + frng() * 0.2, 0.12, 0.05 + frng() * 0.05, 14); }
function sparks(x, y, z, n, col = [1, 0.7, 0.2], sp = 8) { for (let i = 0; i < n; i++) { const a = frng() * 6.28, b = frng() * 3.14; spawn(fxAdd, x, y, z, Math.cos(a) * Math.sin(b) * sp * frng(), Math.cos(b) * sp * frng() + 2, Math.sin(a) * Math.sin(b) * sp * frng(), 0.3 + frng() * 0.5, col[0], col[1], col[2], 0.12 + frng() * 0.15, 6); } }
function confetti(team) { const c = new THREE.Color(kits[team].shirt); for (let i = 0; i < 260; i++) { const side = frng() < 0.5 ? -1 : 1; const w = frng() < 0.5 ? c : new THREE.Color(pick([0xffffff, 0xffd23f]));
  spawn(fxNorm, (frng() - 0.5) * HL * 2, 14 + frng() * 8, side * (HW + 6 + frng() * 6), (frng() - 0.5) * 2, -frng(), -side * (2 + frng() * 4), 4 + frng() * 2, w.r, w.g, w.b, 0.12 + frng() * 0.08, 1.2); } }

// ---------- audio ----------
const audio = (() => { let ac, master, crowdG, crowdF, chantT = 0, muted = false; const nb = n => { const b = ac.createBuffer(1, ac.sampleRate * n, ac.sampleRate); const d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { const w = frng() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } return b; };
  const wn = n => { const b = ac.createBuffer(1, ac.sampleRate * n, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = frng() * 2 - 1; return b; };
  let white;
  function init() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } master = ac.createGain(); master.gain.value = tune.volume; master.connect(ac.destination); white = wn(1);
    const src = ac.createBufferSource(); src.buffer = nb(4); src.loop = true; crowdF = ac.createBiquadFilter(); crowdF.type = 'bandpass'; crowdF.frequency.value = 700; crowdF.Q.value = 0.6; crowdG = ac.createGain(); crowdG.gain.value = 0.0; src.connect(crowdF); crowdF.connect(crowdG); crowdG.connect(master); src.start(); }
  function noise(t, dur, type, f0, f1, vol, q = 1) { const s = ac.createBufferSource(); s.buffer = white; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05); }
  function tone(t, f0, f1, dur, vol, type = 'sine') { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05); }
  return { init, get on() { return !!ac; },
    kick(p) { if (!ac) return; const t = ac.currentTime; tone(t, 150 + p * 60, 45, 0.12 + p * 0.08, 0.35 + p * 0.5); noise(t, 0.05, 'highpass', 2500, 1500, 0.12 + p * 0.2); },
    whistle(n = 1, long = false) { if (!ac) return; let t = ac.currentTime; for (let i = 0; i < n; i++) { const d = long && i === n - 1 ? 0.9 : 0.22; const o = ac.createOscillator(); o.frequency.value = 2900; const lfo = ac.createOscillator(); lfo.frequency.value = 32; const lg = ac.createGain(); lg.gain.value = 140; lfo.connect(lg); lg.connect(o.frequency);
        const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.02); g.gain.setValueAtTime(0.13, t + d - 0.03); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); g.connect(master); o.start(t); lfo.start(t); o.stop(t + d); lfo.stop(t + d); t += d + 0.12; } },
    net() { if (!ac) return; noise(ac.currentTime, 0.5, 'lowpass', 1800, 200, 0.4); },
    post() { if (!ac) return; const t = ac.currentTime; tone(t, 1250, 1180, 0.7, 0.25, 'triangle'); tone(t, 1870, 1800, 0.5, 0.15, 'sine'); tone(t, 520, 500, 0.4, 0.15); },
    save() { if (!ac) return; const t = ac.currentTime; noise(t, 0.12, 'bandpass', 900, 600, 0.5, 2); tone(t, 120, 60, 0.15, 0.4); },
    roar(k = 1) { if (!ac) return; const t = ac.currentTime; noise(t, 2.8 * k, 'bandpass', 900, 500, 0.5 * k, 0.5); noise(t, 2.2 * k, 'highpass', 3000, 2000, 0.08 * k); },
    ooh() { if (!ac) return; const t = ac.currentTime; noise(t, 1.2, 'bandpass', 500, 350, 0.35, 3); },
    legend() { if (!ac) return; const t = ac.currentTime; tone(t, 60, 220, 0.9, 0.35, 'sawtooth'); noise(t, 1, 'bandpass', 200, 3000, 0.25, 1); },
    boom() { if (!ac) return; const t = ac.currentTime; tone(t, 90, 30, 0.6, 0.7); noise(t, 0.4, 'lowpass', 3000, 100, 0.4); },
    tackle() { if (!ac) return; const t = ac.currentTime; tone(t, 180, 70, 0.1, 0.3); noise(t, 0.15, 'lowpass', 1200, 300, 0.25); },
    crowd(ex, dt) { if (!ac) return; crowdG.gain.setTargetAtTime(muted ? 0 : 0.07 + ex * 0.22, ac.currentTime, 0.3); crowdF.frequency.setTargetAtTime(550 + ex * 500, ac.currentTime, 0.4);
      chantT -= dt; if (chantT <= 0 && ex > 0.15) { chantT = 2.4; const t = ac.currentTime; [0, 0.3, 0.6, 0.8, 1.0].forEach(o => noise(t + o, 0.09, 'bandpass', 1400, 1000, 0.05 + ex * 0.08, 1.5)); } },
    mute() { muted = !muted; if (master) master.gain.value = muted ? 0 : tune.volume; } }; })();

// ---------- HUD ----------
const $ = id => document.getElementById(id);
let commT = 0; function say(s, hold = 2.2) { const el = $('comm'); el.textContent = s; el.style.opacity = 1; commT = hold; }
function big(s) { const el = $('big'); el.textContent = s; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
const LINES = {
  goal: ['جوووووول!', 'في الشبكة!', 'هدف ولا أروع!', 'يا سلااام!'],
  bigshot: ['تسديدة صاروخية!', 'ضربة مدفع!', 'قذيفة!'],
  save: ['الحارس طاير!', 'تصدّي عالمي!', 'إيدين من حديد!', 'أنقذها الحارس!'],
  post: ['القائم!! يا خسارة!', 'العارضة بتقول لأ!', 'الخشب أنقذهم!'],
  miss: ['برّه!', 'فوق العارضة…', 'قريبة جدًا!'],
  tackle: ['عرقلة نظيفة!', 'خطف الكورة!', 'دفاع حديد!'],
  skill: ['مهارة!', 'راوغه!', 'لعب شوارع!'],
  legend: ['تسديدة الأسطورة!!', 'النار مولّعة!', 'أسطوري!!'],
  header: ['راسية!', 'بالراس!'],
  foul: ['فاول!', 'الحكم صفّر… خطأ', 'تدخّل عنيف!'],
  long: ['بينية سحرية!', 'كورة طولية!'],
};
const stats = [{ shots: 0, passes: 0, poss: 0, tackles: 0, fouls: 0 }, { shots: 0, passes: 0, poss: 0, tackles: 0, fouls: 0 }];

// ---------- game state ----------
const S = { mode: 'title', t: 0, clock: 0, score: [0, 0], legend: 0, timeScale: 1, hitstop: 0, restart: null, goalT: 0, excite: 0, shake: 0, kickoffTeam: 0, half: 1, lastGoal: null, replay: null, rec: [], recOn: true, paused: false, charging: false, power: 0, legendCam: null, endShown: false, diff: 1 };

function setKickoff(team) { S.kickoffTeam = team; ball.owner = null; ball.vel.set(0, 0, 0); ball.pos.set(0, BR, 0); ball.spin = 0; ball.legend = false; ball.held = false; ball.inGoal = false; ball.passTo = null;
  for (const p of players) { const f = FORM[p.slot], s = sgn(p.team); let kx = f.kx, kz = f.kz; if (p.team !== team && f.st) { kx = -CC - 1; kz = 2; }
    p.pos.set(kx * s, 0, kz * s); p.vel.set(0, 0, 0); p.face = s > 0 ? 0 : Math.PI; p.stun = p.slideT = p.skillT = 0; p.kickCD = 0; Object.assign(p.anim, newAnim()); p.gk.dive = null; p.gk.holdT = 0; }
  const taker = players.find(p => p.team === team && p.slot === ST); taker.pos.set(-0.5 * sgn(team), 0, 0); giveBall(taker);
  S.mode = 'kickoff'; S.t = 0; S.restart = null; if (team === HUMAN_TEAM && !autoplay) human = taker; emit('kickoff', { team }); }
function giveBall(p) { if (ball.owner !== p) { ball.ownT = 0; if (ball.passTo && ball.passTo.team === p.team && ball.last && ball.last.team === p.team && ball.last !== p) { stats[p.team].passes++; if (p.team === HUMAN_TEAM) addLegend(tune.legend_per_pass); emit('pass_ok', { team: p.team }); } }
  ball.owner = p; ball.held = false; ball.last = p; ball.passTo = null; ball.legend = false; ball.spin = 0; ball.shotBy = null; if (p.team === HUMAN_TEAM && !autoplay && p.role !== 'GK') human = p; }
function addLegend(v) { S.legend = clamp(S.legend + v, 0, 1); }

// ---------- kicks ----------
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
function faceVec(p, out = new THREE.Vector3()) { return out.set(Math.cos(p.face), 0, Math.sin(p.face)); }
function release(p, vel, spin = 0, power = 0.5) { ball.owner = null; ball.held = false; ball.vel.copy(vel); ball.spin = spin; ball.last = p; p.kickCD = 0.32; p.anim.kick = 1; ball.ownT = 0;
  if (ball.pos.y < BR) ball.pos.y = BR; audio.kick(power); grassPuff(ball.pos.x, ball.pos.z, 4 + power * 8, 0.6 + power); if (power > 0.7) { S.hitstop = tune.hitstop * power; S.shake = Math.max(S.shake, 0.25 * power); } }
function passTo(p, r, lofted = false) { const lead = tmp.copy(r.vel).multiplyScalar(0.6); const target = tmp2.copy(r.pos).add(lead); target.y = 0;
  const from = ball.pos.clone(); from.y = 0; const d = from.distanceTo(target); const dir = target.clone().sub(from).normalize();
  let v; if (!lofted) { const sp = Math.max(tune.pass_speed_min, Math.sqrt(16 + 2 * tune.roll_friction * d) + d * 0.12); v = dir.multiplyScalar(Math.min(sp, 24)); v.y = 0.4; }
  else { const T = clamp(d / 15, 0.75, 1.7); v = dir.multiplyScalar(d / T * 0.92); v.y = tune.gravity * T / 2; }
  const fd = faceVec(p); if (fd.dot(dir) < 0.3) p.face = Math.atan2(dir.z, dir.x);
  release(p, v, 0, lofted ? 0.6 : 0.4); ball.passTo = r; ball.passT = 0; emit('pass', { from: p.id, to: r.id, lofted }); }
function throughBall(p, r) { const s = sgn(p.team); const ahead = r.pos.clone().add(new THREE.Vector3(s * 7, 0, 0)).add(r.vel.clone().multiplyScalar(0.5)); ahead.x = clamp(ahead.x, -HL + 1, HL - 1); ahead.z = clamp(ahead.z, -HW + 1.5, HW - 1.5);
  const from = ball.pos.clone(); from.y = 0; const d = from.distanceTo(ahead); const dir = ahead.clone().sub(from).normalize(); const T = clamp(d / 16, 0.8, 1.6);
  const v = dir.multiplyScalar(d / T * 0.78); v.y = tune.gravity * T / 2 * 0.85; release(p, v, 0, 0.6); ball.passTo = r; ball.passT = 0; r.runTo = ahead; r.runT = 2.2; say(pick(LINES.long), 1.5); emit('through', { from: p.id, to: r.id }); }
function shoot(p, power, aimZ, legend = false) { const s = sgn(p.team); const gx = s * (HL + 0.3); const from = ball.pos.clone();
  const gk = players.find(q => q.team !== p.team && q.role === 'GK');
  if (aimZ === null || aimZ === undefined) aimZ = (gk.pos.z > 0 ? -1 : 1) * (GW - 0.7);
  const dist = Math.hypot(gx - from.x, aimZ - from.z); const err = (1 - (p.team === HUMAN_TEAM && !autoplay ? 0.8 : tune.cpu_skill)) * 0.25 + Math.max(0, power - 0.88) * 2.2 + dist * 0.012;
  let tz = aimZ + (rng() - 0.5) * err * 6, ty = legend ? 1.9 : clamp(0.35 + power * 1.25 + (rng() - 0.3) * err * 2.2 + Math.max(0, power - 0.95) * 9, 0.2, 4.5);
  const sp = legend ? tune.legend_speed : lerp(tune.shot_speed_min, tune.shot_speed_max, clamp(power, 0, 1));
  const D = Math.hypot(gx - from.x, tz - from.z), T = D / sp; let spin = legend ? -Math.sign(tz || 1) * 1.6 : (rng() - 0.5) * 0.5;
  const v = solveShot(from, gx, tz, ty, sp, spin, T); p.face = Math.atan2(v.z, v.x);
  release(p, v, spin, legend ? 1.2 : power); ball.legend = legend; ball.shotBy = p; ball.passTo = null; stats[p.team].shots++; S.excite = Math.min(1, S.excite + 0.5);
  if (sp > 26 && !legend) say(pick(LINES.bigshot), 1.6); emit('shot', { team: p.team, power: +power.toFixed(2), legend }); }
// aim solver: fly the ball with the game's own physics (gravity, drag, spin, bounce) and correct the
// launch until it crosses the goal line where it was aimed, so curve and drag never spoil the aim
function flyTo(from, v0, spin, gx) { const p = from.clone(), v = v0.clone(); let sp2 = spin, t = 0; const dt = 1 / 120, g = tune.gravity;
  while (t < 2.5) { const px = p.x; v.y -= g * dt; const m = v.length(); v.multiplyScalar(1 - tune.air_drag * m * dt);
    const h = Math.hypot(v.x, v.z); if (sp2 && h > 1) { v.x += -v.z / h * sp2 * tune.curve * (h / 30) * dt; v.z += v.x / h * sp2 * tune.curve * (h / 30) * dt; } sp2 *= Math.pow(0.5, dt);
    p.addScaledVector(v, dt); if (p.y < BR) { p.y = BR; if (v.y < -1.2) v.y = -v.y * tune.bounce; else v.y = 0; } t += dt;
    if ((px - gx) * (p.x - gx) <= 0) return { z: p.z, y: p.y, t }; if (h < 0.5) break; } return null; }
function solveShot(from, gx, tz, ty, sp, spin, T) { const v = new THREE.Vector3(gx - from.x, 0, tz - from.z).normalize().multiplyScalar(sp); v.y = (ty - from.y) / T + 0.5 * tune.gravity * T;
  for (let i = 0; i < 7; i++) { const r = flyTo(from, v, spin, gx); if (!r) { v.y += 1.5; continue; } const ez = tz - r.z, ey = ty - r.y; if (Math.abs(ez) < 0.05 && Math.abs(ey) < 0.05) break;
    const hsp = Math.hypot(v.x, v.z); v.z += ez / r.t * 0.95; const k = hsp / Math.hypot(v.x, v.z); v.x *= k; v.z *= k; v.y += ey / r.t * 0.95; }
  return v; }
function header(p) { const s = sgn(p.team); const gx = s * HL; const toGoal = Math.abs(gx - p.pos.x) < PB_D + 1 && Math.abs(p.pos.z) < PB_W;
  let v; if (toGoal) { const tz = (rng() - 0.5) * GW * 1.6; v = new THREE.Vector3(gx - ball.pos.x, 0, tz - ball.pos.z).normalize().multiplyScalar(17); v.y = -1.5 + rng() * 3; ball.shotBy = p; stats[p.team].shots++; say(pick(LINES.header), 1.4); }
  else { v = new THREE.Vector3(s, 0, (rng() - 0.5)).normalize().multiplyScalar(12); v.y = 5; }
  p.anim.head = 1; release(p, v, 0, 0.6); p.anim.kick = 0; emit('header', { team: p.team, toGoal }); }
function tackle(p) { if (p.tackleCD > 0 || p.stun > 0) return; p.tackleCD = 0.9; p.anim.tackle = 0.35; const o = ball.owner;
  if (!o || o.team === p.team || o.role === 'GK' && o.gk.holdT > 0) return;
  const d = o.pos.distanceTo(p.pos); if (d > tune.tackle_range) { slide(p, tmp.copy(o.pos).sub(p.pos).normalize()); return; }
  if (o.skillT > 0) { p.stun = 0.7; p.anim.fall = 0.01; say(pick(LINES.skill), 1.4); if (o.team === HUMAN_TEAM) addLegend(tune.legend_per_skill); emit('skill_beat'); return; }
  const front = faceVec(o).dot(tmp.copy(p.pos).sub(o.pos).normalize()) > 0 ? 1 : 0.6; const chance = tune.tackle_success * front * (p.team === HUMAN_TEAM && !autoplay ? 1.1 : 0.6 + tune.cpu_skill * 0.6);
  if (rng() < chance) { ball.owner = null; ball.vel.copy(tmp.copy(p.pos).sub(o.pos).setY(0).normalize().multiplyScalar(2.5)).add(p.vel.clone().multiplyScalar(0.3)); ball.last = p; o.stun = 0.45; o.kickCD = 0.5; p.kickCD = 0;
    audio.tackle(); stats[p.team].tackles++; if (p.team === HUMAN_TEAM) { addLegend(tune.legend_per_tackle); say(pick(LINES.tackle), 1.3); } emit('tackle', { team: p.team, ok: true }); }
  else { p.stun = 0.35; emit('tackle', { team: p.team, ok: false }); if (front < 1 && rng() < 0.2) foul(p, o, false); } }
function slide(p, dir) { if (p.slideT > 0 || p.stun > 0) return; p.slideT = 0.65; p.slideWon = false; p.slideDir.copy(dir).setY(0).normalize(); p.face = Math.atan2(dir.z, dir.x); p.vel.copy(p.slideDir).multiplyScalar(tune.slide_speed); p.tackleCD = 1.2; audio.tackle(); grassPuff(p.pos.x, p.pos.z, 10); emit('slide', { team: p.team }); }
function skillMove(p, dir) { if (p.skillT > 0 || ball.owner !== p) return; p.skillT = tune.skill_time; const f = faceVec(p); const side = dir && dir.lengthSq() > 0.01 ? dir.clone() : new THREE.Vector3(-f.z, 0, f.x).multiplyScalar(rng() < 0.5 ? 1 : -1);
  p.skillDir.copy(side).normalize(); emit('skill', { team: p.team }); }

// ---------- AI ----------
function predictBall(t, out) { if (ball.owner) return out.copy(ball.owner.pos); const h = Math.hypot(ball.vel.x, ball.vel.z); const fr = tune.roll_friction + 0.5; const tt = Math.min(t, h / fr); const s = h * tt - 0.5 * fr * tt * tt;
  out.set(ball.pos.x + (h > 0.01 ? ball.vel.x / h * s : 0), 0, ball.pos.z + (h > 0.01 ? ball.vel.z / h * s : 0)); return out; }
function intercept(p, out) { const sp = tune.sprint_speed * 0.92; for (let t = 0; t <= 3; t += 0.1) { predictBall(t, out); const d = Math.hypot(out.x - p.pos.x, out.z - p.pos.z); if (d <= sp * t + 0.6) return t + d * 0.01; } predictBall(3, out); return 3 + out.distanceTo(p.pos) / sp; }
function homeOf(p, out) { const f = FORM[p.slot], s = sgn(p.team); const bx = ball.pos.x * s, own = poss === p.team, loose = poss < 0;
  const att = own ? 1 : loose ? 0.5 : 0; let x = f.x + bx * (p.role === 'DF' ? 0.5 : 0.62) + att * 14 - (1 - att) * 5; let z = f.z * (own ? 1.15 : 0.82) + ball.pos.z * s * (p.role === 'DF' ? 0.3 : 0.38);
  if (p.role === 'DF') x = clamp(x, -HL + 6, 8); if (p.role === 'MF') x = clamp(x, -HL + 12, HL - 18); if (p.role === 'FW') x = clamp(x, -12, HL - 8);
  return out.set(x * s, 0, clamp(z * s, -HW + 2, HW - 2)); }
function opennessAt(x, z, team) { let m = 99; for (const q of players) if (q.team !== team) m = Math.min(m, Math.hypot(q.pos.x - x, q.pos.z - z)); return m; }
function laneSafety(from, to, team) { const dx = to.x - from.x, dz = to.z - from.z, L2 = dx * dx + dz * dz || 1; let m = 99;
  for (const q of players) { if (q.team === team) continue; let t = ((q.pos.x - from.x) * dx + (q.pos.z - from.z) * dz) / L2; t = clamp(t, 0, 1); const d = Math.hypot(from.x + dx * t - q.pos.x, from.z + dz * t - q.pos.z) - t * 1.2; m = Math.min(m, d); } return m; }
function supportSpot(p, out) { homeOf(p, out); const s = sgn(p.team); let best = -1e9, bx = out.x, bz = out.z;
  for (let i = 0; i < 9; i++) { const x = out.x + ((i % 3) - 1) * 7 * s + 4 * s, z = out.z + (Math.floor(i / 3) - 1) * 7; if (Math.abs(x) > HL - 3 || Math.abs(z) > HW - 2) continue;
    const open = Math.min(6, opennessAt(x, z, p.team)), lane = ball.owner ? Math.min(4, laneSafety(ball.owner.pos, { x, z }, p.team)) : 2, fwd = x * s / HL, dOwner = ball.owner ? Math.hypot(ball.owner.pos.x - x, ball.owner.pos.z - z) : 10;
    const sc = open * 0.8 + lane * 1.0 + fwd * 3 - Math.abs(dOwner - 16) * 0.12; if (sc > best) { best = sc; bx = x; bz = z; } }
  return out.set(bx, 0, bz); }
function bestPass(p, dirHint, through = false) { let best = null, bs = -1e9; const s = sgn(p.team);
  for (const r of players) { if (r.team !== p.team || r === p || r.stun > 0) continue; const dx = r.pos.x - p.pos.x, dz = r.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d < 3) continue;
    const lane = Math.min(4, laneSafety(p.pos, r.pos, p.team)), fwd = dx * s; let sc = lane * 1.2 - Math.abs(d - 16) * 0.07 + fwd * 0.26 + Math.min(5, opennessAt(r.pos.x, r.pos.z, p.team)) * 0.5;
    if (r.role === 'GK') sc -= 4; if (dirHint) { const cos = (dx * dirHint.x + dz * dirHint.z) / d; sc += cos * 6; if (cos < 0.2) sc -= 6; } if (through && r.role === 'FW') sc += 2;
    if (sc > bs) { bs = sc; best = r; } } return best; }
let poss = -1; // team that has the ball, or -1
const chaser = [null, null]; let roleT = 0;
function teamRoles() { for (let team = 0; team < 2; team++) { let best = null, bt = 1e9; const own = ball.owner && ball.owner.team === team;
    if (own) { chaser[team] = null; continue; }
    for (const p of players) { if (p.team !== team || p.stun > 0) continue; if (p.role === 'GK') continue; let t = intercept(p, tmp); if (ball.passTo === p) t -= 0.6; if (t < bt) { bt = t; best = p; } }
    chaser[team] = best; } }
function steer(p, target, speed, dt, arrive = 2.5) { const dx = target.x - p.pos.x, dz = target.z - p.pos.z, d = Math.hypot(dx, dz); let sp = Math.min(speed, d * arrive); if (d < 0.25) sp = 0;
  const want = tmp2.set(d > 0 ? dx / d * sp : 0, 0, d > 0 ? dz / d * sp : 0); return want; }
function aiDesired(p, dt) { // returns desired velocity for a non-human, non-owner player
  const team = p.team, s = sgn(team), own = ball.owner && ball.owner.team === team, opp = ball.owner && ball.owner.team !== team;
  const sk = team === HUMAN_TEAM && !autoplay ? 0.75 : tune.cpu_skill; const run = tune.run_speed, spr = tune.sprint_speed * (0.85 + sk * 0.15);
  if (p.runT > 0 && p.runTo) { p.runT -= dt; return steer(p, p.runTo, spr, dt).clone(); }
  if (chaser[team] === p) { if (opp) { const o = ball.owner; const goal = tmp.set(-s * HL, 0, 0); const gs = o.pos.clone().add(goal.sub(o.pos).setY(0).normalize().multiplyScalar(0.9)); const want = steer(p, gs, spr, dt, 4).clone();
      const d = p.pos.distanceTo(o.pos); if (d < tune.tackle_range && p.tackleCD <= 0 && rng() < dt * (0.8 + sk * 2.2)) tackle(p); else if (d > 2.2 && d < 4.2 && p.tackleCD <= 0 && rng() < dt * sk * 0.15) slide(p, o.pos.clone().add(o.vel.clone().multiplyScalar(0.3)).sub(p.pos)); return want; }
    intercept(p, tmp); return steer(p, tmp, spr, dt, 6).clone(); }
  if (opp) { // second defender covers the space between the ball and the goal
    const o = ball.owner; let near = null, nd = 1e9; for (const q of players) if (q.team === team && q !== chaser[team] && q.role !== 'GK') { const d = q.pos.distanceTo(o.pos); if (d < nd) { nd = d; near = q; } }
    if (near === p) { const goal = tmp.set(-s * HL, 0, 0); const c = o.pos.clone().lerp(goal, 0.3); return steer(p, c, run, dt).clone(); } }
  const tgt = own && p.role !== 'DF' ? (p.decideT <= 0 ? (p.decideT = 0.6, supportSpot(p, p.target)) : p.target) : homeOf(p, p.target);
  return steer(p, tgt, own ? run * 1.05 : run, dt, 1.6).clone(); }
function ownerAI(p, dt) { const s = sgn(p.team), sk = p.team === HUMAN_TEAM ? 0.8 : tune.cpu_skill; const gx = s * HL; const dGoal = Math.hypot(gx - p.pos.x, p.pos.z);
  let press = 99, pressQ = null; for (const q of players) if (q.team !== p.team) { const d = q.pos.distanceTo(p.pos); if (d < press) { press = d; pressQ = q; } }
  p.decideT -= dt;
  if (p.decideT <= 0 && ball.ownT > 0.2) { p.decideT = 0.22 + (1 - sk) * 0.25;
    // shoot?
    let block = 0; for (const q of players) if (q.team !== p.team && q.role !== 'GK') { const along = (q.pos.x - p.pos.x) * s; if (along > 0 && along < dGoal && Math.abs(q.pos.z - lerp(p.pos.z, 0, along / dGoal)) < 1.4) block++; }
    if (dGoal < 26 && Math.abs(p.pos.z) < PB_W && (block === 0 || dGoal < 15) && rng() < 0.4 + sk * 0.5) { shoot(p, clamp(0.55 + dGoal / 40 + (rng() - 0.5) * 0.15, 0.4, 0.92), null); return null; }
    // pass when pressed or when a much better option exists
    const r = bestPass(p, null); if (r) { const fwdGain = (r.pos.x - p.pos.x) * s; const crossNow = Math.abs(p.pos.x - gx) < 18 && Math.abs(p.pos.z) > PB_W - 4 && r.role === 'FW' && Math.abs(r.pos.x - gx) < PB_D + 2;
      if (crossNow && rng() < 0.6) { passTo(p, r, true); return null; }
      if ((press < 2.6 && rng() < 0.55 + sk * 0.3) || (fwdGain > 8 && laneSafety(p.pos, r.pos, p.team) > 2 && rng() < 0.18 + sk * 0.2)) { if (fwdGain > 10 && r.role === 'FW' && rng() < 0.45) throughBall(p, r); else passTo(p, r, p.pos.distanceTo(r.pos) > 28); return null; } }
    if (press < 1.9 && pressQ && rng() < 0.12 + sk * 0.25) skillMove(p, null); }
  // dribble toward goal, bending away from defenders
  const want = new THREE.Vector3(gx - p.pos.x, 0, -p.pos.z * 0.4).normalize();
  for (const q of players) if (q.team !== p.team) { const d = q.pos.distanceTo(p.pos); if (d < 5 && d > 0.01) { const away = p.pos.clone().sub(q.pos).setY(0).normalize(); const ahead = (q.pos.x - p.pos.x) * s > -0.5 ? 1 : 0.3; want.addScaledVector(away, (5 - d) / 5 * 1.6 * ahead); } }
  if (Math.abs(p.pos.z) > HW - 3) want.z -= Math.sign(p.pos.z) * 0.8; want.y = 0; want.normalize();
  const sp = tune.sprint_speed * tune.dribble_slow * (0.88 + sk * 0.12); return want.multiplyScalar(sp); }
function keeperAI(p, dt) { const s = sgn(p.team), gx = -s * HL; const k = p.gk; const own = ball.owner === p;
  p.anim.gkReady = 0;
  if (own) { k.holdT += dt; p.anim.hold = 1; ball.held = true; if (k.holdT > 1.1) { const r = bestPass(p, null); p.anim.hold = 0; if (r) passTo(p, r, p.pos.distanceTo(r.pos) > 18); else release(p, new THREE.Vector3(s * 18, 8, 0), 0, 0.7); k.holdT = 0; } return new THREE.Vector3(); }
  p.anim.hold = 0;
  // a shot is coming: predict where it crosses the line
  if (!ball.owner && ball.vel.x * -s > 6 && !k.dive) { const lineX = gx + s * 0.6; const t = (lineX - ball.pos.x) / ball.vel.x; if (t > 0 && t < 1.6) { const z = ball.pos.z + ball.vel.z * t, y = Math.max(BR, ball.pos.y + ball.vel.y * t - 0.5 * tune.gravity * t * t);
      if (Math.abs(z) < GW + 0.8 && y < GH + 0.5) { k.react += dt; const reaction = tune.keeper_reaction * (p.team === HUMAN_TEAM ? 0.8 : 1.4 - tune.cpu_skill * 0.6) + (S.penT > 0 ? 0.12 : 0); if (k.react > reaction) { k.dive = { z, y, t: 0, tried: false }; const dz = z - p.pos.z; if (Math.abs(dz) > 0.9 || y > 1.9) { p.anim.dive = 0.01; p.anim.diveS = Math.sign(dz) * (s > 0 ? -1 : 1); p.anim.diveH = clamp(y / 1.4, 0.3, 1.3); } } } } else k.react = 0; }
  if (k.dive) { k.dive.t += dt; const want = new THREE.Vector3(gx + s * 0.6 - p.pos.x, 0, k.dive.z - p.pos.z); const d = want.length(); const reachSp = 9.5; want.normalize().multiplyScalar(Math.min(reachSp, d / Math.max(dt, 0.016)));
    // try the save once, when the ball reaches the keeper
    const bd = Math.hypot(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z); if (!k.dive.tried && !ball.owner && bd < 1.6 && ball.vel.x * -s > 0) { k.dive.tried = true; const lat = Math.abs(ball.pos.z - p.pos.z), up = ball.pos.y;
        const sp = ball.vel.length(); let chance = clamp(1.45 - sp / 30, 0.2, 0.95) * (p.team === HUMAN_TEAM ? 0.95 : 0.7 + tune.cpu_skill * 0.4); if (lat > tune.keeper_reach || up > GH + 0.2) chance = 0; if (ball.legend) chance = tune.legend_keeper_save;
        if (rng() < chance) { if (sp < 19 && !ball.legend && up < 2) { giveBall(p); k.holdT = 0; ball.held = true; audio.save(); } else { ball.vel.set(-ball.vel.x * 0.3 + s * 2, 3 + rng() * 4, ball.vel.z * 0.3 + (rng() - 0.5) * 10); ball.last = p; ball.legend = false; audio.save(); sparks(ball.pos.x, ball.pos.y, ball.pos.z, 20, [1, 1, 1], 5); }
          say(pick(LINES.save), 1.8); S.excite = 1; S.shake = 0.3; if (p.team === HUMAN_TEAM) addLegend(0.1); emit('save', { team: p.team }); } }
    if (k.dive.t > 1.1) { k.dive = null; p.anim.dive = 0; } return want; }
  // positioning on the line between ball and goal centre
  const bx = ball.pos.x, bz = ball.pos.z; const dist = Math.hypot(bx - gx, bz); const out = clamp(dist * 0.1, 0.8, 3.2);
  const dir = new THREE.Vector3(bx - gx, 0, bz).normalize(); const spot = new THREE.Vector3(gx + dir.x * out, 0, clamp(dir.z * out * 1.2, -GW + 0.4, GW - 0.4));
  // rush out for a loose ball in the box
  const inBox = Math.abs(bx - gx) < PB_D && Math.abs(bz) < PB_W; if (!ball.owner && inBox && ball.pos.y < 2) { const mine = intercept(p, tmp); let theirs = 9; for (const q of players) if (q.team !== p.team) theirs = Math.min(theirs, intercept(q, tmp2)); if (mine < theirs + 0.15) { intercept(p, tmp); spot.copy(tmp); } }
  if (dist < 26) p.anim.gkReady = clamp(1 - dist / 26, 0, 1) + 0.3;
  return steer(p, spot, tune.sprint_speed, dt, 5).clone(); }

// ---------- input ----------
const keys = new Set(); const pressedOnce = new Set();
addEventListener('keydown', e => { if (e.repeat) return; keys.add(e.code); pressedOnce.add(e.code); audio.init(); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup', e => { keys.delete(e.code); keyUp(e.code); });
const stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 };
function inputDir() { let x = 0, z = 0; if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1; if (keys.has('KeyW') || keys.has('ArrowUp')) z -= 1; if (keys.has('KeyS') || keys.has('ArrowDown')) z += 1;
  if (stick.id !== null) { x += stick.x; z += stick.y; } const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g) : null; if (gp) { if (Math.abs(gp.axes[0]) > 0.18) x += gp.axes[0]; if (Math.abs(gp.axes[1]) > 0.18) z += gp.axes[1]; }
  const v = new THREE.Vector3(x, 0, z); if (v.length() > 1) v.normalize(); return v; }
let gpPrev = []; function pollGamepad() { const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g) : null; if (!gp) return; const map = { 0: 'KeyJ', 1: 'KeyK', 2: 'KeyL', 3: 'KeyQ', 5: 'KeyE', 7: 'ShiftLeft', 9: 'KeyP' };
  for (const [i, code] of Object.entries(map)) { const b = gp.buttons[i] && gp.buttons[i].pressed; if (b && !gpPrev[i]) { keys.add(code); pressedOnce.add(code); audio.init(); } if (!b && gpPrev[i]) { keys.delete(code); keyUp(code); } gpPrev[i] = b; } }
function keyUp(code) { if (code === 'KeyK' || code === 'Space') { if (S.charging) { S.charging = false; const p = human; if (p && ball.owner === p && S.mode !== 'legend') { const d = inputDir(); shoot(p, S.power, d.lengthSq() > 0.05 ? clamp(d.z * 4.4, -GW + 0.3, GW - 0.3) : null); } S.power = 0; } } }
function humanInput(p, dt) { const d = inputDir(); const has = ball.owner === p; const restartTaker = S.mode === 'restart' && S.restart && S.restart.taker === p;
  const pass = pressedOnce.has('KeyJ'), thru = pressedOnce.has('KeyL'), shootDown = pressedOnce.has('KeyK') || pressedOnce.has('Space'), skill = pressedOnce.has('KeyE'), leg = pressedOnce.has('KeyQ');
  if (has) { const hint = d.lengthSq() > 0.05 ? d : faceVec(p);
    if (pass) { const r = bestPass(p, hint); if (r) { passTo(p, r, p.pos.distanceTo(r.pos) > 26 && !restartTaker ? true : false); if (restartTaker) S.restart.done = true; } }
    else if (thru) { const r = bestPass(p, hint, true); if (r) { throughBall(p, r); if (restartTaker) S.restart.done = true; } }
    else if (leg && S.legend >= 1 && !restartTaker) startLegend(p);
    else if (shootDown && !S.charging) { S.charging = true; S.power = 0; if (restartTaker) S.restart.done = true; }
    else if (skill && !restartTaker) skillMove(p, d.lengthSq() > 0.05 ? new THREE.Vector3(-faceVec(p).z, 0, faceVec(p).x).multiplyScalar(Math.sign(d.x * -faceVec(p).z + d.z * faceVec(p).x) || 1) : null); }
  else { if (pass) switchPlayer(true); if (shootDown) { const o = ball.owner; if (o && o.team !== p.team) { if (o.pos.distanceTo(p.pos) <= tune.tackle_range) tackle(p); else slide(p, d.lengthSq() > 0.05 ? d : tmp.copy(o.pos).sub(p.pos)); } else if (!o) { const bd = tmp.copy(ball.pos).sub(p.pos).setY(0); if (bd.length() < 5) slide(p, d.lengthSq() > 0.05 ? d : bd); } } }
  if (S.charging) { S.power = Math.min(1.08, S.power + dt / tune.shot_charge); if (!has) { S.charging = false; S.power = 0; } }
  const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || stick.sprint; const sp = (sprint ? tune.sprint_speed : tune.run_speed) * (has ? tune.dribble_slow : 1);
  if (restartTaker) { if (d.lengthSq() > 0.05) p.face = Math.atan2(d.z, d.x); return new THREE.Vector3(); }
  return d.clone().multiplyScalar(sp); }
function switchPlayer(manual) { let best = null, bt = 1e9; for (const p of players) { if (p.team !== HUMAN_TEAM || p.role === 'GK' || p.stun > 0) continue; if (manual && p === human) continue; const t = intercept(p, tmp) + (p === human ? -0.6 : 0); if (t < bt) { bt = t; best = p; } }
  if (best) human = best; }
let switchT = 0;
// touch
function setupTouch() { const on = COARSE || params.has('touch'); if (!on) return; document.body.classList.add('touch'); $('touch').classList.add('on');
  const st = $('stick'), base = $('stickBase'), knob = $('stickKnob');
  st.addEventListener('pointerdown', e => { if (stick.id !== null) return; stick.id = e.pointerId; st.setPointerCapture(e.pointerId); stick.ox = e.clientX; stick.oy = e.clientY; base.style.display = 'block'; base.style.left = (e.clientX - 65) + 'px'; base.style.top = (e.clientY - 65 - (innerHeight - st.getBoundingClientRect().height)) + 'px'; audio.init(); });
  st.addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const m = Math.hypot(dx, dy), R = 55; if (m > R) { dx *= R / m; dy *= R / m; } stick.x = dx / R; stick.y = dy / R; knob.style.left = (36 + dx) + 'px'; knob.style.top = (36 + dy) + 'px'; stick.sprint = m > R * 1.6 ? stick.sprint : stick.sprint; });
  const end = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; base.style.display = 'none'; knob.style.left = knob.style.top = '36px'; }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
  for (const b of document.querySelectorAll('[data-k]')) { const code = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down'); audio.init(); if (code === 'ShiftLeft') stick.sprint = true; keys.add(code); pressedOnce.add(code); });
    const up = () => { b.classList.remove('down'); if (code === 'ShiftLeft') stick.sprint = false; keys.delete(code); keyUp(code); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); } }
setupTouch();

// ---------- legend shot ----------
function startLegend(p) { S.mode = 'legend'; S.legendCam = { p, t: 0 }; S.legend = 0; S.charging = false; audio.legend(); say(pick(LINES.legend), 2); emit('legend_start'); }
function updateLegend(dtReal) { const L = S.legendCam; L.t += dtReal; const p = L.p; p.vel.set(0, 0, 0); p.face = sgn(p.team) > 0 ? Math.atan2(-p.pos.z * 0.3, HL - p.pos.x) : Math.atan2(-p.pos.z * 0.3, -HL - p.pos.x);
  for (let i = 0; i < 6; i++) { const a = frng() * 6.28; spawn(fxAdd, p.pos.x + Math.cos(a) * 0.8, 0.1 + frng() * 1.6, p.pos.z + Math.sin(a) * 0.8, -Math.cos(a) * 0.6, 2 + frng() * 2, -Math.sin(a) * 0.6, 0.6, 1, 0.45, 0.08, 0.25, -2); }
  if (L.t > 1.0) { S.mode = 'play'; shoot(p, 1, null, true); S.timeScale = 0.3; S.slowT = 0.5; S.shake = 0.6; audio.boom(); S.legendCam = null; } }

// ---------- the step ----------
const STEP = 1 / 60;
function stepSim(dt) { simT += dt; S.excite = Math.max(0, S.excite - dt * 0.18);
  // possession and roles
  poss = ball.owner ? ball.owner.team : -1; if (ball.owner) stats[ball.owner.team].poss += dt;
  roleT -= dt; if (roleT <= 0) { roleT = 0.12; teamRoles(); }
  if (!autoplay && S.mode === 'play') { switchT -= dt; const hp = human; if (!ball.owner || ball.owner.team !== HUMAN_TEAM) { if (switchT <= 0) { switchT = 0.35; const c = chaser[HUMAN_TEAM]; if (c && c !== hp) { const tc = intercept(c, tmp), th = hp ? intercept(hp, tmp2) : 99; if (!hp || tc < th - 0.45 || hp.stun > 0) human = c; } } } }
  for (const p of players) { p.kickCD -= dt; p.tackleCD -= dt; p.decideT -= dt; if (p.anim.kick > 0) p.anim.kick = Math.max(0, p.anim.kick - dt / 0.3); if (p.anim.tackle > 0) p.anim.tackle -= dt; if (p.anim.head > 0) p.anim.head = Math.max(0, p.anim.head - dt * 2.2);
    if (p.stun > 0) { p.stun -= dt; p.vel.multiplyScalar(Math.pow(0.02, dt)); if (p.anim.fall > 0) p.anim.fall += dt; if (p.stun <= 0) p.anim.fall = 0; integrate(p, dt); continue; }
    if (p.slideT > 0) { p.slideT -= dt; p.anim.slide = 1; p.vel.copy(p.slideDir).multiplyScalar(tune.slide_speed * clamp(p.slideT / 0.65 + 0.2, 0, 1));
      const foot = p.pos.clone().addScaledVector(p.slideDir, 0.7); const bd = Math.hypot(ball.pos.x - foot.x, ball.pos.z - foot.z);
      if (bd < 1.0 && ball.pos.y < 0.7) { const o = ball.owner; if ((!o || o.team !== p.team) && !(o && o.role === 'GK')) { if (o) { o.stun = 0.9; o.anim.fall = 0.01; o.kickCD = 0.6; stats[p.team].tackles++; if (p.team === HUMAN_TEAM) { addLegend(tune.legend_per_tackle); say(pick(LINES.tackle), 1.3); } }
          ball.owner = null; ball.vel.copy(p.slideDir).multiplyScalar(6.5).add(new THREE.Vector3(0, 1.5, 0)); ball.last = p; p.slideWon = true; p.slideT = Math.min(p.slideT, 0.2); audio.tackle(); grassPuff(ball.pos.x, ball.pos.z, 12); emit('slide_hit', { team: p.team }); } }
      for (const q of players) if (q.team !== p.team && q.stun <= 0 && q.pos.distanceTo(foot) < 0.75) { q.stun = 0.8; q.anim.fall = 0.01; if (!p.slideWon && (q === ball.owner || q.pos.distanceTo(ball.pos) < 2.5)) { foul(p, q, true); break; } }
      if (p.slideT <= 0) { p.anim.slide = 0; p.stun = 0.35; } integrate(p, dt); continue; }
    let want;
    const isHuman = !autoplay && p === human && p.role !== 'GK';
    if (S.mode === 'kickoff') want = new THREE.Vector3();
    else if (S.mode === 'restart' && S.restart) { if (S.restart.taker === p) want = isHuman ? humanInput(p, dt) : new THREE.Vector3(); else if (S.restart.kind === 'penalty' || p.wall) want = new THREE.Vector3(); else { want = p.role === 'GK' ? keeperAI(p, dt) : aiDesired(p, dt); } }
    else if (isHuman) want = humanInput(p, dt);
    else if (p.role === 'GK') want = keeperAI(p, dt);
    else if (ball.owner === p) want = ownerAI(p, dt) || new THREE.Vector3();
    else want = aiDesired(p, dt);
    if (p.skillT > 0) { p.skillT -= dt; want = p.skillDir.clone().multiplyScalar(tune.sprint_speed * 1.15).add(faceVec(p).multiplyScalar(2)); }
    // separation from team-mates
    for (const q of players) if (q !== p && q.team === p.team) { const dx = p.pos.x - q.pos.x, dz = p.pos.z - q.pos.z, d2 = dx * dx + dz * dz; if (d2 < 4 && d2 > 1e-4) { const d = Math.sqrt(d2); want.x += dx / d * (2 - d) * 2; want.z += dz / d * (2 - d) * 2; } }
    const a = tune.accel * (ball.owner === p ? 0.85 : 1); const dv = want.sub(p.vel); const m = dv.length(); if (m > a * dt) dv.multiplyScalar(a * dt / m); p.vel.add(dv);
    integrate(p, dt); }
  // bodies push each other
  for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) { const a = players[i], b = players[j]; const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, d2 = dx * dx + dz * dz; if (d2 < 0.55 && d2 > 1e-5) { const d = Math.sqrt(d2), push = (0.74 - d) / 2; a.pos.x += dx / d * push; a.pos.z += dz / d * push; b.pos.x -= dx / d * push; b.pos.z -= dz / d * push; } }
  updateBall(dt);
  if (S.mode === 'play') checkOut();
}
function integrate(p, dt) { p.pos.addScaledVector(p.vel, dt); p.pos.x = clamp(p.pos.x, -HL - 3, HL + 3); p.pos.z = clamp(p.pos.z, -HW - 2, HW + 2); p.pos.y = 0;
  const sp = Math.hypot(p.vel.x, p.vel.z); p.anim.spd = sp; p.anim.ph += sp * dt * 1.45;
  if (sp > 0.4 && p.slideT <= 0 && p.stun <= 0 && !(p.gk.dive)) { const want = Math.atan2(p.vel.z, p.vel.x); let d = want - p.face; d = Math.atan2(Math.sin(d), Math.cos(d)); p.face += clamp(d, -tune.turn_rate * dt, tune.turn_rate * dt); }
  if (p.role === 'GK' && sp < 0.4 && !ball.owner) { const want = Math.atan2(ball.pos.z - p.pos.z, ball.pos.x - p.pos.x); let d = want - p.face; d = Math.atan2(Math.sin(d), Math.cos(d)); p.face += clamp(d, -6 * dt, 6 * dt); }
  if (sp > 7.5 && frng() < dt * 6) grassPuff(p.pos.x, p.pos.z, 1, 0.4); }
function updateBall(dt) { ball.ownT += dt; ball.passT += dt; if (ball.passT > 3) ball.passTo = null;
  const o = ball.owner;
  if (o) { if (o.stun > 0) { ball.owner = null; return; }
    if (ball.held || (o.role === 'GK' && o.gk.holdT > 0)) { const f = faceVec(o); ball.pos.set(o.pos.x + f.x * 0.35, 1.05, o.pos.z + f.z * 0.35); if (S.mode === 'restart' && S.restart && S.restart.kind === 'throw') ball.pos.set(o.pos.x, 2.35, o.pos.z); ball.vel.copy(o.vel); return; }
    const f = faceVec(o); const reach = 0.62 + Math.min(0.5, Math.hypot(o.vel.x, o.vel.z) * 0.05); const tx = o.pos.x + f.x * reach, tz = o.pos.z + f.z * reach;
    const k = 1 - Math.pow(0.0005, dt); ball.pos.x += (tx - ball.pos.x) * k; ball.pos.z += (tz - ball.pos.z) * k; ball.pos.y = BR; ball.vel.set(o.vel.x, 0, o.vel.z); rollBall(dt); return; }
  // free ball
  const v = ball.vel; v.y -= tune.gravity * dt; const sp = v.length(); v.multiplyScalar(1 - tune.air_drag * sp * dt);
  if (ball.spin) { const h = Math.hypot(v.x, v.z); if (h > 1) { const ax = -v.z / h * ball.spin * tune.curve * (h / 30), az = v.x / h * ball.spin * tune.curve * (h / 30); v.x += ax * dt; v.z += az * dt; } ball.spin *= Math.pow(0.5, dt); }
  ball.pos.addScaledVector(v, dt);
  if (ball.pos.y < BR) { ball.pos.y = BR; if (v.y < -1.2) { v.y = -v.y * tune.bounce; v.x *= 0.88; v.z *= 0.88; if (Math.abs(v.y) > 3) grassPuff(ball.pos.x, ball.pos.z, 3, 0.5); } else v.y = 0; }
  if (ball.pos.y <= BR + 0.01) { const h = Math.hypot(v.x, v.z); if (h > 0) { const nh = Math.max(0, h - tune.roll_friction * dt); v.x *= nh / h; v.z *= nh / h; } }
  goalFrame(); rollBall(dt);
  if (ball.legend && sp > 4) { for (let i = 0; i < 4; i++) spawn(fxAdd, ball.pos.x + (frng() - 0.5) * 0.3, ball.pos.y + (frng() - 0.5) * 0.3, ball.pos.z + (frng() - 0.5) * 0.3, (frng() - 0.5) * 2, 1 + frng() * 2, (frng() - 0.5) * 2, 0.45, 1, 0.35 + frng() * 0.3, 0.05, 0.35 + frng() * 0.2, -1); }
  else if (sp > 24 && frng() < 0.7) spawn(fxAdd, ball.pos.x, ball.pos.y, ball.pos.z, 0, 0, 0, 0.25, 0.6, 0.7, 1, 0.22, 0);
  // touches: control, block, header
  if (S.mode !== 'play' && S.mode !== 'legend') return;
  let best = null, bd = 1e9;
  for (const p of players) { if (p.stun > 0 || p.kickCD > 0 || p.slideT > 0) continue; const d = Math.hypot(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z);
    if (p.role === 'GK' && p.gk.dive) continue; // the dive decides
    if (ball.pos.y > 1.25 && ball.pos.y < 2.4 && d < 0.75 && p.role !== 'GK') { header(p); return; }
    const gkHands = p.role === 'GK' && Math.abs(p.pos.x - sgn(p.team) * -HL) < PB_D && Math.abs(p.pos.z) < PB_W;
    const r = gkHands ? 1.25 : tune.control_radius; if (d < r && ball.pos.y < (gkHands ? 2.3 : 1.0) && d < bd) { best = p; bd = d; } }
  if (best) { const rel = Math.hypot(ball.vel.x - best.vel.x, ball.vel.z - best.vel.z);
    if (rel > 17 && best.role !== 'GK' && ball.last && ball.last.team !== best.team) { ball.vel.multiplyScalar(-0.35); ball.vel.y = 2 + rng() * 2; ball.last = best; best.kickCD = 0.3; ball.legend = false; audio.tackle(); emit('block', { team: best.team }); return; }
    giveBall(best); if (best.role === 'GK') { best.gk.holdT = 0.01; ball.held = true; } emit('control', { team: best.team, id: best.id }); } }
const _ax = new THREE.Vector3(), _bq = new THREE.Quaternion();
function rollBall(dt) { const h = Math.hypot(ball.vel.x, ball.vel.z); if (h < 0.05) return; _ax.set(ball.vel.z, 0, -ball.vel.x).normalize(); _bq.setFromAxisAngle(_ax, h * dt / BR); ballMesh.quaternion.premultiply(_bq); }
function goalFrame() { for (const s of [1, -1]) { const gx = s * HL; const gl = goals[s > 0 ? 0 : 1];
    // posts and bar
    for (const z of [-GW, GW]) { const dx = ball.pos.x - gx, dz = ball.pos.z - z; const d = Math.hypot(dx, dz); if (d < BR + 0.07 && ball.pos.y < GH + 0.07) { const nx = dx / d, nz = dz / d; const vn = ball.vel.x * nx + ball.vel.z * nz; if (vn < 0) { ball.vel.x -= 1.7 * vn * nx; ball.vel.z -= 1.7 * vn * nz; ball.pos.x = gx + nx * (BR + 0.08); ball.pos.z = z + nz * (BR + 0.08); hitWood(); } } }
    { const dx = ball.pos.x - gx, dy = ball.pos.y - GH; const d = Math.hypot(dx, dy); if (d < BR + 0.07 && Math.abs(ball.pos.z) < GW) { const nx = dx / d, ny = dy / d; const vn = ball.vel.x * nx + ball.vel.y * ny; if (vn < 0) { ball.vel.x -= 1.7 * vn * nx; ball.vel.y -= 1.7 * vn * ny; hitWood(); } } }
    // inside the goal: the net catches it
    const inside = (ball.pos.x - gx) * s > 0 && Math.abs(ball.pos.z) < GW && ball.pos.y < GH;
    if (inside) { const depth = GD * (1 - ball.pos.y / GH) + 0.1; if ((ball.pos.x - gx) * s > depth) { if (Math.abs(ball.vel.x) > 3) { gl.bulge = Math.min(0.9, Math.abs(ball.vel.x) * 0.04); gl.bz = ball.pos.z; gl.by = ball.pos.y; audio.net(); }
        ball.pos.x = gx + s * depth; ball.vel.x *= -0.15; ball.vel.z *= 0.5; ball.vel.y *= 0.5; }
      if (Math.abs(ball.pos.z) > GW - BR) ball.vel.z *= -0.3; }
    // the outside of the net
    if ((ball.pos.x - gx) * s > 0 && (ball.pos.x - gx) * s < GD + 0.3 && ball.pos.y < GH && Math.abs(Math.abs(ball.pos.z) - GW) < BR + 0.05 && Math.abs(ball.pos.z) >= GW) { ball.vel.z *= -0.2; ball.pos.z = Math.sign(ball.pos.z) * (GW + BR + 0.05); } } }
function hitWood() { if (Date.now() - (hitWood.t || 0) < 300) return; hitWood.t = Date.now(); audio.post(); sparks(ball.pos.x, ball.pos.y, ball.pos.z, 14, [1, 1, 0.9], 4); S.shake = 0.3; say(pick(LINES.post), 2); audio.ooh(); S.excite = 1; emit('post'); }
function checkOut() { if (ball.owner && !ball.held) { if (Math.abs(ball.pos.z) > HW + 0.25 || Math.abs(ball.pos.x) > HL + 0.25) { /* dribbled out */ } else return; } if (ball.owner) return;
  const x = ball.pos.x, z = ball.pos.z;
  for (const s of [1, -1]) if ((x - s * HL) * s > BR && Math.abs(z) < GW && ball.pos.y < GH) { goal(s > 0 ? 0 : 1); return; }
  if (Math.abs(z) > HW + BR) { const team = ball.last ? 1 - ball.last.team : 0; restart('throw', team, new THREE.Vector3(clamp(x, -HL + 1, HL - 1), 0, Math.sign(z) * HW)); return; }
  if (Math.abs(x) > HL + BR) { const s = Math.sign(x); const defending = s > 0 ? 1 : 0; const lastTeam = ball.last ? ball.last.team : defending;
    if (Math.abs(z) < GW + 0.5 && ball.pos.y > GH) say(pick(LINES.miss), 1.6); else if (ball.shotBy) say(pick(LINES.miss), 1.6);
    if (ball.shotBy) { audio.ooh(); }
    if (lastTeam === defending) restart('corner', 1 - defending, new THREE.Vector3(s * (HL - 0.5), 0, Math.sign(z || 1) * (HW - 0.5)));
    else restart('goalkick', defending, new THREE.Vector3(s * (HL - GA_D), 0, 0)); } }
function foul(by, v, hard) { if (S.mode !== 'play') return; stats[by.team].fouls++; const team = v.team, s = sgn(team), gx = s * HL; const spot = v.pos.clone().setY(0);
  const inBox = Math.abs(spot.x - gx) < PB_D && Math.abs(spot.z) < PB_W; by.yellow = (by.yellow || 0) + (hard ? 1 : 0);
  audio.whistle(2); emit('foul', { team: by.team, pen: inBox, card: hard });
  if (inBox) { big('ضربة جزاء!'); S.excite = 1; restart('penalty', team, new THREE.Vector3(gx - s * PEN, 0, 0)); }
  else restart('free', team, new THREE.Vector3(clamp(spot.x, -HL + 1, HL - 1), 0, clamp(spot.z, -HW + 1, HW - 1)));
  say(hard ? (by.yellow > 1 ? 'إنذار تاني للاعب ده!' : 'فاول… وكارت أصفر!') : pick(LINES.foul), 2); }
function restart(kind, team, spot) { ball.vel.set(0, 0, 0); ball.spin = 0; ball.legend = false; ball.passTo = null; ball.shotBy = null; S.charging = false; S.power = 0;
  for (const p of players) p.wall = false; let taker; if (kind === 'goalkick') taker = players.find(p => p.team === team && p.role === 'GK'); else if (kind === 'penalty') taker = players.find(p => p.team === team && p.slot === ST); else { let bd = 1e9; for (const p of players) if (p.team === team && p.role !== 'GK') { const d = p.pos.distanceTo(spot); if (d < bd) { bd = d; taker = p; } } }
  const out = new THREE.Vector3(kind === 'throw' ? 0 : Math.sign(spot.x) * 0.6, 0, kind === 'throw' ? Math.sign(spot.z) * 0.6 : kind === 'corner' ? Math.sign(spot.z) * 0.6 : 0);
  taker.pos.copy(spot).add(out); taker.vel.set(0, 0, 0); taker.stun = taker.slideT = 0; taker.anim.fall = taker.anim.slide = 0; const toC = new THREE.Vector3(-spot.x * 0.4, 0, -spot.z).normalize(); taker.face = Math.atan2(toC.z, toC.x);
  if (kind === 'free' || kind === 'penalty') { const g = new THREE.Vector3(sgn(team) * HL, 0, 0); const back = spot.clone().sub(g).setY(0).normalize(); taker.pos.copy(spot).addScaledVector(back, 0.8); taker.face = Math.atan2(-back.z, -back.x);
    const dGoal = spot.distanceTo(g);
    if (kind === 'free' && dGoal < 32) { const toG = back.clone().negate(), perp = new THREE.Vector3(-toG.z, 0, toG.x); const def = players.filter(p => p.team !== team && p.role !== 'GK').sort((a, b) => a.pos.distanceTo(spot) - b.pos.distanceTo(spot)).slice(0, 4);
      def.forEach((p, i) => { p.pos.copy(spot).addScaledVector(toG, CC).addScaledVector(perp, (i - 1.5) * 0.8); p.vel.set(0, 0, 0); p.wall = true; p.face = Math.atan2(-toG.z, -toG.x); }); }
    if (kind === 'penalty') { const s = sgn(team); for (const p of players) { if (p === taker) continue; if (p.role === 'GK' && p.team !== team) { p.pos.set(s * (HL - 0.3), 0, 0); p.face = s > 0 ? Math.PI : 0; p.vel.set(0, 0, 0); continue; } if (p.role === 'GK') continue;
        if (Math.abs(p.pos.x - s * HL) < PB_D + 2) { p.pos.x = s * (HL - PB_D - 3 - rng() * 6); p.pos.z = clamp(p.pos.z, -PB_W, PB_W); } p.vel.set(0, 0, 0); } } }
  ball.pos.set(spot.x, BR, spot.z); ball.owner = taker; ball.held = kind === 'throw'; ball.last = taker; ball.ownT = 0; if (taker.role === 'GK') taker.gk.holdT = 0;
  for (const p of players) if (p.team !== team && !p.wall && p.pos.distanceTo(spot) < (kind === 'free' ? CC : 5)) { const away = p.pos.clone().sub(spot).setY(0); if (away.lengthSq() < 0.01) away.set(-Math.sign(spot.x) || 1, 0, 0); p.pos.copy(spot).add(away.normalize().multiplyScalar(kind === 'free' ? CC : 5)); }
  if (team === HUMAN_TEAM && !autoplay && taker.role !== 'GK') human = taker;
  S.mode = 'restart'; S.restart = { kind, team, taker, t: 0, done: false }; audio.whistle(1); taker.anim.throwIn = kind === 'throw' ? 1 : 0;
  if (kind !== 'free' && kind !== 'penalty') say({ throw: 'رمية تماس', corner: 'ركنية!', goalkick: 'ضربة مرمى' }[kind], 1.4); emit('restart', { kind, team }); }
function updateRestart(dt) { const R = S.restart; R.t += dt; const p = R.taker; const humanTakes = !autoplay && p === human && p.team === HUMAN_TEAM;
  if (R.done || ball.owner !== p) { if (R.kind === 'penalty') S.penT = 1.6; for (const q of players) q.wall = false; S.mode = 'play'; p.anim.throwIn = 0; S.restart = null; return; }
  if ((!humanTakes && R.t > (R.kind === 'penalty' ? 1.8 : 1.1)) || R.t > (R.kind === 'penalty' ? 12 : 6)) { if (R.kind === 'penalty') S.penT = 1.6; for (const q of players) q.wall = false; p.anim.throwIn = 0; let r; if (R.kind === 'corner') { r = players.filter(q => q.team === p.team && q !== p && q.role !== 'GK').sort((a, b) => Math.abs(a.pos.x - sgn(p.team) * HL) - Math.abs(b.pos.x - sgn(p.team) * HL))[0]; if (r) { const box = new THREE.Vector3(sgn(p.team) * (HL - 8), 0, (rng() - 0.5) * 8); r.runTo = box; r.runT = 1.6; r.pos.lerp(box, 0.4); passTo(p, r, true); ball.vel.y = Math.max(ball.vel.y, 8); } }
    else if (R.kind === 'penalty') { shoot(p, 0.82, (rng() < 0.5 ? -1 : 1) * (GW - 0.7 - rng() * 1.2)); }
    else if (R.kind === 'free' && Math.hypot(sgn(p.team) * HL - p.pos.x, p.pos.z) < 30 && Math.abs(p.pos.z) < 18 && rng() < 0.75) { shoot(p, 0.8, null); }
    else { r = bestPass(p, null); if (r) passTo(p, r, R.kind === 'goalkick' && p.pos.distanceTo(r.pos) > 22); }
    if (ball.owner === p) release(p, new THREE.Vector3(sgn(p.team) * 10, 3, 0), 0, 0.5); S.mode = 'play'; S.restart = null; } }
function goal(team) { const scorer = ball.last; S.score[team]++; S.mode = 'goal'; S.goalT = 0; S.lastGoal = { team, scorer, own: scorer && scorer.team !== team };
  S.timeScale = tune.slowmo_goal; S.slowT = 1.3; S.shake = 0.8; S.excite = 1; audio.roar(1.2); audio.net(); confetti(team); big(team === HUMAN_TEAM || autoplay ? 'جووووول!' : 'جوول…');
  say(S.lastGoal.own ? 'هدف عكسي! يا للهول!' : pick(LINES.goal), 3); updateScore(); emit('goal', { team, score: S.score.slice(), legend: ball.legend });
  for (const p of players) { p.anim.cel = 0; p.anim.sad = 0; } setTimeout(() => { if (S.mode === 'goal') audio.whistle(1); }, 400); }
function updateGoal(dt) { S.goalT += dt; const g = S.lastGoal; const sc = g.scorer && g.scorer.team === g.team ? g.scorer : players.find(p => p.team === g.team && p.role === 'FW');
  const flag = new THREE.Vector3(sgn(g.team) * (HL - 3), 0, (sc.pos.z > 0 ? 1 : -1) * (HW - 3));
  for (const p of players) { if (p.team === g.team && p.role !== 'GK') { const tgt = p === sc ? flag : sc.pos; const d = p.pos.distanceTo(tgt); const v = d > 1.5 ? tgt.clone().sub(p.pos).setY(0).normalize().multiplyScalar(p === sc ? 7.5 : 6.5) : new THREE.Vector3(); p.vel.lerp(v, 0.1); p.anim.cel = d < 3 || S.goalT > 1.8 ? Math.min(1, p.anim.cel + dt * 3) : 0; }
    else { p.vel.multiplyScalar(0.9); p.anim.sad = Math.min(1, p.anim.sad + dt); p.anim.gkReady = 0; p.gk.dive = null; p.anim.dive = Math.max(0, p.anim.dive - dt * 0.5); }
    integrate(p, dt); }
  updateBallFree(dt);
  if (S.goalT > 3.4) { if (tune.replay_seconds > 0 && S.rec.length > 30) startReplay(); else afterGoal(); } }
function updateBallFree(dt) { const keep = ball.owner; ball.owner = null; const v = ball.vel; v.y -= tune.gravity * dt; ball.pos.addScaledVector(v, dt); if (ball.pos.y < BR) { ball.pos.y = BR; v.y = Math.abs(v.y) * 0.3; v.x *= 0.8; v.z *= 0.8; } goalFrame(); v.multiplyScalar(Math.pow(0.3, dt)); }
function afterGoal() { for (const p of players) { p.anim.cel = 0; p.anim.sad = 0; } setKickoff(1 - S.lastGoal.team); }

// ---------- replay ----------
function record() { if (S.mode !== 'play' && S.mode !== 'goal' && S.mode !== 'legend') return; if (S.mode === 'goal' && S.goalT > 1.2) return;
  S.rec.push({ b: [ball.pos.x, ball.pos.y, ball.pos.z], q: ballMesh.quaternion.clone(), leg: ball.legend, p: players.map(p => [p.pos.x, p.pos.z, p.face, { ...p.anim }]) });
  const max = Math.round((tune.replay_seconds + 1.4) * 60); if (S.rec.length > max) S.rec.splice(0, S.rec.length - max); }
function startReplay() { S.mode = 'replay'; S.replay = { i: 0, f: 0, cam: 0 }; $('replay').style.display = 'block'; emit('replay'); }
function updateReplay(dtReal) { const R = S.replay; R.f += dtReal * 60 * 0.55; R.i = Math.floor(R.f); if (R.i >= S.rec.length - 1 || skipReq) { skipReq = false; $('replay').style.display = 'none'; S.rec = []; afterGoal(); return; }
  const a = S.rec[R.i], b = S.rec[R.i + 1], k = R.f - R.i;
  ball.pos.set(lerp(a.b[0], b.b[0], k), lerp(a.b[1], b.b[1], k), lerp(a.b[2], b.b[2], k)); ballMesh.quaternion.copy(a.q).slerp(b.q, k); ball.legend = a.leg;
  players.forEach((p, i) => { p.pos.set(lerp(a.p[i][0], b.p[i][0], k), 0, lerp(a.p[i][1], b.p[i][1], k)); p.face = a.p[i][2]; Object.assign(p.anim, a.p[i][3]); });
  if (ball.legend) for (let i = 0; i < 3; i++) spawn(fxAdd, ball.pos.x, ball.pos.y, ball.pos.z, (frng() - .5) * 2, 1, (frng() - .5) * 2, 0.4, 1, 0.4, 0.05, 0.4, -1); }
let skipReq = false;

// ---------- camera ----------
const camPos = new THREE.Vector3(0, 24, 30), camLook = new THREE.Vector3();
function updateCamera(dt) { const asp = camera.aspect; const zoom = asp < 1.2 ? 1.5 : asp < 1.6 ? 1.15 : 1;
  let pos = new THREE.Vector3(), look = new THREE.Vector3(), k = 1 - Math.pow(0.02, dt);
  if (!S.started && S.mode !== 'replay' && S.mode !== 'goal') { const t = performance.now() / 1000 * 0.08; pos.set(Math.sin(t) * 55, 22, Math.cos(t) * 48); look.set(ball.pos.x * 0.3, 0, 0); k = 1; }
  else if (S.mode === 'replay') { const g = S.lastGoal; const s = g ? sgn(g.team) : 1; const R = S.replay; const late = R.i > S.rec.length * 0.6;
    if (!late) { pos.set(ball.pos.x - s * 7, 2.2, ball.pos.z + 7.5); } else { pos.set(s * (HL + 6.5), 1.8, ball.pos.z * 0.5 + 2); } look.copy(ball.pos); k = 1 - Math.pow(0.0005, dt); }
  else if (S.mode === 'legend' && S.legendCam) { const p = S.legendCam.p, f = faceVec(p), tt = S.legendCam.t; pos.set(p.pos.x - f.x * (4.5 - tt * 1.5) + f.z * 2.5, 1.6 + tt * 0.4, p.pos.z - f.z * (4.5 - tt * 1.5) - f.x * 2.5); look.set(p.pos.x + f.x * 2, 1.1, p.pos.z + f.z * 2); k = 1 - Math.pow(0.001, dt); }
  else if (S.mode === 'goal') { const s = sgn(S.lastGoal.team); const sc = S.lastGoal.scorer || ball; const c = sc.pos || ball.pos; pos.set(c.x - s * 9, 5, c.z + 11); look.set(c.x, 1, c.z); k = 1 - Math.pow(0.05, dt); }
  else { const lead = tmp.copy(ball.vel).setY(0).multiplyScalar(0.35); const tx = clamp(ball.pos.x + lead.x, -HL + 10, HL - 10), tz = clamp(ball.pos.z + lead.z, -HW + 6, HW - 6);
    const H = COARSE ? 11.5 : 17, D = COARSE ? 14.5 : 21.5; pos.set(tx * 0.94, H * zoom, tz * 0.4 + D * zoom); look.set(tx, 0, tz * 0.78 - 1.5); }
  camPos.lerp(pos, k); camLook.lerp(look, k); camera.position.copy(camPos); const sh = S.shake * tune.shake_scale; if (sh > 0) camera.position.add(new THREE.Vector3((frng() - .5) * sh, (frng() - .5) * sh, (frng() - .5) * sh)); camera.lookAt(camLook); S.shake = Math.max(0, S.shake - dt * 1.6);
  const fovT = S.mode === 'legend' ? 32 : 42; camera.fov = lerp(camera.fov, fovT, 1 - Math.pow(0.01, dt)); camera.updateProjectionMatrix(); }

// ---------- visuals ----------
function syncVisuals(t, dt) { for (const p of players) { const r = p.M.root; r.position.copy(p.pos); r.rotation.y = Math.PI / 2 - p.face; pose(p.M, p.anim, t); }
  drawRadar();
  ballMesh.position.copy(ball.pos); ballMesh.material.emissiveIntensity = ball.legend ? 3 + Math.sin(t * 40) : 0; ballShadow.position.set(ball.pos.x, 0.02, ball.pos.z); const sh = clamp(1 - ball.pos.y / 8, 0.2, 1); ballShadow.scale.setScalar(0.6 + (1 - sh) * 0.8); ballShadow.material.opacity = sh;
  const hp = !autoplay && human && (S.mode === 'play' || S.mode === 'restart' || S.mode === 'kickoff' || S.mode === 'legend') ? human : null; ring.visible = !!hp; if (hp) { ring.position.set(hp.pos.x, 0, hp.pos.z); ring.arrow.position.y = 2.25 + Math.sin(t * 6) * 0.08; ring.arrow.rotation.y = t * 2; }
  aimLine.visible = false; if (hp && ball.owner === hp && S.mode === 'play') { const d = inputDir(); if (d.lengthSq() > 0.05) { const r = bestPass(hp, d); if (r) { const mid = hp.pos.clone().add(r.pos).multiplyScalar(0.5); aimLine.position.set(mid.x, 0.04, mid.z); aimLine.scale.x = hp.pos.distanceTo(r.pos); aimLine.rotation.z = -Math.atan2(r.pos.z - hp.pos.z, r.pos.x - hp.pos.x); aimLine.visible = true; } } }
  // power bar over the shooter
  const pw = $('power'); if (S.charging && hp) { const v = new THREE.Vector3(hp.pos.x, 2.5, hp.pos.z).project(camera); pw.style.display = 'block'; pw.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; pw.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; pw.firstChild.style.width = Math.min(100, S.power * 100) + '%'; } else pw.style.display = 'none';
  // crowd
  const ex = S.excite; const step = S.mode === 'goal' ? 1 : 2; const odd = (frame & 1); for (let i = odd; i < crowdBase.length; i += step) { const c = crowdBase[i]; const j = Math.max(0, Math.sin(t * (6 + ex * 6) + c.ph)) * (0.05 + ex * 0.45);
    _p.set(c.x, c.y + j, c.z); _e.set(0, c.rot, 0); _q.setFromEuler(_e); _m.compose(_p, _q, _s); crowd.setMatrixAt(i, _m); } crowd.instanceMatrix.needsUpdate = true;
  for (const b of window.__boards) b.offset.x = (b.offset.x + dt * 0.06) % 1;
  bloom.strength = tune.bloom + (ball.legend ? 0.5 : 0) + (S.mode === 'legend' ? 0.25 : 0); }
const radar = (() => { const c = document.createElement('canvas'); c.id = 'radar'; c.width = 208; c.height = 136; Object.assign(c.style, { position: 'absolute', left: '50%', bottom: '10px', transform: 'translateX(-50%)', width: '156px', height: '102px', borderRadius: '8px', background: 'rgba(20,70,30,.55)', border: '2px solid rgba(255,255,255,.6)' }); $('hud').appendChild(c); return c.getContext('2d'); })();
function drawRadar() { const g = radar, W = 208, H = 136, X = x => (x + HL) / (2 * HL) * (W - 8) + 4, Z = z => (z + HW) / (2 * HW) * (H - 8) + 4; g.clearRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.strokeRect(4, 4, W - 8, H - 8); g.beginPath(); g.moveTo(W / 2, 4); g.lineTo(W / 2, H - 4); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, 12, 0, 7); g.stroke();
  for (const s of [-1, 1]) g.strokeRect(s > 0 ? X(HL - PB_D) : 4, Z(-PB_W), X(-HL + PB_D) - 4, Z(PB_W) - Z(-PB_W));
  for (const p of players) { g.fillStyle = p.role === 'GK' ? '#' + new THREE.Color(kits[p.team].gk).getHexString() : kits[p.team].css; g.beginPath(); g.arc(X(p.pos.x), Z(p.pos.z), p === human && !autoplay ? 6 : 4.5, 0, 7); g.fill(); if (p === human && !autoplay) { g.strokeStyle = '#ffd23f'; g.lineWidth = 2.5; g.stroke(); } }
  g.fillStyle = '#fff'; g.beginPath(); g.arc(X(ball.pos.x), Z(ball.pos.z), 3.5, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke(); }
function updateScore() { $('sc').textContent = `${S.score[0]} - ${S.score[1]}`; const min = Math.min(90, Math.floor(S.clock / tune.match_seconds * 90)); $('clk').textContent = (S.mode === 'half' ? 'HT ' : '') + min + "'"; }
function updateHUD() { $('lgf').style.width = (S.legend * 100) + '%'; $('legend').classList.toggle('full', S.legend >= 1); $('tLegend').classList.toggle('ready', S.legend >= 1 && human && ball.owner === human);
  const def = !autoplay && (!ball.owner || ball.owner.team !== HUMAN_TEAM); $('tShoot').textContent = def ? 'عرقلة' : 'تسديد'; $('tPass').textContent = def ? 'تبديل' : 'تمرير'; updateScore(); }

// ---------- flow ----------
function newMatch() { makePlayers(); S.score = [0, 0]; S.clock = 0; S.legend = 0; S.rec = []; stats.forEach(s => { s.shots = s.passes = s.poss = s.tackles = s.fouls = 0; }); S.half = 1; S.penT = 0; S.endShown = false; setKickoff(0); updateScore();
  $('n0').textContent = kits[0].name; $('n1').textContent = kits[1].name; $('c0').style.background = kits[0].css; $('c1').style.background = kits[1].css; }
function halfTime() { S.mode = 'half'; S.half = 2; S.t = 0; S.clock = tune.match_seconds / 2; audio.whistle(2, true); big('بين الشوطين'); say(`نهاية الشوط الأول ${S.score[0]} - ${S.score[1]}`, 3); emit('halftime'); }
function fullTime() { S.mode = 'fulltime'; audio.whistle(3, true); emit('fulltime', { score: S.score.slice() }); const [a, b] = S.score; const me = HUMAN_TEAM;
  setTimeout(() => { $('endT').textContent = autoplay ? 'نهاية الماتش' : a > b ? '🏆 كسبت الماتش!' : a < b ? 'خسرت… الماتش الجاي ليك' : 'تعادل!'; $('endS').innerHTML = `<span style="color:${kits[0].css}">${a}</span> - <span style="color:${kits[1].css}">${b}</span>`;
    const tot = stats[0].poss + stats[1].poss || 1; const row = (l, x, y) => `<div>${x}</div><b>${l}</b><div>${y}</div>`;
    $('stats').innerHTML = row('الاستحواذ', Math.round(stats[0].poss / tot * 100) + '%', Math.round(stats[1].poss / tot * 100) + '%') + row('التسديدات', stats[0].shots, stats[1].shots) + row('التمريرات', stats[0].passes, stats[1].passes) + row('العرقلات', stats[0].tackles, stats[1].tackles) + row('الأخطاء', stats[0].fouls, stats[1].fouls);
    $('end').style.display = 'flex'; }, 1800); }
const DIFF = [['سهل', 0.38], ['عادي', 0.62], ['أسطوري', 0.86]];
let teamPick = 0, diffPick = 1;
function buildMenu() { const tr = $('teamRow'); tr.innerHTML = ''; KITS.forEach((k, i) => { const b = document.createElement('button'); b.className = 'opt' + (i === teamPick ? ' on' : ''); b.innerHTML = `<i style="background:${k.css}"></i>${k.name}`; b.onclick = () => { teamPick = i; buildMenu(); }; tr.appendChild(b); });
  const lr = $('lvlRow'); lr.innerHTML = ''; DIFF.forEach(([n], i) => { const b = document.createElement('button'); b.className = 'opt' + (i === diffPick ? ' on' : ''); b.textContent = n; b.onclick = () => { diffPick = i; buildMenu(); }; lr.appendChild(b); }); }
function startMatch() { audio.init(); const opp = teamPick === 1 ? 0 : 1; kits = [KITS[teamPick], KITS[opp]]; window.CONFIG.cpu_skill.value = DIFF[diffPick][1];
  autoplay = params.has('autoplay'); S.started = true; $('title').style.display = 'none'; $('end').style.display = 'none'; newMatch(); audio.whistle(1); say('يلا بينا! صافرة البداية', 2); emit('start'); }
$('play').onclick = startMatch; $('again').onclick = () => { $('end').style.display = 'none'; startMatch(); };
$('resume').onclick = () => togglePause(false); $('quit').onclick = () => { togglePause(false); toTitle(); };
function togglePause(v) { S.paused = v ?? !S.paused; $('pause').style.display = S.paused ? 'flex' : 'none'; }
function toTitle() { S.started = false; autoplay = true; kits = [KITS[0], KITS[1]]; newMatch(); S.mode = 'play'; $('title').style.display = 'flex'; buildMenu(); }
canvas.addEventListener('pointerdown', () => { audio.init(); if (S.mode === 'replay') skipReq = true; });

// ---------- loop ----------
let acc = 0, last = performance.now(), frame = 0; const manual = params.has('manual');
function tick() { pollGamepad(); const dtReal = STEP;
  if (pressedOnce.has('KeyP') || pressedOnce.has('Escape')) { if (S.started) togglePause(); }
  if (pressedOnce.has('KeyM')) audio.mute();
  if (S.paused) { pressedOnce.clear(); return; }
  if (S.mode === 'replay') { if (pressedOnce.size && [...pressedOnce].some(c => ['KeyJ', 'KeyK', 'Space', 'Enter'].includes(c))) skipReq = true; updateReplay(dtReal); pressedOnce.clear(); return; }
  if (S.mode === 'half') { S.t += dtReal; for (const p of players) { p.vel.multiplyScalar(0.92); integrate(p, dtReal); } if (S.t > 3.5) { setKickoff(1); say('الشوط التاني… يلا!', 2); } pressedOnce.clear(); return; }
  if (S.mode === 'fulltime') { pressedOnce.clear(); for (const p of players) { p.vel.multiplyScalar(0.92); integrate(p, dtReal); } return; }
  if (S.mode === 'legend') { updateLegend(dtReal); pressedOnce.clear(); return; }
  if (S.hitstop > 0) { S.hitstop -= dtReal; pressedOnce.clear(); return; }
  if (S.slowT > 0) { S.slowT -= dtReal; if (S.slowT <= 0) S.timeScale = 1; }
  const dt = STEP * S.timeScale;
  if (S.mode === 'goal') { updateGoal(dt); record(); pressedOnce.clear(); return; }
  if (S.mode === 'kickoff') { S.t += dt; if (S.t > 1.0) { S.mode = 'play'; audio.whistle(1); const tk = ball.owner; if (tk && (autoplay || tk.team !== HUMAN_TEAM)) { const r = players.find(q => q.team === tk.team && q.role === 'MF'); passTo(tk, r); } } }
  if (S.mode === 'restart') updateRestart(dt);
  stepSim(dt); record();
  if (S.penT > 0) S.penT -= dt;
  if (S.mode === 'play' && S.started) { S.clock += dt; if (S.half === 1 && S.clock >= tune.match_seconds / 2 && !ball.shotBy) halfTime(); else if (S.clock >= tune.match_seconds && !ball.shotBy) fullTime(); }
  if (commT > 0) { commT -= dtReal; if (commT <= 0) $('comm').style.opacity = 0; }
  pressedOnce.clear(); }
function loop(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; frame++;
  if (!manual) { acc += dt; let n = 0; while (acc >= STEP && n < 6) { tick(); acc -= STEP; n++; } if (n === 6) acc = 0; }
  render(dt); requestAnimationFrame(loop); }
function render(dt) { const t = performance.now() / 1000; updateCamera(dt); syncVisuals(t, dt); updateNets(dt); updateCloud(fxAdd, dt); updateCloud(fxNorm, dt); updateHUD(); audio.crowd(S.excite, dt); composer.render(); }

// ---------- boot ----------
autoplay = true; newMatch(); S.mode = 'play'; buildMenu();
if (params.has('play')) { autoplay = params.has('autoplay'); S.started = true; $('title').style.display = 'none'; newMatch(); } else $('title').style.display = 'flex';
requestAnimationFrame(loop);
window.game = {
  get scene() { return S.started ? 'play' : 'title'; }, get state() { return { mode: S.mode, score: S.score.slice(), clock: +S.clock.toFixed(1), legend: +S.legend.toFixed(2), owner: ball.owner ? ball.owner.id : null, human: human ? human.id : null,
    ball: ball.pos.toArray().map(v => +v.toFixed(2)), players: players.map(p => [+p.pos.x.toFixed(1), +p.pos.z.toFixed(1)]), stats: JSON.parse(JSON.stringify(stats)) }; },
  events, press(code) { keys.add(code); pressedOnce.add(code); setTimeout(() => { keys.delete(code); keyUp(code); }, 60); }, hold(code, on = true) { if (on) { keys.add(code); pressedOnce.add(code); } else { keys.delete(code); keyUp(code); } },
  step(n = 1) { for (let i = 0; i < n; i++) tick(); render(STEP); }, start: startMatch, setAuto(v) { autoplay = v; }, legendFull() { S.legend = 1; }, skipReplay() { skipReq = true; },
  give(id) { giveBall(players[id]); }, st: ST, np: NP, place(id, x, z) { const p = players[id]; p.pos.set(x, 0, z); p.vel.set(0, 0, 0); ball.pos.set(x + 0.6, BR, z); giveBall(p); }, tune: window.CONFIG,
};
