import { Float32BufferAttribute, MathUtils, Vector3, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from "three";

// Share the geometric normal across the hand and sleeve materials.
// Each material has its own surface detail away from the join.
export const wristVarying = "varying float wristMix;\n";
export const wristBlend = `
  vec3 wristNormal = normalize(vNormal);
  float wrapKey = .57 + .43 * dot(wristNormal, normalize(vec3(-.68,.68,.6)));
  vec3 sharedSkin = vec3(.358,.126,.053) + vec3(.62,.318,.149) * wrapKey * wrapKey;
  outgoingLight = mix(outgoingLight, sharedSkin, wristMix);
`;

// Prepare private floating-point geometry before joining the hands.
// The shared GLB uses packed coordinates with no room beyond the wrist.
function prepareSkin(mesh: SkinnedMesh, palm: boolean) {
  const original = mesh.geometry;
  const geometry = mesh.geometry = original.clone();
  const packed = geometry.attributes.position;
  const position = new Float32BufferAttribute(packed.count * 3, 3);
  geometry.setAttribute("position", position);
  const bone = mesh.skeleton.bones.findIndex(b => b.name === "mixamorigRightHand");
  const toWrist = mesh.skeleton.boneInverses[bone];
  const fromWrist = toWrist.clone().invert();
  const point = new Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(packed, i);
    position.setXYZ(i, point.x, point.y, point.z);
    if (!palm) continue;
    point.applyMatrix4(toWrist).multiplyScalar(1000);
    // Give the pad of the index a half millimeter of compression against
    // the round power switch. Taper the change away before the fingertip joint.
    if (point.y > 112 && point.z < 0) {
      point.y += .52 * MathUtils.smoothstep(point.y, 112, 124) * MathUtils.smoothstep(-point.z, 0, 5);
      point.multiplyScalar(.001).applyMatrix4(fromWrist);
      position.setXYZ(i, point.x, point.y, point.z);
      continue;
    }
    if (point.lengthSq() > 36 * 36) continue;
    // Round the heel of the palm as it widens from the new joint.
    point.y -= 3 * (1 - MathUtils.smoothstep(point.y, 5, 17));
    const { x, y, z } = point;
    const radius = Math.hypot(x, z);
    const weight = 1 - MathUtils.smoothstep(y, 9, 26);
    const scale = MathUtils.lerp(1, (17 + .002 * (y - 6) ** 2) / Math.max(radius, .1), weight);
    point.set(x * scale, y, z * scale).multiplyScalar(.001).applyMatrix4(fromWrist);
    position.setXYZ(i, point.x, point.y, point.z);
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
  const bracelet = model.getObjectByName("Bracelet");
  const visible = bracelet?.visible;
  if (bracelet) bracelet.visible = false;

  const releaseHand = prepareSkin(hand, true);
  roundKnuckles(hand);
  const releaseArm = prepareSkin(model.getObjectByName("Body") as SkinnedMesh, false);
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
    shader.vertexShader = wristVarying + "attribute float wristWeight; attribute vec3 handPosition; varying vec3 palm;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", `
        #include <begin_vertex>
        wristMix = wristWeight;
        palm = handPosition * 1000.;
      `);
    shader.fragmentShader = wristVarying + `
      varying vec3 palm;
      float nail(vec3 center, vec2 axis, float size) {
        vec3 p = (palm - center) / size;
        vec2 uv = vec2(dot(p.xz, vec2(-axis.y,axis.x)), p.y);
        vec2 edge = abs(uv) - vec2(1.18,2.17);
        return max(length(max(edge,0.)) - 2.42, 3.5 - dot(p.xz,axis));
      }
    ` + shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      float cuticle = nail(vec3(16.4,117.,-7.5),vec2(-.82,-.57), 1.);
      cuticle = min(cuticle,nail(vec3(8.6,124.,6.3),vec2(-.84,-.54),1.04));
      cuticle = min(cuticle,nail(vec3(1.7,117.,20.8),vec2(-.84,-.54),1.));
      cuticle = min(cuticle,nail(vec3(-4.,103.,33.),vec2(-.89,-.46),.82));
      cuticle = min(cuticle,nail(vec3(30.,77.,-17.),vec2(.4,-.9165),1.21));
      float plate = 1. - smoothstep(-.81,.54,cuticle);
      float edge = 1. - smoothstep(.05,.78,abs(cuticle));
      float acrossDigit = .89 * palm.z - .457 * palm.x;
      // Use the four distinct joint rows from the donor skeleton. The
      // bends of the little finger sit nearly 15mm below the middle one.
      vec3 row = acrossDigit < -7. ? vec3(70.,94.,114.) :
                 acrossDigit < 8. ? vec3(72.,98.,119.) :
                 acrossDigit < 23. ? vec3(68.,94.,114.) : vec3(65.,84.,100.);
      float depth = palm.x * .89 + palm.z * .457;
      float digit = smoothstep(-26.,-23.,acrossDigit);
      float arc = sin(.398 * (acrossDigit - 1.2));
      vec3 offset = abs(palm.y - row + .82 * arc - .105 * depth);
      float innerFold = min(offset.y, offset.z);
      float flutes = digit * (1. - smoothstep(.08, 1.2, min(innerFold, .48 + abs(innerFold - 2.))));
      float joint = min(offset.x, innerFold);
      float lines = digit * (1. - smoothstep(.25,3.4,joint)) * (.5 + .5 * cos(3.6 * joint));
      float warmth = digit * (1. - smoothstep(1.,7.5,joint)) * (1. - plate);
      float grain = fract(52.982 * fract(dot(floor(palm * 3.), vec3(.06711,.00584,.0531))));
      float inside = smoothstep(-1., 10., depth);
      float transverse = abs(palm.y - 55. - .13*acrossDigit + .004*acrossDigit*acrossDigit);
      float thenar = abs(acrossDigit + 4. + .019 * pow(abs(palm.y - 35.), 2.));
      float fold = min(transverse, thenar + max(0.,palm.y - 54.));
      float diagonal = abs(palm.y - 43. + .37 * acrossDigit + .004 * acrossDigit * acrossDigit);
      fold = min(fold, diagonal + max(0., abs(acrossDigit - 2.) - 15.));
      float crease = .40 * inside * (1. - smoothstep(.03, 1.4, fold))
        * (1. - smoothstep(15., 28., abs(acrossDigit))) * smoothstep(13., 27., palm.y);
      // The original hand is painted in a pinch. Soften that baked
      // shadow as the thumb opens and let the moving lights model it.
      float web = smoothstep(-23.,-12.,acrossDigit) * (1. - smoothstep(-12.,-2.,acrossDigit))
        * (1. - smoothstep(3.,21.,abs(palm.y - 53.)));
      float pad = inside * smoothstep(18., 38., palm.y) * (1. - smoothstep(55., 78., palm.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.523,.222,.117), .67 * pad);
      diffuseColor.rgb *= 1. - vec3(.084,.146,.175) * crease;
      diffuseColor.rgb *= 1. + .063 * (grain - .5) - .065 * lines;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.567,.26,.168), plate) * (1. - .106 * edge);
      roughnessFactor -= .22 * plate;
      float cuff = 1. - smoothstep(7., 24., palm.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.514,.221,.107), cuff);
      roughnessFactor += .085 * cuff;
    `).replace("#include <opaque_fragment>", `
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * vec3(1.01,1.12,1.14), .168 * cuff);
      outgoingLight = mix(outgoingLight, vec3(.514,.221,.107), .18 * cuff);
      // Light scattered through the soft tissue eases the dark grooves
      // baked into the donor mesh between adjacent curled fingers.
      float valleys = smoothstep(39., 74., palm.y) * (1. - smoothstep(83., 112., palm.y));
      float ambient = 1. - smoothstep(.10,.40,outgoingLight.r);
      outgoingLight += valleys * ambient * vec3(.148,.066,.029);
      // Broad skin bounce fills the creases between curled fingers.
      float bounceWeight = smoothstep(14., 65., palm.y) * (1. - .81 * plate);
      outgoingLight = mix(outgoingLight, vec3(.618,.247,.119), .16 * bounceWeight);
      // A broad fill on the palm-facing pads shows the webbing as the
      // hand turns toward the viewer, leaving the backs of the fingers matte.
      outgoingLight += vec3(.10,.044,.019) * inside * smoothstep(6.,30.,palm.y)
        * smoothstep(.05,.9,normal.z) * (1. - .25 * crease);
      outgoingLight = mix(outgoingLight, vec3(.73,.31,.148) * (1. - .13 * crease), .20 * pad);
      outgoingLight = mix(outgoingLight, vec3(.73,.326,.155), .35 * web * inside);
      outgoingLight += .098 * bounceWeight * vec3(1.,.7,.44)
        * pow(max(0.,dot(normal,normalize(vec3(-.5,.73,.54)))),5.);
      // Blush at the joints, cooler fine folds on the backs of the
      // knuckles, and a little translucent red at the fingertips.
      outgoingLight *= 1. + vec3(.026,-.036,-.034) * warmth;
      outgoingLight *= 1. - mix(lines * .034, flutes * .121, inside);
      outgoingLight *= 1. - vec3(.062,.107,.119) * crease;
      outgoingLight *= 1. + .088 * (grain - .5) * (1. - plate);
      outgoingLight += vec3(.041,.008,.005) * smoothstep(99.,122.,palm.y) * (1. - plate);
      outgoingLight *= 1. - .145 * (1. - smoothstep(10., 38., palm.y)) * max(0., -normal.x);
      ${wristBlend}
      #include <opaque_fragment>
      gl_FragColor.a = mix(.54 - .22 * pad, .19, wristMix);
    `);
  };
  return {
    dispose() {
      if (bracelet) bracelet.visible = visible ?? true;
      skin.dispose();
      releaseArm();
      releaseHand();
      hand.material = originalSkin;
    },
  };
}
