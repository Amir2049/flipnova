// Every shader of the game made while the loading bar is on the screen, side by side on the driver's own threads, and drawn once in the dark: a shader made
// when something is first seen stands the picture still, on a phone for a tenth of a second each. There are about forty kinds (a kind of clay × drawn once or
// many times × colours, picture, see-through, takes a shadow); mizan/programs.mjs plays every arena and lists what this forgets. Looks only.
import * as THREE from 'three';
import * as GEO from './geo.js';
import { makeClayMaterial, clayGlobals } from './clayMaterial.js';
import { makeClayFxUniforms } from '../game/clayDamage.js';
import { solid, LITE } from './lite.js';
import { SlabMesh } from './slabMesh.js';
import { shallowSea } from '../game/arena.js';

const kept = [];      // a shader lives as long as one material that uses it: these stay

function samples() {
  const g = GEO.ico(0.5, 1), n = g.attributes.position.count, own = [g], root = new THREE.Group(), white = new THREE.DataTexture(new Uint8Array(4).fill(255), 1, 1), c = new Float32Array(n * 3).fill(1); white.needsUpdate = true; white.colorSpace = THREE.SRGBColorSpace; kept.push(white);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); const gc = g.clone(); gc.setAttribute('color', new THREE.BufferAttribute(c, 3)); own.push(gc); const gb = gc.clone(); gb.deleteAttribute('normal'); const gp = gb.clone(); gp.deleteAttribute('uv'); own.push(gb, gp);      // (points, lines and flat rings have no normals: another shader)
  const put = (m, { many = 0, shade = false, cast = false, bare = false } = {}) => { const G = bare ? gb : m.vertexColors ? gc : g, o = many ? new THREE.InstancedMesh(G, m, 1) : new THREE.Mesh(G, m); if (many) { o.setMatrixAt(0, new THREE.Matrix4()); if (many > 1) o.setColorAt(0, new THREE.Color(1, 1, 1)); own.push(o); } o.receiveShadow = shade; o.castShadow = cast; o.frustumCulled = false; root.add(o); kept.push(m); return m; };
  const clay = ({ side, transparent, ...o }) => { const m = makeClayMaterial({ color: 0xffffff, boil: false, ...o }); if (side) m.side = side; if (transparent) Object.assign(m, see); return m; }, see = { transparent: true, opacity: 0.5, depthWrite: false }, flat = (o) => new THREE.MeshBasicMaterial({ color: 0xffffff, ...o }), two = { side: THREE.DoubleSide }, pic = (m) => { m.map = white; return m; };
  for (const kind of ['toy', 'gloss']) {      // what shines keeps the dearer shader
    for (const shade of [false, true]) { put(clay({ kind }), { shade, cast: true }); put(clay({ kind, vertexColors: true }), { shade }); put(pic(clay({ kind })), { shade }); put(clay({ kind, ...two }), { shade }); put(clay({ kind, vertexColors: true, ...two }), { shade }); for (const many of [1, 2]) { put(clay({ kind }), { many, shade, cast: true }); put(clay({ kind, vertexColors: true }), { many, shade }); } }
    put(clay({ kind, ...see }));
  }
  if (!LITE.on) for (const kind of ['toy', 'gloss']) for (const shade of [false, true]) for (const vertexColors of [false, true]) put(clay({ kind, vertexColors, boil: true }), { shade });      // clay that boils: what the fighters wear, in the full picture
  put(clay({ kind: 'hand' })); put(clay({ kind: 'hand' }), { shade: true }); put(clay({ kind: 'hand', vertexColors: true })); put(clay({ kind: 'gloss', cavity: 1 })); put(clay({ kind: 'gloss', cavity: 1, vertexColors: true }), { shade: true }); put(clay({ kind: 'ground', worldSpace: true }), { shade: true }); put(clay({ kind: 'ground', worldSpace: true, craters: true }), { shade: true });
  for (const kind of ['ground', 'jelly']) put(SlabMesh.prototype._material.call({}, { kind, crack: 0, layers: [] }), { shade: true }); put(shallowSea({ a: 0x4488aa, b: 0x66aacc, g: 0xffffff, scale: 1, flow: 1 }));
  for (const o of [{}, see, two, { ...see, ...two }, { ...see, flatShading: true }]) put(solid(o)); put(solid({}), { shade: true }); for (const many of [1, 2]) { put(solid({}), { many, shade: true }); put(solid({}), { many }); if (!LITE.on) put(new THREE.MeshLambertMaterial(), { many, shade: true }); }
  for (const o of [{}, two, see, { ...see, ...two }, { map: white }, { map: white, ...see }, { vertexColors: true }, { fog: false }, { toneMapped: false, ...see, ...two }, { toneMapped: false }, { vertexColors: true, ...see, ...two, blending: THREE.AdditiveBlending, fog: false }, { vertexColors: true, ...see, ...two, blending: THREE.AdditiveBlending }]) put(flat(o)); for (const o of [{}, two, see, { ...see, ...two }]) put(flat(o), { bare: true }); for (const many of [1, 2]) { put(flat({}), { many }); put(flat(see), { many }); put(flat({ toneMapped: false }), { many }); put(flat({ map: white }), { many }); put(flat({ map: white, toneMapped: false }), { many }); }
  if (!LITE.on) {      // steel with a skeleton in it: only one of the thirteen wears it, and the body that is warmed is another's
    const q = gc.clone(), z = new Uint16Array(n * 4), w = new Float32Array(n * 4); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4)); for (let i = 0; i < n; i++) w[i * 4] = 1; q.setAttribute('skinIndex', new THREE.BufferAttribute(z, 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); own.push(q);
    for (const vertexColors of [false, true]) { const m = makeClayMaterial({ color: 0xffffff, kind: 'metal', vertexColors, fx: makeClayFxUniforms() }), o = new THREE.SkinnedMesh(q, m), b = new THREE.Bone(); o.add(b); o.bind(new THREE.Skeleton([b])); o.receiveShadow = o.castShadow = true; o.frustumCulled = false; root.add(o); kept.push(m); }
  }
  { const L = [new THREE.PointsMaterial({ size: 0.1, fog: false }), new THREE.PointsMaterial({ size: 0.1, map: white, vertexColors: true, alphaTest: 0.02, ...see })].map((m) => new THREE.Points(gp, m)); L.push(new THREE.Line(gb, new THREE.LineBasicMaterial())); for (const o of L) { o.frustumCulled = false; root.add(o); kept.push(o.material); } }
  return { root, end: () => { root.removeFromParent(); for (const o of own) o.dispose?.(); } };
}

/** what the first picture needs, while the loading bar is there: made side by side, drawn once, waited for */
export async function warm(stage, most = 6) {
  const R = stage.renderer, was = R.getRenderTarget();
  try {
    if (!LITE.on) R.setRenderTarget(stage.composer.renderTarget1);      // the full picture is drawn into a picture first: other shaders
    const ready = R.compileAsync(stage.scene, stage.camera); R.setRenderTarget(was); await Promise.race([ready, new Promise((ok) => setTimeout(ok, most * 1000))]);
    R.shadowMap.needsUpdate = true; stage.render(0, 0); await finished(R, most);      // that picture may take the chip a while: wait here, with the loading bar moving, not in the first second of the title
  } catch (e) { console.warn('warm: ' + e.message); }
}

/** everything else, a little with every picture of the title or the arena card: first the shaders are asked for (the driver makes them beside us), then each is drawn once, small, under the floor */
export class Warmer {
  constructor(stage, body) { this.stage = stage; const S = (this.S = samples()); body?.traverse((o) => { o.frustumCulled = false; }); this.L = [...S.root.children]; if (body) this.L.push(body); this.i = 0; this.shown = 0; this.left = true; this.bin = new THREE.Group(); this.bin.position.set(0, -4, 0); this.bin.scale.setScalar(0.01); stage.scene.add(this.bin); }
  step(n = 2) {
    const R = this.stage.renderer, L = this.L; if (!this.left) return;
    if (this.i < L.length) { const was = R.getRenderTarget(); if (!LITE.on) R.setRenderTarget(this.stage.composer.renderTarget1); for (let k = 0; k < n * 2 && this.i < L.length; k++) R.compile(L[this.i++], this.stage.camera, this.stage.scene); R.setRenderTarget(was); return; }
    this.bin.clear(); if (this.shown >= L.length) { this.left = false; this.bin.removeFromParent(); this.S.end(); return; }
    if (this.wait === undefined) this.wait = 90; if (this.wait-- > 0 && R.info.programs.some((p) => !p.isReady())) return; this.wait = 0;
    for (let k = 0; k < n && this.shown < L.length; k++) this.bin.add(L[this.shown++]); R.shadowMap.needsUpdate = true;
  }
}

/** waits, without standing still, until the graphics chip has drawn everything it was given */
async function finished(R, most = 6) {
  const g = R.getContext(), F = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(); g.flush();
  while (performance.now() - t0 < most * 1000 && ![g.ALREADY_SIGNALED, g.CONDITION_SATISFIED].includes(g.clientWaitSync(F, 0, 0))) await new Promise((ok) => setTimeout(ok, 2)); g.deleteSync(F);
}

/**
 * Which level this device can hold, found out while the loading bar is still there: a real picture of the title is drawn a few times at a level and timed on
 * the graphics chip itself; too dear, and the next level down is tried. Playing used to find this out by stumbling for the first ten seconds.
 * Returns { level, ms }: ms is what one picture costs there. AutoLevel goes on from it.
 */
export async function calibrate(stage, level, last, budget = 11) {
  const R = stage.renderer, draw = () => stage.render(0, 0); let ms = 0;
  for (let l = level; ; l++) {
    if (stage.level !== l) stage.setLevel(l); draw(); await finished(R, 2); const n = 4, t0 = performance.now(); for (let i = 0; i < n; i++) draw(); await finished(R, 2); ms = (performance.now() - t0) / n;
    if (ms <= (LITE.on && l >= 2 ? budget * 1.9 : budget) || l >= last) return { level: l, ms }; if (!LITE.on && ms > budget * 8) { stage.setLevel(last); return { level: last, ms }; }      // hopeless: do not make him wait for every level
    if (ms > budget * 3) l = Math.min(l + 1, last - 1);
  }
}
