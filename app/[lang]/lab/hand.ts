import { Float32BufferAttribute, MathUtils, Vector3, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from "three";

// The cuff hides two overlapping wrist meshes on the original figurine.
// Taper their ends into each other in the common wrist bind frame. This is
// a one-time edit on the lab instance, leaving the shared GLB untouched.
function blendWrist(mesh: SkinnedMesh, palm: boolean) {
  const original = mesh.geometry;
  const geometry = mesh.geometry = original.clone();
  // The GLB's packed 16-bit range ends at the wrist. Keeping the adjusted
  // coordinates as floats avoids folding the expanded edge back into the hand.
  const { normal } = geometry.attributes;
  const packed = geometry.attributes.position;
  const position = new Float32BufferAttribute(packed.count * 3, 3);
  geometry.setAttribute("position", position);
  const bone = mesh.skeleton.bones.findIndex(b => b.name === "mixamorigRightHand");
  const toWrist = mesh.skeleton.boneInverses[bone];
  const fromWrist = toWrist.clone().invert();
  const point = new Vector3(), n = new Vector3(), radial = new Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(packed, i);
    position.setXYZ(i, point.x, point.y, point.z);
    point.applyMatrix4(toWrist).multiplyScalar(1000);
    // Give the pad of the index a half millimeter of compression against
    // the round power switch. Taper the change away before the fingertip joint.
    if (palm && point.y > 112 && point.z < 0) {
      point.y += .52 * MathUtils.smoothstep(point.y, 112, 124) * MathUtils.smoothstep(-point.z, 0, 5);
      point.multiplyScalar(.001).applyMatrix4(fromWrist);
      position.setXYZ(i, point.x, point.y, point.z);
      continue;
    }
    if (point.lengthSq() > 36 * 36) continue;
    // Extend the palm over the old cuff groove. Both rims are bound
    // entirely to the hand bone, so their overlap survives wrist rotation.
    if (palm) point.y -= 3 * (1 - MathUtils.smoothstep(point.y, 5, 17));
    const { x, y, z } = point;
    const blend = MathUtils.smoothstep(y, -14, -1) * (1 - MathUtils.smoothstep(y, 11, 24));
    if (blend === 0) continue;
    radial.set(x, 0, z).normalize();
    // Use the same gently curved surface normal on both sides of the
    // 3 mm crossing, independent of the taper underneath the visible skin.
    const profile = 16.72 + .002 * (y - 6) ** 2;
    const overlap = .075 * (y - 3) * (palm ? 1 : -1);
    const r = MathUtils.lerp(Math.hypot(x, z), profile + overlap, blend);
    point.set(radial.x * r, y, radial.z * r).multiplyScalar(.001).applyMatrix4(fromWrist);
    position.setXYZ(i, point.x, point.y, point.z);
    radial.y = -.004 * (y - 6);
    radial.transformDirection(fromWrist);
    n.fromBufferAttribute(normal, i).lerp(radial, blend).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  return () => {
    mesh.geometry = original;
    geometry.dispose();
  };
}

// Blend the middle and distal knuckles over the width of a finger.
// The factory weights have a short hard edge just behind each joint
// which leaves a ridge when the fingertip curls over a small switch.
function roundKnuckles(hand: SkinnedMesh) {
  const { position, skinWeight, skinIndex } = hand.geometry.attributes;
  const { bones, boneInverses } = hand.skeleton;
  const joint = new Vector3();
  const digits = bones.map(bone => {
    const name = bone.name.match(/^(mixamorigRightHand(?:Index|Middle|Ring|Pinky))[123]$/)?.[1];
    if (!name) return;
    return [1, 2, 3].map(i => bones.findIndex(b => b.name === name + i));
  });
  for (let i = 0; i < position.count; i++) {
    const digit = digits[skinIndex.getX(i)];
    if (!digit) continue;
    const [base, middle, tip] = digit;
    const bend = joint.fromBufferAttribute(position, i).applyMatrix4(boneInverses[middle]).y;
    if (bend < -.012) continue;
    const end = joint.fromBufferAttribute(position, i).applyMatrix4(boneInverses[tip]).y;
    const flex = MathUtils.smoothstep(bend, -.012, .012);
    const curl = MathUtils.smoothstep(end, -.011, .01);
    skinIndex.setXYZW(i, base, middle, tip, 0);
    skinWeight.setXYZW(i, 1 - flex, flex * (1 - curl), flex * curl, 0);
  }
}

// The separate pointing hand has vertex colors and no UVs. Measure its
// fingertips in wrist space before skinning so details follow every curl.
export function detailHand(hand: SkinnedMesh, model: Object3D) {
  const originalSkin = hand.material;

  const releaseHand = blendWrist(hand, true);
  roundKnuckles(hand);
  const releaseArm = blendWrist(model.getObjectByName("Body") as SkinnedMesh, false);
  const skin = hand.material = (originalSkin as MeshStandardMaterial).clone();
  const wrist = hand.skeleton.bones.findIndex(b => b.name === "mixamorigRightHand");
  // Retain the same coordinate system for the mirrored hand, so a
  // single material draws both sets of nails, creases and fingertip pads.
  const palm = hand.geometry.attributes.position.clone();
  palm.applyMatrix4(hand.skeleton.boneInverses[wrist]);
  hand.geometry.setAttribute("handPosition", palm);
  skin.color.setRGB(.622, .708, .723);
  skin.roughness = .72;
  skin.onBeforeCompile = shader => {
    shader.vertexShader = "attribute vec3 handPosition; varying vec3 palm;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", `
        #include <begin_vertex>
        palm = handPosition * 1000.;
      `);
    shader.fragmentShader = `
      varying vec3 palm;
      float nail(vec3 center, vec2 axis, float size) {
        vec3 p = (palm - center) / size;
        vec2 uv = vec2(dot(p.xz, vec2(-axis.y,axis.x)), p.y);
        vec2 edge = abs(uv) - vec2(1.55,2.72);
        return max(length(max(edge,0.)) - 2.6, 3.5 - dot(p.xz,axis));
      }
    ` + shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      float cuticle = nail(vec3(16.4,117.,-7.5),vec2(-.82,-.57), 1.);
      cuticle = min(cuticle,nail(vec3(8.6,124.,6.3),vec2(-.84,-.54),1.04));
      cuticle = min(cuticle,nail(vec3(1.7,117.,20.8),vec2(-.84,-.54),1.));
      cuticle = min(cuticle,nail(vec3(-4.,103.,33.),vec2(-.89,-.46),.82));
      cuticle = min(cuticle,nail(vec3(30.,77.,-17.),vec2(.4,-.9165),1.21));
      float plate = 1. - smoothstep(-.62,.22,cuticle);
      float edge = 1. - smoothstep(.05,.78,abs(cuticle));
      float knuckle = palm.y + .11 * palm.z + .37 * palm.x + 1.5 * sin(.41 * palm.x);
      float joint = min(abs(knuckle - 73.), abs(knuckle - 96.));
      float lines = (1. - smoothstep(.35,3.8,joint)) * (.5 + .5 * cos(3.2 * knuckle));
      float grain = fract(52.982 * fract(dot(floor(palm * 3.), vec3(.06711,.00584,.0531))));
      float inside = smoothstep(1., 12., palm.x + palm.z * .52);
      float transverse = abs(palm.y - 61. - .15*palm.z + .006*palm.z*palm.z);
      float thenar = abs(palm.z + 3. + .017 * pow(abs(palm.y - 30.), 2.));
      float fold = min(transverse, thenar + max(0.,palm.y - 57.));
      float crease = inside * (1. - smoothstep(.1, 1.5, fold))
        * (1. - smoothstep(16., 28., abs(palm.z))) * smoothstep(11., 25., palm.y);
      // The original hand is painted in a pinch. Soften that baked
      // shadow as the thumb opens and let the moving lights model it.
      float pad = inside * smoothstep(18., 38., palm.y) * (1. - smoothstep(55., 78., palm.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.523,.222,.117), .67 * pad);
      diffuseColor.rgb *= 1. - vec3(.084,.146,.175) * crease;
      diffuseColor.rgb *= 1. + .063 * (grain - .5) - .115 * lines;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.705,.315,.211), plate) * (1. - .235 * edge);
      roughnessFactor -= .22 * plate;
      float cuff = 1. - smoothstep(7., 24., palm.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.514,.221,.107), cuff);
      roughnessFactor += .085 * cuff;
    `).replace("#include <opaque_fragment>", `
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * vec3(1.01,1.12,1.14), .168 * cuff);
      outgoingLight = mix(outgoingLight, vec3(.514,.221,.107), .18 * cuff);
      // Broad skin bounce fills the creases between curled fingers.
      float bounceWeight = smoothstep(14., 65., palm.y) * (1. - .81 * plate);
      outgoingLight = mix(outgoingLight, vec3(.618,.247,.119), .206 * bounceWeight);
      // A broad fill on the palm-facing pads shows the webbing as the
      // hand turns toward the viewer, leaving the backs of the fingers matte.
      outgoingLight += vec3(.144,.063,.027) * inside * smoothstep(6.,30.,palm.y)
        * smoothstep(.05,.9,normal.z) * (1. - .25 * crease);
      outgoingLight = mix(outgoingLight, vec3(.745,.326,.145) * (1. - .16 * crease), .41 * pad);
      outgoingLight += .098 * bounceWeight * vec3(1.,.7,.44)
        * pow(max(0.,dot(normal,normalize(vec3(-.5,.73,.54)))),5.);
      outgoingLight *= 1. - .145 * (1. - smoothstep(10., 38., palm.y)) * max(0., -normal.x);
      #include <opaque_fragment>
      gl_FragColor.a = .54 - .22 * pad;
    `);
  };
  return {
    dispose() {
      skin.dispose();
      releaseArm();
      releaseHand();
      hand.material = originalSkin;
    },
  };
}
