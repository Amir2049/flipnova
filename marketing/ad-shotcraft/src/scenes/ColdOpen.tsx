// SHOT 1 — trailer-grammar-moves · trailer-bumper (demos/rhythm/trailer-grammar-moves/TrailerBumper.tsx)
// Kept from the demo: three 9f hard cuts (wide / other wide / 2.2x close-up), each with a linear 1→1.04 push,
// a 6f pure-black silent beat, then the title fades + rises 44px over 16f and settles; real stillness after.
// Re-skinned for FLIPNOVA: the three cuts are real in-game screenshots cropped to 9:16; the title is the
// game's pixel font. The second title line enters upside-down and flips upright (the game's one mechanic).
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { EASE, Grain, Vignette, mix, ramp } from '../fx/Polish';
import { C, INK, PText, Shot } from '../Pix';

export const COLD_DUR = 72;
const CUT_2 = 9, CUT_3 = 18, BLACK = 27, TITLE = 33;

const push = (f: number, s: number) => interpolate(f, [s, s + 9], [1, 1.04], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

// A 1920x1080 screenshot cropped into the 1080x1920 frame: `zoom` is relative to fitting the height;
// (fx, fy) is the screenshot pixel that lands in the frame centre.
const Crop: React.FC<{ src: string; fx: number; fy: number; zoom: number; s: number }> = ({ src, fx, fy, zoom, s }) => {
  const k = (1920 / 1080) * zoom;
  return (
    <AbsoluteFill style={{ background: INK, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${s})` }}>
        <Shot src={src} style={{ width: 1920 * k, height: 1080 * k, left: Math.min(0, Math.max(1080 - 1920 * k, 540 - fx * k)), top: Math.min(0, Math.max(1920 - 1080 * k, 960 - fy * k)) }} />
      </AbsoluteFill>
      <Vignette strength={0.3} inner={0.45} color="#05030f" />
      <Grain opacity={0.06} />
    </AbsoluteFill>
  );
};

export const ColdOpen: React.FC = () => {
  const f = useCurrentFrame();
  if (f < CUT_2) return <Crop src="world-5" fx={430} fy={720} zoom={1.3} s={push(f, 0)} />; // volcano: Flippo + spike row
  if (f < CUT_3) return <Crop src="boss-niro-2" fx={1560} fy={480} zoom={1.0} s={push(f, CUT_2)} />; // boss + x15 combo
  if (f < BLACK) return <Crop src="world-7" fx={420} fy={712} zoom={2.2} s={push(f, CUT_3)} />; // close-up on Flippo
  if (f < TITLE) return <AbsoluteFill style={{ background: '#000' }} />;

  const op = interpolate(f, [TITLE, TITLE + 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
  const rise = interpolate(f, [TITLE, TITLE + 16], [44, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const eyebrow = ramp(f, TITLE + 2, 16, EASE.out);
  const lightUp = ramp(f, TITLE, 12, EASE.out);
  // line 2 hangs upside-down, then flips: 4f wind-up, 10f flip with overshoot (EASE.overshoot y1>1 = it lands)
  const FLIP = TITLE + 14;
  const wind = ramp(f, FLIP, 4, EASE.out);
  const flip = ramp(f, FLIP + 4, 10, EASE.overshoot);
  const rotX = f < FLIP + 4 ? 180 + 12 * wind : mix(192, 0, flip);
  const settle = ramp(f, TITLE + 16, 40, EASE.out);
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ opacity: lightUp, background: `radial-gradient(ellipse 70% 45% at 50% 46%, #2a1650 0%, #120a2a 45%, ${INK} 100%)` }} />
      {/* the floor and the ceiling of the game, as two thin rails */}
      <div style={{ position: 'absolute', left: 90, right: 90, top: 640, height: 6, background: C.purple, opacity: 0.55 * lightUp, boxShadow: `0 0 24px ${C.purple}` }} />
      <div style={{ position: 'absolute', left: 90, right: 90, top: 1290, height: 6, background: C.cyan, opacity: 0.55 * lightUp, boxShadow: `0 0 24px ${C.cyan}` }} />
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${rise}px) scale(${mix(1.03, 1, settle)})` }}>
        <PText x={540} y={560} text="FLIPNOVA" s={6} color={C.gold} opacity={eyebrow} />
        <PText x={540} y={760} text="WHICH WAY" s={17} color="#fff" outline={INK} opacity={op} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 960, height: 200, perspective: 1400, opacity: op }}>
          <div style={{ position: 'absolute', inset: 0, transform: `rotateX(${rotX}deg)`, transformOrigin: '50% 50%' }}>
            <PText x={540} y={30} text="IS DOWN?" s={17} color={C.red} outline={INK} glow="rgba(255,90,60,0.55)" />
          </div>
        </div>
      </div>
      <Vignette strength={0.35} inner={0.45} color="#05030f" />
      <Grain opacity={0.06} />
    </AbsoluteFill>
  );
};
