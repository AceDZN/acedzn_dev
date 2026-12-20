import { MathUtils, Mesh, Vector3, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from "three";

// The toy's left fingers are joined by a web of triangles. Mirror the
// higher-resolution, separated digits from its other hand in wrist space.
// Both the cut and the new palm belong to this Contact instance only.
export function openPalm(model: Object3D) {
  const body = model.getObjectByName("Body") as SkinnedMesh;
  const source = model.getObjectByName("WavingHand") as SkinnedMesh;
  const left = model.getObjectByName("mixamorigLeftHand")!;
  const right = source.skeleton.bones.findIndex(bone => bone.name === "mixamorigRightHand");
  const frame = source.skeleton.boneInverses[right];
  const saved = body.geometry.index!;
  const kept = [];
  const boundary = new Set<number>();
  const joints = body.geometry.attributes.skinIndex;
  const trim = body.skeleton.bones.map(bone => bone.name.startsWith("mixamorigLeftHand"));
  for (let i = 0; i < saved.count; i += 3) {
    const a = saved.getX(i), b = saved.getX(i + 1), c = saved.getX(i + 2);
    if (trim[joints.getX(a)] && trim[joints.getX(b)] && trim[joints.getX(c)]) continue;
    kept.push(a, b, c);
    if (trim[joints.getX(a)]) boundary.add(a);
    if (trim[joints.getX(b)]) boundary.add(b);
    if (trim[joints.getX(c)]) boundary.add(c);
  }
  // The extended forearm would otherwise pull alternate rim vertices
  // away from the short wrist. Bind the entire cut to a ring beneath the
  // watch, and restore the exact blend when the fingers close again.
  const weights = body.geometry.attributes.skinWeight;
  const positions = body.geometry.attributes.position;
  const joint = body.skeleton.bones.findIndex(bone => bone === left);
  const intoWrist = body.skeleton.boneInverses[joint];
  const back = intoWrist.clone().invert();
  const rim = new Vector3();
  const restore = Array.from(boundary, i => {
    const xyz = new Vector3().fromBufferAttribute(positions, i);
    const savedWeight = [0, 1, 2, 3].map(j => weights.getComponent(i, j));
    const first = joints.getX(i);
    rim.copy(xyz).applyMatrix4(intoWrist);
    rim.y = -.014;
    rim.applyMatrix4(back);
    positions.setXYZ(i, rim.x, rim.y, rim.z);
    joints.setX(i, joint);
    weights.setXYZW(i, 1, 0, 0, 0);
    return () => {
      positions.setXYZ(i, xyz.x, xyz.y, xyz.z);
      joints.setX(i, first);
      weights.setXYZW(i, savedWeight[0], savedWeight[1], savedWeight[2], savedWeight[3]);
    };
  });
  positions.needsUpdate = joints.needsUpdate = weights.needsUpdate = true;
  body.geometry.setIndex(kept);

  const geometry = source.geometry.clone();
  const { position, skinIndex, skinWeight } = geometry.attributes;
  const index = geometry.index!;
  const point = new Vector3();
  const palm = new Vector3(0, 1, 0);
  const angle = source.skeleton.bones.map(({ name }) =>
    name.includes("Thumb") ? .802 : name.includes("Index") ? .106 :
      name.includes("Middle") ? .042 : name.includes("Ring") ? -.087 :
        name.includes("Pinky") ? -.231 : 0);
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(frame);
    point.z *= -1;
    point.applyAxisAngle(palm, -.46);
    let rotation = 0;
    for (let j = 0; j < 4; j++) {
      rotation += angle[skinIndex.getComponent(i, j)] * skinWeight.getComponent(i, j);
    }
    const splay = MathUtils.smoothstep(point.y, .057, .095);
    const thumb = MathUtils.smoothstep(rotation, .19, .73);
    point.z += rotation * (point.y - .052) * splay * (1 - thumb);
    point.z += .014 * thumb * MathUtils.smoothstep(point.y, .043, .073);
    point.x -= .004 * thumb;
    point.z *= 1.085;
    point.y += .001 * MathUtils.smoothstep(rotation, .12, .68);
    point.y -= .014 * (1 - MathUtils.smoothstep(point.y, .001, .022));
    position.setXYZ(i, point.x, point.y, point.z);
  }
  // Discard the triangles that connected the thumb to the index finger
  // in the closed pose, reversing winding for the reflected hand.
  const surface = [];
  function bridged(a: number, b: number) {
    return Math.abs(position.getZ(a) - position.getZ(b)) > .011;
  }
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    if (!bridged(a, b) && !bridged(b, c) && !bridged(c, a)) surface.push(c, b, a);
  }
  // Relax the new edges so the thumbnail and the index meet the palm
  // smoothly even while the hand tilts away from the visitor.
  const neighborhood = new Map<number, number[]>();
  for (let i = 0; i < surface.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const v = surface[i + j];
      if (position.getZ(v) < .01 || position.getY(v) > .085) continue;
      const adjacent = neighborhood.get(v) ?? [];
      adjacent.push(surface[i + (j + 1) % 3], surface[i + (j + 2) % 3]);
      neighborhood.set(v, adjacent);
    }
  }
  const center = new Vector3();
  for (let pass = 0; pass < 4; pass++) {
    for (const [v, adjacent] of neighborhood) {
      center.set(0, 0, 0);
      for (const n of adjacent) center.add(point.fromBufferAttribute(position, n));
      center.divideScalar(adjacent.length).lerp(point.fromBufferAttribute(position, v), .31);
      position.setXYZ(v, center.x, center.y, center.z);
    }
  }
  geometry.setIndex(surface);
  geometry.deleteAttribute("skinIndex");
  geometry.deleteAttribute("skinWeight");
  geometry.deleteAttribute("normal");
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const material = (source.material as MeshStandardMaterial).clone();
  material.color.setRGB(.85, .925, .88);
  const openHand = new Mesh(geometry, material);
  openHand.castShadow = openHand.receiveShadow = true;
  left.add(openHand);
  return () => {
    openHand.removeFromParent();
    material.dispose();
    geometry.dispose();
    for (const reset of restore) reset();
    positions.needsUpdate = joints.needsUpdate = weights.needsUpdate = true;
    body.geometry.setIndex(saved);
  };
}
