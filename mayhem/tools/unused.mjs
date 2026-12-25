// Maps no menu leads to (their rules stay, the checks still play them): the published game goes without them.
import { FIGHTS, MODES } from '../src/game/modeCatalog.js'; import { MINIS, MINI_KEYS } from '../src/game/minis.js'; import { BOSSES } from '../src/game/road.js';
const used = new Set([...FIGHTS.flatMap((f) => [MODES[f.k].map, ...(MODES[f.k].maps || [])]), ...MINI_KEYS.flatMap((k) => MINIS[k].maps), ...BOSSES.map((b) => b.map)]);
/** f: a file's name from the game's root, models/maps/x.glb or models/lite/maps/x.glb */
export const unused = (f) => { const m = /^models\/(?:lite\/)?maps\/(\w+)\.glb$/.exec(f); return !!m && !used.has(m[1]); };
