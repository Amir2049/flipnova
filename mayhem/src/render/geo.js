// Round things with as many corners as the picture needs: all of them in the full one, about half in the light one (lite.js).
import * as T from 'three';
import { LITE } from './lite.js';
export const few = (n, d = 8) => (LITE.on && (n ?? d) > 6 ? Math.round(6 + ((n ?? d) - 6) * 0.4) : n);
export const sphere = (r, w, h, ...o) => new T.SphereGeometry(r, few(w, 32), few(h, 16), ...o);
export const cylinder = (a, b, h, n, ...o) => new T.CylinderGeometry(a, b, h, few(n, 32), ...o);
export const cone = (r, h, n, ...o) => new T.ConeGeometry(r, h, few(n, 32), ...o);
export const torus = (r, t, a, b, ...o) => new T.TorusGeometry(r, t, LITE.on ? Math.max(5, Math.round((a ?? 12) * 0.6)) : a, few(b, 48), ...o);
export const capsule = (r, l, a, b) => new T.CapsuleGeometry(r, l, LITE.on ? Math.max(3, Math.round((a ?? 4) * 0.5)) : a, few(b, 8));
export const lathe = (P, n) => new T.LatheGeometry(P, few(n, 12));
export const ico = (r, d = 0) => new T.IcosahedronGeometry(r, LITE.on && d > 1 ? Math.min(3, d - 1) : d);
