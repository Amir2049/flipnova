// SHOT 2 — opening/fracture (demos/opening/fracture/Fracture.tsx)
// Kept from the demo: 5x5 tiles cut from ONE poster, random 3D shard state → land in a centre-out Manhattan
// ripple (delay 0.045/ring, land 0.34, bezier .42,0,.3,1), a ~14f damped "click" wobble on landing, facing-based
// shading, ambient glow behind the poster as it assembles, a slow 3% push in the hold, then every tile is
// thrown away from the centre with ease-in and rotation (no fade — they physically leave the frame);
// CameraMotionBlur only on the flying parts, grain outside the blur.
// Adapted: poster is portrait (9:16 film) and is the FLIPNOVA key art — the game's pixel logo, Flippo, the rails.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { E, rand, seg } from '../fx/Motion';
import { bezier, Grain, Vignette } from '../fx/Polish';
import { C, INK, PText, Sprite } from '../Pix';

export const FRACTURE_DUR = 132;
const N = 5;
const PW = 860, PH = 1300, TW = PW / N, TH = PH / N, SEAM = 2;
const landEase = bezier(0.42, 0, 0.3, 1);
const K = 1920 / 270; // the demo's design units → our px (offsets scale with the frame)

const POSTER_BG = [
  `radial-gradient(circle at 50% 128%, rgba(0,0,0,0) 0 44%, rgba(255,122,200,0.9) 44.6%, rgba(180,92,255,0.3) 46.5%, rgba(180,92,255,0) 54%)`,
  `radial-gradient(ellipse 80% 40% at 50% 100%, rgba(180,92,255,0.35) 0%, rgba(180,92,255,0) 70%)`,
  `radial-gradient(ellipse 70% 50% at 20% 0%, rgba(39,215,255,0.22) 0%, rgba(39,215,255,0) 65%)`,
  `linear-gradient(170deg, #241452 0%, #140b33 55%, #0a0620 100%)`,
].join(', ');

const TILES = Array.from({ length: N * N }, (_, seed) => {
  const r = Math.floor(seed / N), c = seed % N;
  const ang = r === 2 && c === 2 ? rand(seed + 300) * Math.PI * 2 : Math.atan2(r - 2 + (rand(seed + 310) - 0.5) * 0.8, c - 2 + (rand(seed + 320) - 0.5) * 0.8);
  return {
    r, c,
    dx: (rand(seed) - 0.5) * 900 * K * 0.5, dy: (rand(seed + 50) - 0.5) * 600 * K * 0.6, dz: (rand(seed + 100) - 0.3) * 700 * K * 0.5,
    rx: (rand(seed + 150) - 0.5) * 360, ry: (rand(seed + 200) - 0.5) * 360, rz: (rand(seed + 250) - 0.5) * 360,
    exX: Math.cos(ang) * (620 + rand(seed + 330) * 260) * K * 0.5, exY: Math.sin(ang) * (470 + rand(seed + 340) * 220) * K * 0.6,
    exR: (rand(seed + 350) - 0.5) * 300, wob: rand(seed + 360) < 0.5 ? -1 : 1,
    delay: (Math.abs(r - 2) + Math.abs(c - 2)) * 0.045,
  };
});

// the key art, drawn once per tile and offset (so 25 tiles add up to one poster)
const Poster: React.FC<{ on: number; f: number }> = ({ on, f }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: PW, height: PH, background: POSTER_BG }}>
    {/* ceiling + floor rails */}
    <div style={{ position: 'absolute', left: 60, right: 60, top: 300, height: 8, background: C.cyan, boxShadow: `0 0 30px ${C.cyan}` }} />
    <div style={{ position: 'absolute', left: 60, right: 60, top: 980, height: 8, background: C.pink, boxShadow: `0 0 30px ${C.pink}` }} />
    {/* spikes on the floor, hanging spikes on the ceiling */}
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <div key={'u' + i} style={{ position: 'absolute', left: 520 + i * 44, top: 308, width: 0, height: 0, borderLeft: '20px solid transparent', borderRight: '20px solid transparent', borderTop: `34px solid ${C.red}` }} />
    ))}
    {[0, 1, 2, 3].map((i) => (
      <div key={'d' + i} style={{ position: 'absolute', left: 110 + i * 44, top: 946, width: 0, height: 0, borderLeft: '20px solid transparent', borderRight: '20px solid transparent', borderBottom: `34px solid ${C.red}` }} />
    ))}
    <div style={{ position: 'absolute', left: PW / 2, top: 640 + Math.sin(f / 9) * 6 }}>
      <Sprite id="flippo" s={22} />
    </div>
    <PText x={PW / 2} y={120} text="FLIPNOVA" s={15} color="#fff" outline={INK} opacity={on} glow="rgba(255,210,63,0.5)" />
    <PText x={PW / 2} y={1070} text="ONE TAP" s={10} color={C.gold} opacity={on} />
    <PText x={PW / 2} y={1170} text="FLIPS GRAVITY" s={8} color="#fff" opacity={on} />
  </div>
);

const Scene: React.FC = () => {
  const f = useCurrentFrame();
  const T = FRACTURE_DUR - 1 + 12;
  const t = (f + 12) / T; // start 12f into the assembly: the first frames are not empty
  const typeOn = seg(t, 0.4, 0.5, E.outCubic);
  const push = 1 + 0.03 * seg(t, 0.45, 1, E.inOutQuad);
  const whole = seg(t, 0.28, 0.55, E.outCubic) * (1 - seg(t, 0.72, 0.88, E.inQuad));
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, #0d0826 0%, ${INK} 100%)` }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 60% 45% at 50% 50%, rgba(180,92,255,0.32) 0%, rgba(180,92,255,0) 70%)', opacity: whole }} />
      <div style={{ position: 'absolute', inset: 0, perspective: 2400, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: '50%', top: '50%', width: PW, height: PH, margin: `${-PH / 2}px 0 0 ${-PW / 2}px`, transformStyle: 'preserve-3d', transform: `scale(${push})` }}>
          {TILES.map((tl, i) => {
            const land = tl.delay + 0.34;
            const tin = seg(t, tl.delay, land, landEase);
            const tout = seg(t, 0.74 + tl.delay * 0.45, 0.74 + tl.delay * 0.45 + 0.16, E.inCubic);
            const inv = 1 - tin;
            const since = (t - land) * T;
            const settle = since > 0 && since < 14 ? Math.exp(-since / 3.2) * Math.sin(since * 0.75) : 0;
            const rx = tl.rx * inv + tl.wob * 2.5 * settle;
            const ry = tl.ry * inv;
            const rz = tl.rz * inv + tl.exR * tout;
            const tz = tl.dz * inv - 4 * K * Math.abs(settle);
            const facing = Math.abs(Math.cos((rx * Math.PI) / 180) * Math.cos((ry * Math.PI) / 180));
            const shade = (1 - facing) * 0.6;
            return (
              <div key={i} style={{
                position: 'absolute', left: tl.c * TW + SEAM / 2, top: tl.r * TH + SEAM / 2, width: TW - SEAM, height: TH - SEAM, borderRadius: 6, overflow: 'hidden',
                transform: `translate3d(${tl.dx * inv + tl.exX * tout}px,${tl.dy * inv + tl.exY * tout}px,${tz}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`,
                opacity: Math.min(1, tin * 2.5),
                boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,0.16), inset 0 0 0 1px rgba(255,255,255,0.07)',
              }}>
                <div style={{ position: 'absolute', left: -tl.c * TW - SEAM / 2, top: -tl.r * TH - SEAM / 2 }}>
                  <Poster on={typeOn} f={f} />
                </div>
                {shade > 0.004 && <div style={{ position: 'absolute', inset: 0, background: `rgba(4,3,14,${shade.toFixed(3)})` }} />}
              </div>
            );
          })}
        </div>
      </div>
      <Vignette strength={0.5} inner={0.45} color="#05030f" />
    </AbsoluteFill>
  );
};

export const Fracture: React.FC = () => {
  const f = useCurrentFrame();
  const t = (f + 12) / (FRACTURE_DUR - 1 + 12);
  const flying = t < 0.53 || t > 0.74;
  return (
    <AbsoluteFill>
      {flying ? <CameraMotionBlur shutterAngle={170} samples={6}><Scene /></CameraMotionBlur> : <Scene />}
      <Grain opacity={0.08} blend="soft-light" />
    </AbsoluteFill>
  );
};
