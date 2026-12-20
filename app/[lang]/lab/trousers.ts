import { MathUtils, Matrix4, type SkinnedMesh, Vector3 } from "three";

// Recover the volume inside the bend of the foreground knee. The supplied
// character was skinned standing up. In this deep seated pose the fabric
// needs to pool on the other knee instead of stretching across the hinge.
export function seatedTrousers(body: SkinnedMesh) {
  // detailHand already created a private copy of this mesh's geometry.
  // Capture the displacement once in the fully seated pose. Blending the
  // sparse offsets in bind space leaves the animated skeleton in control.
  const { skinIndex, skinWeight, position } = body.geometry.attributes;
  const offsets: number[] = [];
  const { bones, boneInverses } = body.skeleton;
  const thigh = bones.findIndex(b => b.name === "mixamorigRightUpLeg");
  const shin = bones.findIndex(b => b.name === "mixamorigRightLeg");
  const skin = new Matrix4();
  const p = new Vector3();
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
    const x = (p.x + .159) / .088;
    const y = 1 - MathUtils.smoothstep(p.y, .359, .455);
    const fill = Math.exp(-x * x) * y;
    if (fill < .001) continue;
    p.y -= .087 * fill;
    p.x += .039 * fill;
    p.z += .044 * fill;
    p.applyMatrix4(skin.invert());
    const bx = position.getX(i), by = position.getY(i), bz = position.getZ(i);
    offsets.push(i, bx, by, bz, p.x - bx, p.y - by, p.z - bz);
  }
  let previous = 0;
  function update(weight: number) {
    if (weight === previous) return;
    previous = weight;
    for (let j = 0; j < offsets.length; j += 7) {
      position.setXYZ(offsets[j],
        offsets[j + 1] + weight * offsets[j + 4],
        offsets[j + 2] + weight * offsets[j + 5],
        offsets[j + 3] + weight * offsets[j + 6],
      );
    }
    position.needsUpdate = true;
  }
  update(1);
  const dispose = () => update(0); return Object.assign(dispose, { update, dispose });
}
