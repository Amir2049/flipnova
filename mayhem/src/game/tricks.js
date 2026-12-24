// Who lives under which island, and what each of them can do besides biting (bebeast.js). No imports: rules and pictures both read it.
export const BEAST_OF = { cake: 'worm', volcano: 'dragon', jelly: 'angler', ice: 'walrus', moon: 'alien', desert: 'toad' };
export const NAMES = { worm: 'GOBBLER', dragon: 'CINDER', angler: 'GLIMMER', walrus: 'TUSKER', alien: 'ZORBLE', toad: 'SAND BUMP' };
/** tell: seconds everybody can see it coming; t: how long it lasts; far: how far it reaches from the rim; r: how wide;
 *  chin: his head lies on the rim meanwhile, and a fist can reach it; dodge: what helps */
export const TRICKS = {
  worm: { name: 'SLURP', tell: 0.4, t: 1.7, far: 5.6, r: 5.6, chin: true, dodge: 'RUN, OR HIT HIS NOSE!' },
  dragon: { name: 'FIRE BREATH', tell: 0.6, t: 0.6, far: 9, r: 1.0, dodge: 'GET OUT OF THE LINE!' },
  angler: { name: 'FLASH', tell: 0.95, t: 0.2, far: 7.5, r: 7.5, dodge: 'TURN YOUR BACK!' },
  walrus: { name: 'BELLY SLAM', tell: 0.75, t: 0.2, far: 4.8, r: 4.8, chin: true, dodge: 'JUMP!' },
  alien: { name: 'TRACTOR BEAM', tell: 0.65, t: 1.5, far: 3.4, r: 1.35, dodge: 'RUN OUT OF THE LIGHT!' },
  toad: { name: 'TONGUE', tell: 0.4, t: 0.25, far: 8.5, r: 0.8, dodge: 'SIDESTEP!' },
};
