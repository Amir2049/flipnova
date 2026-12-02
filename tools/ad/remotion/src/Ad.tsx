import React from 'react';
import {AbsoluteFill, Audio, Freeze, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig, Easing} from 'remotion';

// The game's palette (assets/brand/README.md)
const ASPHALT = '#2E3138', CHALK = '#ECEBE4', SODIUM = '#FF9F1C', BRICK = '#A8432B';
const FPS = 30;
const SRC_W = 1280, SRC_H = 720;
const PANEL_Y = 330, PANEL_H = 1260;          // the footage panel on the 1920-high frame

export type Shot = {
  src: string; from: number; dur: number;       // seconds in the source clip
  focus: [number, number][];                    // source pixels the panel centres on, keyed evenly across the shot
  zoom?: number;                                // 1 = the panel's height shows the source's full height
  impact?: number;                              // seconds into the shot: punch zoom, shake, flash
  freeze?: number;                              // hold the last frame this long (seconds)
  rate?: number;                                // playback rate (0.5 = half speed)
  text?: string; sub?: string; textAt?: number; hot?: boolean;
};
export type AdProps = {id: string; shots: Shot[]; name: string; tagline: string; cta: string; music: string; card: number};

const shotFrames = (s: Shot) => Math.round((s.dur / (s.rate ?? 1) + (s.freeze ?? 0)) * FPS);
export const adDuration = (a: AdProps) => a.shots.reduce((n, s) => n + shotFrames(s), 0) + Math.round(a.card * FPS);

const font = `@font-face{font-family:Changa;src:url(${staticFile('Changa-AFC.ttf')})}`;

const Words: React.FC<{text: string; sub?: string; at: number; hot?: boolean}> = ({text, sub, at, hot}) => {
  const f = useCurrentFrame() - at;
  const {fps} = useVideoConfig();
  if (f < 0) return null;
  const pop = spring({frame: f, fps, config: {damping: 9, stiffness: 180, mass: 0.6}});
  const scale = interpolate(pop, [0, 1], [1.9, 1]);
  const rot = interpolate(pop, [0, 1], [-7, -2]);
  const line = interpolate(f, [4, 14], [0, 100], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const subIn = spring({frame: f - 8, fps, config: {damping: 14}});
  return (
    <>
      <div style={{position: 'absolute', top: 70, width: '100%', textAlign: 'center', direction: 'rtl'}}>
        <div style={{display: 'inline-block', transform: `scale(${scale}) rotate(${rot}deg)`, opacity: Math.min(1, pop * 2)}}>
          <div style={{fontFamily: 'Changa', fontWeight: 800, fontSize: 132, lineHeight: 1.1, color: hot ? SODIUM : CHALK,
            textShadow: '0 6px 0 rgba(0,0,0,.55)'}}>{text}</div>
          <div style={{height: 14, marginTop: 4, background: SODIUM, width: `${line}%`, marginRight: 'auto', borderRadius: 7,
            transform: 'skewX(-18deg)'}} />
        </div>
      </div>
      {sub ? (
        <div style={{position: 'absolute', top: PANEL_Y + PANEL_H + 50, width: '100%', textAlign: 'center', direction: 'rtl',
          transform: `translateY(${(1 - subIn) * 60}px)`, opacity: subIn}}>
          <span style={{fontFamily: 'Changa', fontWeight: 700, fontSize: 84, color: ASPHALT, background: SODIUM,
            padding: '6px 34px', borderRadius: 10, display: 'inline-block', transform: 'rotate(1.5deg)'}}>{sub}</span>
        </div>
      ) : null}
    </>
  );
};

const Footage: React.FC<{s: Shot}> = ({s}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rate = s.rate ?? 1;
  const live = Math.round(s.dur / rate * FPS);
  const t = Math.min(frame, live - 1) / Math.max(1, live - 1);
  const k = s.focus.length - 1;
  const seg = Math.min(k - 1, Math.floor(t * k));
  const u = k > 0 ? t * k - seg : 0;
  const [fx, fy] = k > 0 ? [s.focus[seg][0] + (s.focus[seg + 1][0] - s.focus[seg][0]) * u,
                           s.focus[seg][1] + (s.focus[seg + 1][1] - s.focus[seg][1]) * u] : s.focus[0];
  const impactF = s.impact !== undefined ? Math.round(s.impact / rate * FPS) : -999;
  const hit = spring({frame: frame - impactF, fps, config: {damping: 12, stiffness: 200}});
  const after = frame - impactF;
  const punch = after >= 0 ? interpolate(hit, [0, 1], [0.35, 0.12]) : 0;
  const shake = after >= 0 && after < 12 ? Math.sin(after * 2.7) * (12 - after) * 1.6 : 0;
  const drift = 1 + 0.06 * t;                                // the slow push-in every shot has
  const scale = (PANEL_H / SRC_H) * (s.zoom ?? 1.25) * drift * (1 + punch);
  const x = 540 - fx * scale + shake;
  const y = PANEL_H / 2 - fy * scale + shake * 0.6;
  const flash = after >= 0 && after < 6 ? (6 - after) / 6 : 0;
  const video = (
    <OffthreadVideo src={staticFile(s.src)} startFrom={Math.round(s.from * FPS)} playbackRate={rate} muted
      style={{position: 'absolute', left: 0, top: 0, width: SRC_W, height: SRC_H, transformOrigin: '0 0',
        transform: `translate(${x}px, ${y}px) scale(${scale})`, filter: 'contrast(1.12) saturate(1.25)'}} />
  );
  return (
    <div style={{position: 'absolute', left: 0, top: PANEL_Y, width: 1080, height: PANEL_H, overflow: 'hidden',
      clipPath: 'polygon(0 2%, 100% 0, 100% 98%, 0 100%)'}}>
      {frame >= live ? <Freeze frame={live - 1}>{video}</Freeze> : video}
      {frame >= live ? <AbsoluteFill style={{background: 'rgba(20,22,28,.35)', mixBlendMode: 'multiply'}} /> : null}
      <AbsoluteFill style={{background: '#fff', opacity: flash * 0.8}} />
      <AbsoluteFill style={{boxShadow: 'inset 0 0 140px rgba(0,0,0,.65)'}} />
    </div>
  );
};

const ShotScene: React.FC<{s: Shot}> = ({s}) => {
  const f = useCurrentFrame();
  const enter = interpolate(f, [0, 5], [1.08, 1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${enter})`}}><Footage s={s} /></div>
      {s.text ? <Words text={s.text} sub={s.sub} at={Math.round((s.textAt ?? 0) * FPS)} hot={s.hot} /> : null}
    </AbsoluteFill>
  );
};

const Card: React.FC<{name: string; tagline: string; cta: string}> = ({name, tagline, cta}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const drop = (d: number) => spring({frame: f - d, fps, config: {damping: 11, stiffness: 160}});
  const l = drop(0), r = drop(6);
  const run = interpolate(f, [12, 26], [0, 100], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const nm = drop(26), tg = drop(32), bt = drop(38);
  const pulse = 1 + 0.04 * Math.sin(Math.max(0, f - 45) / 30 * Math.PI * 4);
  const markStyle: React.CSSProperties = {position: 'absolute', left: 190, top: 260, width: 700, height: 700};
  return (
    <AbsoluteFill>
      <Img src={staticFile('mark_l.png')} style={{...markStyle, transform: `translateY(${(1 - l) * -900}px)`}} />
      <Img src={staticFile('mark_r.png')} style={{...markStyle, transform: `translateY(${(1 - r) * -900}px)`}} />
      <Img src={staticFile('mark_run.png')} style={{...markStyle, clipPath: `inset(0 ${100 - run}% 0 0)`}} />
      <div style={{position: 'absolute', top: 1000, width: '100%', textAlign: 'center', fontFamily: 'Changa', fontWeight: 800,
        fontSize: 190, color: CHALK, letterSpacing: 6, transform: `scale(${nm})`, textShadow: '0 8px 0 rgba(0,0,0,.5)'}}>{name}</div>
      <div style={{position: 'absolute', top: 1250, width: '100%', textAlign: 'center', direction: 'rtl', fontFamily: 'Changa',
        fontWeight: 700, fontSize: 86, color: SODIUM, opacity: tg, transform: `translateY(${(1 - tg) * 40}px)`}}>{tagline}</div>
      <div style={{position: 'absolute', top: 1460, left: 220, width: 640, height: 170, background: BRICK, borderRadius: 10,
        transform: `scale(${bt * pulse}) rotate(-2deg)`, boxShadow: 'inset 0 18px 0 rgba(255,255,255,.12), 0 14px 0 rgba(0,0,0,.4)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', direction: 'rtl', fontFamily: 'Changa', fontWeight: 800,
        fontSize: 80, color: CHALK}}>{cta}</div>
    </AbsoluteFill>
  );
};

export const Ad: React.FC<AdProps> = (a) => {
  let at = 0;
  return (
    <AbsoluteFill style={{background: ASPHALT}}>
      <style>{font}</style>
      <Img src={staticFile('asphalt.jpg')} style={{position: 'absolute', inset: 0, width: 1080, height: 1920}} />
      {a.shots.map((s, i) => {
        const d = shotFrames(s);
        const el = <Sequence key={i} from={at} durationInFrames={d}><ShotScene s={s} /></Sequence>;
        at += d;
        return el;
      })}
      <Sequence from={at}><Card name={a.name} tagline={a.tagline} cta={a.cta} /></Sequence>
      <Img src={staticFile('mark_chalk.png')} style={{position: 'absolute', right: 40, bottom: 40, width: 110, opacity: 0.7}} />
      <Audio src={staticFile(a.music)} />
    </AbsoluteFill>
  );
};
