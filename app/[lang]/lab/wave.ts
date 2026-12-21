import type { Material, Mesh, Object3D, SkinnedMesh } from "three";

// The Blender export uses the existing skeleton's bind matrices and joint
// order. The forearms, wrists, palms and all ten fingers share one skin.
export function installBody(model: Object3D, layer: Object3D) {
  const body = model.getObjectByName("Body") as SkinnedMesh;
  const replacement = layer.getObjectByName("LabBody") as Mesh;
  const mesh = replacement.geometry;
  const start = replacement.userData.handStart;
  for (const name of ["handPosition", "wristWeight", "nail"]) {
    const key = "_" + name.toLowerCase();
    mesh.setAttribute(name, mesh.getAttribute(key));
    mesh.deleteAttribute(key);
  }
  mesh.addGroup(0, start, 0);
  mesh.addGroup(start, mesh.index!.count - start, 1);
  body.geometry.dispose();
  body.geometry = mesh;
}

// The shared character file still provides the skin material. Never draw
// its separate hand over the fingers modeled into the lab body.
export function bindWave(model: Object3D) {
  const body = model.getObjectByName("Body") as SkinnedMesh;
  const source = model.getObjectByName("WavingHand") as SkinnedMesh;
  const original = body.material;
  const visible = source.visible;
  body.material = [original as Material, source.material as Material];
  source.visible = false;
  return {
    dispose() {
      body.material = original;
      source.visible = visible;
    },
  };
}
