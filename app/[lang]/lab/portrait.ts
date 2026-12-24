import type { Travel } from "./travel";
import { softenKnees } from "./trousers";
import { Bone, Float32BufferAttribute, MathUtils, type Matrix4, NoColorSpace, Vector3, RepeatWrapping, type Mesh, type MeshStandardMaterial, type Object3D, type SkinnedMesh, type Vector2 } from "three";
import { detailHand, epidermis, wristBlend, wristVarying, wristVertex } from "./hand";
import { randomStream, surface } from "./workshop-model";

// One mipmapped tile for fine arm hair, skin pigmentation and spun yarn.
// The independent R/G/B masks can be sampled at different physical scales.
function surfaceDetail() {
  const random = randomStream();
  const map = surface(512, 512, c => {
    c.fillStyle = "black";
    c.fillRect(0, 0, 512, 512);
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 1650; i++) {
      const x = 512 * random(), y = 512 * random();
      const length = 6 + 15 * random(), slant = 18 * random() - 3;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + length * .64, y + slant * .2 - 3, x + length, y + slant);
      c.lineWidth = .55 + random();
      c.strokeStyle = "rgba(255,0,0," + (.08 + .34 * random()) + ")";
      c.stroke();
    }
    for (let i = 0; i < 2100; i++) {
      const x = 512 * random(), y = 512 * random();
      const radius = .7 + 3.8 * random() ** 3;
      c.fillStyle = "rgba(0,255,0," + (.06 + .27 * random()) + ")";
      c.beginPath();
      c.ellipse(x, y, radius, radius * .81, random() * Math.PI, 0, 2 * Math.PI);
      c.fill();
    }
    for (let i = 0; i < 4800; i++) {
      const x = 512 * random(), y = 512 * random();
      c.fillStyle = "rgba(0,0,255," + (.08 + .49 * random()) + ")";
      c.fillRect(x, y, 3 + 11 * random(), .7 + 1.6 * random());
    }
    // A second, softer scale of pigmentation survives the mobile mip
    // levels. Wrap the patches at the edges of the repeating tile.
    for (let i = 0; i < 110; i++) {
      const x = 512 * random(), y = 512 * random(), r = 11 + 19 * random();
      const tint = c.createRadialGradient(0, 0, 0, 0, 0, r);
      tint.addColorStop(0, "rgba(0,255,0,.14)");
      tint.addColorStop(1, "rgba(0,255,0,0)");
      c.fillStyle = tint;
      for (const dx of [x, x < 256 ? x + 512 : x - 512]) {
        for (const dy of [y, y < 256 ? y + 512 : y - 512]) {
          if (dx < -r || dy < -r || dx > 512 + r || dy > 512 + r) continue;
          c.setTransform(1, 0, 0, 1, dx, dy);
          c.fillRect(-r, -r, 2 * r, 2 * r);
        }
      }
    }
    c.resetTransform();
  });
  map.colorSpace = NoColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  return map;
}

// Lengthen the sleeves on the local geometry created by detailHand.
// Slide the cuffs along each humerus in bind space. Fade out before the
// elbow and across the shoulder so both joints retain their full motion.
function fitSleeves(body: SkinnedMesh) {
  const { position, normal, skinIndex, skinWeight } = body.geometry.attributes;
  const point = new Vector3();
  for (const side of ["Right", "Left"]) {
    const index = body.skeleton.bones.findIndex(b => b.name === "mixamorig" + side + "Arm");
    const toArm = body.skeleton.boneInverses[index];
    const fromArm = toArm.clone().invert();
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) !== index) continue;
      point.fromBufferAttribute(position, i).applyMatrix4(toArm);
      const weight = MathUtils.smoothstep(point.y, .008, .052)
        * (1 - MathUtils.smoothstep(point.y, .056, .102)) * skinWeight.getX(i);
      // Taper the upper arm under the rolled sleeve. The original toy
      // has a short hinge which pinches when the arm reaches across the desk.
      if (side === "Right" && point.y > .042) {
        const radius = Math.hypot(point.x,point.z);
        const taper = MathUtils.smoothstep(point.y,.042,.057) * (1 - MathUtils.smoothstep(point.y,.067,.098));
        const ratio = MathUtils.lerp(1, .024 / Math.max(radius,.001), taper * .74);
        point.x *= ratio;
        point.z *= ratio;
      }
      point.y += (side === "Right" ? .008 : .006) * weight;
      point.x *= 1 + .04 * weight;
      point.z *= 1 + .04 * weight;
      point.applyMatrix4(fromArm);
      position.setXYZ(i, point.x, point.y, point.z);
    }
  }
  // Center the skin weights on the joint. An early handoff to the
  // forearm would pull the skin backwards past the point of the elbow
  // as the wrist folds up to support the cheek.
  const elbow = body.skeleton.bones.findIndex(b => b.name === "mixamorigLeftForeArm");
  const upper = body.skeleton.bones.findIndex(b => b.name === "mixamorigLeftArm");
  const right = body.skeleton.bones.findIndex(b => b.name === "mixamorigRightForeArm");
  const shoulder = body.skeleton.bones.findIndex(b => b.name === "mixamorigRightArm");
  const palm = body.skeleton.bones.findIndex(b => b.name === "mixamorigRightHand");
  const toForearm = body.skeleton.boneInverses[right];
  const fromForearm = toForearm.clone().invert();
  const radial = new Vector3(), original = new Vector3();
  for (let i = 0; i < position.count; i++) {
    const bone = skinIndex.getX(i);
    if (bone === right || bone === shoulder || bone === palm) {
      point.fromBufferAttribute(position, i).applyMatrix4(toForearm);
      if (point.y < -.036 || point.y > .12) continue;
      // Spread the twist of the reaching arm across the elbow instead of
      // gathering the skin into a tight ring at the point of the bend.
      if (point.y < .039) {
        const fraction = MathUtils.smoothstep(point.y, -.035, .039);
        skinIndex.setXYZW(i, right, shoulder, 0, 0);
        skinWeight.setXYZW(i, fraction, 1 - fraction, 0, 0);
      }
      // Blend the off-centre forearm into the upper arm, carrying the
      // surface normals with it so the old bulge doesn't catch the light.
      const envelope = MathUtils.smoothstep(point.y, -.036, -.014) * (1 - MathUtils.smoothstep(point.y, .025, .058));
      const radius = MathUtils.lerp(.026, .022, MathUtils.smoothstep(point.y, -.009, .038));
      const scale = MathUtils.lerp(1, radius / Math.max(.001, Math.hypot(point.x,point.z)), .89 * envelope);
      radial.set(point.x, .0018, point.z).transformDirection(fromForearm);
      original.fromBufferAttribute(normal, i).lerp(radial, .83 * envelope).normalize();
      normal.setXYZ(i, original.x, original.y, original.z);
      // Taper both materials through the shared ring before the palm.
      const taper = MathUtils.smoothstep(point.y, .026, .085) * (1 - MathUtils.smoothstep(point.y, .088, .12));
      point.x *= scale * (1 - .17 * taper);
      point.z *= scale * (1 - .17 * taper);
      point.applyMatrix4(fromForearm);
      position.setXYZ(i, point.x, point.y, point.z);
      continue;
    }
    if (skinIndex.getX(i) !== elbow && skinIndex.getX(i) !== upper) continue;
    point.fromBufferAttribute(position, i).applyMatrix4(body.skeleton.boneInverses[elbow]);
    if (point.y < -.039 || point.y > .024) continue;
    const fraction = MathUtils.smoothstep(point.y, -.021, .022);
    skinIndex.setXYZW(i, elbow, upper, 0, 0);
    skinWeight.setXYZW(i, fraction, 1 - fraction, 0, 0);
  }
}

// The scan froze the drape of a standing figure into the shirt: a placket
// under the crew neck, knots over the stomach, deep creases at the waist.
// Unroll the torso around its axis, keep the outermost layer of cloth,
// iron that flat and lay every vertex back onto it. Neighbours in a crease
// also hang on different bones, so their weights are evened out as well.
// Relax the creases over the shoulders in place, each point towards its
// neighbours and back out again, so the slope from neck to arm survives.
function relaxShoulders(body: SkinnedMesh, points: Vector3[], hold: (p: Vector3) => number) {
  const { position, normal } = body.geometry.attributes, index = body.geometry.index!;
  const welded = new Map<string, number>(), at: number[] = [], spots: Vector3[] = [], sides: Vector3[] = [];
  points.forEach((p, i) => {
    const key = p.toArray().map(n => Math.round(n * 20)).join();
    if (!welded.has(key)) { welded.set(key, spots.length); spots.push(p.clone()); sides.push(new Vector3()); }
    at[i] = welded.get(key)!;
    sides[at[i]].add(new Vector3().fromBufferAttribute(normal, i));
  });
  const near = spots.map(() => new Set<number>());
  for (let i = 0; i < index.count; i += 3) for (let k = 0; k < 3; k++) {
    const a = at[index.getX(i + k)], b = at[index.getX(i + (k + 1) % 3)];
    if (a !== b) { near[a].add(b); near[b].add(a); }
  }
  const amount = spots.map(hold), busy = amount.flatMap((n, i) => n > .002 && near[i].size ? [i] : []);
  const spread = (from: Vector3[], strength: number) => {
    const next = busy.map(i => {
      const mean = new Vector3();
      for (const j of near[i]) mean.add(from[j]);
      return mean.divideScalar(near[i].size).sub(from[i]).multiplyScalar(strength * amount[i]).add(from[i]);
    });
    busy.forEach((i, k) => from[i].copy(next[k]));
  };
  for (const side of sides) side.normalize();
  for (let pass = 0; pass < 60; pass++) {
    spread(spots, .6);
    spread(spots, -.61);
    if (pass % 3 === 0) spread(sides, .8);
  }
  const own = new Vector3(), toLocal = (body.userData.fabricRest as Matrix4).clone().invert();
  points.forEach((p, i) => {
    if (amount[at[i]] < .002) return;
    p.copy(spots[at[i]]);
    own.copy(p).multiplyScalar(.001).applyMatrix4(toLocal);
    position.setXYZ(i, own.x, own.y, own.z);
    own.copy(sides[at[i]]).normalize();
    normal.setXYZ(i, own.x, own.y, own.z);
  });
}

function ironShirt(body: SkinnedMesh) {
  // Rounded weights that miss a sum of one move a vertex by millimetres.
  const precise = (name: string, size: number) => {
    const from = body.geometry.attributes[name], to = new Float32BufferAttribute(from.count * size, size);
    for (let i = 0; i < from.count; i++) for (let k = 0; k < size; k++) to.setComponent(i, k, from.getComponent(i, k));
    body.geometry.setAttribute(name, to);
    return to;
  };
  const position = precise("position", 3), normal = precise("normal", 3), skinWeight = precise("skinWeight", 4), { skinIndex } = body.geometry.attributes;
  const rest = body.userData.fabricRest as Matrix4, toLocal = rest.clone().invert();
  const columns = 72, rows = 48, low = 330, step = 6, middle = 2;
  const points = Array.from({ length: position.count }, (_, i) =>
    new Vector3().fromBufferAttribute(position, i).applyMatrix4(rest).multiplyScalar(1000));
  const place = (p: Vector3) => [(Math.atan2(p.x, p.z - middle) / (2 * Math.PI) + .5) * columns, (p.y - low) / step];
  const sheet = new Float32Array(columns * rows), count = new Float32Array(columns * rows), pull = new Map<number, Float32Array>();
  // A trace of an arm or a thigh is enough to ripple the print. The front of
  // the shirt follows the trunk alone.
  const { bones } = body.skeleton, find = (name: string) => bones.findIndex(b => b.name === "mixamorig" + name);
  const trunk = bones.map((bone, i) => /Shoulder|Arm|Hand/.test(bone.name) ? find("Spine2") : /Leg|Thigh|Shin|Foot|Toe/.test(bone.name) ? find("Hips") : /Neck|Head/.test(bone.name) ? find("Spine2") : i);
  // How far above the seam of the neckband a point lies.
  const seam = (p: Vector3) => p.y - 599 + .464 * p.z;
  relaxShoulders(body, points, p => MathUtils.smoothstep(p.y, 430, 470) * (1 - MathUtils.smoothstep(Math.abs(p.x), 84, 108)) * (1 - MathUtils.smoothstep(seam(p), -9, -3)));
  points.forEach((p, i) => {
    if (Math.abs(p.x) > 104 || seam(p) > -4) return;
    const [u, v] = place(p).map(Math.round), r = Math.hypot(p.x, p.z - middle);
    if (v < 0 || v >= rows || r < 40) return;
    const at = v * columns + u % columns;
    sheet[at] = Math.max(sheet[at], r);
    count[at]++;
    for (let k = 0; k < 4; k++) {
      const bone = trunk[skinIndex.getComponent(i, k)], weight = skinWeight.getComponent(i, k);
      if (!weight) continue;
      if (!pull.has(bone)) pull.set(bone, new Float32Array(columns * rows));
      pull.get(bone)![at] += weight;
    }
  });
  // Average over the neighbourhood. Radii skip the cells no vertex fell into.
  // The kernel is a product of one curve around the body and one along it, so
  // blur the rows first and then the columns.
  function iron(cloth: Float32Array, across: number, up: number, gaps: boolean) {
    const curve = (reach: number) => Array.from({ length: 2 * reach + 1 }, (_, i) => 1 - ((i - reach) / (reach + 1)) ** 2);
    const around = curve(across), along = curve(up);
    const sums = new Float64Array(cloth.length), totals = new Float64Array(cloth.length);
    for (let v = 0; v < rows; v++) for (let u = 0; u < columns; u++) {
      const at = v * columns + u;
      for (let a = -across; a <= across; a++) {
        const value = cloth[v * columns + (u + a + columns) % columns];
        if (gaps && !value) continue;
        sums[at] += value * around[a + across]; totals[at] += around[a + across];
      }
    }
    for (let v = 0; v < rows; v++) for (let u = 0; u < columns; u++) {
      let sum = 0, total = 0;
      for (let b = Math.max(-up, -v); b <= Math.min(up, rows - 1 - v); b++) {
        const at = (v + b) * columns + u;
        sum += sums[at] * along[b + up]; total += totals[at] * along[b + up];
      }
      cloth[v * columns + u] = total ? sum / total : 0;
    }
  }
  for (let pass = 0; pass < 3; pass++) iron(sheet, 3, 7, true);
  const hangs = [...pull];
  for (const cloth of [count, ...pull.values()]) for (let pass = 0; pass < 3; pass++) iron(cloth, 4, 10, false);
  const sample = (cloth: Float32Array, u: number, v: number) => {
    v = MathUtils.clamp(v, 0, rows - 1.001);
    const a = Math.floor(u), b = Math.floor(v), at = (x: number, y: number) => cloth[y * columns + (x + columns) % columns];
    return MathUtils.lerp(MathUtils.lerp(at(a, b), at(a + 1, b), u - a), MathUtils.lerp(at(a, b + 1), at(a + 1, b + 1), u - a), v - b);
  };
  const radius = (u: number, v: number) => sample(sheet, u, v);
  const facing = new Vector3(), own = new Vector3(), flat = new Vector3();
  points.forEach((p, i) => {
    // The flat of the chest can be pressed up to the neckband. Around the
    // sides that would square off the slope of the shoulders into a hump.
    const front = MathUtils.smoothstep((p.z - middle) / Math.hypot(p.x, p.z - middle), .5, .85);
    const top = MathUtils.lerp(1 - MathUtils.smoothstep(p.y, 478, 532), 1 - MathUtils.smoothstep(seam(p), -34, -8), front);
    const press = MathUtils.smoothstep(p.y, 362, 384) * (1 - MathUtils.smoothstep(Math.abs(p.x), 78, 100)) * top;
    if (press < .002) return;
    const [u, v] = place(p), angle = (u / columns - .5) * 2 * Math.PI, r = radius(u, v);
    const turn = (radius(u + 1, v) - radius(u - 1, v)) * columns / (4 * Math.PI) / r, rise = (radius(u, v + 1) - radius(u, v - 1)) / (2 * step);
    const sin = Math.sin(angle), cos = Math.cos(angle);
    facing.set(sin - turn * cos, -rise, cos + turn * sin).normalize();
    own.fromBufferAttribute(normal, i).lerp(facing, press).normalize();
    flat.set(sin * r, p.y, middle + cos * r).lerp(p, 1 - press).multiplyScalar(.001).applyMatrix4(toLocal);
    position.setXYZ(i, flat.x, flat.y, flat.z);
    normal.setXYZ(i, own.x, own.y, own.z);
    const share = new Map<number, number>(), crowd = Math.max(.0001, sample(count, u, v));
    for (const [bone, cloth] of hangs) share.set(bone, press * sample(cloth, u, v) / crowd);
    for (let k = 0; k < 4; k++) {
      const bone = skinIndex.getComponent(i, k);
      share.set(bone, (share.get(bone) ?? 0) + (1 - press) * skinWeight.getComponent(i, k));
    }
    // Only four bones fit. Take the fifth off all of them, so a bone fades
    // out where it drops off the list instead of tearing the cloth.
    const ranked = [...share].sort((a, b) => b[1] - a[1]), spare = ranked[4]?.[1] ?? 0;
    const strongest = ranked.slice(0, 4).map(([bone, weight]) => [bone, weight - spare]), total = strongest.reduce((sum, [, weight]) => sum + weight, 0);
    for (let k = 0; k < 4; k++) {
      skinIndex.setComponent(i, k, strongest[k]?.[0] ?? 0);
      skinWeight.setComponent(i, k, (strongest[k]?.[1] ?? 0) / total);
    }
  });
}

// Isolate the arm's longitudinal skin scale from the joint hierarchy.
// Matching the solved length along the whole limb keeps the last few rows
// of skin at the wrist and elbow from folding over each other.
function segmentSkin(body: SkinnedMesh) {
  const { bones } = body.skeleton;
  const restore: (() => void)[] = [];
  for (const side of ["Right", "Left"]) for (const segment of ["Arm", "ForeArm"]) {
    const i = bones.findIndex(b => b.name === "mixamorig" + side + segment);
    const joint = bones[i];
    const shape = new Bone();
    shape.name = side + segment + "Skin";
    joint.add(shape);
    bones[i] = shape;
    restore.push(() => {
      bones[i] = joint;
      shape.removeFromParent();
    });
  }
  return () => { for (const reset of restore) reset(); };
}

// Store a local occlusion weight in the opaque pass's unused alpha.
// The short beard otherwise leaves striped screen-space shadows across
// the neck. Use a single broad key and jaw shadow across both meshes.
const neckLight = `
  vec3 base = (viewMatrix * napeFrame[3]).xyz;
  vec3 axis = (viewMatrix * jawFrame[3]).xyz - base;
  vec3 delta = -vViewPosition - base;
  float throatHeight = dot(delta,axis) / max(.00001, dot(axis,axis));
  vec3 radial = normalize(delta - throatHeight * axis);
  float key = smoothstep(-.44,.89,dot(radial,normalize(vec3(-.94,.3,.24))));
  float rimLight = pow(max(0., dot(radial,normalize(vec3(-.89,.3,-.18)))),3.);
  float falloff = (.50 + .50 * smoothstep(-.32,.36,throatHeight)) * (1. - .35 * smoothstep(.31,1.04,throatHeight));
  vec3 neckLight = vec3(.65,.281,.121) * (.49 + .78 * key) * falloff + rimLight * vec3(.52,.34,.19);
`;

// Costume adjustments for the seated pose and the close lens.
export function portrait(model: Object3D, gaze: Vector2, travel: Travel, phone: boolean) {
  const material = (name: string) => (model.getObjectByName(name) as Mesh).material as MeshStandardMaterial;
  const detail = surfaceDetail();
  const skin = detailHand(model.getObjectByName("WavingHand") as SkinnedMesh, model, detail);
  fitSleeves(model.getObjectByName("Body") as SkinnedMesh);
  ironShirt(model.getObjectByName("Body") as SkinnedMesh);
  const unbind = segmentSkin(model.getObjectByName("Body") as SkinnedMesh);
  // The seated correction moves the vertices in bind space. Keep the
  // original pattern coordinates so the pocket stays sewn to the fabric.
  const body = model.getObjectByName("Body") as SkinnedMesh;
  body.geometry.setAttribute("clothRest", body.geometry.attributes.position.clone());
  softenKnees(body);
  const cotton = material("Body");
  const heel = body.skeleton.bones.findIndex(b => b.name === "mixamorigLeftFoot");
  const toe = body.skeleton.bones.findIndex(b => b.name === "mixamorigLeftToeBase");
  cotton.color.setRGB(.78, .81, .835);
  cotton.roughness = .82;
  // Use bind-space coordinates so the weave and seams travel with the cloth.
  // In the close-up the ribbed neckline follows the flared neck opening.
  const neckFrames = {
    napeFrame: { value: model.getObjectByName("mixamorigNeck")!.matrixWorld },
    jawFrame: { value: model.getObjectByName("mixamorigHead")!.matrixWorld },
  };
  const frames = "uniform mat4 napeFrame, jawFrame;\n";
  const dress = cotton.onBeforeCompile.bind(cotton);
  cotton.customProgramCacheKey = () => phone ? "lab-body-phone" : "lab-body";
  cotton.onBeforeCompile = (shader, renderer) => {
    dress(shader, renderer);
    // Press the rubber into a flat contact patch after skinning. The
    // portrait mat starts beyond the toe, leaving the whole shoe on wood.
    shader.uniforms.soleLoad = { get value() { return MathUtils.smoothstep(travel.weights.notes, .82, .98); } };
    shader.vertexShader = wristVarying + "uniform float soleLoad; attribute float wristWeight; attribute vec3 clothRest;\n" + shader.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + wristVertex)
      .replace("#include <skinning_vertex>", `
        #include <skinning_vertex>
        if (soleLoad > 0. && (skinIndex.x == ${heel}.0 || skinIndex.x == ${toe}.0)) {
          vec3 point = (modelMatrix * vec4(transformed, 1.)).xyz;
          float surfaceY = .307 + ${phone ? "0." : ".00355 * smoothstep(-.334, -.32, point.x + .06 * point.z)"};
          vec3 up = vec3(modelMatrix[0].y, modelMatrix[1].y, modelMatrix[2].y);
          transformed += up * (soleLoad * clamp(surfaceY - point.y, 0., .006) / dot(up, up));
        }
      `)
      .replace("fabricTransform * vec4(position,", "fabricTransform * vec4(clothRest,");
    Object.assign(shader.uniforms, neckFrames);
    for (const side of ["Left", "Right"]) {
      shader.uniforms["upper" + side] = { value: model.getObjectByName("mixamorig" + side + "Arm")!.matrixWorld };
      shader.uniforms["elbow" + side] = { value: model.getObjectByName("mixamorig" + side + "ForeArm")!.matrixWorld };
    }
    shader.uniforms.skinDetail = { value: detail };
    shader.fragmentShader = wristVarying + frames + "uniform mat4 upperLeft, upperRight, elbowLeft, elbowRight;\n" + shader.fragmentShader
      .replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        // Keep high-frequency weave in bind space. The stitch lines and
        // folds need to deform with each joint, especially the lifted knee.
        float cuff = smoothstep(78.,81.,p.y - .1 * (p.z - 18.));
        float cloth = (1. - smoothstep(304.,338.,p.y)) * cuff * (1. - smoothstep(125.,150.,x));
        // Bind the extended right cuff to the upper arm. The atlas crosses from
        // cotton into the skin island in a few places on the rolled lip.
        float axilla = .63 * (x - 97.) - .77 * (p.y - 541.);
        float across = .77 * (x - 97.) + .63 * (p.y - 541.);
        float rollHem = axilla - 46. + .04 * across + .9 * sin(.06 * p.z);
        float lip = smoothstep(88.,106.,-p.x) * (1. - smoothstep(7.,9.,rollHem));
        diffuseColor.rgb = mix(diffuseColor.rgb, teeColor, lip * smoothstep(.035,.115,warm));
        warm *= 1. - lip;
        // The scan bakes a black collar and its shadow into the shoulders.
        // Dye that whole yoke, so a coloured shirt stays one colour up to
        // the ribbing. The skin inside the neckline is drawn further down.
        float yokeDye = smoothstep(-34.,-18.,p.y - 599. + .464 * p.z) * (1. - smoothstep(74.,104.,length(vec2(p.x,p.z * .94))));
        vec3 baseTee = topStyle == 3 ? texture2D(teePrint, vec2(.5, p.y / 183.)).rgb : teeColor;
        // The artwork reaches up into this area, so lay the print over the dye.
        diffuseColor.rgb = mix(diffuseColor.rgb, topStyle > 0 ? printColor : baseTee, yokeDye);
        warm *= 1. - yokeDye;
        // Warm lamp streaks are baked into the chest of the scan. Nothing
        // on the front panel is skin, so dye them back to the shirt.
        float panelFront = (1. - smoothstep(112.,134.,x)) * smoothstep(368.,384.,p.y) * (1. - smoothstep(596.,606.,p.y)) * smoothstep(-12.,2.,p.z) * (1. - yokeDye);
        // The bare inner arm hangs beside that panel, below the hem.
        panelFront *= 1. - smoothstep(0.,5.,rollHem) * smoothstep(-42.,-32.,across);
        diffuseColor.rgb = mix(diffuseColor.rgb, printColor, panelFront * smoothstep(.004,.03,warm));
        warm *= 1. - panelFront;
        float shirt = smoothstep(371.,401.,p.y) * (1. - smoothstep(.035,.115,warm));
        // The folds were drawn for black cotton, where they barely register.
        float pale = smoothstep(.02,.2,dot(teeColor, vec3(.3,.59,.11)));
        // The shared atlas contains baked shadows and highlights for
        // the original outfit. Ease that dye out of the crew neck jersey,
        // retaining the screen print and the shadow in the sleeve opening.
        float jerseyDye = clamp(.33 + 6. * src.g, .36, 1.36);
        diffuseColor.rgb *= mix(1., 1.08 / jerseyDye, shirt * (1. - yokeDye) * (1. - smoothstep(96.,135.,x)));
        vec2 textile = vec2(p.x + .69 * p.z, p.y - .32 * p.z);
        float nap = texture2D(skinDetail, textile / 109.).b - .065;

        // Topstitched cargo flap and side seam. Unroll the fabric over the
        // outer thigh so the pocket still wraps the leg in the seated pose.
        float along = p.y + .1 * p.z;
        float center = mix(75., 49., smoothstep(96., 268., p.y));
        float around = 43. * atan(p.z - 17., x - center);
        float outside = smoothstep(49.,78.,x) * cloth;
        // Keep the flap clear of the bend at 213 mm. The two rows of
        // stitching travel on either side of the raised outside seam.
        vec2 cargo = vec2(around - 3., along - 242.);
        float seam = abs(around + 2. + .82 * sin(.067 * along));
        vec2 panel = abs(cargo) - vec2(23., 18.);
        float border = length(max(panel + 3., vec2(0.))) + min(0., max(panel.x,panel.y) + 3.) - 3.;
        float flap = max(panel.x - .9, abs(cargo.y - 12. + .09 * abs(cargo.x)) - 6.8);
        float pleat = (1. - smoothstep(.1,1.75,abs(abs(cargo.x) - 5.))) * (1. - smoothstep(11.,14.,abs(cargo.y))) * step(0.,flap);
        float piping = min(max(seam, -border), min(abs(border), abs(flap)));
        float threadLine = 1. - smoothstep(.12,.71,abs(piping - 1.48));
        float tack = .68 + .32 * sin(2.5 * (along + around));
        float pocket = smoothstep(-1.,1.,-border) + .9 * smoothstep(-1.,1.,-flap);
        float welting = 1. - smoothstep(.10,.89,piping);
        float crease = .36 * sin(.31 * along + 2.4 * sin(.056 * around));
        crease *= exp(-.002 * (along - 149.) * (along - 149.));
        float turnUp = smoothstep(69.,75.,p.y) * (1. - smoothstep(96.,100.,p.y));
        float cuffEdge = 1. - smoothstep(.1,2.1,abs(p.y - 99.));
        // Bunch the canvas over the knee. Two crests run off at different
        // angles on either side of the seam, with an indentation between.
        float bias = along - 170. - 9. * sin(.033 * around + .8);
        float fold = (.58 * exp(-.012 * bias * bias) - .64 * exp(-.045 * (bias + 6.) * (bias + 6.)))
          * smoothstep(.3, .92, cos(around * .026 + .38)) * cloth;
        // Short diagonal folds fan out from the inside of the bent knee.
        // Keep the front of the stretched kneecap free of wrinkles.
        float compress = cloth * (1. - smoothstep(-11.,34.,p.z));
        float bend = along - 207. + .34 * (x - center);
        float bunch = exp(-.0011 * bend * bend) * sin(.255 * bend + sin(p.z * .058));
        float ridge = .78 * fold + .83 * compress * bunch
          + outside * (.38 * pocket - .31 * pleat - .19 * welting + .10 * tack * threadLine + .68 * crease);
        ridge += cloth * (.44 * turnUp - .66 * cuffEdge);
        vec3 twill = vec3(.292,.146,.057) * (.95 + .41 * (diffuseColor.r - .15));
        if (legStyle > 0) twill = diffuseColor.rgb;
        diffuseColor.rgb = mix(diffuseColor.rgb, twill * (1. + .35 * turnUp), cloth);
        // A short contact shadow below the projecting flap. Keep its
        // upper hinge flatter and light the rolled lower edge.
        float lowerFlap = 1. - smoothstep(7., 13., cargo.y);
        float flapShadow = (1. - smoothstep(.1,4.,flap)) * smoothstep(-.55,.6,flap) * lowerFlap;
        float rolledEdge = (1. - smoothstep(1.2,2.8,abs(flap + 1.9))) * step(flap,0.);
        ridge += outside * lowerFlap * (.42 * rolledEdge - .29 * flapShadow);
        diffuseColor.rgb *= 1. + outside * (.024 * pocket - .31 * welting + .37 * threadLine * tack - .72 * flapShadow + .23 * rolledEdge - .12 * pleat);

        // Sleeve cuff, armhole stitching and faint gathers at the underarm.
        float sleeve = smoothstep(65.,99.,x) * shirt;
        // Interlocking ribs track the arm in bind space. Fade them out
        // when the weave gets finer than the projected pixel footprint.
        float weft = p.y * 3.81 - 2.74 * x + p.z * 1.33;
        float resolved = 1. - smoothstep(1.8, 4.8, fwidth(weft));
        float ribbing = resolved * sin(weft + .62 * sin(p.z * 1.65 + x * 2.1));
        // Bias the diagonal thread toward the coarse canvas, leaving
        // the jersey with a finer, less reflective knit.
        float warp = .69 * weft + .82 * p.z - 1.46 * p.y;
        float thread = sin(warp) * (1. - smoothstep(1.9, 4., fwidth(warp)));
        float grain = .046 * ribbing + .48 * nap + cloth * .032 * thread;
        float yoke = -5.2 + .24 * across + .006 * p.z * p.z;
        float wrinkle = sin(.38 * axilla + .113 * across + sin(.115 * p.z));
        float rolls = sin(.21 * axilla + .08 * p.z + sin(.22 * across));
        float gathered = exp(-.0009 * (across + 6.) * (across + 6.));
        float stitch = min(abs(axilla - yoke),abs(axilla - 63.));
        float joinLine = 1. - smoothstep(.15,1.7,stitch);
        float needle = (1. - smoothstep(.14,.68,abs(stitch - 2.))) * step(.35,fract(.34 * (across + p.z)));
        float folds = (wrinkle * .74 + rolls * .89) * (.32 + .68 * gathered);
        float doubleSeam = 1. - smoothstep(.12,.83,abs(abs(rollHem) - 1.14));
        float hemTension = exp(-.007 * rollHem * rollHem);
        folds += hemTension * (.77 - doubleSeam * (1.52 - .66 * tack));
        ridge += sleeve * (folds * .2 - .65 * joinLine + .28 * needle);
        float shoulder = smoothstep(437.,493.,p.y) * (1. - smoothstep(548.,582.,p.y)) * smoothstep(6.,39.,p.z);
        ridge *= 1. - .8 * pale * shirt;
        diffuseColor.rgb *= 1. + .31 * ridge + sleeve * (.24 * needle - .18 * joinLine);
        float neckMask = (1. - smoothstep(40.,61.,length(vec2(p.x,p.z)))) * smoothstep(534.,551.,p.y);
        float wrist = smoothstep(202.,216., abs(p.x));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.514, .221, .107), wrist);
        float arm = smoothstep(99.,124.,x) * smoothstep(.05,.15,warm) * smoothstep(361.,400.,p.y);
        ${epidermis}
        // A second pass of longer hairs wraps once around the forearm.
        // Skew the grain toward the wrist and leave the palm side finer.
        float forearm = arm * smoothstep(-.09,.065,armPoint.x) * (1. - wristMix);
        float dorsal = smoothstep(-.07,.065,.47 * armPoint.y - .88 * armPoint.z);
        vec2 down = texture2D(skinDetail, vec2(.58 * skinUV.x, .5 * skinUV.y - .16 * skinUV.x)).rg;
        float hairMask = mix(.43, .21, wristMix) + forearm * (.08 + .22 * dorsal);
        pigment.r = mix(pigment.r, down.r, forearm * (.41 + .34 * dorsal));
        // The long extensor ridge narrows as the muscle gives way to
        // tendon. Break up its highlight with the fine skin relief.
        float span = .88 * armPoint.y + .47 * armPoint.z + .022 - .092 * armPoint.x;
        float width = mix(.069,.024,smoothstep(.025,.36,armPoint.x));
        float extensor = dorsal * (1. - smoothstep(0.,width,abs(span)));
        float pores = .62 * pigment.g + .38 * down.g - .04;
        float relief = .8 * extensor - .28 * pores - .13 * pigment.r;
        wristRoughness += forearm * (.32 * pores + .19 * pigment.r - .075 * extensor);
        float skinWeightMask = max(arm, wristMix);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.881,.952,1.083), arm * (1. - wrist));
        diffuseColor.rgb *= 1. + forearm * (.054 * extensor - pores * vec3(.23,.37,.43));
        roughnessFactor = mix(roughnessFactor, .94, cloth + .42 * shirt);
        roughnessFactor = mix(roughnessFactor, wristRoughness, skinWeightMask);
      `)
      .replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        normal = normalize(mix(normal, nonPerturbedNormal, max(max(neckMask,.91 * shirt),max(wrist, .91 * cloth))));
        // Follow both segments around the bend. A sphere at the joint
        // catches a ring of light even when the arm is almost straight.
        // Project onto each half-axis, then ease between the two normals
        // across the inside crease. Keep the fine skin relief below.
        float wrap = 0.;
        if (arm > 0.) {
          mat4 elbow = p.x < 0. ? elbowRight : elbowLeft;
          vec3 upperAxis = p.x < 0. ? upperRight[1].xyz : upperLeft[1].xyz;
          vec3 upperDir = normalize(mat3(viewMatrix) * upperAxis);
          vec3 lowerDir = normalize(mat3(viewMatrix) * elbow[1].xyz);
          vec3 joint = (-vViewPosition - (viewMatrix * elbow[3]).xyz) / length(elbow[0].xyz);
          vec3 above = joint - upperDir * min(0., dot(joint, upperDir));
          vec3 below = joint - lowerDir * max(0., dot(joint, lowerDir));
          float along = .5 * dot(joint, upperDir + lowerDir);
          vec3 radial = mix(above, below, smoothstep(-.018,.018,along));
          wrap = 1. - smoothstep(.039,.080,length(joint));
          normal = normalize(mix(normal, radial / max(.008,length(radial)), .78 * arm * wrap));
        }
        vec2 slope = clamp(vec2(dFdx(ridge),dFdy(ridge)),vec2(-.24),vec2(.24));
        normal = normalize(normal - vec3(slope, 0.) * (1.36 - .29 * cloth));
        normal.xy -= forearm * clamp(vec2(dFdx(relief),dFdy(relief)),vec2(-.085),vec2(.085));
        normal.xy += vec2(.018,-.022) * ribbing * (shirt + cloth);
        normal = normalize(normal);
      `)
      .replace("#include <metalnessmap_fragment>", `
        #include <metalnessmap_fragment>
        float opening = length(vec2(p.x, p.z * 1.04));
        float neckline = p.y - 599. + .464 * p.z;
        float neck = smoothstep(535., 549., p.y) * (1. - smoothstep(50.,61.,opening));
        float bound = 48. - opening;
        float blend = max(10. - abs(bound - neckline), 0.);
        float collarEdge = min(neckline, bound) - blend * blend * .025;
        float collarStitch = smoothstep(0.,.75,fract(.39 * p.x + .23 * p.z));
        float rib = 1. - smoothstep(.04, .54, abs(collarEdge + 6.));
        float collar = smoothstep(-10.,-8.,collarEdge) * (1. - smoothstep(-.3,.6,collarEdge));
        vec3 band = baseTee * mix(1., .74, pale) * (1. + .16 * cos(collarEdge) + (.85 * collarStitch - .55) * rib);
        diffuseColor.rgb = mix(diffuseColor.rgb, band, neck * collar);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.465,.194,.086), neck * smoothstep(-.4,.6,collarEdge));
      `)
      .replace("#include <opaque_fragment>", `
        // Broad diffuse bounce softens the baked-in folds at the knee.
        float grazing = 1. - max(0., dot(normal, normalize(vViewPosition)));
        vec3 bounce = diffuseColor.rgb * vec3(1.34,1.265,1.15);
        outgoingLight = mix(outgoingLight, bounce, cloth * .138);
        // The fine fibres catch a broad strip of sky along upward folds.
        float skylight = smoothstep(-.39,.91,dot(normal,normalize(vec3(-.48,.87,.09))));
        outgoingLight += (shirt * .035 + cloth * .098) * grazing * grazing * vec3(1.,.88,.79) * (.46 + skylight);
        outgoingLight *= 1. + cloth * (.29 * skylight - .139);
        // The inner panel folds back on itself in the deep seated pose.
        // Diffuse the grazing highlight across this compressed fabric.
        float lining = cloth * smoothstep(0.,18.,p.x) * (1. - smoothstep(-14., 8., p.z)) * smoothstep(153.,190.,p.y)
          * (1. - smoothstep(256.,302.,p.y));
        outgoingLight = mix(outgoingLight, twill * vec3(.62,.56,.53), lining * .9);
        // Make a clean break where the turned cuff meets the ribbed sock.
        float ankle = smoothstep(61.,67.,p.y) * (1. - cuff)
          * (1. - smoothstep(52.,65.,p.z));
        vec3 sock = vec3(.019,.014,.018) * (1. + .24 * sin(3.1 * p.x + .64 * p.z));
        outgoingLight = mix(outgoingLight, sock, ankle * .94);
        float hem = smoothstep(.015,.098,warm) * (1. - smoothstep(.135,.195,warm));
        float fleece = pow(max(0.,dot(normal,normalize(vec3(-.79,.63,.25)))), 2.);
        float bareCotton = shirt * (1. - smoothstep(.02,.09,max(diffuseColor.r, diffuseColor.g)));
        vec3 rim = vec3(.105,.099,.105) * (.21 + .79 * grazing) * fleece;
        // A broad fabric lobe keeps detail visible on the shadow side.
        // Tint reflected light from the tabletop under the sleeves.
        vec3 jersey = vec3(.034,.022,.019) * (.57 + .43 * skylight) * (1. + .65 * ridge);
        // Spread the narrow highlight on the shoulder across the jersey.
        // Retain the brighter silhouette at grazing angles.
        float shoulderLight = shoulder * smoothstep(.046,.14,outgoingLight.r) * (1. - grazing);
        outgoingLight = mix(outgoingLight, jersey, (.35 + .42 * shoulderLight) * bareCotton);
        outgoingLight += bareCotton * (.72 * rim + jersey * .31);
        outgoingLight *= 1. + bareCotton * (grain + .253 * ridge) + cloth * (.71 * grain + .095 * fold);
        outgoingLight *= mix(vec3(1.),vec3(1.02,.95,.82),bareCotton);
        // Let the fabric show through the ink along the raised folds.
        outgoingLight *= 1. + (shirt - bareCotton) * (.85 * grain - .077 + .053 * ridge);
        // A sharp crease beside the arm catches the lamp and reads as a stain
        // on dark cotton. Hold it near the brightness of the cloth around it.
        float clothLight = dot(outgoingLight, vec3(.3,.59,.11)), clothTone = dot(diffuseColor.rgb, vec3(.3,.59,.11));
        float glare = max(1., clothLight / (.018 + .82 * clothTone));
        outgoingLight = mix(outgoingLight, mix(outgoingLight / glare, diffuseColor.rgb * .9, .5 * smoothstep(1., 1.8, glare)), panelFront);
        outgoingLight *= 1. - .08 * hem;
        float exposed = smoothstep(.08,.16,warm) * smoothstep(361., 385., p.y);
        vec3 skin = diffuseColor.rgb * vec3(.96, 1.12, 1.12);
        // Soften the long reflection on the forearm, tapering into the hand.
        outgoingLight -= .39 * arm * (1. - wristMix) * (reflectedLight.directSpecular + reflectedLight.indirectSpecular);
        outgoingLight = mix(outgoingLight, skin, .16 * exposed);
        outgoingLight *= mix(vec3(1.),vec3(.999,1.045,1.067) * (.81 + .21 * skylight),arm);
        // Match the hand and arm at their overlap under a grazing light.
        outgoingLight = mix(outgoingLight, vec3(.514,.221,.107), .19 * wrist);
        float side = smoothstep(-.15,.72,dot(normal,normalize(vec3(-1.,.47,-.23))));
        outgoingLight += (exposed * vec3(.26,.12,.056) + bareCotton * vec3(.069,.048,.036))
          * side * (.09 + .91 * grazing);
        float softEdge = neck * smoothstep(-.4,.6,collarEdge);
        ${neckLight}
        outgoingLight = mix(outgoingLight, neckLight, softEdge);
        ${wristBlend}
        // Temper the hot reflection over the radius. Fade completely
        // into the shared colour at the first row of hand vertices.
        float polish = arm * smoothstep(.1,.27,armPoint.x) * (1. - smoothstep(.52,1.,wristMix));
        outgoingLight *= 1. - polish * (.35 * hot + .65 * gloss) * vec3(.11,.18,.04);
        #include <opaque_fragment>
        // The underlying sculpt has a raised placket. Suppress its
        // depth shadow inside the crew neck, keeping the outer seam.
        float placket = bareCotton * smoothstep(517.,540.,p.y) * (1. - smoothstep(43.,75.,x));
        // Reserve the bottom of the receiver range for the elbow. Ease
        // the screen-space rim out before the bend, where the window
        // highlight already follows the smooth skin normal.
        float receiver = 1. - wrap * arm * (2. - wrap);
        float occlusion = (1. - .85 * softEdge) * receiver * (1. - .70 * placket) * (1. - .9 * shirt * smoothstep(-74.,-50.,p.y - 599. + .464 * p.z) * (1. - smoothstep(84.,108.,x)));
        gl_FragColor.a = mix(occlusion, .19, wristMix);
      `);
  };
  // Blend the small neck insert into the open collar. The two materials
  // share an indirect skin tint while the jaw shades the upper edge.
  const neck = model.getObjectByName("Neck") as Mesh;
  const throat = neck.material = (neck.material as MeshStandardMaterial).clone();
  throat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, neckFrames);
    shader.fragmentShader = frames + shader.fragmentShader.replace("#include <opaque_fragment>", `
      ${neckLight}
      outgoingLight = neckLight;
      #include <opaque_fragment>
      gl_FragColor.a = .15;
    `);
  };

  // The ear spans the head, hairline and separate helix inserts. Their
  // bind coordinates differ, but share the same warm, translucent rim.
  function earLight(name: string, mask: string) {
    const mesh = model.getObjectByName(name) as Mesh;
    const skin = mesh.material = material(name).clone();
    skin.onBeforeCompile = shader => {
      shader.vertexShader = "varying vec3 headPoint;\n" + shader.vertexShader.replace(
        "#include <begin_vertex>", "#include <begin_vertex>\nheadPoint = position;");
      shader.fragmentShader = "varying vec3 headPoint;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", `
        vec3 p = vec3(abs(headPoint.x), headPoint.yz);
        float ear = ${mask};
        outgoingLight += ear * (.114 + .88 * diffuseColor.r) * vec3(.94,.305,.132);
        float backlit = smoothstep(.78, 1.7, outgoingLight.r);
        outgoingLight *= 1. - ear * backlit * vec3(.19,.31,.27);
        #include <opaque_fragment>
        gl_FragColor.a = 1. - .78 * ear;
      `);
    };
    skin.customProgramCacheKey = () => name;
    return skin;
  }
  const crown = earLight("HeadAndPonytail",
    "1. - smoothstep(.77,1.19,length((p - vec3(.816,.38,-.13)) * vec3(6.3,3.17,4.54)))");
  const roots = earLight("HairRoots", "smoothstep(.765,.878,p.x) * smoothstep(.066,.19,p.z)");
  const helix = earLight("Helix1", "1.");
  (model.getObjectByName("Helix-1") as Mesh).material = helix;
  const mouth = model.getObjectByName("MouthInterior") as Mesh;
  const lips = mouth.material = (mouth.material as MeshStandardMaterial).clone();
  lips.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float lip = smoothstep(.15,.56,diffuseColor.r);
      // Ease the vermilion into the surrounding skin. Lighting stays
      // directional at the lip border and in the corners of the smile.
      float border = smoothstep(.30,.40,diffuseColor.g / max(diffuseColor.r,.001));
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * vec3(1.09,1.06,1.12), .32 * lip);
      outgoingLight += lip * mix(vec3(.045,.019,.016), vec3(.17,.025,.025), border);
      #include <opaque_fragment>
      gl_FragColor.a = 1. - .46 * lip;
    `);
  };
  const portrait = model.getObjectByName("Face") as Mesh;
  const sculpt = portrait.material = (portrait.material as MeshStandardMaterial).clone();
  sculpt.roughness = crown.roughness;
  sculpt.normalScale.multiplyScalar(.38);
  const teeth = model.getObjectByName("UpperTeeth") as Mesh;
  const ivory = teeth.material = (teeth.material as MeshStandardMaterial).clone();
  ivory.emissive.setRGB(.49, .39, .262);
  ivory.roughness = .35;
  // Keep the interproximal edges in shade even in the strong fill light.
  ivory.onBeforeCompile = shader => {
    // Six teeth per side on the supplied rig, each with 280 vertices.
    // Round the incisal corners and vary the length of the two laterals.
    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      const float centers[6] = float[6](.103,.30,.479,.643,.796,.933);
      int tooth = (gl_VertexID / 280) % 6;
      float offset = abs(position.x) - centers[tooth];
      float lower = 1. - smoothstep(-.30,-.128,position.y);
      transformed.x -= sign(position.x) * offset * (.01 + .07 * lower);
      transformed.y += lower * (1.5 * offset * offset - .03 + (tooth == 1 ? .012 : 0.));
    `);
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float edge = 1. - smoothstep(.2, .67, max(0., dot(normal, normalize(vViewPosition))));
      outgoingLight *= 1. - .24 * edge;
      #include <opaque_fragment>
      gl_FragColor.a = .585;
    `);
  };
  const soot = sculpt.userData.soot = { value: 0 };
  // Catchlight confined to the blue irises, so it disappears on blink.
  sculpt.onBeforeCompile = shader => {
    shader.uniforms.gaze = { value: gaze };
    shader.uniforms.soot = soot;
    shader.uniforms.skinDetail = { value: detail };
    shader.vertexShader = "varying vec3 portraitPoint;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nportraitPoint = position;");
    shader.fragmentShader = "uniform vec2 gaze; uniform float soot; uniform sampler2D skinDetail; varying vec3 portraitPoint;\n" + shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        // The facial blend shapes stop at the temples and jaw. Fade the
        // portrait lighting and occlusion into the unmodified scalp there.
        float faceMix = smoothstep(-.036,.055,portraitPoint.z)
          * (1. - smoothstep(.948,.992,portraitPoint.y));
        float skin = smoothstep(.015,.22,diffuseColor.r - diffuseColor.b);
        vec2 cheek = (vec2(abs(portraitPoint.x), portraitPoint.y) - vec2(.14,.78)) * vec2(10.,17.);
        vec2 bridge = (portraitPoint.xy - vec2(0.,.745)) * vec2(22.,11.);
        float flush = exp(-dot(cheek,cheek));
        float nose = exp(-dot(bridge,bridge));
        float spots = texture2D(skinDetail, 2.12 * portraitPoint.xy + portraitPoint.z * vec2(.55,.31)).g;
        // Oil on the nose and high cheek catches a smaller reflection.
        // The same filtered pigment breaks it up as the head turns.
        float oil = .57 * flush + nose;
        roughnessFactor = mix(roughnessFactor, .66 - .17 * oil + .28 * spots, skin * faceMix);
      `).replace("#include <opaque_fragment>", `
        vec3 baseLight = outgoingLight;
        vec2 local = portraitPoint.xy - vec2(portraitPoint.x < 0. ? -.117 : .112, .854);
        float iris = (1. - smoothstep(.022, .035, length(local)))
            * smoothstep(-.002, .006, diffuseColor.b - diffuseColor.r);
        vec3 scattering = diffuseColor.rgb * vec3(1.46, 1.37, 1.28);
        outgoingLight = mix(outgoingLight, scattering, skin * .2);
        // Skin under the brim gets softer fill than the exposed cheek.
        // Keep the bright side warm as the key moves with the camera.
        float brow = smoothstep(.85,.973,portraitPoint.y);
        outgoingLight += skin * brow * diffuseColor.rgb * vec3(.18,.26,.39);
        float sunlit = smoothstep(.64,1.23,outgoingLight.r);
        outgoingLight *= 1. - sunlit * skin * vec3(.091,.132,.14);
        // A broad window reflected in the cheek and on the lip of the nose.
        vec3 windowHalf = normalize(normalize(vViewPosition) + normalize(vec3(-.44,.53,1.)));
        float sheen = pow(max(0., dot(normal, windowHalf)), 21. + 16. * oil);
        outgoingLight += skin * vec3(.158,.127,.091) * sheen * (.37 + oil * sheen) * (1. - spots);
        // Catch the smaller reflected fill on the opposite side of the nose.
        vec3 fillHalf = normalize(normalize(vViewPosition) + normalize(vec3(.91,.43,.42)));
        float glint = pow(max(0.,dot(normal,fillHalf)), 82.);
        outgoingLight += skin * (nose + .34 * flush) * glint * vec3(.43,.32,.237) * (1. - spots);
        // A warm, grazing fill on the sunward cheek, ear and jaw.
        float rim = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
        float rimLight = smoothstep(-.15,.72, dot(normal,normalize(vec3(-1.,.47,-.23))));
        outgoingLight += vec3(.27,.154,.078) * skin * rimLight * (.1 + .9 * rim);
        // Slight colour variance across the exposed bridge and cheeks.
        outgoingLight *= 1. + skin * ((.04 - spots) * vec3(.24,.43,.49) + (flush + .82 * nose) * vec3(.038,-.064,-.048));
        float lip = 1. - smoothstep(.018,.045, length((portraitPoint.xy - vec2(0., .586)) * vec2(.32, 1.)));
        outgoingLight *= mix(vec3(1.), vec3(1.23,.97,1.08), lip);
        // Broken stubble and a peach undertone on the beard line.
        vec2 grainUV = portraitPoint.xy * vec2(450.,270.) + portraitPoint.z * 98.;
        float grain = fract(52.982 * fract(dot(floor(grainUV),vec2(.06711,.00584))));
        float beard = 1. - smoothstep(.055,.108,abs(portraitPoint.x));
        beard *= 1. - smoothstep(.49,.568,portraitPoint.y);
        outgoingLight *= mix(vec3(1.), vec3(1.018,.991,1.076), skin);
        outgoingLight *= 1. + beard * .17 * (grain - .4);
        // The iris lives in the painted face. Move the optical centre
        // inside its mask without disturbing the lids or the blink shapes.
        vec2 lensPoint = local - gaze;
        float r = length(lensPoint);
        float pupil = 1. - smoothstep(.0095, .0125, r);
        float ring = 1. - smoothstep(.0235, .0275, r);
        // Radial fibres, a pale collar around the pupil and a dark limbal
        // ring, matched to the painted eyes on the original figurine.
        float spoke = atan(lensPoint.y, lensPoint.x);
        float fibre = .5 + .5 * sin(spoke * 23. + 2.2 * sin(spoke * 7.));
        float limbal = smoothstep(.018, .0255, r);
        vec3 blue = mix(vec3(.10,.235,.36), vec3(.21,.37,.45), fibre * .55) * (.72 + .5 * smoothstep(-.012, .017, -local.y));
        blue = mix(blue, vec3(.29,.40,.40), .45 * (1. - smoothstep(.009,.0145,r)));
        blue *= 1. - .78 * limbal;
        vec3 reflection = vec3(1.79, 2.03, 2.2) * (1. - smoothstep(.0021, .0054, distance(lensPoint,vec2(-.007,.006))));
        vec3 lens = mix(vec3(.006,.013,.019), blue, ring * (1. - pupil)) + reflection;
        float lid = (1. - smoothstep(.016,.037,abs(local.y))) * (1. - smoothstep(.045,.066,abs(local.x)));
        float socket = 1. - smoothstep(.03,.105,length(local));
        outgoingLight *= 1. + (.29 * lid + .192 * socket);
        float sclera = lid * (1. - smoothstep(.028,.155,diffuseColor.r - diffuseColor.b));
        outgoingLight = mix(outgoingLight, diffuseColor.rgb * vec3(1.22,1.18,1.17), .704 * sclera);
        outgoingLight = mix(outgoingLight, lens, .97 * iris);
        // Moustache, beard and brows keep the deep chestnut of the sculpt.
        // The warm key otherwise bleaches them towards the skin tone.
        float hair = (1. - smoothstep(.16,.30,diffuseColor.r)) * smoothstep(.02,.06,diffuseColor.r - diffuseColor.b) * (1. - socket);
        outgoingLight *= mix(vec3(1.), vec3(.74,.67,.62), hair);
        outgoingLight = mix(baseLight, outgoingLight, faceMix);
        // Ash from the desk explosion: a few separate grey smudges on the
        // nose, one cheek and the forehead. His own skin stays visible.
        vec2 rough = .012 * vec2(sin(portraitPoint.y * 71. + portraitPoint.x * 40.), sin(portraitPoint.x * 83.));
        vec2 ashPoint = portraitPoint.xy + rough;
        float ash = 1. - smoothstep(.55, 1., length((ashPoint - vec2(.02,.735)) * vec2(26.,38.)));
        ash = max(ash, 1. - smoothstep(.5, 1., length((ashPoint - vec2(.155,.735)) * mat2(.8,-.6,.6,.8) * vec2(15.,34.))));
        ash = max(ash, 1. - smoothstep(.5, 1., length((ashPoint - vec2(.17,.68)) * mat2(.8,-.6,.6,.8) * vec2(18.,46.))));
        ash = max(ash, 1. - smoothstep(.5, 1., length((ashPoint - vec2(-.15,.71)) * mat2(.86,.5,-.5,.86) * vec2(16.,40.))));
        ash = max(ash, 1. - smoothstep(.5, 1., length((ashPoint - vec2(-.06,.955)) * vec2(12.,36.))));
        outgoingLight = mix(outgoingLight, vec3(.115,.112,.115) + .16 * outgoingLight, soot * .8 * ash * skin * (1. - max(iris, sclera)));
        #include <opaque_fragment>
        gl_FragColor.a = mix(1.,.54 - .399 * socket,faceMix);
      `);
  };
  // Shape the hair, ear rims and brim on this instance of the rig.
  const headLayers = ["SweptHair", "Helix1", "Helix-1", "PrintedCanvas", "HatLining"];
  const restoreHead = headLayers.map(name => {
    const layer = model.getObjectByName(name) as Mesh;
    const original = layer.geometry;
    const local = layer.geometry = original.clone();
    const position = local.attributes.position;
    const point = new Vector3();
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      const { x, y, z } = point;
      if (name === "SweptHair") {
        // Tuck the low strands behind the rim without moving the sideburns.
        const tuck = MathUtils.smoothstep(Math.abs(x), .21, .28)
          * (1 - MathUtils.smoothstep(Math.abs(z + .047), .04, .18))
          * (1 - MathUtils.smoothstep(y, .7, .83));
        position.setXY(i, x * (1 - .07 * tuck), y + .035 * tuck);
        continue;
      }
      if (name.startsWith("Helix")) {
        // Round the top and curve the front edge down into the ear.
        const tip = MathUtils.smoothstep(z, 0, .72);
        position.setXYZ(i, x + Math.sign(layer.position.x) * .045 * tip,
          y + .13 * MathUtils.smoothstep(y, .2, .55) - .26 * tip,
          MathUtils.lerp(z, 1, .73 * tip));
        continue;
      }
      // Both brim layers must follow the same curve in hat space.
      point.applyMatrix4(layer.matrix);
      const turn = MathUtils.smoothstep(Math.abs(point.x), .081, .15)
        * (1 - .73 * MathUtils.smoothstep(Math.abs(point.x), .137, .201))
        * (1 - MathUtils.smoothstep(Math.abs(point.z + .03), .016, .178))
        * (1 - MathUtils.smoothstep(point.y, .009, .118));
      position.setY(i, position.getY(i) + .018 * turn / layer.scale.y);
    }
    return () => {
      layer.geometry = original;
      local.dispose();
    };
  });
  const hat = material("PrintedCanvas");
  const canvas = hat.onBeforeCompile.bind(hat);
  hat.roughness = .72;
  hat.customProgramCacheKey = () => "lab-hat";
  hat.onBeforeCompile = (shader, renderer) => {
    canvas(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      float angle = atan(fabricPoint.x, fabricPoint.z);
      float edge = abs(fabricPoint.y - 64.);
      float weave = sin(4.8 * fabricPoint.y + 282. * angle) * sin(416. * angle);
      float thread = 1. - smoothstep(.18,.95,abs(edge - 4.));
      float stitch = smoothstep(.15,.45,fract(angle * 34.));
      diffuseColor.rgb *= 1.19 + .125 * weave;
      diffuseColor.rgb += vec3(.035) * thread * stitch;
      roughnessFactor += .07 * weave;
    `);
  };
  return () => {
    unbind();
    for (const restore of restoreHead) restore();
    detail.dispose();
    skin.dispose();
    sculpt.dispose();
    ivory.dispose();
    throat.dispose();
    lips.dispose();
    crown.dispose();
    roots.dispose();
    helix.dispose();
  };
}
