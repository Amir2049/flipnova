// SHOT 6 — outro/outro-group-photo-launch (demos/outro/outro-group-photo-launch/OutroGroupPhotoLaunch.tsx)
// Kept from the demo: background blurs 0→14px over 24f; elements fly in from every side (cue 4, one every 3f,
// 12f flight, bezier .34,1.4,.44,1 real overshoot, rot·(2−t), scale ×1.12→1, directional SpeedBlur, 1.5% land
// squash); crane camera rotateX 4°→0 + 1.06→1 then a slow push; opening light sweep; stage light behind the
// wordmark (42–58); wordmark letterpress letter by letter (delay 42 + i·1.8, 8f, lift + 1.35→1 + defocus);
// group recedes 12% when it lands; rule grows at 58 with 190px extension lines; gold dust + bokeh drifting up.
// Changed: no fade to black at the end — this is the ad's end card, so it holds (sign-off hold ≥ 30f, R1).
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { EASE, Grain, SpeedBlur, ramp, velocity } from '../fx/Polish';
import { C, INK, PText, Shot, Sprite, textW } from '../Pix';

export const OUTRO_DUR = 150;
const FLY = Easing.bezier(0.34, 1.4, 0.44, 1);
const CRANE = Easing.bezier(0.3, 0, 0.2, 1);
const LP = Easing.bezier(0.2, 0.75, 0.3, 1);
const WORD = 'FLIPNOVA', WS = 17;

type El = { key: string; kind: 'shot' | 'skin'; src: string; cx: number; cy: number; w: number; h: number; rot: number; dx: number; dy: number; cue: number };
const ELS: El[] = [
  { key: 'w0', kind: 'shot', src: 'world-0', cx: 290, cy: 420, w: 420, h: 236, rot: -6, dx: -560, dy: 0, cue: 4 },
  { key: 'w7', kind: 'shot', src: 'world-7', cx: 800, cy: 360, w: 400, h: 225, rot: 5, dx: 560, dy: -100, cue: 7 },
  { key: 'b1', kind: 'shot', src: 'boss-tyrant-0', cx: 270, cy: 1560, w: 420, h: 236, rot: 4, dx: -560, dy: 200, cue: 10 },
  { key: 'w5', kind: 'shot', src: 'world-5', cx: 810, cy: 1590, w: 400, h: 225, rot: -4, dx: 560, dy: 260, cue: 13 },
  { key: 's1', kind: 'skin', src: 'neon', cx: 150, cy: 700, w: 0, h: 0, rot: -10, dx: -400, dy: 0, cue: 16 },
  { key: 's2', kind: 'skin', src: 'phoenix', cx: 930, cy: 660, w: 0, h: 0, rot: 8, dx: 400, dy: -100, cue: 19 },
  { key: 's3', kind: 'skin', src: 'ninja', cx: 170, cy: 1180, w: 0, h: 0, rot: 6, dx: -400, dy: 160, cue: 22 },
  { key: 's4', kind: 'skin', src: 'gold', cx: 920, cy: 1210, w: 0, h: 0, rot: -8, dx: 400, dy: 160, cue: 25 },
  { key: 'b2', kind: 'shot', src: 'boss-niro-2', cx: 540, cy: 1790, w: 380, h: 214, rot: 2, dx: 0, dy: 420, cue: 28 },
];
export const OUTRO_CUES = ELS.map((e) => e.cue + 12); // SFX: each lands
export const OUTRO_WORD = 42; // SFX: wordmark presses in

const DUST = Array.from({ length: 22 }, (_, i) => ({ x: (i * 439 + 137) % 1080, y0: (i * 613 + 271) % 1920, rise: 0.4 + (i % 5) * 0.13, amp: 9 + (i % 4) * 5, fr: 0.022 + (i % 3) * 0.008, ph: (i * 0.83) % (Math.PI * 2), size: 3 + (i % 3) * 1.2, op: 0.35 + ((i * 7) % 5) * 0.09 }));

export const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const blur = interpolate(f, [0, 24], [0, 14], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.4, 0, 0.4, 1) });
  const rule = interpolate(f, [58, 70], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: CRANE });
  const ext = interpolate(f, [58, 66], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: CRANE });
  const extFade = interpolate(f, [66, 72], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const tag = ramp(f, 68, 12, EASE.out), tag2 = ramp(f, 76, 12, EASE.out), cta = ramp(f, 84, 14, EASE.overshoot);
  const recede = interpolate(f, [42, 50], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const craneT = interpolate(f, [0, 40], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: CRANE });
  const pushT = ramp(f, 36, OUTRO_DUR - 36, EASE.smooth);
  const camScale = 1.06 - 0.06 * craneT + 0.035 * pushT;
  const sweepY = interpolate(f, [2, 14], [-700, 2600], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.4, 0, 0.6, 1) });
  const sweepOp = interpolate(f, [2, 5, 11, 14], [0, 0.14, 0.14, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const stage = interpolate(f, [42, 50, 58], [0, 0.55, 0.32], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const ww = textW(WORD, WS), x0 = 540 - ww / 2;
  const pulse = f > 100 ? 1 + 0.03 * Math.sin(((f - 100) / 30) * Math.PI * 2) : 1;
  return (
    <AbsoluteFill style={{ background: INK, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `perspective(1400px) rotateX(${4 * (1 - craneT)}deg) scale(${camScale})`, transformOrigin: '50% 45%' }}>
        {/* backdrop: a real level, blurred into depth */}
        <div style={{ position: 'absolute', inset: 0, filter: `blur(${blur}px)`, transform: 'scale(1.1)' }}>
          <Shot src="world-10" style={{ height: 1920, width: 3413, left: -1100, top: 0 }} />
        </div>
        <AbsoluteFill style={{ background: 'radial-gradient(900px 1100px at 50% 50%, rgba(7,5,26,0.55), rgba(7,5,26,0.75) 60%, rgba(7,5,26,0.9))' }} />
        {ELS.map((el) => {
          if (f < el.cue) return null;
          const pos = (fr: number) => { const tt = interpolate(fr, [el.cue, el.cue + 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: FLY }); return [el.dx * (1 - tt), el.dy * (1 - tt), tt]; };
          const [x, y, t] = pos(f);
          const op = interpolate(f, [el.cue, el.cue + 3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) * (1 - 0.12 * recede);
          const land = interpolate(f, [el.cue + 9, el.cue + 12, el.cue + 16], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          const vx = velocity((fr) => pos(fr)[0], f), vy = velocity((fr) => pos(fr)[1], f);
          const air = Math.max(0, 1 - t);
          const tr = `translate(${x}px, ${y}px) rotate(${el.rot * (2 - t)}deg) scale(${(1.12 - 0.12 * t) * (1 - 0.015 * land)})`;
          return (
            <SpeedBlur key={el.key} vx={vx} vy={vy} amount={0.3} max={22}>
              {el.kind === 'shot' ? (
                <div style={{ position: 'absolute', left: el.cx - el.w / 2, top: el.cy - el.h / 2, width: el.w, height: el.h, borderRadius: 16, overflow: 'hidden', transform: tr, opacity: op, filter: `saturate(${1 - 0.08 * recede})`,
                  boxShadow: `0 ${10 + 26 * air}px ${24 + 46 * air}px rgba(0,0,0,${0.45 + 0.2 * air}), 0 0 0 3px rgba(255,255,255,0.14)` }}>
                  <Shot src={el.src} style={{ width: el.w, height: el.h, left: 0, top: 0 }} />
                </div>
              ) : (
                <div style={{ position: 'absolute', left: el.cx, top: el.cy, transform: tr, opacity: op, filter: `drop-shadow(0 ${12 + 20 * air}px 18px rgba(0,0,0,0.6))` }}>
                  <Sprite id={el.src} s={9} />
                </div>
              )}
            </SpeedBlur>
          );
        })}
      </AbsoluteFill>
      {DUST.map((d, i) => {
        const y = (((d.y0 - f * d.rise) % 1920) + 1920) % 1920;
        return <div key={i} style={{ position: 'absolute', left: d.x + Math.sin(f * d.fr + d.ph) * d.amp, top: y, width: d.size, height: d.size, background: C.gold, opacity: d.op * (0.7 + 0.3 * Math.sin(f * 0.21 + d.ph * 3)), boxShadow: `0 0 ${d.size * 2.5}px ${d.size * 0.6}px rgba(255,210,63,0.5)` }} />;
      })}
      {sweepOp > 0 && <AbsoluteFill style={{ mixBlendMode: 'overlay' }}><div style={{ position: 'absolute', left: 0, right: 0, top: sweepY - 300, height: 600, background: 'linear-gradient(180deg, rgba(255,244,224,0), rgba(255,244,224,1) 50%, rgba(255,244,224,0))', opacity: sweepOp }} /></AbsoluteFill>}
      {stage > 0 && <AbsoluteFill style={{ background: 'radial-gradient(560px 380px at 540px 900px, rgba(180,92,255,0.75), rgba(180,92,255,0.25) 55%, rgba(180,92,255,0) 75%)', opacity: stage }} />}
      {/* wordmark: the game's pixel logo, letterpressed letter by letter */}
      {WORD.split('').map((ch, i) => {
        const d = Math.round(42 + i * 1.8);
        const t = interpolate(f, [d, d + 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: LP });
        return (
          <div key={i} style={{ position: 'absolute', left: x0 + i * 6 * WS + 2.5 * WS, top: 830, opacity: t, transform: `translateY(${(1 - t) * 28}px) scale(${1.35 - 0.35 * t})`, filter: t < 0.995 ? `blur(${(1 - t) * 8}px)` : undefined }}>
            <div style={{ position: 'relative' }}><PText x={0} y={0} text={ch} s={WS} color={i < 4 ? '#fff' : C.gold} outline={INK} glow={i < 4 ? 'rgba(255,255,255,0.35)' : 'rgba(255,210,63,0.5)'} /></div>
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: 540 - 160, top: 1000, width: 320, height: 8, background: C.red, transform: `scaleX(${rule})` }} />
      {ext > 0 && extFade > 0 && <>
        <div style={{ position: 'absolute', top: 1003, height: 2, left: 380 - 190 * ext, width: 190 * ext, background: C.red, opacity: extFade }} />
        <div style={{ position: 'absolute', top: 1003, height: 2, left: 700, width: 190 * ext, background: C.red, opacity: extFade }} />
      </>}
      <PText x={540} y={1050} text="ONE TAP FLIPS GRAVITY" s={5} color="rgba(255,255,255,0.8)" opacity={tag} transform={`translateY(${(1 - tag) * 6}px)`} />
      <div style={{ position: 'absolute', left: 540, top: 1180, opacity: Math.min(1, cta * 1.5), transform: `translateX(-50%) scale(${(0.7 + 0.3 * cta) * pulse})` }}>
        <div style={{ position: 'relative', width: 600, height: 140, background: C.red, borderRadius: 20, boxShadow: `0 12px 0 #a3241a, 0 0 60px rgba(255,90,60,0.55), inset 0 4px 0 rgba(255,255,255,0.3)` }}>
          <PText x={300} y={35} text="PLAY FREE" s={10} color="#fff" outline="#7a1a10" />
        </div>
      </div>
      <PText x={540} y={1375} text="WEB + ANDROID - NO ADS" s={5} color={C.gold} opacity={tag2} />
      <Grain opacity={0.05} />
    </AbsoluteFill>
  );
};
