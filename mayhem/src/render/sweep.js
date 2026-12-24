// What a match leaves on the graphics card (shapes, bone tables, the dust picture, an arena's painted floor) is given back once the next one stands, so
// an evening of fights on a phone does not pile up. Shapes that are shared and needed later simply go up again. Materials
// stay: throwing the last one of a kind away would mean compiling it again in the middle of a fight.
export function things(scene) {
  const S = new Set(); scene.traverse((o) => { if (o.geometry) S.add(o.geometry); if (o.skeleton?.boneTexture) S.add(o.skeleton); if (o.isInstancedMesh) S.add(o); if ((o.isPoints || o.name === 'floor') && o.material?.map) S.add(o.material.map); }); return S;
}
export function sweep(old, scene) { const now = things(scene); let n = 0; for (const t of old) if (!now.has(t)) { t.dispose(); n++; } return n; }
