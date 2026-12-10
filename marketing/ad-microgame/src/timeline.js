// The single source of truth: tempo grid + segment table (picture and sound both read it)
const segs = []; let T = 0;
function add(id, beats, bpm, extra = {}) {
  const beatT = [];
  if (Array.isArray(bpm)) { let t = T; for (let k = 0; k < beats; k++) { beatT.push(t); t += 60 / (bpm[0] + (bpm[1] - bpm[0]) * (k + .5) / beats); } segs.push({ id, t0: T, t1: t, beats, bpm, beatT, ...extra }); T = t; }
  else { const b = 60 / bpm; for (let k = 0; k < beats; k++) beatT.push(T + k * b); segs.push({ id, t0: T, t1: T + beats * b, beats, bpm, beat: b, beatT, ...extra }); T += beats * b; }
}
add('G1', 6, 120, { kind: 'game', med: 'pixel', cmd: 'FLIP!', ok: true, world: 'NEON ROOFTOPS' });
add('S1', 4, 120, { kind: 'stage', lives: 3, stage: 2 });
add('G2', 6, 120, { kind: 'game', med: 'crayon', cmd: 'DODGE!', ok: true, world: 'CANDY CIRCUIT' });
add('S2', 2, 120, { kind: 'stage', lives: 3, stage: 3 });
add('G3', 8, 120, { kind: 'game', med: 'ink', cmd: 'FLIP!', ok: false, world: 'SKY TEMPLE' });
add('S3', 3, 120, { kind: 'stage', lives: 2, lose: true, stage: 4 });
add('SPEED', 3, [120, 140], { kind: 'speed' });
add('G4', 5, 140, { kind: 'game', med: 'riso', cmd: 'GRAB!', ok: true, world: 'DEEP OCEAN' });
add('S4', 2, 140, { kind: 'stage', lives: 2, stage: 5 });
add('G5', 5, 140, { kind: 'game', med: 'ascii', cmd: 'FLIP! FLIP!', ok: true, world: 'GLITCH ARCADE' });
add('S5', 2, 140, { kind: 'stage', lives: 2, stage: 6 });
add('G6', 5, 140, { kind: 'game', med: 'blue', cmd: 'TIME IT!', ok: false, world: 'CLOCKWORK LAB' });
add('S6', 4, 140, { kind: 'stage', lives: 1, lose: true, dark: true, stage: 7 });
add('BOSSIN', 3, [140, 160], { kind: 'bossin' });
add('BOSS', 14, 160, { kind: 'game', med: 'boss', cmd: 'BEAT THE TYRANT!', ok: true, world: 'VOLCANO CORE' });
add('RESULT', 4, 160, { kind: 'stage', lives: 1, win: true, stage: 8 });
add('END', 20, 160, { kind: 'end' });
export const SEGS = segs, DUR = T;
export const S = Object.fromEntries(segs.map(s => [s.id, s]));
export const find = t => { for (const s of segs) if (t < s.t1) return s; return segs[segs.length - 1]; };
export const bt = (id, k) => { const s = S[id]; const i = Math.floor(k), f = k - i; const a = i < s.beats ? s.beatT[i] : s.t1; const b = i + 1 < s.beats ? s.beatT[i + 1] : s.t1; return a + (b - a) * f; };
