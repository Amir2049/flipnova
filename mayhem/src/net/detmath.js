// The same sine on every phone. JavaScript leaves the last bit of Math.sin, exp, pow… to the browser, and one bit is
// enough for two computers playing the same match to drift apart (online.js runs the whole simulation on both).
// These are the classic fdlibm formulas (Sun Microsystems, freely distributable), which use only + - * / and sqrt:
// those are exact by the standard. Imported first of all by main.js; tests/net.test.mjs checks them against the originals.
const P1 = 1.57079632673412561417, P1T = 6.07710050650619224932e-11, INVP = 6.36619772367581382433e-01, HALF_PI = Math.PI / 2, PI = Math.PI;
const { floor, abs, sqrt } = Math, F = new Float64Array(1), I = new Int32Array(F.buffer);
const ksin = (x) => { const z = x * x; return x + z * x * (-1.66666666666666324348e-01 + z * (8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10))))); };
const kcos = (x) => { const z = x * x, r = z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05 + z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 + z * -1.13596475577881948265e-11))))), h = 0.5 * z, w = 1 - h; return w + ((1 - w) - h + z * r); };
let R = 0;
const reduce = (x) => { if (abs(x) > 1e6) x %= 2 * PI; const n = floor(x * INVP + 0.5); R = (x - n * P1) - n * P1T; return ((n % 4) + 4) % 4; };
const sin = (x) => { x = +x; if (x === 0) return x; if (abs(x) < 0.785) return ksin(x); if (x - x !== 0) return NaN; const q = reduce(x), r = R; return q === 0 ? ksin(r) : q === 1 ? kcos(r) : q === 2 ? -ksin(r) : -kcos(r); };
const cos = (x) => { x = +x; if (abs(x) < 0.785) return kcos(x); if (x - x !== 0) return NaN; const q = reduce(x), r = R; return q === 0 ? kcos(r) : q === 1 ? -ksin(r) : q === 2 ? -kcos(r) : ksin(r); };
const tan = (x) => sin(x) / cos(x);
const AT = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
const HI = [4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00], LO = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
const atan = (x) => {
  x = +x; if (x !== x) return x; const s = x < 0; let a = abs(x), id = -1; if (a > 1e18) return s ? -HALF_PI : HALF_PI; if (a < 1e-9) return x;
  if (a >= 0.4375) { if (a < 1.1875) { if (a < 0.6875) { id = 0; a = (2 * a - 1) / (2 + a); } else { id = 1; a = (a - 1) / (a + 1); } } else if (a < 2.4375) { id = 2; a = (a - 1.5) / (1 + 1.5 * a); } else { id = 3; a = -1 / a; } }
  const z = a * a, w = z * z, s1 = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10]))))), s2 = w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9])))), r = id < 0 ? a - a * (s1 + s2) : HI[id] - ((a * (s1 + s2) - LO[id]) - a);
  return s ? -r : r;
};
const neg = (v) => v < 0 || (v === 0 && 1 / v < 0);
const atan2 = (y, x) => {
  y = +y; x = +x; if (x !== x || y !== y) return NaN; if (y === 0) return neg(x) ? (neg(y) ? -PI : PI) : y; if (x === 0) return y > 0 ? HALF_PI : -HALF_PI;
  if (abs(x) === Infinity) { const v = abs(y) === Infinity ? (x > 0 ? PI / 4 : 3 * PI / 4) : x > 0 ? 0 : PI; return y < 0 ? -v : v; } if (abs(y) === Infinity) return y > 0 ? HALF_PI : -HALF_PI;
  const a = atan(abs(y / x)), v = x > 0 ? a : PI - (a - 1.2246467991473531772e-16); return y < 0 ? -v : v;
};
const asin = (x) => (x = +x, abs(x) > 1 ? NaN : abs(x) === 1 ? x * HALF_PI : atan(x / sqrt((1 - x) * (1 + x))));
const acos = (x) => (x = +x, abs(x) > 1 ? NaN : x === -1 ? PI : 2 * atan(sqrt((1 - x) / (1 + x))));
const LN2H = 6.93147180369123816490e-01, LN2L = 1.90821492927058770002e-10;
const pow2 = (k) => { let r = 1; if (k > 1023) { r = 8.98846567431158e307; k -= 1023; } else if (k < -1022) { r = 2.2250738585072014e-308; k += 1022; if (k < -1022) return 0; } F[0] = 0; I[1] = (k + 1023) << 20; return r * F[0]; };
const exp = (x) => {
  x = +x; if (x !== x) return x; if (x > 709.782712893384) return Infinity; if (x < -745.1332191019411) return 0;
  const k = floor(x / 0.6931471805599453 + 0.5), hi = x - k * LN2H, lo = k * LN2L, r = hi - lo, t = r * r, c = r - t * (1.66666666666666019037e-01 + t * (-2.77777777770155933842e-03 + t * (6.61375632143793436117e-05 + t * (-1.65339022054652515390e-06 + t * 4.13813679705723846039e-08))));
  const y = 1 - ((lo - (r * c) / (2 - c)) - hi); return k === 0 ? y : y * pow2(k);
};
const log = (x) => {
  x = +x; if (x !== x || x < 0) return NaN; if (x === 0) return -Infinity; if (x === Infinity) return x;
  let k = 0; if (x < 2.2250738585072014e-308) { x *= 18014398509481984; k -= 54; } F[0] = x; let h = I[1]; k += (h >> 20) - 1023; h &= 0xfffff; const i = (h + 0x95f64) & 0x100000; I[1] = h | (i ^ 0x3ff00000); k += i >> 20;
  const f = F[0] - 1; if (f === 0) return k * LN2H + k * LN2L; const s = f / (2 + f), z = s * s, w = z * z, hf = 0.5 * f * f;
  const r = w * (3.999999999940941908e-01 + w * (2.222219843214978396e-01 + w * 1.531383769920937332e-01)) + z * (6.666666666666735130e-01 + w * (2.857142874366239149e-01 + w * (1.818357216161805012e-01 + w * 1.479819860511658591e-01)));
  return k * LN2H - ((hf - (s * (hf + r) + k * LN2L)) - f);
};
const pow = (x, y) => {
  x = +x; y = +y; if (y === 0) return 1; if (y !== y || x !== x) return NaN; if (y === 0.5 && x >= 0) return sqrt(x); if (y === 1) return x;
  if (y === floor(y) && abs(y) <= 1024) { let n = abs(y), b = x, r = 1; while (n) { if (n & 1) r *= b; b *= b; n >>= 1; } return y < 0 ? 1 / r : r; }
  if (x === 1) return 1; if (x === 0) return y > 0 ? 0 : Infinity; if (abs(y) === Infinity) return (abs(x) > 1) === (y > 0) ? Infinity : 0; if (x < 0) { if (y !== floor(y)) return NaN; const v = exp(y * log(-x)); return y % 2 ? -v : v; }
  return exp(y * log(x));
};
const hypot = function (a, b, c) { const n = arguments.length; if (n === 2) return sqrt(a * a + b * b); if (n === 3) return sqrt(a * a + b * b + c * c); let s = 0; for (let i = 0; i < n; i++) s += arguments[i] * arguments[i]; return sqrt(s); };
export const DET = { sin, cos, tan, atan, atan2, asin, acos, exp, log, pow, hypot, log2: (x) => log(x) / 0.6931471805599453, log10: (x) => log(x) / 2.302585092994046 };
export const NATIVE = Object.fromEntries(Object.keys(DET).map((k) => [k, Math[k]]));
export function install() { Object.assign(Math, DET); }
if (typeof window !== 'undefined') install();
