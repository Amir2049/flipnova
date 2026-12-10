// SHOT 4 — camera/crash-zoom-punch · crash-impact (demos/camera/crash-zoom-punch/CrashImpactReal.tsx)
// Kept from the demo (timings 1:1): wide monitor wall with grid, a viewfinder hops 3 targets (4 / 10 / 20,
// 8f snappy each), locks at 28 with a LOCK tag; 32–40 wind-back 3%; 40–46 a 6f log-space crash push with
// sub-frame motion blur only during the push; 46 impact frame (1f accent fill → 1f afterglow → near-black scrim),
// two shockwave rings, 14px·e^(−t/1.8) high-frequency shake, then true stillness; 52–68 one scan line over the
// card; staggered HUD readouts; long hold with a 1→1.012 creep. Only full-frame hit of the film (R4).
// Adapted: the "page" is a wall of real FLIPNOVA screenshots; the target is the boss fight; accent = game red.
import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { EASE, Grain, Vignette, mix, ramp } from '../fx/Polish';
import { alpha } from '../fx/Look';
import { C, INK, PText } from '../Pix';

export const CRASH_DUR = 120;
export const CRASH_HIT = 46;
const RED = '#ff3355';
const TW = 480, TH = 270, G = 24, COLS = 2;
const ORDER = ['world-0', 'world-1', 'world-2', 'world-3', 'world-4', 'world-5', 'world-6', 'boss-tyrant-0', 'world-7', 'world-8', 'world-9', 'world-10', 'world-11', 'boss-niro-2'];
const ROWS = Math.ceil(ORDER.length / COLS);
const PAGE_W = COLS * TW + (COLS - 1) * G, PAGE_H = ROWS * TH + (ROWS - 1) * G;
const tile = (i: number) => ({ x: (i % COLS) * (TW + G), y: Math.floor(i / COLS) * (TH + G), w: TW, h: TH });
const TI = 7;
const CARD = tile(TI);
const TARGET = { cx: CARD.x + TW / 2, cy: CARD.y + TH / 2 };
const PC = { x: PAGE_W / 2, y: PAGE_H / 2 };
const PUSH = 40, HIT = CRASH_HIT, Z_WIDE = 0.8, Z_HIT = 1.95, R = 12;

const camAt = (f: number) => {
  const creep = mix(Z_WIDE, Z_WIDE * 1.02, ramp(f, 0, 32, EASE.smooth));
  const wind = creep * mix(1, 0.97, ramp(f, 32, 8, EASE.smooth));
  const wsx = 540 + (TARGET.cx - PC.x) * wind, wsy = 960 + (TARGET.cy - PC.y) * wind;
  if (f < PUSH) return { zoom: wind, sx: wsx, sy: wsy };
  const p = ramp(f, PUSH, HIT - PUSH, EASE.exit);
  const zoom = Math.exp(mix(Math.log(wind), Math.log(Z_HIT), p)) * (1 + 0.012 * ramp(f, 80, 40, EASE.smooth));
  return { zoom, sx: mix(wsx, 540, p), sy: mix(wsy, 960, p) };
};
const shakeAt = (f: number) => {
  const t = f - HIT;
  if (t < 0) return { sx: 0, sy: 0, rot: 0 };
  const env = 14 * Math.exp(-t / 1.8);
  if (env < 0.15) return { sx: 0, sy: 0, rot: 0 };
  return { sx: env * 0.55 * Math.sin(t * 2.4 + 0.6), sy: env * Math.cos(t * 2.9), rot: env * 0.025 * Math.sin(t * 3.7 + 1.9) };
};
const HOPS = [{ at: 4, i: 0 }, { at: 10, i: 4 }, { at: 20, i: TI }];
const reticleAt = (f: number) => {
  const box = (i: number) => { const b = tile(i); return { x: b.x + TW / 2, y: b.y + TH / 2, w: TW, h: TH }; };
  let r = box(HOPS[0].i);
  for (let k = 1; k < HOPS.length; k++) { const u = ramp(f, HOPS[k].at, 8, EASE.snappy); const b = box(HOPS[k].i); r = { x: mix(r.x, b.x, u), y: mix(r.y, b.y, u), w: mix(r.w, b.w, u), h: mix(r.h, b.h, u) }; }
  return r;
};

const World: React.FC<{ f: number; frame: number }> = ({ f, frame }) => {
  const { zoom, sx, sy } = camAt(f);
  const tx = sx - TARGET.cx * zoom, ty = sy - TARGET.cy * zoom;
  const px = (n: number) => n / zoom;
  const r = reticleAt(frame);
  const show = ramp(frame, 3, 6, EASE.out);
  const lock = ramp(frame, 28, 8, EASE.snappy);
  const breath = ramp(frame, 32, 8, EASE.smooth) * (1 - ramp(frame, PUSH, 5, EASE.exit));
  const pad = mix(26, 10, lock) + 16 * breath;
  const arm = px(34);
  const bx = r.x - r.w / 2 - pad, by = r.y - r.h / 2 - pad, bw = r.w + pad * 2, bh = r.h + pad * 2;
  const t = frame - HIT;
  const impact = t < 0 ? 0 : t < 1 ? 0.8 : t < 2 ? 0.22 : 0;
  const scrim = `rgba(${Math.round(mix(8, 255, impact))},${Math.round(mix(6, 51, impact))},${Math.round(mix(20, 85, impact))},${t < 0 ? 0 : 1})`;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: PAGE_W, height: PAGE_H, transformOrigin: '0 0', transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${zoom.toFixed(5)})` }}>
      <div style={{ position: 'absolute', left: -40, top: -40, width: PAGE_W + 80, height: PAGE_H + 80, borderRadius: 28, background: '#0c0a22', boxShadow: `0 0 0 ${px(1.5)}px ${alpha(RED, 0.35)}, 0 ${px(40)}px ${px(110)}px ${px(-10)}px rgba(0,0,0,0.85)` }} />
      {ORDER.map((src, i) => { const b = tile(i); return (
        <div key={i} style={{ position: 'absolute', left: b.x, top: b.y, width: TW, height: TH, borderRadius: R, overflow: 'hidden', boxShadow: '0 0 0 2px rgba(255,255,255,0.08)' }}>
          <Img src={staticFile('tex/' + src + '.png')} style={{ width: TW, height: TH, imageRendering: zoom > 1.2 ? 'auto' : 'pixelated' }} />
          {i !== TI && <div style={{ position: 'absolute', inset: 0, background: 'rgba(8,6,20,0.18)' }} />}
        </div>
      ); })}
      <div style={{ position: 'absolute', left: 0, right: 0, top: r.y, height: px(1.5), background: alpha(RED, 0.35 * show * (1 - lock * 0.6)) }} />
      <div style={{ position: 'absolute', top: -40, bottom: -40, left: r.x, width: px(1.5), background: alpha(RED, 0.35 * show * (1 - lock * 0.6)) }} />
      {t >= 0 && <div style={{ position: 'absolute', left: CARD.x, top: CARD.y, width: TW, height: TH, borderRadius: R, boxShadow: `0 0 0 6000px ${scrim}` }} />}
      {t >= 0 && <div style={{ position: 'absolute', left: CARD.x - TW * 1.6, top: CARD.y - TH * 1.6, width: TW * 4.2, height: TH * 4.2, background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha('#b45cff', 0.12 * (1 - impact))}, rgba(0,0,0,0) 70%)` }} />}
      {/* the target, re-drawn on top of the scrim from the full 1920px screenshot (sharp at 1.95x) */}
      <Img src={staticFile('tex/boss-tyrant-0.png')} style={{ position: 'absolute', left: CARD.x, top: CARD.y, width: TW, height: TH, borderRadius: R }} />
      {frame >= 52 && frame <= 70 && (
        <div style={{ position: 'absolute', left: CARD.x, top: CARD.y, width: TW, height: TH, borderRadius: R, overflow: 'hidden' }}>
          {(() => { const y = mix(-0.12, 1.08, ramp(frame, 52, 16, EASE.swift)) * TH; return (<>
            <div style={{ position: 'absolute', left: 0, right: 0, top: y - 40, height: 40, background: `linear-gradient(180deg, ${alpha(RED, 0)}, ${alpha(RED, 0.18)})` }} />
            <div style={{ position: 'absolute', left: 0, right: 0, top: y - px(1.5), height: px(3), background: alpha(RED, 0.95), boxShadow: `0 0 ${px(14)}px ${alpha(RED, 0.8)}` }} />
          </>); })()}
        </div>
      )}
      {t >= 0 && t < 20 && [0, 3].map((d, k) => {
        const u = ramp(frame, HIT + d, 16, EASE.snappy);
        const grow = mix(0, k ? 40 : 80, u);
        const op = (1 - u) * (k ? 0.6 : 1) * (frame >= HIT + d ? 1 : 0);
        return <div key={k} style={{ position: 'absolute', left: CARD.x - grow, top: CARD.y - grow, width: TW + grow * 2, height: TH + grow * 2, borderRadius: R + grow * 0.5, border: `${px(k ? 2 : 4)}px solid ${alpha(RED, op)}`, boxSizing: 'border-box', boxShadow: `0 0 ${px(20)}px ${alpha(RED, op * 0.5)}` }} />;
      })}
      {t >= 0 && <div style={{ position: 'absolute', left: CARD.x, top: CARD.y, width: TW, height: TH, borderRadius: R, boxShadow: `0 0 0 ${px(2)}px ${alpha(RED, 0.9)}` }} />}
      {show > 0 && (
        <svg width={bw + 80} height={bh + 80} viewBox={`${bx - 40} ${by - 40} ${bw + 80} ${bh + 80}`} style={{ position: 'absolute', left: bx - 40, top: by - 40, overflow: 'visible', opacity: show }}>
          <g fill="none" stroke={RED} strokeWidth={px(4)} strokeLinecap="square">
            <path d={`M${bx} ${by + arm} V${by} H${bx + arm}`} /><path d={`M${bx + bw - arm} ${by} H${bx + bw} V${by + arm}`} />
            <path d={`M${bx + bw} ${by + bh - arm} V${by + bh} H${bx + bw - arm}`} /><path d={`M${bx + arm} ${by + bh} H${bx} V${by + bh - arm}`} />
          </g>
          <g stroke={RED} strokeWidth={px(2)} opacity={1 - lock}><path d={`M${r.x - px(14)} ${r.y} H${r.x + px(14)} M${r.x} ${r.y - px(14)} V${r.y + px(14)}`} /></g>
        </svg>
      )}
    </div>
  );
};

const SHUTTER = 0.55;
const edgeAt = (f: number) => { const a = camAt(f), b = camAt(f - SHUTTER); return Math.abs(a.zoom - b.zoom) * 1100 + Math.hypot(a.sx - b.sx, a.sy - b.sy); };

const Readout: React.FC<{ f: number; at: number; label: string; value: string; color?: string; y: number }> = ({ f, at, label, value, color = '#fff', y }) => {
  const a = ramp(f, at, 12, EASE.snappy), b = ramp(f, at + 3, 14, EASE.snappy);
  return (
    <div style={{ position: 'absolute', left: 90, top: y }}>
      <div style={{ position: 'absolute', left: 0, top: 18, height: 4, width: mix(0, 34, a), background: RED }} />
      <PText x={48} y={0} text={label} s={5} color={RED} align="left" opacity={a} />
      <PText x={0} y={64} text={value} s={7} color={color} align="left" opacity={ramp(f, at + 3, 10, EASE.out)} transform={`translateX(${((1 - b) * -24).toFixed(1)}px)`} />
    </div>
  );
};

export const CrashBoss: React.FC = () => {
  const frame = useCurrentFrame();
  const { sx, sy, rot } = shakeAt(frame);
  const n = frame >= PUSH && frame <= HIT ? Math.max(1, Math.min(24, Math.ceil(edgeAt(frame) / 8))) : 1;
  const wide = 1 - ramp(frame, PUSH, HIT - PUSH, EASE.exit);
  const vig = frame < HIT ? 0.35 + 0.25 * ramp(frame, PUSH, HIT - PUSH, EASE.exit) : mix(0.75, 0.4, ramp(frame, HIT, 16, EASE.out));
  const cam = camAt(frame);
  const r = reticleAt(frame);
  const lock = ramp(frame, 28, 8, EASE.snappy);
  const tagX = cam.sx + (r.x - r.w / 2 - TARGET.cx) * cam.zoom - 12;
  const tagY = cam.sy + (r.y + r.h / 2 - TARGET.cy) * cam.zoom + 26;
  const hop = frame < 10 ? '01' : frame < 20 ? '05' : '08';
  return (
    <AbsoluteFill style={{ background: INK, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: -400, opacity: 0.55 * wide + 0.1, transform: `scale(${(1 + (cam.zoom / Z_WIDE - 1) * 0.3).toFixed(4)})`,
        backgroundImage: `linear-gradient(${alpha(RED, 0.07)} 1.5px, transparent 1.5px), linear-gradient(90deg, ${alpha(RED, 0.07)} 1.5px, transparent 1.5px)`, backgroundSize: '64px 64px',
        WebkitMaskImage: 'radial-gradient(ellipse 60% 60% at 50% 50%, #000 30%, transparent 80%)' }} />
      <AbsoluteFill style={{ transform: `translate(${sx.toFixed(2)}px, ${sy.toFixed(2)}px) rotate(${rot.toFixed(4)}deg)` }}>
        {n > 1 ? Array.from({ length: n }, (_, i) => (
          <AbsoluteFill key={i} style={{ opacity: 1 / (i + 1) }}><World f={frame - (SHUTTER * i) / (n - 1)} frame={frame} /></AbsoluteFill>
        )) : <World f={frame} frame={frame} />}
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: wide }}>
        <PText x={90} y={70} text="12 WORLDS - SCANNING" s={4} color="rgba(255,255,255,0.6)" align="left" opacity={ramp(frame, 0, 8, EASE.out)} />
        {frame >= 4 && (
          <div style={{ position: 'absolute', left: tagX, top: tagY, padding: '10px 14px', borderRadius: 4, background: lock > 0.5 ? RED : 'rgba(10,6,20,0.85)', border: `2px solid ${RED}`,
            opacity: ramp(frame, 4, 4, EASE.out), transform: `scale(${mix(1.25, 1, ramp(frame, 28, 6, EASE.snappy)).toFixed(3)})`, transformOrigin: '0 0' }}>
            <div style={{ position: 'relative', width: 7 * 24 - 4, height: 28 }}>
              <PText x={0} y={0} text={(lock > 0.5 ? 'LOCK ' : 'SCAN ') + hop} s={4} color={lock > 0.5 ? INK : RED} align="left" />
            </div>
          </div>
        )}
      </AbsoluteFill>
      {frame >= 50 && (
        <AbsoluteFill style={{ transform: `translate(${(sx * 0.4).toFixed(2)}px, ${(sy * 0.4).toFixed(2)}px)` }}>
          <PText x={540} y={300} text="BOSS FIGHT" s={6} color={RED} opacity={ramp(frame, 52, 10, EASE.out)} />
          <PText x={540} y={390} text="THE CRIMSON" s={12} color="#fff" outline={INK} opacity={ramp(frame, 54, 8, EASE.out)} transform={`translateY(${(1 - ramp(frame, 54, 14, EASE.snappy)) * 30}px)`} />
          <PText x={540} y={510} text="TYRANT" s={16} color={RED} outline={INK} glow="rgba(255,51,85,0.6)" opacity={ramp(frame, 58, 8, EASE.out)} transform={`translateY(${(1 - ramp(frame, 58, 14, EASE.snappy)) * 30}px)`} />
          <Readout f={frame} at={64} y={1300} label="BOSS 01" value="THE CRIMSON TYRANT" />
          <Readout f={frame} at={70} y={1480} label="BOSS 02" value="PALE NIRO" color={C.ice} />
        </AbsoluteFill>
      )}
      <Vignette strength={vig} inner={0.4} color="#05030f" />
      <Grain opacity={0.07} blend="soft-light" />
    </AbsoluteFill>
  );
};
