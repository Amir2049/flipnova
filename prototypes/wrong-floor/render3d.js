// PROTOTYPE - NOT FOR PRODUCTION
// Wrong Floor 3D: a small WebGL renderer written for this game. Everything is boxes: each box
// is drawn with soft two-light shading, a thin darker edge (the clean geometric look), fog and
// an optional glow. The world is built once into a static buffer; moving things are rebuilt
// into a dynamic buffer every frame. Exposed as window.R3.
(function () {
  'use strict';
  const FLOATS = 15; // pos 3, normal 3, colour 4, edge uv 2, face size 2, glow 1

  // ---- vectors and matrices ----
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]),
    norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  };
  function perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
  }
  function lookAt(eye, at, up) {
    const z = V.norm(V.sub(eye, at)), x = V.norm(V.cross(up, z)), y = V.cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, eye), -V.dot(y, eye), -V.dot(z, eye), 1];
  }
  function mmul(a, b) { // column-major a*b
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s;
    }
    return o;
  }
  function project(m, p, w, h) { // world point to screen pixels; null when behind the camera
    const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
    const ww = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    if (ww <= 0.05) return null;
    return [(x / ww * 0.5 + 0.5) * w, (1 - (y / ww * 0.5 + 0.5)) * h, ww];
  }

  // ---- geometry: an oriented box as 6 faces ----
  // c: centre; ax: three axis vectors, each already scaled to the half extent; col: [r,g,b,a]
  function pushBox(out, c, ax, col, glow = 0) {
    const [A, B, C] = ax, la = V.len(A) * 2, lb = V.len(B) * 2, lc = V.len(C) * 2;
    const faces = [[A, B, C, lb, lc], [V.mul(A, -1), C, B, lc, lb], [B, C, A, lc, la], [V.mul(B, -1), A, C, la, lc], [C, A, B, la, lb], [V.mul(C, -1), B, A, lb, la]];
    for (const [n, u, v, su, sv] of faces) {
      const nn = V.norm(n), base = V.add(c, n);
      const p = (s, t) => V.add(base, V.add(V.mul(u, s), V.mul(v, t)));
      const q = [[p(-1, -1), 0, 0], [p(1, -1), su, 0], [p(1, 1), su, sv], [p(-1, -1), 0, 0], [p(1, 1), su, sv], [p(-1, 1), 0, sv]];
      for (const [pp, uu, vv] of q) out.push(pp[0], pp[1], pp[2], nn[0], nn[1], nn[2], col[0], col[1], col[2], col[3] ?? 1, uu, vv, su, sv, glow);
    }
  }
  // an axis-aligned box from its two corners
  function pushAABB(out, mn, mx, col, glow = 0) {
    const c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
    pushBox(out, c, [[(mx[0] - mn[0]) / 2, 0, 0], [0, (mx[1] - mn[1]) / 2, 0], [0, 0, (mx[2] - mn[2]) / 2]], col, glow);
  }

  // ---- WebGL ----
  const VS = `attribute vec3 aP; attribute vec3 aN; attribute vec4 aC; attribute vec2 aUV; attribute vec2 aS; attribute float aE;
  uniform mat4 uVP; varying vec3 vN; varying vec4 vC; varying vec2 vUV; varying vec2 vS; varying float vE; varying vec3 vW;
  void main(){ vN=aN; vC=aC; vUV=aUV; vS=aS; vE=aE; vW=aP; gl_Position=uVP*vec4(aP,1.0); }`;
  const FS = `precision mediump float;
  varying vec3 vN; varying vec4 vC; varying vec2 vUV; varying vec2 vS; varying float vE; varying vec3 vW;
  uniform vec3 uEye; uniform vec3 uFog; uniform vec3 uL1; uniform vec3 uL2; uniform vec3 uK1; uniform vec3 uK2; uniform vec2 uFogR; uniform float uAmb;
  void main(){
    vec3 n=normalize(vN);
    float d1=max(dot(n,uL1),0.0), d2=max(dot(n,uL2),0.0), hemi=0.5+0.5*n.y;
    vec3 lit=vC.rgb*(uAmb+0.14*hemi+uK1*d1+uK2*d2);
    float e=min(min(vUV.x,vS.x-vUV.x),min(vUV.y,vS.y-vUV.y));
    lit*=mix(0.6,1.0,smoothstep(0.0,0.04,e));
    lit=mix(lit,vC.rgb*1.35,vE);
    float f=smoothstep(uFogR.x,uFogR.y,distance(vW,uEye));
    gl_FragColor=vec4(mix(lit,uFog,f*(1.0-vE*0.5)),vC.a);
  }`;

  function create(canvas, opts = {}) {
    const gl = canvas.getContext('webgl', { antialias: !opts.cheap, preserveDrawingBuffer: true, alpha: false });
    if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const at = n => gl.getAttribLocation(pr, n), un = n => gl.getUniformLocation(pr, n);
    const A = { P: at('aP'), N: at('aN'), C: at('aC'), UV: at('aUV'), S: at('aS'), E: at('aE') };
    const U = { VP: un('uVP'), Eye: un('uEye'), Fog: un('uFog'), L1: un('uL1'), L2: un('uL2'), K1: un('uK1'), K2: un('uK2'), FogR: un('uFogR'), Amb: un('uAmb') };
    const bind = buf => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); const s = FLOATS * 4;
      const set = (loc, n, off) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, s, off * 4); };
      set(A.P, 3, 0); set(A.N, 3, 3); set(A.C, 4, 6); set(A.UV, 2, 10); set(A.S, 2, 12); set(A.E, 1, 14);
    };
    const statics = { buf: gl.createBuffer(), n: 0 }, dyn = gl.createBuffer();
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    return {
      gl,
      setStatic(arr) { gl.bindBuffer(gl.ARRAY_BUFFER, statics.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); statics.n = arr.length / FLOATS; },
      // frame: { vp, eye, fog:[r,g,b], fogR:[near,far], light:{l1,l2,k1,k2,amb} }, opaque: [], clear: [] (dynamic arrays)
      draw(fr, opaque, clear) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(fr.fog[0], fr.fog[1], fr.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(U.VP, false, new Float32Array(fr.vp)); gl.uniform3fv(U.Eye, fr.eye); gl.uniform3fv(U.Fog, fr.fog);
        gl.uniform3fv(U.L1, V.norm(fr.light.l1)); gl.uniform3fv(U.L2, V.norm(fr.light.l2)); gl.uniform3fv(U.K1, fr.light.k1); gl.uniform3fv(U.K2, fr.light.k2);
        gl.uniform2fv(U.FogR, fr.fogR); gl.uniform1f(U.Amb, fr.light.amb);
        gl.disable(gl.BLEND); gl.depthMask(true);
        if (statics.n) { bind(statics.buf); gl.drawArrays(gl.TRIANGLES, 0, statics.n); }
        if (opaque.length) { bind(dyn); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(opaque), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, opaque.length / FLOATS); }
        if (clear.length) {
          gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE);
          bind(dyn); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(clear), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, clear.length / FLOATS);
          gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND);
        }
      },
    };
  }

  window.R3 = { V, perspective, lookAt, mmul, project, pushBox, pushAABB, create };
})();
