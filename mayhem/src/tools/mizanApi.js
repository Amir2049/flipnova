// MIZAN in-game API (window.MIZAN): lets automated tools drive, observe and measure the real game.
import * as options from '../game/options.js';
import { STAGE_KEYS } from '../game/stages.js';
import * as THREE from 'three';
import { smallLight } from '../render/lite.js';
import { charDef } from '../game/mix.js';
import { wear } from '../game/beltMesh.js';
import { resetTurn } from '../game/spazTurn.js';
import { BOMB } from '../game/items.js';
import { applyPowerup, pickPowerup } from '../game/powerups.js';
import { clayCraters, addCrater } from '../render/clayMaterial.js';

export function installMizan(game, ui) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const M = {
    ready: false, game, ui,
    THREE,
    manual(on = true) { game.manual = on; },
    /** advance n render frames of dt seconds each (sim + render), deterministic */
options, stages: STAGE_KEYS, beltTools: { wear, charDef, shoot(U, m) { const S = new THREE.Scene(); smallLight(S, game.stage, 0.5); const a = new THREE.DirectionalLight(0xfff0d8, 3); a.position.set(-1.5, 2.5, 3); S.add(a, new THREE.HemisphereLight(0xdfeaff, 0xb08a60, 1), m); const c = new THREE.PerspectiveCamera(30, 1, 0.1, 20); c.position.set(0.9, 1.25, 3.1); c.lookAt(0, 0.72, 0); return U._snap(S, c, 300, 300); } },
        step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) game.frame(dt, i === n - 1); return M.state(); },
    renderMs() { const t = performance.now(); game.render(1 / 60); game.stage.renderer.getContext().finish(); return performance.now() - t; },
    input(dev, s) { game.input.virtual.set(dev, { mx: 0, mz: 0, jump: false, punch: false, grab: false, bomb: false, ...s }); },
    start(players) {
      game.startMatch(players.map((p, i) => ({ name: p.name || 'P' + (i + 1), charKey: p.char || 'titan', palette: charDef(p.char || 'titan').palettes[p.pal || 0], pal: p.pal || 0, isBot: !!p.bot, skill: p.skill, easy: p.easy, sharp: p.sharp, grit: p.grit, device: p.dev || 'v' + i })));
      ui.show('hud'); ui.mode = 'match';
    },
    place(i, x, z, yaw = 0) { const f = game.fighters[i]; f.yaw = yaw; f.body.setTranslation({ x, y: 0.7, z }, true); f.body.setLinvel({ x: 0, y: 0, z: 0 }, true); resetTurn(f.turn, yaw); },
    skipIntro() { if (game.match) { game.match.pick = null; game.match.t = game.match.introT + 0.01; } },
    state() {
      const m = game.match;
      return {
        t: +game.time.toFixed(3), mode: game.mode, match: m && { state: m.state, round: m.round, wins: [...m.wins.values()], winner: m.winner?.name ?? null, champion: m.champion?.name ?? null },
        fighters: game.fighters.map((f) => { const c = f.center(V()); return { name: f.name, char: f.charKey, state: f.state, hp: Math.round(f.hp), lives: f.lives, pos: [c.x, c.y, c.z].map((v) => +v.toFixed(2)), holding: f.holding?.kind || null, ragdoll: f.ragdoll.active, stats: f.stats }; }),
        items: game.items.list.map((it) => ({ kind: it.kind, fuse: it.fuse != null ? +it.fuse.toFixed(2) : undefined })),
      };
    },
    /** game mode (modes.js): key, per-fighter score and King of the Ring clocks */
    rules() { const r = game.match?.rules; if (!r) return null; return { key: r.key, toWin: r.toWin, score: game.fighters.map((f) => r.score.get(f)), remaining: r.remaining ? game.fighters.map((f) => r.remaining.get(f)) : null, flag: r.flagState, holder: r.holder?.name ?? null, meteorTime: r.meteorTime }; },
        events: () => game.events.slice(), audioLog: () => game.audio.log.slice(),
    clearLogs() { game.events.length = 0; game.audio.log.length = 0; },
    perf() {
      const st = (a) => { const s = [...a].sort((x, y) => x - y); const avg = a.reduce((x, y) => x + y, 0) / (a.length || 1); return { avg: +avg.toFixed(2), p50: +(s[s.length >> 1] || 0).toFixed(2), p95: +(s[Math.floor(s.length * 0.95)] || 0).toFixed(2), max: +(s[s.length - 1] || 0).toFixed(2), n: a.length }; };
      const r = game.stage.renderer.info.render;
      return { frameMs: st(game.perf.frames), simMs: st(game.perf.sim), renderMs: st(game.perf.render), calls: r.calls, triangles: r.triangles, gl: game.stage.renderer.getContext().getParameter(0x1F01) };
    },
    resetPerf() { game.perf = { frames: [], sim: [], render: [] }; },
    setPreset: (p) => game.stage.applyPreset(p), setStopMotion: (f) => game.setStopMotion(f), setPost: (on) => (game.stage.post = on),
    /** pin the camera: {pos:[x,y,z], look:[x,y,z], fov} or null to release */
    cam(c) {
      if (!c) { game.camera.pinned = null; return; }
      game.camera.pinned = c;
    },
    bomb(x, z, fuse = 1.0, type = 'normal', y = 0.4, owner = 0) {
      const b = game.items.spawnBomb(game.fighters[owner], type); b.body.setTranslation({ x, y, z }, true);
      if (fuse != null && isFinite(b.fuse)) b.fuse = fuse;
      return { type: b.type, fuse: b.fuse };
    },
    /** throw a typed bomb from (x,y,z) with velocity v, as if fighter `owner` threw it */
    throwBomb(type, pos, v, owner = 0) {
      const b = game.items.spawnBomb(game.fighters[owner], type);
      b.body.setTranslation({ x: pos[0], y: pos[1], z: pos[2] }, true); b.body.setLinvel({ x: v[0], y: v[1], z: v[2] }, true);
      b.thrownBy = game.fighters[owner]; b.thrownT = game.time;
      return b.type;
    },
    arm: (i, kind) => { const f = game.fighters[i]; if (f.arm) game.arms._gone(f.arm, 'gone'); return !!game.arms.give(f, kind); }, dropArm: (kind, x, z) => !!game.arms.drop(kind, x, z), arms: () => game.arms.list.map((W) => ({ kind: W.kind, state: W.state, uses: W.uses, by: W.f?.name ?? null, pos: [W.x, W.y, W.z].map((v) => +v.toFixed(2)) })),
    pick: (last) => pickPowerup(game.rng, last),
    give(i, kind) { applyPowerup(game.fighters[i], kind); return { ...game.fighters[i].buffs }; },
    buffs: (i) => ({ ...game.fighters[i].buffs }),
    bombs: () => game.items.list.filter((it) => it.kind === 'bomb').map((b) => { const p = b.body.translation(); return { type: b.type, armed: !!b.armed, stuck: b.stuckTo ? b.stuckTo.name : b.stuckGround ? 'ground' : null, pos: [p.x, p.y, p.z].map((v) => +v.toFixed(2)) }; }),
    constants: () => ({ BOMB }),
    craters: () => clayCraters.uCraters.value.filter((v) => v.z > 0).map((v) => v.toArray().map((x) => +x.toFixed(2))),
    addCrater: (x, z, r = 0.8, depth = 0.12) => addCrater(x, z, r, depth),
    clay: (i) => game.fighters[i].clay.info(),
    clock: () => game.clock || 0,
    /** offline re-render of the audio heard between real-clock t0..t1 -> base64 WAV */
    async renderAudio(t0, t1) {
      const { bytes, voices } = await game.audio.renderLog(t0, t1);
      let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return { b64: btoa(bin), voices };
    },
    audioInfo: () => ({ buffers: game.audio.buffers.size, events: Object.keys(game.audio.manifest).length, ctx: game.audio.ctx?.state }),
  };
  // camera pin hook
  const orig = game.frame.bind(game);
  game.frame = (dt, draw = true) => {
    orig(dt, draw);
    if (draw && game.camera?.pinned) {
      const c = game.camera.pinned, cam = game.stage.camera;
      cam.position.set(...c.pos); cam.lookAt(...c.look); if (c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
      game.render(0);
    }
  };
  window.MIZAN = M;
}
