// THE BELLY: every bite you have ever given him counts, won or lost. When it is full he burps up something new to wear:
// he changes colour, and gets a hat. It is what is left of a fight you lost. Render-free, kept on this device.
export const GIFTS = [
  { at: 0, skin: 'plum', hat: null, name: '' }, { at: 8, hat: 'party', name: 'A PARTY HAT' }, { at: 20, skin: 'lime', name: 'A LIME COAT' }, { at: 35, hat: 'chef', name: "A COOK'S HAT" }, { at: 55, skin: 'berry', name: 'A BERRY COAT' },
  { at: 80, hat: 'top', name: 'A TOP HAT' }, { at: 110, skin: 'tiger', name: 'A TIGER COAT' }, { at: 150, skin: 'night', name: 'A MIDNIGHT COAT' }, { at: 200, skin: 'gold', hat: 'crown', name: 'GOLD, AND A CROWN' },
];
const KEY = 'mayhem.belly', store = typeof localStorage !== 'undefined' ? localStorage : null;
export class Belly {
  constructor(S = store) { this.S = S; let n = 0; try { n = parseInt(S.getItem(KEY)) || 0; } catch { /* private mode */ } this.n = Math.min(99999, Math.max(0, n)); }
  /** what he wears now */
  get look() { const L = { skin: 'plum', hat: null }; for (const g of GIFTS) if (this.n >= g.at) { if (g.skin) L.skin = g.skin; if (g.hat) L.hat = g.hat; } return L; }
  get next() { return GIFTS.find((g) => g.at > this.n) || null; }
  get last() { return GIFTS.filter((g) => g.at <= this.n).at(-1).at; }
  /** k more bites; returns what he burped up, or null */
  feed(k) { if (!(k > 0)) return null; const was = this.n; this.n += k; try { this.S.setItem(KEY, String(this.n)); } catch { /* it lasts as long as the page */ } return GIFTS.filter((g) => g.at > was && g.at <= this.n).at(-1) || null; }
}
