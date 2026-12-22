import { Bone, MathUtils, Matrix4, type SkinnedMesh, Vector3 } from "three";

// Recover the volume inside the bend of the foreground knee. The supplied
// character was skinned standing up. In this deep seated pose the fabric
// needs to pool on the other knee instead of stretching across the hinge.
export function seatedTrousers(body: SkinnedMesh) {
  // detailHand already created a private copy of this mesh's geometry.
  // Capture the displacement once in the fully seated pose. Blending the
  // sparse offsets in bind space leaves the animated skeleton in control.
  const { skinIndex, skinWeight, position, normal } = body.geometry.attributes;
  const offsets: number[] = [];
  const { bones, boneInverses } = body.skeleton;
  const thigh = bones.findIndex(b => b.name === "RightThighSkin");
  const shin = bones.findIndex(b => b.name === "RightShinSkin");
  const skin = new Matrix4();
  const p = new Vector3(), n = new Vector3();
  body.updateWorldMatrix(true, false);
  const transforms = bones.map((bone, i) => {
    bone.updateWorldMatrix(true, false);
    return new Matrix4().multiplyMatrices(bone.matrixWorld, boneInverses[i]);
  });
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) !== thigh && skinIndex.getX(i) !== shin) continue;
    skin.elements.fill(0);
    for (let j = 0; j < 4; j++) {
      const weight = skinWeight.getComponent(i, j);
      if (!weight) continue;
      const matrix = transforms[skinIndex.getComponent(i, j)];
      for (let k = 0; k < 16; k++) skin.elements[k] += weight * matrix.elements[k];
    }
    p.fromBufferAttribute(position, i).applyMatrix4(skin);
    const x = (p.x + .155) / .089;
    const y = 1 - MathUtils.smoothstep(p.y, .359, .455);
    const fill = Math.exp(-x * x) * y;
    const crown = MathUtils.smoothstep(p.y, .36, .475);
    if (fill + crown < .001) continue;
    // Gather the crown over the kneecap and taper into the shin.
    p.x -= .21 * (p.x + .099) * crown;
    p.x -= .03 * MathUtils.smoothstep(p.x, -.163, -.064) * MathUtils.smoothstep(p.y, .298, .394);
    p.y -= .005 * crown * MathUtils.smoothstep(p.x, -.154, -.108);
    p.y -= .112 * fill;
    p.x += .045 * fill;
    p.z += .045 * fill;
    // Recess a diagonal fold on the outer surface where thigh meets
    // calf. Tip the normals along its slope to catch the desk light.
    const dx = (p.x + .125 + .125 * (p.y - .384)) / .020;
    const folds = Math.exp(-dx * dx) * MathUtils.smoothstep(p.z, .508, .594)
      * (1 - MathUtils.smoothstep(p.y, .366, .405));
    p.z -= .014 * folds;
    n.fromBufferAttribute(normal, i).transformDirection(skin);
    const slope = n.z * dx * folds * 2.9;
    n.x -= slope;
    n.y -= .125 * slope;
    // Under tension the outside of the knee stays smooth. Let the
    // extra fabric fan out from the bend towards the ankle and pocket.
    const side = MathUtils.smoothstep(p.z, .54, .616) * Math.max(0, n.z);
    if (side > 0) {
      const bunch = (center: number, tilt: number, width: number, depth: number) => {
        const d = (p.x - center + tilt * (p.y - .373)) / width;
        const h = (p.y - .367) / .083;
        const relief = side * depth * Math.exp(-d * d - h * h);
        p.z -= relief;
        n.x -= 2 * relief * d / width;
        n.y -= 2 * relief * (d * tilt / width + h / .083);
      };
      bunch(-.096, .37, .012, .008);
      bunch(-.055, .55, .017, .006);
      bunch(-.159, -.33, .016, .009);
    }
    p.applyMatrix4(skin.invert());
    const bx = position.getX(i), by = position.getY(i), bz = position.getZ(i);
    n.transformDirection(skin);
    const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
    offsets.push(i, bx, by, bz, p.x - bx, p.y - by, p.z - bz, nx, ny, nz, n.x - nx, n.y - ny, n.z - nz);
  }
  let previous = 0;
  function update(weight: number) {
    if (weight === previous) return;
    previous = weight;
    for (let j = 0; j < offsets.length; j += 13) {
      position.setXYZ(offsets[j],
        offsets[j + 1] + weight * offsets[j + 4],
        offsets[j + 2] + weight * offsets[j + 5],
        offsets[j + 3] + weight * offsets[j + 6],
      );
      normal.setXYZ(offsets[j],
        offsets[j + 7] + weight * offsets[j + 10],
        offsets[j + 8] + weight * offsets[j + 11],
        offsets[j + 9] + weight * offsets[j + 12],
      );
    }
    normal.needsUpdate = true;
    position.needsUpdate = true;
  }
  update(1);
  return { update, dispose: () => update(0) };
}

// Blend calf and thigh continuously across the fold. The artist's weights
// include a little hip influence, which is kept intact toward the waistband.
export function softenKnees(body: SkinnedMesh) {
  const { position, skinIndex, skinWeight, normal } = body.geometry.attributes;
  const { bones, boneInverses } = body.skeleton;
  const p = new Vector3(), n = new Vector3(), radial = new Vector3();
  for (const side of ["Right", "Left"]) {
    const thigh = bones.findIndex(b => b.name === "mixamorig" + side + "UpLeg");
    const shin = bones.findIndex(b => b.name === "mixamorig" + side + "Leg");
    const fromShin = boneInverses[shin].clone().invert();
    // Let the fabric follow the full solved length of the leg, without
    // stretching the ankle, shoe or laces along the same axis.
    for (const index of [thigh, shin]) {
      const joint = bones[index];
      const skin = new Bone();
      skin.name = side + (index === thigh ? "Thigh" : "Shin") + "Skin";
      joint.add(skin);
      bones[index] = skin;
      body.geometry.addEventListener("dispose", () => {
        bones[index] = joint;
        skin.removeFromParent();
      });
    }
    for (let i = 0; i < position.count; i++) {
      const first = skinIndex.getX(i);
      if (first !== thigh && first !== shin) continue;
      p.fromBufferAttribute(position, i).applyMatrix4(boneInverses[shin]);
      // Relax the sculpted zigzag on the stretched calf. Retain a
      // little gathering above the turn-up and its original sharp edge.
      const ease = MathUtils.smoothstep(p.y, -.018, .047) * (1 - MathUtils.smoothstep(p.y, .102, .125));
      if (ease > 0) {
        const center = side === "Right" ? -.007 : .007;
        radial.set(p.x - center, 0, p.z).normalize();
        const radius = MathUtils.lerp(Math.hypot(p.x - center, p.z), .045, .62 * ease);
        p.x = radial.x * radius + center;
        p.z = radial.z * radius;
        n.fromBufferAttribute(normal, i).lerp(radial.transformDirection(fromShin), .68 * ease).normalize();
        normal.setXYZ(i, n.x, n.y, n.z);
        radial.copy(p).applyMatrix4(fromShin);
        position.setXYZ(i, radial.x, radial.y, radial.z);
      }
      const span = side === "Left" ? .084 : .058;
      const influence = 1 - MathUtils.smoothstep(Math.abs(p.y), .034, .071);
      if (influence <= 0) continue;
      let thighSlot = -1, calfSlot = -1;
      for (let j = 0; j < 4; j++) {
        const joint = skinIndex.getComponent(i, j);
        if (joint === thigh) thighSlot = j;
        if (joint === shin) calfSlot = j;
      }
      if (thighSlot < 0 || calfSlot < 0) continue;
      const a = skinWeight.getComponent(i, thighSlot), b = skinWeight.getComponent(i, calfSlot);
      const w = MathUtils.lerp(b, (a + b) * MathUtils.smoothstep(p.y, -span, span), influence);
      skinWeight.setComponent(i, thighSlot, a + b - w);
      skinWeight.setComponent(i, calfSlot, w);
    }
  }
}
