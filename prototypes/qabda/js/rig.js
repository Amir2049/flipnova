// Loads a sculpted fighter, solves a pose (hands/feet targets → bones) and draws it: toon body, ink outline, floor shadow, wet reflection.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), D2R = Math.PI / 180;
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR', 't1', 't2', 't3', 't4'];
const B = Object.fromEntries(BONES.map((b, i) => [b, i]));

export { SLOT, PN, pose, STANCE, mirror, mix } from './pose.js';
// ------------------------------------------------------------ files
const cache = {}; let META = null;
export async function loadFighter(id, base = 'assets/') {
  if (cache[id]) return cache[id]; META = META || await (await fetch(base + 'fighters.json')).json(); const m = META.cast[id], buf = await (await fetch(base + id + '.bin')).arrayBuffer(); let o = 0; const n = m.n, g = new THREE.BufferGeometry(); const take = (T, c) => { const a = new T(buf, o, c); o += a.byteLength; return a; };
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(take(Int16Array, n * 3)).map((v) => v / 12000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, n * 4), 4, true)); g.setAttribute('tint', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4, true)); g.setAttribute('mat', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4, true)); g.setAttribute('bi', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4)); g.setAttribute('bw', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4, true)); o += (4 - (o % 4)) % 4;
  const ix = new Uint32Array(buf, o, m.t * 3); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(ix) : ix, 1)); g.boundingSphere = new THREE.Sphere(V(0, 1, 0), 50); return (cache[id] = { id, geo: g, scale: m.scale, joints: m.joints.map((j) => V(...j)), tailParent: B[m.tailParent] });
}

// ------------------------------------------------------------ drawing
export const LIGHT = { uKey: { value: V(-.45, .75, .5).normalize() }, uKeyC: { value: new THREE.Color(1.5, 1.3, 1.1) }, uSh: { value: new THREE.Color(.3, .3, .5) }, uRimC: { value: new THREE.Color(1, .6, .3) }, uRimD: { value: V(.5, .4, -.75).normalize() }, uSky: { value: new THREE.Color(.5, .4, .6) }, uGnd: { value: new THREE.Color(.3, .2, .15) }, uPt: { value: V(0, 1, 0) }, uPtC: { value: new THREE.Color(0, 0, 0) }, uPx: { value: .0016 }, uDim: { value: 0 } };
const SKIN = `attribute vec4 tint, mat, bi, bw; uniform mat4 uB[21]; varying vec3 vN, vW; varying vec4 vC; varying vec2 vM;
mat4 sk(){ return uB[int(bi.x)]*bw.x + uB[int(bi.y)]*bw.y + uB[int(bi.z)]*bw.z + uB[int(bi.w)]*bw.w; }`;
const bodyMat = (u) => new THREE.ShaderMaterial({ uniforms: { ...LIGHT, ...u }, vertexShader: SKIN + `
void main(){ mat4 m=sk(); vec4 w=m*vec4(position,1.); vN=normalize(mat3(m)*normal); vW=w.xyz; vC=tint; vM=mat.xy; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `
uniform vec3 uKey,uKeyC,uSh,uRimC,uRimD,uSky,uGnd,uPt,uPtC,uFlash,uAura; uniform float uFl,uAu,uDim; varying vec3 vN,vW; varying vec4 vC; varying vec2 vM;
void main(){ vec3 N=normalize(vN), E=normalize(cameraPosition-vW); vec3 al=pow(vC.rgb,vec3(2.2)); float ao=vC.a; float d=dot(N,uKey)*.5+.5; float t=d*(.45+.55*ao);
 float mid=smoothstep(.40,.47,t), hi=smoothstep(.70,.80,t); vec3 amb=mix(uGnd,uSky,N.y*.5+.5)*(.35+.65*ao); vec3 sh=al*(uSh*.9+amb*.8);
 sh=mix(sh, sh*vec3(1.25,.85,.8), smoothstep(.3,.42,t)*(1.-mid)*.8); // warm band where light turns to shade
 vec3 c=mix(sh, al*(uKeyC*.86+amb*.45), mid)+al*uKeyC*.24*hi; vec3 H=normalize(uKey+E); float g=vM.x; float s=pow(max(dot(N,H),0.),mix(14.,90.,g)); c+=uKeyC*smoothstep(.45,.62,s)*g*.42*mid*ao;
 if(g>.7){ vec3 R=reflect(-E,N); float b=R.y+.18*sin(R.x*5.+R.z*3.); float e=smoothstep(-.12,.02,b)*.5+smoothstep(.42,.5,b)*.75; c=mix(c, al*(uGnd*.9+uSky*1.1+uKeyC*1.15*e)*(.4+.6*ao), .72); c+=uKeyC*al*smoothstep(.86,.93,b)*1.2; }
 float f=1.-max(dot(N,E),0.); float r=smoothstep(.52,.74,f)*smoothstep(-.15,.45,dot(N,uRimD)); c+=uRimC*r*(.35+.65*ao)*(.35+al*1.4); vec3 pl=uPt-vW; float pd=dot(pl,pl); c+=al*uPtC*max(dot(N,normalize(pl))*.6+.4,0.)/(1.+pd*3.);
 c+=al*vM.y*3.2; c*=1.-uDim*.8*(1.-uAu); c+=uAura*uAu*(pow(f,2.)*2.2+.06); c=mix(c,uFlash,uFl); gl_FragColor=vec4(c,1.); }` });
const inkMat = (u) => new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uPx: LIGHT.uPx, ...u }, vertexShader: SKIN + `uniform float uPx;
void main(){ mat4 m=sk(); vec4 w=m*vec4(position,1.); vec3 n=normalize(mat3(m)*normal); vec4 v=viewMatrix*w; w.xyz+=n*clamp(-v.z*uPx,.002,.012); vC=tint; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `uniform float uAu; uniform vec3 uAura; varying vec4 vC; void main(){ gl_FragColor=vec4(pow(vC.rgb,vec3(2.2))*.07+vec3(.006,.004,.012)+uAura*uAu*.9,1.); }` });
const shadowMat = (u) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uKey: LIGHT.uKey, uOp: { value: .5 }, ...u }, vertexShader: SKIN + `uniform vec3 uKey; varying float vH; void main(){ vec4 w=sk()*vec4(position,1.); vH=max(w.y,0.); w.xyz-=uKey*(vH/max(uKey.y,.35)); w.y=.006; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `uniform float uOp; varying float vH; void main(){ gl_FragColor=vec4(.01,.005,.03,uOp*(1.-smoothstep(.2,2.6,vH)*.7)); }` });
const mirrorMat = (u) => new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...LIGHT, ...u }, vertexShader: SKIN + `void main(){ mat4 m=sk(); vec4 w=m*vec4(position,1.); vN=normalize(mat3(m)*normal); vW=w.xyz; vC=tint; vM=mat.xy; w.y=-w.y; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `uniform vec3 uKey,uKeyC,uSh,uRimC; varying vec3 vN,vW; varying vec4 vC; varying vec2 vM; void main(){ if(vW.y<0.) discard; vec3 a=pow(vC.rgb,vec3(2.2)); float d=smoothstep(.4,.6,dot(vN,uKey)*.5+.5); gl_FragColor=vec4((a*mix(uSh*1.2,uKeyC,d)+uRimC*.05+a*vM.y*3.)*exp(-vW.y*.55),1.); }` });

const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = Q(), _q2 = Q(), eu = new THREE.Euler();
const basis = (dir, pole, m) => { _a.copy(dir).normalize(); _b.copy(pole).addScaledVector(_a, -pole.dot(_a)); if (_b.lengthSq() < 1e-6) _b.set(.01, 1, .02).addScaledVector(_a, -_a.y); _b.normalize(); _c.crossVectors(_a, _b); return m.makeBasis(_a, _b, _c); };
export class Rig {
  constructor(asset, { reflect = false } = {}) {
    this.a = asset; this.s = asset.scale; const J = (this.J = asset.joints); this.mats = BONES.map(() => new THREE.Matrix4()); this.u = { uB: { value: this.mats }, uFl: { value: 0 }, uFlash: { value: new THREE.Color(3, 3, 3) }, uAura: { value: new THREE.Color(1, .5, .1) }, uAu: { value: 0 } };
    this.group = new THREE.Group(); const add = (m, r) => { const o = new THREE.Mesh(asset.geo, m); o.frustumCulled = false; o.renderOrder = r; this.group.add(o); return o; }; this.body = add(bodyMat(this.u), 2); this.ink = add(inkMat(this.u), 2); this.shadow = add(shadowMat(this.u), 1); if (reflect) this.mir = add(mirrorMat(this.u), -5);
    this.wp = BONES.map(() => V()); this.wq = BONES.map(() => Q()); this.pos = V(); this.yaw = 0; const ln = (i, j) => J[B[i]].distanceTo(J[B[j]]); this.len = { ua: ln('armL', 'foreL'), fa: ln('foreL', 'handL'), th: ln('legL', 'shinL'), sh: ln('shinL', 'footL') }; this.armK = (this.len.ua + this.len.fa) / .55; this.ank = J[B.footL].y; this.width = J[B.legL].x / .1;
    this.bind = {}; for (const S of ['L', 'R']) { this.bind['arm' + S] = new THREE.Matrix4(); this.bind['leg' + S] = new THREE.Matrix4(); this.bind['shin' + S] = new THREE.Matrix4(); this.bind['fore' + S] = new THREE.Matrix4(); const bd = (n, i, j, p) => basis(_d.copy(J[B[j]]).sub(J[B[i]]), p, this.bind[n]).invert(); bd('arm' + S, 'arm' + S, 'fore' + S, _e.set(0, 0, -1)); bd('fore' + S, 'fore' + S, 'hand' + S, _e.set(0, 0, -1)); bd('leg' + S, 'leg' + S, 'shin' + S, _e.set(0, 0, 1)); bd('shin' + S, 'shin' + S, 'foot' + S, _e.set(0, 0, 1)); }
    this.tail = [0, 1, 2, 3, 4].map(() => ({ p: V(), o: V() })); this.tl = [0, 1, 2].map((i) => J[17 + i].distanceTo(J[18 + i])); this.tl.push(this.tl[2]); this.fresh = true; this.rootM = new THREE.Matrix4(); this.rootQ = Q(); this.mag = null;
  }
  // p: pose list, already mirrored if needed. mag: {slot:'lh'|'rh'|'lf'|'rf', at:world point, k:0..1} pulls the striking limb onto the real target.
  apply(p, dt = 1 / 60, mag = null) {
    const J = this.J, s = this.s, wp = this.wp, wq = this.wq; eu.set(p[40] * D2R, p[41] * D2R, p[42] * D2R, 'YXZ'); _q.setFromAxisAngle(_a.set(0, 1, 0), this.yaw); this.rootQ.copy(_q).multiply(_q2.setFromEuler(eu)); const piv = .93; // root turns round the hips
    const R = (x, y, z, o) => o.set(x, y - piv, z).applyQuaternion(_q2.setFromEuler(eu)).add(_c.set(p[43], piv + p[44], p[45])).multiplyScalar(s).applyQuaternion(_q).add(this.pos);
    const rq = this.rootQ, E = (x, y, z, o) => o.setFromEuler(new THREE.Euler(x * D2R, y * D2R, z * D2R, 'YXZ'));
    R(p[0], J[0].y + p[1], p[2], wp[0]); wq[0].copy(rq).multiply(E(p[3], p[4], p[5], _tq)); const child = (i, pa) => wp[i].copy(J[i]).sub(J[pa]).multiplyScalar(s).applyQuaternion(wq[pa]).add(wp[pa]);
    child(1, 0); wq[1].copy(wq[0]).multiply(E(p[6] * .45, p[7] * .45, p[8] * .45, _tq)); child(2, 1); wq[2].copy(wq[1]).multiply(E(p[6] * .55, p[7] * .55, p[8] * .55, _tq)); child(3, 2); wq[4].copy(rq).multiply(E(p[9], p[10], p[11], _tq)); wq[3].copy(wq[2]).slerp(wq[4], .5); child(4, 3);
    this._limb('L', 5, 6, 7, 2, p, 12, 18, this.len.ua * s, this.len.fa * s, 'arm', 'fore', R, mag && mag.slot === 'lh' ? mag : null); this._limb('R', 8, 9, 10, 2, p, 15, 21, this.len.ua * s, this.len.fa * s, 'arm', 'fore', R, mag && mag.slot === 'rh' ? mag : null);
    this._limb('L', 11, 12, 13, 0, p, 24, 34, this.len.th * s, this.len.sh * s, 'leg', 'shin', R, mag && mag.slot === 'lf' ? mag : null); this._limb('R', 14, 15, 16, 0, p, 29, 37, this.len.th * s, this.len.sh * s, 'leg', 'shin', R, mag && mag.slot === 'rf' ? mag : null);
    wq[7].copy(wq[6]); wq[10].copy(wq[9]); wq[13].copy(rq).multiply(E(p[27], p[28], 0, _tq)); wq[16].copy(rq).multiply(E(p[32], p[33], 0, _tq)); this._tail(dt);
    for (let i = 0; i < 21; i++) this.mats[i].compose(wp[i], wq[i], _d.set(s, s, s)).multiply(_m.makeTranslation(-J[i].x, -J[i].y, -J[i].z));
  }
  _limb(S, a, b, c, pa, p, ti, pi, l1, l2, n1, n2, R, mag) {
    const J = this.J, s = this.s, A = this.wp[a].copy(J[a]).sub(J[pa]).multiplyScalar(s).applyQuaternion(this.wq[pa]).add(this.wp[pa]), T = _t; const arm = pa === 2;
    if (arm) { const k = this.armK; R(p[ti] * (.55 + .45 * k), 1.41 + (p[ti + 1] - 1.41) * k, p[ti + 2] * k, T); } else R(p[ti] * this.width, p[ti + 1] + this.ank, p[ti + 2], T); if (mag) T.lerp(mag.at, mag.k);
    _e.copy(T).sub(A); let d = _e.length(); const mx = (l1 + l2) * .998; if (d > mx) { _e.multiplyScalar(mx / d); d = mx; } const mn = Math.abs(l1 - l2) + .06; if (d < mn) { _e.multiplyScalar(mn / Math.max(d, 1e-4)); d = mn; } T.copy(A).add(_e); const dir = _e.divideScalar(d); const pole = _p.set(p[pi], p[pi + 1], p[pi + 2]).applyQuaternion(this.rootQ); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 1e-5) pole.set(0, 1, .1); pole.normalize();
    const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), h = Math.sqrt(Math.max(0, 1 - ca * ca)) * l1; this.wp[b].copy(A).addScaledVector(dir, ca * l1).addScaledVector(pole, h); this.wp[c].copy(T); _k.copy(pole);
    const set = (i, n, from, to) => { basis(_d.copy(to).sub(from), _k, _m2).multiply(this.bind[n + S]); this.wq[i].setFromRotationMatrix(_m2); }; set(a, n1, A, this.wp[b]); set(b, n2, this.wp[b], T);
  }
  _tail(dt) { // cloth ends and hair: a small rope that lags behind the body
    const J = this.J, pa = this.a.tailParent, s = this.s, t = this.tail, at = _t.copy(J[17]).sub(J[pa]).multiplyScalar(s).applyQuaternion(this.wq[pa]).add(this.wp[pa]); const rest = (i, o) => o.copy(J[17 + i + 1]).sub(J[17 + i]).applyQuaternion(this.wq[pa]);
    if (this.fresh || at.distanceTo(t[0].p) > 1.2) { t[0].p.copy(at); for (let i = 1; i < 5; i++) t[i].p.copy(t[i - 1].p).addScaledVector(i < 4 ? rest(i - 1, _d) : _d.normalize(), i < 4 ? s : this.tl[3] * s); for (const q of t) q.o.copy(q.p); this.fresh = false; }
    const n = Math.max(1, Math.min(4, Math.round(dt * 120))), h = dt / n; for (let k = 0; k < n; k++) { t[0].p.copy(at); for (let i = 1; i < 5; i++) { const q = t[i]; _d.copy(q.p).sub(q.o).multiplyScalar(Math.pow(.02, h)); q.o.copy(q.p); q.p.add(_d); q.p.y -= 5.5 * h * h; } for (let it = 0; it < 4; it++) for (let i = 1; i < 5; i++) { const q = t[i].p, r = t[i - 1].p, L = this.tl[i - 1] * s; if (i < 4) { rest(i - 1, _d).normalize().multiplyScalar(L).add(r); q.lerp(_d, .035); } _d.copy(q).sub(r); const d = _d.length() || 1; q.copy(r).addScaledVector(_d, L / d); if (q.y < .05) q.y = .05; const bk = _d.copy(q).sub(this.wp[2]).applyQuaternion(_q2.copy(this.wq[2]).invert()); const lim = (J[17 + Math.min(i, 3)].z - J[2].z) * s * .8; if (pa === 2 && bk.z > lim) { bk.z = lim; q.copy(bk.applyQuaternion(this.wq[2]).add(this.wp[2])); } } }
    for (let i = 0; i < 4; i++) { const w = 17 + i; this.wp[w].copy(t[i].p); const b = _d.copy(J[17 + Math.min(i, 2) + 1]).sub(J[17 + Math.min(i, 2)]).normalize().applyQuaternion(this.wq[pa]); _tq.setFromUnitVectors(b, _e.copy(t[i + 1].p).sub(t[i].p).normalize()); this.wq[w].copy(_tq).multiply(this.wq[pa]); }
  }
  joint(n) { return this.wp[B[n]]; }
  tip(slot, o) { const [i, j, k] = { lh: [7, 6, .09], rh: [10, 9, .09], lf: [13, 12, .06], rf: [16, 15, .06] }[slot]; return o.copy(this.wp[i]).sub(this.wp[j]).normalize().multiplyScalar(k * this.s * 1.1).add(this.wp[i]); }
}
const _t = V(), _p = V(), _k = V(), _tq = Q();
