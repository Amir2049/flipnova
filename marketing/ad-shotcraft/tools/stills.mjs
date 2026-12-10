// usage: node tools/stills.mjs out.jpg f1,f2,...   → renders the frames and tiles them in a contact sheet
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import path from 'node:path'; import fs from 'node:fs';
const [out, list] = process.argv.slice(2);
const frames = list.split(',').map(Number);
const HS = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const comp = await selectComposition({ serveUrl, id: 'Flipnova', browserExecutable: HS });
fs.mkdirSync('out/qa/tmp', { recursive: true });
const files = [];
for (const f of frames) { const o = `out/qa/tmp/${String(f).padStart(4, '0')}.png`; await renderStill({ serveUrl, composition: comp, frame: f, output: o, browserExecutable: HS, scale: 0.5 }); files.push(o); }
const cols = Math.min(frames.length, 5);
execFileSync('python3', ['-c', `
import sys;from PIL import Image,ImageDraw
fs=sys.argv[2:];cols=${cols};w,h=270,480;rows=(len(fs)+cols-1)//cols
S=Image.new('RGB',(cols*w,rows*(h+24)),'#222');d=ImageDraw.Draw(S)
for i,f in enumerate(fs):
  im=Image.open(f).convert('RGB').resize((w,h));x,y=(i%cols)*w,(i//cols)*(h+24);S.paste(im,(x,y+24));d.text((x+6,y+5),f.split('/')[-1][:-4],fill='#ff0')
S.save(sys.argv[1],quality=90)`, out, ...files]);
console.log('sheet', out, frames.length);
