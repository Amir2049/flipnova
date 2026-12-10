// The game's own pixel font and Flippo skin sprites, drawn as crisp SVG rects
// (exported from the game by tools/export.js — no re-drawing, same pixels as in-game).
import React from 'react';
import { Img, staticFile } from 'remotion';
import data from './data/pixels.json';

const GLYPHS = data.glyphs as Record<string, string[]>;
export type Skin = { id: string; name: string; unlock: string; body: string; glow: string; px: [number, number, string][] };
export const SKINS = data.skins as unknown as Skin[];
// obtainable in normal play: not the owner skin, not "coming soon", not secret codes
export const PLAYABLE = SKINS.filter((s) => s.unlock !== 'owner' && s.unlock !== 'soon' && !s.unlock.startsWith('code'));
export const skin = (id: string) => SKINS.find((s) => s.id === id)!;

export const INK = '#07051a';
export const C = {
  red: '#ff5a3c', gold: '#ffd23f', cyan: '#27d7ff', pink: '#ff7ac8', green: '#3dff9a', purple: '#b45cff', lava: '#ff5a2a', ice: '#bfe9ff',
};
export const WORLD_NAMES = ['NEON ROOFTOPS', 'CLOCKWORK LAB', 'MIRROR VOID', 'CANDY CIRCUIT', 'GLITCH ARCADE', 'VOLCANO CORE', 'DEEP OCEAN', 'SKY TEMPLE', 'FROZEN PEAKS', 'SANDSTORM DUNES', 'NEBULA DRIFT', 'JUNGLE RUINS'];
export const WORLD_COLS = ['#27d7ff', '#ffb347', '#8fb8ff', '#ff7ac8', '#3dff9a', '#ff5a2a', '#3fd0ff', '#ffd23f', '#bfe9ff', '#ffb35c', '#b48cff', '#7dd66b'];

export const textW = (str: string, s: number) => (str.length * 6 - 1) * s;

// Pixel text. s = size of one font pixel. Anchor: align left/center/right at x; y is the top.
export const PixelText: React.FC<{
  text: string; s: number; color?: string; outline?: string; shadow?: string; align?: 'left' | 'center' | 'right'; style?: React.CSSProperties; glow?: string;
}> = ({ text, s, color = '#fff', outline, shadow, align = 'center', style, glow }) => {
  const w = text.length * 6 - 1;
  const cells: [number, number][] = [];
  for (let i = 0; i < text.length; i++) {
    const g = GLYPHS[text[i]];
    if (!g) continue;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r][c] === '#') cells.push([i * 6 + c, r]);
  }
  const pad = 2;
  const tx = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0';
  return (
    <svg
      width={(w + pad * 2) * s} height={(7 + pad * 2) * s} viewBox={`${-pad} ${-pad} ${w + pad * 2} ${7 + pad * 2}`} shapeRendering="crispEdges"
      style={{ display: 'block', overflow: 'visible', transform: `translateX(${tx})`, margin: `${-pad * s}px ${-pad * s}px`, filter: glow ? `drop-shadow(0 0 ${s * 3}px ${glow})` : undefined, ...style }}
    >
      {shadow && cells.map(([x, y], k) => <rect key={'s' + k} x={x + 1} y={y + 1} width={1} height={1} fill={shadow} />)}
      {outline && cells.map(([x, y], k) => <rect key={'o' + k} x={x - 1} y={y - 1} width={3} height={3} fill={outline} />)}
      {cells.map(([x, y], k) => <rect key={k} x={x} y={y} width={1} height={1} fill={color} />)}
    </svg>
  );
};

// A centred pixel text block (absolute positioned at x,y = centre-top)
export const PText: React.FC<React.ComponentProps<typeof PixelText> & { x: number; y: number; opacity?: number; transform?: string }> = ({ x, y, opacity = 1, transform, ...p }) => (
  <div style={{ position: 'absolute', left: x, top: y, opacity, transform, transformOrigin: '0 50%' }}>
    <PixelText {...p} />
  </div>
);

// Flippo in a given skin. s = size of one sprite pixel. Centred on the body (sprite px 10,12).
export const Sprite: React.FC<{ id: string; s: number; style?: React.CSSProperties }> = ({ id, s, style }) => {
  const k = skin(id);
  return (
    <svg width={28 * s} height={32 * s} viewBox="0 0 28 32" shapeRendering="crispEdges"
      style={{ position: 'absolute', left: -10 * s, top: -12 * s, overflow: 'visible', ...style }}>
      {k.px.map(([x, y, c], i) => <rect key={i} x={x} y={y} width={1.02} height={1.02} fill={c} />)}
    </svg>
  );
};

// A real in-game screenshot (1920x1080) drawn crisp
export const Shot: React.FC<{ src: string; style?: React.CSSProperties }> = ({ src, style }) => (
  <Img src={staticFile('tex/' + src + '.png')} style={{ position: 'absolute', imageRendering: 'pixelated', ...style }} />
);
