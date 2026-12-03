// Injected into the game page by the marketing tools. Big stills blow the game's 320x180 art up 6-14x: the landing squash,
// the air stretch and the upside-down face on the ceiling then read as a broken Flippo. This redraws him square, crisp,
// with his feet where the game puts them but his face the right way up. Only the player's own draw call is touched.
(function () {
  const draw0 = FF.drawFlippo, a = FF.makeCanvas(16, 20), A = a.getContext('2d'), b = FF.makeCanvas(16, 20), B = b.getContext('2d');
  FF.drawFlippo = function (ctx, x, y, o) {
    if (!o || o.skin !== 'flippo' || !('sx' in o)) return draw0.apply(this, arguments);
    if (o.alpha !== undefined) return; // flip-echo ghosts
    const base = { skin: 'flippo', face: o.face, foot: o.foot, t: o.t };
    if (!o.flipY) return draw0.call(this, ctx, x, y, base);
    A.clearRect(0, 0, 16, 20); draw0(A, 2, 4, base); B.clearRect(0, 0, 16, 20); draw0(B, 2, 4, Object.assign({}, base, { flipY: true }));
    const d = A.getImageData(0, 0, 16, 20).data, rows = [];
    for (let r = 0; r < 20; r++) { let n = 0; for (let c = 0; c < 16; c++) if (d[(r * 16 + c) * 4 + 3] > 0) n++; if (n >= 11) rows.push(r); }
    const a0 = rows[0], a1 = rows[rows.length - 1];
    B.clearRect(0, 19 - a1, 16, a1 - a0 + 1); B.drawImage(a, 0, a0, 16, a1 - a0 + 1, 0, 19 - a1, 16, a1 - a0 + 1);
    ctx.drawImage(b, Math.round(x + 6) - 8, Math.round(y + 6) - 10);
  };
})();
