// SHOT 5 — ui-entrance/carousel-3d (demos/ui-entrance/carousel-3d/Carousel3D.tsx)
// Kept from the demo: 8 cards on a ring, each only orbits on Y with two same-facing faces + backface hidden
// (always upright), turn = 50% constant + 50% stepped (21f beat = 8f dwell + 13f smooth move), the front card
// pushed out 44px and lit, aerial-perspective darkening by azimuth, floor disc + tick ring + faded reflection
// ring, caption rolls to the next name on each step, camera fixed at a shallow angle.
// Adapted: 9:16 (smaller radius / cards), cards are FLIPNOVA skins drawn from the game's own sprite pixels.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE, Grain, Vignette } from '../fx/Polish';
import { alpha } from '../fx/Look';
import { C, INK, PText, Sprite, skin } from '../Pix';

export const RING_DUR = 126;
const N = 8, RADIUS = 440, CW = 300, CH = 400, RING_Y = 900, FLOOR = CH / 2 + 10, BEAT = 21, DWELL = 8;
const IDS = ['flippo', 'neon', 'phoenix', 'ninja', 'alien', 'gold', 'robo', 'ghost'];
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const stepPart = (f: number) => { const k = Math.floor(f / BEAT); return (k + EASE.smooth(clamp01((f - k * BEAT - DWELL) / (BEAT - DWELL)))) / N; };
const turnAt = (f: number) => 0.5 * (f / (N * BEAT)) + 0.5 * stepPart(f);
export const ringSteps = Array.from({ length: Math.floor(RING_DUR / BEAT) }, (_, k) => k * BEAT + DWELL); // SFX: each move starts

export const SkinRing: React.FC = () => {
  const f = useCurrentFrame();
  const spin = turnAt(f) * 360;
  const az = (i: number) => ((((i * 360) / N - spin) % 360) + 540) % 360 - 180;
  const depth = (i: number) => (1 - Math.cos((az(i) * Math.PI) / 180)) / 2;
  const hlOf = (i: number) => EASE.smooth(clamp01(1 - Math.abs(az(i)) / 26));
  const k = Math.floor(f / BEAT);
  const roll = EASE.smooth(clamp01((f - k * BEAT - DWELL) / (BEAT - DWELL)));
  const intro = EASE.snappy(clamp01(f / 14));

  const card = (i: number, reflect: boolean) => {
    const d = depth(i), hl = reflect ? 0 : hlOf(i), sk = skin(IDS[i]);
    const acc = sk.glow || sk.body;
    const face: React.CSSProperties = {
      position: 'absolute', inset: 0, borderRadius: 22, overflow: 'hidden', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden',
      background: `linear-gradient(165deg, #241a4e 0%, #160f34 60%, #0c0822 100%)`,
      border: `3px solid ${hl > 0.01 ? alpha(acc, 0.3 + 0.7 * hl) : 'rgba(255,255,255,0.1)'}`,
      ...(reflect ? { opacity: 0.1, WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0) 62%, rgba(0,0,0,0.85) 100%)' } : {}),
    };
    const body = (
      <>
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(80% 50% at 50% 55%, ${alpha(acc, 0.12 + 0.3 * hl)} 0%, transparent 70%)` }} />
        <PText x={22} y={22} text={'SKIN ' + String(i + 1).padStart(2, '0')} s={4} color="rgba(255,255,255,0.5)" align="left" />
        <div style={{ position: 'absolute', left: CW / 2, top: 190 }}><Sprite id={sk.id} s={12} /></div>
        <PText x={CW / 2} y={330} text={sk.name} s={5} color={hl > 0.5 ? '#fff' : 'rgba(255,255,255,0.6)'} />
        <div style={{ position: 'absolute', inset: 0, background: INK, opacity: (0.7 * d).toFixed(3) }} />
      </>
    );
    return (
      <div key={i} style={{ position: 'absolute', left: -CW / 2, top: -CH / 2, width: CW, height: CH, transformStyle: 'preserve-3d', transform: `rotateY(${(i * 360) / N}deg) translateZ(${(RADIUS + 44 * hlOf(i)).toFixed(2)}px)` }}>
        <div style={face}>{body}</div>
        <div style={{ ...face, transform: 'rotateY(180deg)' }}>{body}</div>
      </div>
    );
  };

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, #140b34 0%, #0b0722 55%, ${INK} 100%)`, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 35% at 50% 30%, rgba(255,210,63,0.12) 0%, transparent 70%)' }} />
      <div style={{ position: 'absolute', left: 540 - 420, top: RING_Y + 140, width: 840, height: 360, borderRadius: '50%', background: `radial-gradient(ellipse at 50% 40%, ${alpha(C.gold, 0.16)} 0%, ${alpha(C.gold, 0)} 65%)` }} />
      <div style={{ position: 'absolute', inset: 0, perspective: '1900px', perspectiveOrigin: `50% ${RING_Y - 60}px`, opacity: intro }}>
        <div style={{ position: 'absolute', left: 540, top: RING_Y, width: 0, height: 0, transformStyle: 'preserve-3d', transform: `translateZ(${-RADIUS}px) rotateX(-9deg) scale(${(0.92 + 0.08 * intro) * 1.3})` }}>
          <div style={{ position: 'absolute', left: -RADIUS * 1.35, top: FLOOR - RADIUS * 1.35, width: RADIUS * 2.7, height: RADIUS * 2.7, borderRadius: '50%', transform: 'rotateX(90deg)', background: `radial-gradient(circle, ${alpha(C.gold, 0.1)} 0%, ${alpha(C.gold, 0.03)} 45%, transparent 66%)` }} />
          <svg width={RADIUS * 2.4} height={RADIUS * 2.4} viewBox={`${-RADIUS * 1.2} ${-RADIUS * 1.2} ${RADIUS * 2.4} ${RADIUS * 2.4}`} style={{ position: 'absolute', left: -RADIUS * 1.2, top: FLOOR - RADIUS * 1.2, transform: `rotateX(90deg) rotateZ(${spin}deg)`, overflow: 'visible' }}>
            <circle r={RADIUS * 1.08} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={2} />
            {Array.from({ length: 96 }, (_, t) => { const a = (t / 96) * Math.PI * 2, r0 = RADIUS * (t % 12 === 0 ? 1.02 : 1.05); return <line key={t} x1={r0 * Math.cos(a)} y1={r0 * Math.sin(a)} x2={RADIUS * 1.08 * Math.cos(a)} y2={RADIUS * 1.08 * Math.sin(a)} stroke={t % 12 === 0 ? alpha(C.gold, 0.5) : 'rgba(255,255,255,0.12)'} strokeWidth={t % 12 === 0 ? 3 : 2} />; })}
          </svg>
          <div style={{ position: 'absolute', transformStyle: 'preserve-3d', transform: `translateY(${FLOOR * 2}px) scaleY(-1) rotateY(${-spin}deg)` }}>{IDS.map((_, i) => card(i, true))}</div>
          <div style={{ position: 'absolute', transformStyle: 'preserve-3d', transform: `rotateY(${-spin}deg)` }}>{IDS.map((_, i) => card(i, false))}</div>
        </div>
      </div>
      <PText x={540} y={260} text="COLLECT" s={9} color="#fff" opacity={intro} />
      <PText x={540} y={360} text="40+ SKINS" s={14} color={C.gold} outline={INK} glow="rgba(255,210,63,0.45)" opacity={intro} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1480, height: 120, overflow: 'hidden', opacity: intro }}>
        {[0, 1].map((j) => {
          const c = (k + j) % N;
          return (
            <div key={j} style={{ position: 'absolute', inset: 0, transform: `translateY(${((j - roll) * 120).toFixed(2)}px)`, opacity: 1 - Math.abs(j - roll) * 0.9 }}>
              <PText x={540} y={34} text={skin(IDS[c]).name} s={8} color="#fff" />
            </div>
          );
        })}
      </div>
      <PText x={540} y={1630} text="UNLOCK THEM BY PLAYING" s={4} color="rgba(255,255,255,0.55)" opacity={intro} />
      <Vignette strength={0.45} inner={0.45} color="#05030f" />
      <Grain opacity={0.07} blend="soft-light" />
    </AbsoluteFill>
  );
};
