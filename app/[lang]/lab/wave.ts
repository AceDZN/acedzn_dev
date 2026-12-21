import { BufferAttribute, Float32BufferAttribute, MathUtils, SkinnedMesh, Vector3, type Material, type Object3D } from "three";

// Cut just proximal to the wrist and just distal to the old cuff. Only
// edges belonging to a single retained triangle border the new opening.
function cut(index: BufferAttribute, discard: Uint8Array, reverse = false, weld?: Map<number, number>) {
  const edges = new Map<number, number>();
  const faces: number[] = [];
  const n = discard.length;
  const at = (i: number) => weld?.get(index.getX(i)) ?? index.getX(i);
  for (let i = 0; i < index.count; i += 3) {
    const a = at(i), b = at(i+1), c = at(i+2);
    if (discard[a] && discard[b] && discard[c]) continue;
    // Preserve per-corner UVs on the sleeve. Weld only for topology,
    // then give coincident corners the same position and skin weights.
    if (reverse) faces.push(c, b, a);
    else faces.push(index.getX(i), index.getX(i+1), index.getX(i+2));
    if (!(discard[a] || discard[b] || discard[c])) continue;
    for (let k = 0; k < 3; k++) {
      const u = at(i+k), v = at(i+(k+1)%3);
      if (!discard[u] || !discard[v]) continue;
      if (!edges.delete(v*n+u)) edges.set(u*n+v, u);
    }
  }
  // Follow actual mesh connectivity. At the thumb two neighboring
  // vertices can have the opposite order in a polar projection.
  const next = new Map<number, number>();
  for (const [edge, u] of edges) next.set(u, edge % n);
  const rim: number[] = [];
  const first = next.keys().next().value;
  let cursor = first;
  while (cursor !== undefined && next.has(cursor)) {
    rim.push(cursor);
    const following = next.get(cursor);
    next.delete(cursor);
    cursor = following;
  }
  if (rim.length < 3 || next.size || cursor !== first) throw new Error("Expected a single closed wrist loop");
  return { faces, rim };
}

type Ring = { index: number; angle: number }[];

// Join two differently sampled loops, advancing the nearer angular edge.
// The last triangle in each strip wraps to the first vertex of the loop.
function stitch(faces: number[], lower: Ring, upper: Ring) {
  let i = 0, j = 0;
  while (i < lower.length || j < upper.length) {
    const a = lower[(i + lower.length - 1) % lower.length].index;
    const b = upper[(j + upper.length - 1) % upper.length].index;
    if (j === upper.length || (i < lower.length && lower[i].angle < upper[j].angle)) {
      faces.push(a, lower[i++].index, b);
    } else faces.push(a, upper[j++].index, b);
  }
}

// The figurine's left fingers share webbing. Retarget the separated right
// digits to the left chains and sew them into the body in bind space. Both
// material groups use the same vertices and weights at the seam.
export function bindWave(model: Object3D) {
  const body = model.getObjectByName("Body") as SkinnedMesh;
  const source = model.getObjectByName("WavingHand") as SkinnedMesh;
  const original = body.material;
  const visible = source.visible;
  const mesh = body.geometry;
  mesh.setAttribute("handPosition", new Float32BufferAttribute(mesh.attributes.position.count * 3, 3));
  const leftCount = joinHand(body, source, "Left");
  const handCount = leftCount + joinHand(body, source, "Right");
  // Paint across the seam in bind space so the material boundary cannot
  // slide off the wrist as the hand rotates or the forearm shortens.
  const positions = mesh.attributes.position;
  const weight = new Float32BufferAttribute(positions.count, 1);
  const point = new Vector3();
  for (const side of ["Left", "Right"]) {
    const wrist = body.skeleton.bones.findIndex(b => b.name === "mixamorig" + side + "Hand");
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(body.skeleton.boneInverses[wrist]);
      if (point.lengthSq() > .06 ** 2) continue;
      weight.setX(i, MathUtils.smoothstep(point.y, -.052, -.015) * (1 - MathUtils.smoothstep(point.y, -.002, .032)));
    }
  }
  mesh.setAttribute("wristWeight", weight);
  const fabricCount = mesh.index!.count - handCount;
  mesh.clearGroups();
  mesh.addGroup(0, fabricCount, 0);
  mesh.addGroup(fabricCount, handCount, 1);
  body.material = [original as Material, source.material as Material];
  source.visible = false;
  return {
    dispose() {
      body.material = original;
      source.visible = visible;
    },
  };
}

// Cut and bridge the body in bind space. Each pass only removes triangles
// on its own side and appends a contiguous group of skin triangles.
function joinHand(body: SkinnedMesh, source: SkinnedMesh, side: "Left" | "Right") {
  const mirror = side === "Left";
  const mesh = body.geometry;
  const arm = mesh.attributes;
  const joint = body.skeleton.bones.findIndex(b => b.name === "mixamorig" + side + "Hand");
  const forearm = body.skeleton.bones.findIndex(b => b.name === side + "ForeArmSkin" || b.name === "mixamorig" + side + "ForeArm");
  const intoWrist = body.skeleton.boneInverses[joint];
  const back = intoWrist.clone().invert();
  const point = new Vector3(), radial = new Vector3();
  const trim = body.skeleton.bones.map(b => b.name.startsWith("mixamorig" + side + "Hand"));
  const offset = arm.position.count;
  // Weld duplicate vertices from both UV seams at the cut. Otherwise
  // each side of the seam would move to a different point on the ring.
  const weld = new Map<number, number>(), unique = new Map<string, number>();
  const discard = new Uint8Array(offset);
  for (let i = 0; i < offset; i++) {
    point.fromBufferAttribute(arm.position, i).applyMatrix4(intoWrist);
    if (trim[arm.skinIndex.getX(i)] || (point.lengthSq() < .042 ** 2 && point.y > -.020)) discard[i] = 1;
    // The old cuff gave some of the forearm up to 50% hand influence.
    // Remove that early bend or the last row folds back over the bridge.
    if (!discard[i] && point.y < 0 && point.lengthSq() < .05 ** 2) {
      arm.skinIndex.setXYZW(i, forearm, 0, 0, 0);
      arm.skinWeight.setXYZW(i, 1, 0, 0, 0);
    }
    if (discard[i] && point.lengthSq() < .042 ** 2) {
      const key = point.toArray().join(",");
      const duplicate = unique.get(key);
      if (duplicate === undefined) unique.set(key, i);
      else weld.set(i, duplicate);
    }
  }
  const sleeve = cut(mesh.index!, discard, false, weld);
  const geometry = source.geometry.clone();
  const { position, skinIndex, handPosition } = geometry.attributes;
  const index = geometry.index!;
  const cuff = new Uint8Array(position.count);
  for (let i = 0; i < position.count; i++) cuff[i] = Number(handPosition.getY(i) < .008);
  const palm = cut(index, cuff, mirror);
  const right = source.skeleton.bones.findIndex(bone => bone.name === "mixamorigRightHand");
  const frame = source.skeleton.boneInverses[right];
  const remap = source.skeleton.bones.map(bone =>
    body.skeleton.bones.findIndex(b => b.name === bone.name.replace("Right", side)));
  const { smoothstep } = MathUtils;
  const thumb = source.skeleton.bones.map(bone => bone.name.startsWith("mixamorigRightHandThumb"));
  // Centers across the knuckles in the plane of the palm (mm). The
  // donor hand was sculpted for a pinch with prominent bent joints.
  const profiles: Record<string, [number, number, number, number, number, number]> = {
    // transverse center, splay, MCP, PIP, DIP, left fingertip correction
    Index: [-15.9, .024, 70, 94, 114, -2],
    Middle: [.2, .049, 72, 98, 119, 4],
    Ring: [16, .049, 68, 94, 114, 5.5],
    Pinky: [29.6, .059, 65, 84, 100, 7],
  };
  const knuckles = Object.values(profiles);
  const digits = source.skeleton.bones.map(bone => profiles[bone.name.slice(18, -1)]);
  const axis = new Vector3(0, 1, 0);

  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(frame).applyAxisAngle(axis, .475).multiplyScalar(1000);
    const { x, y, z } = point;
    const profile = digits[skinIndex.getX(i)];
    if (profile) {
      const [across, slope, root, mid, last, length] = profile;
      const center = across + slope * (y - 80);
      // Carve the shafts between joints. Preserve the distal pads and
      // the leading edge of the index that makes contact with switches.
      const base = smoothstep(y, root + 1, root + 11);
      const distal = smoothstep(y, mid, last + 2);
      const pip = Math.exp(-(((y - mid) / 4.9) ** 2));
      const dip = Math.exp(-(((y - last) / 3.6) ** 2));
      point.z += (z - center) * base * (-.105 - .029 * pip + .016 * dip + .114 * distal);
      const back = 1 - smoothstep(x, 1, 7);
      point.x += base * back * (.52 - .62 * pip - .68 * dip) * (1 - smoothstep(y, last, last + 5));
      if (mirror) point.y += length * distal;
    }
    // Sculpt the four metacarpal heads and the fine extensor ridges
    // leading to them. Fall off across the web rather than displacing
    // each finger as a separate piece at its base.
    if (y > 12 && y < 88 && x < 4) {
      const dorsal = 1 - smoothstep(x, -9, 4);
      const fan = smoothstep(y, 12, 68);
      for (const [across, , root] of knuckles) {
        const d = z - across * (.39 + .61 * fan);
        const prominence = Math.exp(-((d / 5.6) ** 2 + ((y - root + 3) / 7) ** 2));
        const tendon = Math.exp(-((d / 2.9) ** 2 + ((y - 47) / 15) ** 2));
        point.x -= dorsal * (1.46 * prominence + .58 * tendon);
      }
    }
    // The palm has a hollow between two pads, with a fuller thumb
    // side. Ease the sudden flare from the cylindrical donor wrist.
    if (y < 65) {
      // Ease the wrist into the thenar and hypothenar pads with an
      // oval section. The donor has a big step at the palm heel.
      if (y < 35) {
        const taper = smoothstep(y, 7, 34);
        const width = 18.1 + .042 * Math.max(0, y - 7) ** 2;
        const radius = Math.hypot(x, z);
        point.z *= MathUtils.lerp(width / radius, 1, taper);
        point.x *= MathUtils.lerp(16.6 / radius, 1, taper);
      }
      const hollow = Math.exp(-(((z - 3) / 12) ** 2 + ((y - 42) / 14) ** 2));
      const pad = Math.exp(-(((z + 14) / 8) ** 2 + ((y - 35) / 16) ** 2));
      point.x += smoothstep(x, 2, 12) * (1.9 * pad - 2.3 * hollow);
    }
    point.multiplyScalar(.001).applyAxisAngle(axis, -.475);
    // Lower the interdigital folds relative to the finger pads.
    point.y -= (mirror ? .004 : .002) * smoothstep(point.y, .028, .072) * (1 - smoothstep(point.y, .076, .11));
    if (mirror) point.z *= -1;

    // Lengthen the distal thumb slightly beyond the dense web.
    if (mirror && thumb[skinIndex.getX(i)]) point.y += .005 * smoothstep(point.y, .058, .082);
    point.applyMatrix4(back);
    position.setXYZ(i, point.x, point.y, point.z);
    for (let j = 0; j < 4; j++) {
      const k = remap[skinIndex.getComponent(i, j)];
      skinIndex.setComponent(i, j, k < 0 ? joint : k);
    }
  }
  // Relax the high-frequency ridges on the digit pads. Keep this in
  // bind space, so joint animation never has to smooth a posed mesh.
  const sums = new Float32Array(position.count * 3);
  const degree = new Uint8Array(position.count);
  for (const i of index.array) degree[i]++;
  for (let pass = 0; pass < (mirror ? 4 : 3); pass++) {
    sums.fill(0);
    for (let k = 0; k < index.count; k++) {
      const i = index.getX(k), j = index.getX(k % 3 === 2 ? k-2 : k+1);
      sums[i*3] += position.getX(j);
      sums[i*3+1] += position.getY(j);
      sums[i*3+2] += position.getZ(j);
    }
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      const scale = .7 / degree[i];
      position.setXYZ(i, point.x * .3 + sums[i*3] * scale, point.y * .3 + sums[i*3+1] * scale,
        point.z * .3 + sums[i*3+2] * scale);
    }
  }
  geometry.deleteAttribute("normal");
  // Reflection reverses winding. The retained palm indices were flipped
  // by cut(), so compute the matching outward normals on those faces.
  geometry.setIndex(palm.faces);
  geometry.computeVertexNormals();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(intoWrist);
    if (mirror) point.z *= -1;
    radial.fromBufferAttribute(handPosition, i).lerp(point, 1 - smoothstep(point.y, .072, .09));
    handPosition.setXYZ(i, radial.x, radial.y, radial.z);
  }

  // A narrow intermediate loop distributes flexion through the wrist.
  const middle = offset + position.count;
  const count = middle + sleeve.rim.length;
  for (const [name, old] of Object.entries(mesh.attributes)) {
    const array = old.array;
    const ArrayType = array.constructor as new (size: number) => typeof array;
    const combined = new BufferAttribute(new ArrayType(count * old.itemSize), old.itemSize, old.normalized);
    // GLTFLoader can interleave packed colors and joint attributes.
    for (const [source, start] of [[old, 0], [geometry.attributes[name], offset]] as const) {
      if (!source) continue;
      for (let i = 0; i < source.count; i++) {
        for (let j = 0; j < source.itemSize; j++) {
          combined.setComponent(start+i, j, source.getComponent(i, j));
        }
      }
    }
    mesh.setAttribute(name, combined);
  }
  // All attributes were deinterleaved into BufferAttributes above.
  const attrs = mesh.attributes as Record<string, BufferAttribute>;
  function angleAt(i: number) {
    point.fromBufferAttribute(attrs.position, i).applyMatrix4(intoWrist);
    return Math.atan2(point.x, point.z);
  }
  function vertex(i: number, angle: number, y: number, radius: number, flex: number) {
    radial.set(Math.sin(angle), 0, Math.cos(angle));
    point.copy(radial).multiplyScalar(radius);
    point.y = y;
    attrs.handPosition.setXYZ(i, point.x, point.y, mirror ? -point.z : point.z);
    point.applyMatrix4(back);
    radial.transformDirection(back);
    attrs.position.setXYZ(i, point.x, point.y, point.z);
    attrs.normal.setXYZ(i, radial.x, radial.y, radial.z);
    attrs.skinIndex.setXYZW(i, joint, forearm, 0, 0);
    attrs.skinWeight.setXYZW(i, flex, 1-flex, 0, 0);
    return { index: i, angle };
  }
  // Smooth angular spacing without reordering any topological neighbors.
  function ring(rim: number[], start: number, y: number, radius: number, flex: number) {
    const angles = rim.map(i => angleAt(start+i));
    const step = 2 * Math.PI / angles.length;
    const sign = Math.sign(angles.reduce((sum, a, i) => sum + Math.sin(angles[(i+1)%angles.length] - a), 0));
    const phase = angles.map((a, i) => a - sign * step * i);
    const mean = Math.atan2(phase.reduce((s,a) => s + Math.sin(a), 0), phase.reduce((s,a) => s + Math.cos(a), 0));
    return rim.map((i, k) => {
      const angle = mean + sign * step * k;
      return vertex(start+i, Math.atan2(Math.sin(angle), Math.cos(angle)), y, radius, flex);
    });
  }
  const lower = ring(sleeve.rim, 0, -.013, mirror ? .018 : .0165, 0);
  for (const [i, shared] of weld) {
    for (const attr of [attrs.position, attrs.normal, attrs.skinIndex, attrs.skinWeight]) {
      attr.copyAt(i, attr, shared);
    }
  }
  const bend = lower.map(({angle}, i) => vertex(middle+i, angle, -.005, .0176, .48));
  const upper = ring(palm.rim, offset, .003, .0174, .87);
  // Blend the proximal palm into the last loop. Match both the surface
  // normals and the weight gradient so flexion does not leave a hard rim.
  for (let i = offset; i < middle; i++) {
    point.fromBufferAttribute(attrs.position, i).applyMatrix4(intoWrist);
    if (point.y < .006 || point.y > .024) continue;
    const flex = smoothstep(point.y, .003, .024);
    radial.set(point.x, 0, point.z).transformDirection(back);
    point.fromBufferAttribute(attrs.normal, i).lerp(radial, .83 * (1 - flex)).normalize();
    attrs.normal.setXYZ(i, point.x, point.y, point.z);
    if (attrs.skinIndex.getX(i) === joint && attrs.skinWeight.getX(i) > .999) {
      const share = .13 * (1 - flex);
      attrs.skinIndex.setXYZW(i, joint, forearm, 0, 0);
      attrs.skinWeight.setXYZW(i, 1 - share, share, 0, 0);
    }
  }
  for (const loop of [lower, bend, upper]) loop.sort((a, b) => a.angle - b.angle);
  const faces = sleeve.faces;
  const before = faces.length;
  stitch(faces, lower, bend);
  stitch(faces, bend, upper);
  for (const i of palm.faces) faces.push(offset+i);
  mesh.setIndex(faces);
  geometry.dispose();
  return faces.length - before;
}
