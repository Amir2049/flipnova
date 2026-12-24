// Rapier physics world wrapper. Tuning borrows Ballistica's choices (MIT): gravity 20 m/s², exaggerated
// vertical knockback, frictionless walls for characters, low body friction so knocked-out puppets slide.
import RAPIER from '@dimforge/rapier3d-compat';

export const G = { WORLD: 1, FIGHTER: 2, PROP: 4, RAGDOLL: 8, BOMB: 16, SENSOR: 32, HELD: 64 };
export const groups = (member, filter) => ((member & 0xffff) << 16) | (filter & 0xffff);
export const ALL = 0xffff;
export const GROUPS = {
  world: groups(G.WORLD, ALL),
  fighter: groups(G.FIGHTER, G.WORLD | G.FIGHTER | G.PROP | G.BOMB | G.RAGDOLL),
  prop: groups(G.PROP, G.WORLD | G.FIGHTER | G.PROP | G.BOMB | G.RAGDOLL),
  ragdoll: groups(G.RAGDOLL, G.WORLD | G.FIGHTER | G.PROP | G.BOMB),
  bomb: groups(G.BOMB, G.WORLD | G.FIGHTER | G.PROP | G.BOMB | G.RAGDOLL),
  held: groups(G.HELD, G.WORLD | G.PROP | G.BOMB),
};

export const FIXED_DT = 1 / 60;      // one step of the rules, everywhere: offline, online, on every device (ODE keeps its own 8 ms inside it)
let ready = null;
export function initPhysics() { return ready || (ready = RAPIER.init()); }
export { RAPIER };

export class PhysicsWorld {
  constructor() {
    this.world = new RAPIER.World({ x: 0, y: -20, z: 0 });
    this.world.timestep = FIXED_DT;
    this.world.integrationParameters.numSolverIterations = 6;
    this.events = new RAPIER.EventQueue(true);
    this.handles = new Map(); // collider handle -> owner entity
  }
  step() { this.world.step(this.events); }
  own(collider, owner) { this.handles.set(collider.handle, owner); return collider; }
  owner(collider) { return this.handles.get(collider.handle); }
  removeBody(body) {
    for (let i = 0; i < body.numColliders(); i++) this.handles.delete(body.collider(i).handle);
    this.world.removeRigidBody(body);
  }
  rayDown(x, y, z, len, filterGroups = groups(G.SENSOR, G.WORLD | G.PROP | G.RAGDOLL | G.BOMB), excludeBody) {
    const ray = new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 });
    const hit = this.world.castRay(ray, len, true, undefined, filterGroups, undefined, excludeBody);
    return hit ? { toi: hit.timeOfImpact ?? hit.toi, collider: hit.collider } : null;
  }
}
