// set-roofs.js: SET.roofs, a night city of rooftops with gaps between the buildings (for the roof-to-roof chase).
// World: the character plane runs x -600..6600; ROOFS = [x0, x1, roofY] per building (feet stand on roofY).
const ROOFS = [[-600, 1180, 900], [1460, 2620, 840], [2920, 3980, 930], [4300, 5300, 800], [5600, 6800, 870]];
function roofIdx(x) { return ROOFS.findIndex(b => x >= b[0] && x <= b[1]); }
// → { y, air, k }: on a roof, or flying over a gap on an arc (k 0..1 across the gap)
function roofPath(x, h = 190) {
  const i = roofIdx(x); if (i >= 0) return { y: ROOFS[i][2], air: false, k: 0 };
  for (let j = 0; j + 1 < ROOFS.length; j++) {
    const a = ROOFS[j], b = ROOFS[j + 1];
    if (x > a[1] && x < b[0]) { const k = (x - a[1]) / (b[0] - a[1]); return { y: lerp(a[2], b[2], k) - h * 4 * k * (1 - k), air: true, k }; }
  }
  return { y: ROOFS[0][2], air: false, k: 0 };
}
SET.roofs = (cam, t, o = {}) => {
  skyLayer(cam, t, { clouds: [[300, 330, 620, 230, 41], [1500, 260, 820, 300, 42], [2600, 380, 520, 200, 43], [-500, 400, 480, 190, 44], [3600, 300, 700, 260, 45]], moon: o.moon || [1450, 170], wind: 10 });
  const tn = TODN, bt = c => mixCol(c, TOD[tn].bgTint, TOD[tn].tintK * 1.1);
  // far skyline (silhouettes + lit windows)
  parallax(cam, .3);
  blit(layer('roofs-far:' + tn, 5600, 1400, () => {
    G.translate(1600, 0); const q = rnd('far');
    for (let i = 0; i < 60; i++) {
      const x = -1600 + i * 95 + q() * 30, w = 70 + q() * 90, h = 160 + q() * 320, top = 820 - h;
      paintPoly([[x, 1400], [x, top], [x + w, top], [x + w, 1400]], bt('#2a3466'), bt('#1a2048'));
      G.fillStyle = 'rgba(255,214,120,.55)';
      for (let k = 0; k < 14; k++) if (q() < .45) G.fillRect(x + 8 + Math.floor(q() * (w - 20) / 12) * 12, top + 14 + Math.floor(q() * (h - 30) / 18) * 18, 6, 9);
      if (q() < .2) { G.fillStyle = '#ff4a4a'; G.beginPath(); G.arc(x + w / 2, top - 22, 4, 0, TAU); G.fill(); G.fillStyle = bt('#2a3466'); G.fillRect(x + w / 2 - 2, top - 22, 4, 22); }
    }
  }), -1600, 0);
  camEnd();
  // mid buildings with window grids and generic neon signs
  parallax(cam, .62);
  blit(layer('roofs-mid:' + tn, 6400, 1800, () => {
    G.translate(1600, 0); const q = rnd('mid'), signs = ['CAFE', '24H', 'HOTEL', 'ARCADE', 'BAR', 'GAMES'];
    for (let i = 0; i < 26; i++) {
      const x = -1600 + i * 250 + q() * 60, w = 160 + q() * 110, top = 520 + q() * 260;
      paintPoly([[x, 1800], [x, top], [x + w, top], [x + w, 1800]], bt('#3a4680'), bt('#222a5a'));
      G.fillStyle = bt('#2c3668'); G.fillRect(x - 6, top - 10, w + 12, 14);
      for (let r = 0; r < 12; r++) for (let c = 0; c < Math.floor(w / 34); c++) { G.fillStyle = q() < .38 ? 'rgba(255,220,140,.8)' : 'rgba(30,36,80,.9)'; G.fillRect(x + 12 + c * 34, top + 30 + r * 46, 18, 26); }
      if (q() < .35) {
        const s = signs[Math.floor(q() * signs.length)], col = ['#ff3fa4', '#35e7ff', '#ffd23f'][Math.floor(q() * 3)], sy = top + 60;
        G.save(); G.shadowColor = col; G.shadowBlur = 22; G.fillStyle = col; G.font = '900 30px "Anton", sans-serif'; G.textAlign = 'center';
        G.save(); G.translate(x + w + 4, sy); G.rotate(Math.PI / 2); G.fillText(s, 70, 0); G.restore(); G.restore();
      }
    }
  }), -1600, 0);
  camEnd();
  // the roofs we run on (character plane)
  parallax(cam, 1);
  blit(layer('roofs-near:' + tn, 7600, 2600, () => {
    G.translate(800, 0); const q = rnd('near');
    ROOFS.forEach(([x0, x1, y], bi) => {
      const body = ['#4a5490', '#53609c', '#475088', '#5a5f98', '#4e588f'][bi];
      paintPoly([[x0, y + 24], [x1, y + 24], [x1, 2600], [x0, 2600]], bt(body), bt('#1e2450'));
      G.fillStyle = bt('#323a70'); G.fillRect(x1 - 70, y + 24, 70, 2600 - y);   // side face (depth)
      for (let r = 0; r < 14; r++) for (let c = 0; c < Math.floor((x1 - x0 - 120) / 110); c++) {
        const lit = q() < .42, X = x0 + 50 + c * 110, Y = y + 120 + r * 120;
        G.fillStyle = bt('#2a3060'); G.fillRect(X - 4, Y - 4, 58, 76);
        G.fillStyle = lit ? '#ffd88a' : bt('#1c2250'); G.fillRect(X, Y, 50, 68);
        if (lit) { G.fillStyle = 'rgba(255,255,255,.35)'; G.fillRect(X + 6, Y + 4, 8, 60); }
      }
      // parapet: slab + lit edge + shadow line
      G.fillStyle = bt('#6a70a8'); G.fillRect(x0 - 10, y - 4, x1 - x0 + 20, 30);
      G.fillStyle = bt('#9aa2d6'); G.fillRect(x0 - 10, y - 4, x1 - x0 + 20, 6);
      G.fillStyle = bt('#2a2f60'); G.fillRect(x0 - 10, y + 24, x1 - x0 + 20, 8);
      // roof props
      const tankX = x0 + 160 + q() * (x1 - x0 - 520);
      if (bi !== 2) {   // water tank on legs
        G.fillStyle = bt('#3a3f70'); for (const dx of [10, 120]) G.fillRect(tankX + dx, y - 110, 12, 110);
        paintPoly([[tankX, y - 110], [tankX, y - 300], [tankX + 140, y - 300], [tankX + 140, y - 110]], bt('#7a7fb6'), bt('#565b94'));
        G.fillStyle = bt('#5a5f98'); G.beginPath(); G.moveTo(tankX - 8, y - 300); G.lineTo(tankX + 70, y - 350); G.lineTo(tankX + 148, y - 300); G.fill();
        G.fillStyle = bt('#4a4f88'); G.fillRect(tankX + 100, y - 300, 40, 190);
      }
      const acX = x1 - 300 - q() * 200;
      paintPoly([[acX, y], [acX, y - 70], [acX + 120, y - 70], [acX + 120, y]], bt('#8a90c0'), bt('#6a70a8'));
      G.strokeStyle = bt('#4a5088'); G.lineWidth = 3; G.beginPath(); G.arc(acX + 60, y - 35, 24, 0, TAU); G.stroke();
      // antenna with a red lamp
      const anX = x0 + 90 + q() * 120; G.fillStyle = bt('#3a3f70'); G.fillRect(anX, y - 260, 6, 260); G.fillRect(anX - 30, y - 220, 66, 4); G.fillRect(anX - 20, y - 180, 46, 4);
      G.fillStyle = '#ff4a4a'; G.beginPath(); G.arc(anX + 3, y - 266, 7, 0, TAU); G.fill();
      if (bi === 2) {   // billboard on building 3
        const bx = 3220, by = y - 330, bw = 560, bh = 200;
        G.fillStyle = bt('#2a2f60'); G.fillRect(bx + 60, by + bh, 14, y - by - bh); G.fillRect(bx + bw - 74, by + bh, 14, y - by - bh);
        G.fillStyle = '#14163a'; G.fillRect(bx, by, bw, bh); G.strokeStyle = bt('#6a70a8'); G.lineWidth = 8; G.strokeRect(bx, by, bw, bh);
        G.save(); G.shadowColor = '#ffd23f'; G.shadowBlur = 30; G.fillStyle = '#ffe27a'; G.font = '900 72px "Anton", sans-serif'; G.textAlign = 'center'; G.textBaseline = 'middle';
        G.fillText('3 YEARS', bx + bw / 2, by + 70); G.shadowColor = '#35e7ff'; G.fillStyle = '#9ff4ff'; G.font = '900 54px "Anton", sans-serif'; G.fillText('OF GAMES', bx + bw / 2, by + 145); G.restore();
      }
    });
  }), -800, 0);
};
