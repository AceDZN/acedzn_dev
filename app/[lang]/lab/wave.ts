import { MathUtils, SkinnedMesh, Vector3, type Object3D } from "three";

// The toy's left fingers are joined by a web of triangles. Mirror the
// higher-resolution, separated digits from its other hand in wrist space.
// The mirrored palm stays on its wrist during every change of pose.
export function bindWave(model: Object3D) {
  const body = model.getObjectByName("Body") as SkinnedMesh;
  const source = model.getObjectByName("WavingHand") as SkinnedMesh;
  const left = model.getObjectByName("mixamorigLeftHand")!;
  const saved = body.geometry.index!;
  // Keep the existing sleeve and extend its cut under the watch.
  let count = 0;
  const boundary = new Set<number>();
  const joints = body.geometry.attributes.skinIndex;
  const trim = body.skeleton.bones.map(bone => bone.name.startsWith("mixamorigLeftHand"));
  for (let i = 0; i < saved.count; i += 3) {
    const a = saved.getX(i), b = saved.getX(i + 1), c = saved.getX(i + 2);
    if (trim[joints.getX(a)] && trim[joints.getX(b)] && trim[joints.getX(c)]) continue;
    saved.array[count++] = a;
    saved.array[count++] = b;
    saved.array[count++] = c;
    if (trim[joints.getX(a)]) boundary.add(a);
    if (trim[joints.getX(b)]) boundary.add(b);
    if (trim[joints.getX(c)]) boundary.add(c);
  }

  saved.needsUpdate = true;
  // The extended forearm would otherwise pull alternate rim vertices
  // away from the short wrist. Bind the entire cut to a ring beneath the
  // watch. Both skin layers turn with the same hand bone.
  const weights = body.geometry.attributes.skinWeight;
  const positions = body.geometry.attributes.position;
  const joint = body.skeleton.bones.findIndex(bone => bone === left);
  const intoWrist = body.skeleton.boneInverses[joint];
  const back = intoWrist.clone().invert();
  const point = new Vector3();
  for (const i of boundary) {
    point.fromBufferAttribute(positions, i).applyMatrix4(intoWrist);
    point.y = -.014;
    point.applyMatrix4(back);
    positions.setXYZ(i, point.x, point.y, point.z);
    joints.setX(i, joint);
    weights.setXYZW(i, 1, 0, 0, 0);
  }
  positions.needsUpdate = joints.needsUpdate = weights.needsUpdate = true;
  body.geometry.setDrawRange(0, count);

  // Mirror the separated fingers once in bind space. Keep them bound to
  // the real left finger chains throughout the transition into the wave.
  const geometry = source.geometry.clone();
  const { position, normal, skinIndex } = geometry.attributes;
  const index = geometry.index!;
  const right = source.skeleton.bones.findIndex(bone => bone.name === "mixamorigRightHand");
  const frame = source.skeleton.boneInverses[right];
  const remap = source.skeleton.bones.map(bone =>
    body.skeleton.bones.findIndex(b => b.name === bone.name.replace("Right", "Left")));
  const { smoothstep } = MathUtils;
  const thumb = source.skeleton.bones.map(bone => bone.name.startsWith("mixamorigRightHandThumb"));
  const front = new Vector3(.89, 0, -.456);
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(frame);
    point.z *= -1;
    const pad = smoothstep(point.y, .016, .042) * (1 - smoothstep(point.y, .066, .092));
    const seam = 1 - smoothstep(point.y, .003, .018);
    // Lengthen the distal thumb slightly beyond the dense web.
    if (thumb[skinIndex.getX(i)]) point.y += .005 * smoothstep(point.y, .058, .082);
    point.y -= .014 * (1 - smoothstep(point.y, .001, .023));
    point.x *= 1 + .35 * seam;
    point.z *= 1 + .35 * seam;
    point.applyMatrix4(back);
    position.setXYZ(i, point.x, point.y, point.z);
    point.fromBufferAttribute(normal, i).transformDirection(frame);
    point.z *= -1;
    // Relax deep normal creases around the base of the thumb when open.
    point.lerp(front, .55 * pad * smoothstep(point.dot(front), -.1, .58));
    point.transformDirection(back);
    normal.setXYZ(i, point.x, point.y, point.z);
    for (let j = 0; j < 4; j++) {
      const k = remap[skinIndex.getComponent(i, j)];
      skinIndex.setComponent(i, j, k < 0 ? joint : k);
    }
  }
  for (let i = 0; i < index.count; i += 3) {
    const v = index.getX(i);
    index.setX(i, index.getX(i + 2));
    index.setX(i + 2, v);
  }
  const hand = new SkinnedMesh(geometry, source.material);
  hand.bind(body.skeleton, body.bindMatrix);
  hand.frustumCulled = false;
  hand.castShadow = hand.receiveShadow = true;
  body.parent!.add(hand);
  return {
    dispose() {
      hand.removeFromParent();
      geometry.dispose();
    },
  };
}
