// SHOT 3 — transition/card-flip-reveal (demos/transition/card-flip-reveal/CardFlipReveal.tsx)
// Kept from the demo: dark "feature" fronts flip to bright "result" backs, staggered 12f; per card 4f wind-up
// (−10°) → 16f flip to 194° (bezier .55,0,.3,1) → spring back to 180° (damping 15, stiffness 190); lift on the
// way over, |cos θ| face shading + a narrow light band across the thin edge at 60–120°; the number on the back
// settles 1.08→1, the label rises 4f later; mirror floor reflection; slow 1→1.03 push; long hold after.
// Adapted: 9:16 — the three cards are stacked, so they flip over the X axis (up/down, like the game's gravity).
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { EASE, Grain, Vignette, bezier, mix, ramp } from '../fx/Polish';
import { springAt } from '../fx/Look';
import { C, INK, PText, Shot, Sprite } from '../Pix';

export const FLIP_DUR = 132;
const CW = 880, CH = 400, GAP = 44;
const X0 = (1080 - CW) / 2;
const Y0 = 420;
const FLIP0 = 18, STAGGER = 12, PRE = 4, FLIP = 16, PEAK = 194;
const flipEase = bezier(0.55, 0, 0.3, 1);

export const flipLand = (i: number) => FLIP0 + i * STAGGER + PRE + FLIP; // SFX pins

const angleAt = (f: number, i: number) => {
  const s = FLIP0 + i * STAGGER;
  if (f < s + PRE) return -10 * ramp(f, s, PRE, EASE.out);
  if (f < s + PRE + FLIP) return mix(-10, PEAK, ramp(f, s + PRE, FLIP, flipEase));
  return PEAK - (PEAK - 180) * springAt(f, s + PRE + FLIP, { damping: 15, stiffness: 190 });
};

const CARDS = [
  { tag: 'WORLDS', back: '#27d7ff', value: '12', label: 'WORLDS', sub: '+ 2 BOSS FIGHTS' },
  { tag: 'SKINS', back: '#ffd23f', value: '40+', label: 'SKINS', sub: 'TO UNLOCK' },
  { tag: 'PRICE', back: '#ff5a3c', value: 'FREE', label: 'NO ADS', sub: 'WEB + ANDROID' },
];

const Light: React.FC<{ angle: number; dark: boolean }> = ({ angle, dark }) => {
  const c = Math.abs(Math.cos((angle * Math.PI) / 180));
  const shade = (1 - c) * (dark ? 0.55 : 0.4);
  const band = Math.max(0, 1 - Math.abs(angle - 90) / 34);
  const pos = mix(-20, 120, Math.min(1, Math.max(0, (angle - 56) / 68)));
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: shade }} />
      {band > 0.01 && <div style={{ position: 'absolute', inset: 0, opacity: band * (dark ? 0.5 : 0.35), background: `linear-gradient(180deg, rgba(255,255,255,0) ${pos - 12}%, rgba(255,255,255,0.9) ${pos}%, rgba(255,255,255,0) ${pos + 12}%)` }} />}
    </>
  );
};

const Front: React.FC<{ i: number; f: number }> = ({ i, f }) => {
  if (i === 0) return (
    <>
      {[0, 5, 7, 10].map((w, k) => (
        <div key={w} style={{ position: 'absolute', left: 40 + k * 205, top: 110, width: 190, height: 214, borderRadius: 14, overflow: 'hidden', boxShadow: '0 0 0 2px rgba(255,255,255,0.12)' }}>
          <Shot src={'world-' + w} style={{ height: 214, width: 380, left: -95, top: 0 }} />
        </div>
      ))}
    </>
  );
  if (i === 1) return (
    <>
      {['neon', 'ninja', 'phoenix', 'robo', 'alien', 'gold'].map((id, k) => (
        <div key={id} style={{ position: 'absolute', left: 100 + k * 136, top: 224 + Math.sin(f / 7 + k) * 5 }}><Sprite id={id} s={8} /></div>
      ))}
    </>
  );
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: 116, height: 200, borderRadius: 16, border: '3px dashed rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <PText x={380} y={70} text="AD" s={9} color="rgba(255,255,255,0.35)" />
      <div style={{ position: 'absolute', left: 300, top: 96, width: 160, height: 10, background: C.red, transform: 'rotate(-28deg)' }} />
      <div style={{ position: 'absolute', left: 300, top: 96, width: 160, height: 10, background: C.red, transform: 'rotate(28deg)' }} />
    </div>
  );
};

const Card: React.FC<{ i: number; f: number }> = ({ i, f }) => {
  const a = angleAt(f, i);
  const k = CARDS[i];
  const land = flipLand(i);
  const lift = Math.max(0, Math.sin((Math.min(180, Math.max(0, a)) * Math.PI) / 180));
  const num = springAt(f, land - 2, { damping: 18, stiffness: 160 });
  const lab = ramp(f, land + 4, 14, EASE.snappy);
  const face: React.CSSProperties = { position: 'absolute', inset: 0, backfaceVisibility: 'hidden', borderRadius: 30, overflow: 'hidden' };
  return (
    <div style={{ position: 'absolute', inset: 0, perspective: 1800 }}>
      <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translateZ(${(lift * 70).toFixed(2)}px) rotateX(${(-a).toFixed(3)}deg)` }}>
        <div style={{ ...face, background: 'linear-gradient(180deg, #1c1640 0%, #120d2c 55%, #0b0820 100%)', boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.09), inset 0 3px 0 rgba(255,255,255,0.08)' }}>
          <PText x={40} y={40} text={'0' + (i + 1) + ' ' + k.tag} s={5} color="rgba(255,255,255,0.55)" align="left" />
          <Front i={i} f={f} />
          <Light angle={a} dark />
        </div>
        <div style={{ ...face, transform: 'rotateX(180deg)', background: `linear-gradient(180deg, ${k.back} 0%, ${mixHex(k.back, '#ffffff', 0.25)} 100%)`, boxShadow: 'inset 0 0 0 2px rgba(0,0,0,0.08), inset 0 3px 0 rgba(255,255,255,0.6)' }}>
          <PText x={40} y={40} text={'0' + (i + 1) + ' ' + k.tag} s={5} color="rgba(7,5,26,0.55)" align="left" />
          <div style={{ position: 'absolute', left: 40, top: 120, transform: `scale(${mix(1.08, 1, num).toFixed(4)})`, transformOrigin: 'left center' }}>
            <PText x={0} y={0} text={k.value} s={k.value.length > 3 ? 17 : 24} color={INK} align="left" />
          </div>
          <div style={{ position: 'absolute', right: 44, top: 150, opacity: lab, transform: `translateY(${((1 - lab) * 16).toFixed(2)}px)` }}>
            <PText x={0} y={0} text={k.label} s={8} color={INK} align="right" />
            <PText x={0} y={96} text={k.sub} s={5} color="rgba(7,5,26,0.7)" align="right" />
          </div>
          <Light angle={180 - a} dark={false} />
        </div>
      </div>
    </div>
  );
};

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function mixHex(a: string, b: string, t: number) { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }

export const FlipCards: React.FC = () => {
  const f = useCurrentFrame();
  const push = 1 + 0.03 * ramp(f, 0, FLIP_DUR, EASE.smooth);
  const h1 = ramp(f, 0, 16, EASE.snappy), h2 = ramp(f, 4, 16, EASE.snappy);
  const floorY = Y0 + 3 * CH + 2 * GAP;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: `linear-gradient(180deg, #120a2e 0%, #0b0722 50%, ${INK} 100%)` }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 40% at 50% 0%, rgba(180,92,255,0.25) 0%, rgba(180,92,255,0) 70%)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: floorY, bottom: 0, background: 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0) 60%)', borderTop: '1px solid rgba(255,255,255,0.07)' }} />
      <AbsoluteFill style={{ transform: `scale(${push.toFixed(4)})`, transformOrigin: '50% 55%' }}>
        <PText x={540} y={170} text="FLIP IT OVER" s={6} color={C.gold} opacity={h1} transform={`translateY(${(1 - h1) * 20}px)`} />
        <PText x={540} y={250} text="WHAT YOU GET" s={11} color="#fff" opacity={h2} transform={`translateY(${(1 - h2) * 30}px)`} />
        {/* reflection of the bottom card */}
        <div style={{ position: 'absolute', left: X0, top: floorY + 6, width: CW, height: CH, transform: 'scaleY(-1)', opacity: 0.2, WebkitMaskImage: 'linear-gradient(0deg, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0) 30%)', maskImage: 'linear-gradient(0deg, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0) 30%)' }}>
          <Card i={2} f={f} />
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ position: 'absolute', left: X0, top: Y0 + i * (CH + GAP), width: CW, height: CH }}>
            <Card i={i} f={f} />
          </div>
        ))}
      </AbsoluteFill>
      <Vignette strength={0.45} inner={0.45} color="#05030f" />
      <Grain opacity={0.07} blend="soft-light" />
    </AbsoluteFill>
  );
};
