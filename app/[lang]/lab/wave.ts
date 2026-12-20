import { MathUtils, Mesh, Vector3, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from "three";

// The toy's left fingers are joined by a web of triangles. Mirror the
// higher-resolution, separated digits from its other hand in wrist space.
// Both the cut and the new palm belong to this Contact instance only.
export function bindWave(model: Object3D) {
  const body = model.getObjectByName("Body") as SkinnedMesh;
  const source = model.getObjectByName("WavingHand") as SkinnedMesh;
  const left = model.getObjectByName("mixamorigLeftHand")!;
  const saved = body.geometry.index!;
  // detailHand gave this actor private geometry. Pack the closed fingers
  // at the end once so the greeting only needs to change the draw range.
  const fingers: number[] = [];
  let count = 0;
  const boundary = new Set<number>();
  const joints = body.geometry.attributes.skinIndex;
  const trim = body.skeleton.bones.map(bone => bone.name.startsWith("mixamorigLeftHand"));
  for (let i = 0; i < saved.count; i += 3) {
    const a = saved.getX(i), b = saved.getX(i + 1), c = saved.getX(i + 2);
    if (trim[joints.getX(a)] && trim[joints.getX(b)] && trim[joints.getX(c)]) {
      fingers.push(a, b, c);
      continue;
    }
    saved.array[count++] = a;
    saved.array[count++] = b;
    saved.array[count++] = c;
    if (trim[joints.getX(a)]) boundary.add(a);
    if (trim[joints.getX(b)]) boundary.add(b);
    if (trim[joints.getX(c)]) boundary.add(c);
  }
  saved.array.set(fingers, count);
  saved.needsUpdate = true;
  // The extended forearm would otherwise pull alternate rim vertices
  // away from the short wrist. Bind the entire cut to a ring beneath the
  // watch, and restore the exact blend when the fingers close again.
  const weights = body.geometry.attributes.skinWeight;
  const positions = body.geometry.attributes.position;
  const joint = body.skeleton.bones.findIndex(bone => bone === left);
  const intoWrist = body.skeleton.boneInverses[joint];
  const back = intoWrist.clone().invert();
  const bindRim = Array.from(boundary, i => {
    const xyz = new Vector3().fromBufferAttribute(positions, i);
    const savedWeight = [0, 1, 2, 3].map(j => weights.getComponent(i, j));
    const first = joints.getX(i);
    const rim = xyz.clone().applyMatrix4(intoWrist);
    rim.y = -.014;
    rim.applyMatrix4(back);
    return (wave: boolean) => {
      const point = wave ? rim : xyz;
      positions.setXYZ(i, point.x, point.y, point.z);
      joints.setX(i, wave ? joint : first);
      if (wave) weights.setXYZW(i, 1, 0, 0, 0);
      else weights.setXYZW(i, savedWeight[0], savedWeight[1], savedWeight[2], savedWeight[3]);
    };
  });
  const { geometry, curl } = sculptPalm(source);
  const material = (source.material as MeshStandardMaterial).clone();
  material.color.setRGB(.85, .925, .88);
  material.emissive.setRGB(.028, .011, .004);
  const openHand = new Mesh(geometry, material);
  openHand.castShadow = openHand.receiveShadow = true;
  openHand.visible = false;
  left.add(openHand);
  function setOpen(wave: boolean) {
    if (openHand.visible === wave) return;
    openHand.visible = wave;
    for (const bind of bindRim) bind(wave);
    positions.needsUpdate = joints.needsUpdate = weights.needsUpdate = true;
    body.geometry.setDrawRange(0, wave ? count : saved.count);
  }
  return {
    greet(amount: number) {
      setOpen(amount > .54);
      if (openHand.visible) curl(1 - MathUtils.smoothstep(amount, .54, .996));
    },
    dispose() {
      setOpen(false);
      openHand.removeFromParent();
      material.dispose();
      geometry.dispose();
    },
  };
}

// Wrist-local metres. X faces the viewer, Y the fingertips and Z the thumb.
function sculptPalm(source: SkinnedMesh) {
  const right = source.skeleton.bones.findIndex(bone => bone.name === "mixamorigRightHand");
  const frame = source.skeleton.boneInverses[right];
  const geometry = source.geometry.clone();
  const { position, skinIndex, skinWeight, color } = geometry.attributes;
  const index = geometry.index!;
  const point = new Vector3();
  const palm = new Vector3(0, 1, 0);

  // Each digit fans from the knuckles. Use the original influences to
  // interpolate the angle along the skin between fingers.
  const fingers = [
    { name: "Index", angle: .177, tip: .114, center: .023 },
    { name: "Middle", angle: .045, tip: .13, center: -.002 },
    { name: "Ring", angle: -.061, tip: .121, center: -.021 },
    { name: "Pinky", angle: -.159, tip: .107, center: -.037 },
  ];
  const digits = source.skeleton.bones.map(bone => fingers.find(f => bone.name.includes(f.name)));
  const angle = source.skeleton.bones.map(({ name }, i) =>
    name.includes("Thumb") ? .802 : digits[i]?.angle ?? 0);
  const { smoothstep } = MathUtils;
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(frame);
    point.z *= -1;
    point.applyAxisAngle(palm, -.46);
    let rotation = 0;
    for (let j = 0; j < 4; j++) {
      rotation += angle[skinIndex.getComponent(i, j)] * skinWeight.getComponent(i, j);
    }
    const { x, y, z } = point;
    const thumb = smoothstep(rotation, .2, .69);
    const extended = smoothstep(y, .034, .073) * (1 - thumb);
    const arc = Math.max(0, y - .049);
    point.z += rotation * arc * extended;
    point.x -= .03 * arc * extended;
    point.y += (.001 * extended) * smoothstep(y, .058, .122);
    point.z *= 1.023;

    // Swing the thumb from its base, keeping the web connected.
    const base = smoothstep(y, .025, .061);
    const spread = .489 * base * thumb;
    const dy = y - .041;
    const dz = z - .027;
    point.z += (Math.cos(spread) - 1) * dz + Math.sin(spread) * dy;
    point.y += (Math.cos(spread) - 1) * dy - Math.sin(spread) * dz;
    point.x -= .004 * base * thumb;
    const distal = base * thumb * smoothstep(y, .043, .075);
    point.z += distal * (.001 + .403 * (point.z - .046));
    point.y += distal * (.001 + .270 * (point.y - .068));
    point.x += .002 * distal;
    point.z -= .0032 * distal * smoothstep(y, .073, .091);

    // Lower the web between the fingers. Restore the pads and two
    // shallow joint creases on the palm side only.
    const webbing = smoothstep(y, .042, .091) * (1 - smoothstep(y, .095, .127));
    point.y -= .007 * webbing * (1 - thumb);
    point.y -= .002 * smoothstep(y, .069, .100) * (1 - thumb);
    const digit = digits[skinIndex.getX(i)];
    if (digit) {
      const { tip, center } = digit;
      const roll = smoothstep(y, .083, .11);
      const pad = smoothstep(x, 0, .01);
      const crease = Math.min(Math.abs(point.y - tip * .74), Math.abs(point.y - tip * .865));
      const fold = pad * (1 - smoothstep(crease, .0002, .0028));
      color.setXYZ(i,
        color.getX(i) * (1 - .12 * fold),
        color.getY(i) * (1 - .22 * fold),
        color.getZ(i) * (1 - .22 * fold));
      point.x -= .00042 * fold;
      point.z += .2 * roll * (point.z - center);
      if (digit.name === "Pinky") point.y += .005 * smoothstep(y, .079, .102);
    }

    // Cup the palm and draw the thumb-index web into a continuous arc.
    point.x += .002 * (1 - smoothstep(y, .055, .092)) * smoothstep(x, .003, .014) * (1 - thumb);
    const web = Math.exp(-(((y - .069) / .012) ** 2) - ((z - .018) / .011) ** 2 - ((x - .01) / .011) ** 2);
    point.y -= .008 * web;
    point.z += .004 * web;
    point.z *= 1 - .122 * smoothstep(y, .009, .043) * (1 - smoothstep(y, .053, .085));
    point.y -= .007 * smoothstep(y, .078, .117) * smoothstep(rotation, .08, .118) * (1 - thumb);
    const joint = smoothstep(y, .075, .105);
    point.x += (.002 * joint - .0032 * smoothstep(x, .001, .015)) * (1 - thumb);

    // Round the heel and taper it into the wrist below the watch.
    const heel = smoothstep(y, -.012, .019) * (1 - smoothstep(y, .017, .053));
    point.y -= heel * (.009 + .003 * Math.cos(z * 142));
    point.x += heel * .002 * smoothstep(x, .002, .011);
    point.z *= 1 + .044 * heel;
    point.z *= 1 - .041 * smoothstep(y, .051, .100);
    point.y -= .002 * smoothstep(y, .026, .085);
    const seam = 1 - smoothstep(y, -.004, .018);
    point.x *= 1 + .28 * seam;
    point.z *= 1 + .28 * seam;
    point.y -= .014 * (1 - smoothstep(y, .001, .022));
    position.setXYZ(i, point.x, point.y, point.z);
  }
  // Reverse winding for the reflected hand.
  const surface = [];
  for (let i = 0; i < index.count; i += 3) {
    surface.push(index.getX(i + 2), index.getX(i + 1), index.getX(i));
  }
  // Smooth the stretched palm in place. Limit relaxation at the fingertips
  // to retain the creases, and keep the wrist rim fixed under the watch.
  const neighborhood = new Map<number, number[]>();
  for (let i = 0; i < surface.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const v = surface[i + j];
      if (position.getY(v) < 0) continue;
      const adjacent = neighborhood.get(v) ?? [];
      adjacent.push(surface[i + (j + 1) % 3], surface[i + (j + 2) % 3]);
      neighborhood.set(v, adjacent);
    }
  }
  const center = new Vector3();
  for (let pass = 0; pass < 12; pass++) {
    for (const [v, adjacent] of neighborhood) {
      if (pass >= 3 && position.getY(v) > .084) continue;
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
  // The folded knuckles baked into the original mesh leave hard pockets
  // of shadow. Soften the palm-facing side as the fingers fan open.
  const { normal } = geometry.attributes;
  const front = new Vector3(1, 0, 0);
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(normal, i);
    const pad = smoothstep(point.x, .1, .74) * (1 - smoothstep(Math.abs(position.getY(i) - .062), .008, .028));
    point.lerp(front, .56 * pad).normalize();
    normal.setXYZ(i, point.x, point.y, point.z);
  }
  // Relax the fingers as the wrist leaves the cheek. A single target
  // keeps the watch seam fixed and gives the little finger a deeper bend.
  const curled = position.clone(), shading = normal.clone();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const bend = smoothstep(y, .049, .121) * (1 - smoothstep(z, .034, .051));
    const angle = bend * (.86 - 5 * z);
    const c = Math.cos(angle), s = Math.sin(angle);
    const dy = y - .054;
    curled.setXYZ(i, x * c + dy * s, .054 + dy * c - x * s, z * (1 - .16 * bend));
    const nx = normal.getX(i), ny = normal.getY(i);
    shading.setXYZ(i, nx * c + ny * s, ny * c - nx * s, normal.getZ(i));
  }
  // Keep the existing material program. Compiling a new morph shader
  // during the greeting can stall the very first trip to Contact.
  const rest = position.array.slice(), light = normal.array.slice();
  let last = 0;
  function curl(t: number) {
    if (last === t) return;
    last = t;
    for (let i = 0; i < rest.length; i++) {
      position.array[i] = MathUtils.lerp(rest[i], curled.array[i], t);
      normal.array[i] = MathUtils.lerp(light[i], shading.array[i], t);
    }
    position.needsUpdate = normal.needsUpdate = true;
  }
  geometry.computeBoundingSphere();
  return { geometry, curl };
}
