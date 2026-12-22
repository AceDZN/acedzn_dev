import type { MeshStandardMaterial, Object3D, SkinnedMesh, Texture } from "three";

// Share the geometric normal across the hand and sleeve materials.
// Each material has its own surface detail away from the join.
export const wristVarying = "varying float wristMix; varying vec3 armPoint; uniform sampler2D skinDetail;\n";
// Both materials draw groups of a single skinned mesh. Project the same
// original vertices on either side of the join, before the wrist twists.
export const wristVertex = `
  wristMix = wristWeight;
  // The elbow to wrist axis in the quantized bind pose runs diagonally.
  float armX = abs(position.x + .121);
  armPoint = vec3(armX - position.y, armX + position.y - 1.015, 1.414 * (position.z + .089));
`;
export const epidermis = `
  // Unroll around the arm so the fine hair follows the long axis.
  vec2 skinUV = vec2(armPoint.x * 2.64, atan(armPoint.z,armPoint.y) / PI);
  vec2 pigment = texture2D(skinDetail, skinUV).rg;
  float wristRoughness = .65 + .31 * pigment.g + .055 * pigment.r;
`;
export const wristBlend = `
  vec3 wristNormal = normalize(vNormal);
  float wrapKey = .57 + .43 * dot(wristNormal, normalize(vec3(-.68,.68,.6)));
  vec3 sharedSkin = vec3(.269,.096,.036) + vec3(.735,.385,.203) * wrapKey * wrapKey;
  outgoingLight = mix(outgoingLight, sharedSkin, wristMix);
  // Soft window highlight across the radius and the back of the hand.
  vec3 halfKey = normalize(normalize(vViewPosition) + normalize(vec3(-.62,.9,.39)));
  vec3 surfaceNormal = normalize(mix(normal, wristNormal, wristMix));
  float gloss = pow(max(0.,dot(surfaceNormal, halfKey)), 13.);
  // Low-angle light travels through the fine hairs on the outside of
  // the forearm. Its soft edge remains continuous across the wrist.
  float edge = 1. - clamp(dot(surfaceNormal, normalize(vViewPosition)), 0., 1.);
  float windowLight = smoothstep(.06,.94,dot(surfaceNormal,normalize(vec3(-.7,.81,.13))));
  outgoingLight += skinWeightMask * edge * windowLight * (vec3(.185,.106,.068) + pigment.r * hairMask);
  // Keep the diffuse skin detail under the warm key. Compress the
  // brightest band before the scene-wide highlight rolloff clips it.
  float hot = smoothstep(.52, 1.18, outgoingLight.r);
  outgoingLight *= 1. - skinWeightMask * hot * vec3(.139,.158,.137);
  outgoingLight *= 1. - skinWeightMask * ((pigment.g - .04) * vec3(.16,.33,.41) + pigment.r * hairMask * .78);
  outgoingLight += skinWeightMask * gloss * (1. - .84 * pigment.g)
    * (vec3(.054,.038,.032) + vec3(.096,.078,.063) * gloss * gloss);
`;

export function detailHand(hand: SkinnedMesh, model: Object3D, detail: Texture) {
  const originalSkin = hand.material;
  const bracelet = model.getObjectByName("Bracelet");
  const visible = bracelet?.visible;
  if (bracelet) bracelet.visible = false;

  const body = model.getObjectByName("Body") as SkinnedMesh;
  const original = body.geometry;
  body.geometry = original.clone();
  const skin = hand.material = (originalSkin as MeshStandardMaterial).clone();
  skin.color.setRGB(.622, .708, .723);
  skin.roughness = .72;
  skin.onBeforeCompile = shader => {
    shader.uniforms.skinDetail = { value: detail };
    shader.vertexShader = wristVarying + "attribute float wristWeight; attribute vec3 handPosition; attribute vec3 nail; varying vec3 palm; varying vec3 plateUV;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", `
        #include <begin_vertex>
        ${wristVertex}
        plateUV = nail;
        palm = handPosition * 1000.;
      `);
    shader.fragmentShader = wristVarying + `
      varying vec3 palm;
      varying vec3 plateUV;
    ` + shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      // Nail coordinates follow the distal joint and the curved tip of
      // each digit independently, even when the thumb opposes the index.
      // Round the root more deeply than the trimmed tip. Fade the mask
      // separately around the finger so the sides never draw a second rim.
      vec2 bed = (plateUV.xy + vec2(0., .93)) / vec2(.526, .631);
      float profile = mix(2.15, 3.15, smoothstep(-.65, .65, bed.y));
      vec2 span = pow(abs(bed), vec2(profile));
      float radius = pow(span.x + span.y, 1. / profile);
      float backOfDigit = smoothstep(.36, .67, plateUV.z);
      float plate = (1. - smoothstep(.79, 1.12, radius)) * backOfDigit;
      float cuticle = (1. - smoothstep(.01, .22, abs(radius - 1.)))
        * (1. - smoothstep(-.42, .67, bed.y)) * backOfDigit;
      float acrossDigit = .89 * palm.z - .457 * palm.x;
      // Use the four distinct joint rows from the skeleton. The
      // bends of the little finger sit nearly 15mm below the middle one.
      vec3 row = acrossDigit < -7. ? vec3(70.,94.,114.) :
                 acrossDigit < 8. ? vec3(72.,98.,119.) :
                 acrossDigit < 23. ? vec3(68.,94.,114.) : vec3(65.,84.,100.);
      float depth = palm.x * .89 + palm.z * .457;
      float digit = smoothstep(-26.,-23.,acrossDigit);
      float arc = sin(.398 * (acrossDigit - 1.2));
      float ridge = .5 + .5 * cos(.407 * (acrossDigit - 1.2));
      float tendon = ridge * smoothstep(17., 51., palm.y) * (1. - smoothstep(55., 76., palm.y));
      vec3 offset = abs(palm.y - row + .82 * arc - .105 * depth + .14 * sin(palm.z * 2.1));
      float innerFold = min(offset.y, offset.z);
      float flutes = digit * (1. - smoothstep(.08, 1.2, min(innerFold, .48 + abs(innerFold - 2.))));
      float joint = min(offset.x, innerFold);
      float lines = digit * (1. - smoothstep(.25,3.4,joint)) * (.5 + .5 * cos(3.6 * joint));
      float warmth = digit * (1. - smoothstep(1.,7.5,joint)) * (1. - plate);
      float inside = smoothstep(-1., 10., depth);
      // Creases fade toward the sides. Light on the dorsal knuckles
      // breaks into four separate highlights as the fingers flex.
      float dorsal = (1. - smoothstep(-7., 1., depth)) * digit;
      float head = dorsal * ridge * (1. - smoothstep(1., 10., offset.x));
      float transverse = abs(palm.y - 54. - .185*acrossDigit + .006*acrossDigit*acrossDigit + .54*sin(.34*acrossDigit));
      float thenar = abs(acrossDigit + 5. + .024 * pow(abs(palm.y - 35.), 2.) + .37*sin(.37*palm.y));
      float fold = min(transverse, thenar + max(0.,palm.y - 54.));
      float diagonal = abs(palm.y - 43. + .37 * acrossDigit + .004 * acrossDigit * acrossDigit);
      fold = min(fold, diagonal + max(0., abs(acrossDigit - 2.) - 15.));
      float crease = .47 * inside * (1. - smoothstep(.03, 1.4, fold))
        * (1. - smoothstep(15., 28., abs(acrossDigit))) * smoothstep(13., 27., palm.y);
      // Soft fill between the index finger and the base of the thumb.
      float web = smoothstep(-23.,-12.,acrossDigit) * (1. - smoothstep(-12.,-2.,acrossDigit))
        * (1. - smoothstep(3.,21.,abs(palm.y - 53.)));
      // Two rounded pads flank the hollow of the cupped hand.
      vec2 hollow = (vec2(acrossDigit, palm.y) - vec2(6.,45.)) / vec2(16.,19.);
      float cup = inside * exp(-dot(hollow,hollow));
      float pad = inside * smoothstep(18., 38., palm.y) * (1. - smoothstep(55., 78., palm.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.598,.264,.137), .74 * pad);
      diffuseColor.rgb *= 1. - vec3(.084,.146,.175) * crease;
      diffuseColor.rgb *= 1. - .065 * lines;
      // Let skin tone show through the nail, with a soft blush in the
      // middle and a gradual falloff in brightness toward the side walls.
      float dome = 1. - smoothstep(.08, 1.04, abs(bed.x));
      vec3 enamel = mix(vec3(.505,.218,.15), vec3(.663,.337,.241), dome);
      enamel += vec3(.065,.072,.06) * smoothstep(.56, .94, bed.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, enamel, plate) * (1. - .108 * cuticle);
      float cuff = 1. - smoothstep(7., 24., palm.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.514,.221,.107), cuff);
      float hairMask = wristMix * .21;
      ${epidermis}
      // Continue across the flatter palm past the wrist.
      vec2 palmUV = vec2(acrossDigit,palm.y + .42 * depth) / 74.;
      pigment = mix(texture2D(skinDetail, palmUV).rg, pigment, wristMix);
      float skinWeightMask = 1. - plate;
      // Less sheen in the folds, with the same roughness as the
      // forearm where the two materials meet at the wrist.
      float palmRoughness = roughnessFactor + .08 * pad + .1 * crease - .088 * head - .245 * plate;
      roughnessFactor = mix(palmRoughness + .28 * pigment.g * skinWeightMask, wristRoughness, wristMix);
    `).replace("#include <normal_fragment_maps>", `
      #include <normal_fragment_maps>
      float relief = .84 * head + .51 * tendon * dorsal - .24 * crease - .18 * flutes + .3 * plate * dome;
      vec2 tilt = vec2(dFdx(relief), dFdy(relief));
      normal = normalize(normal - vec3(clamp(tilt, vec2(-.12), vec2(.12)), 0.) * (1. - wristMix));
    `).replace("#include <opaque_fragment>", `
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * vec3(1.01,1.12,1.14), .168 * cuff);
      outgoingLight = mix(outgoingLight, vec3(.514,.221,.107), .18 * cuff);
      // Scatter a little warm light into the folds between fingers.
      float valleys = smoothstep(39., 74., palm.y) * (1. - smoothstep(83., 112., palm.y));
      float ambient = 1. - smoothstep(.10,.40,outgoingLight.r);
      outgoingLight += valleys * ambient * vec3(.148,.066,.029);
      // Broad skin bounce fills the creases between curled fingers.
      float bounceWeight = smoothstep(14., 65., palm.y) * (1. - .81 * plate);
      outgoingLight = mix(outgoingLight, vec3(.79,.355,.159), (.18 + .17 * ambient) * bounceWeight);
      // A broad fill on the palm-facing pads shows the webbing as the
      // hand turns toward the viewer, leaving the backs of the fingers matte.
      outgoingLight += vec3(.10,.044,.019) * inside * smoothstep(6.,30.,palm.y)
        * smoothstep(.05,.9,normal.z) * (1. - .25 * crease);
      outgoingLight = mix(outgoingLight, vec3(.73,.31,.148) * (1. - .13 * crease), .09 * pad);
      outgoingLight = mix(outgoingLight, vec3(.73,.326,.155), .34 * web * inside);
      outgoingLight += .098 * bounceWeight * vec3(1.,.7,.44)
        * pow(max(0.,dot(normal,normalize(vec3(-.5,.73,.54)))),5.);
      // Blush at the joints, cooler fine folds on the backs of the
      // knuckles, and a little translucent red at the fingertips.
      outgoingLight *= 1. - vec3(.071,.105,.128) * cup;
      outgoingLight *= 1. + vec3(.092,.019,-.042) * head + .104 * tendon * dorsal;
      outgoingLight += vec3(.058,.033,.015) * pad * (1. - cup);
      outgoingLight *= 1. - .053 * dorsal * lines;
      outgoingLight *= 1. + vec3(.037,-.054,-.065) * warmth;
      outgoingLight *= 1. - mix(lines * .058, flutes * .162, inside);
      outgoingLight *= 1. - vec3(.062,.107,.119) * crease;
      outgoingLight += vec3(.071,.016,.013) * smoothstep(94.,119.,palm.y) * (1. - plate);
      outgoingLight += vec3(.066,.042,.03) * plate * (.55 + .45 * dome);
      outgoingLight += vec3(.36,.31,.27) * plate * pow(max(0.,dot(normal,normalize(vec3(-.27,.41,.87)))),33.);
      outgoingLight *= 1. - .145 * (1. - smoothstep(10., 38., palm.y)) * max(0., -normal.x);
      // Preserve knuckle detail as the hand moves directly under the lamp.
      // Roll off only the brightest skin, leaving the nail and cuff intact.
      float over = max(0., outgoingLight.r - 1.05);
      outgoingLight *= 1. - .46 * over / (1. + over) * (1. - plate) * (1. - wristMix);
      ${wristBlend}
      #include <opaque_fragment>
      gl_FragColor.a = mix(.54 - .22 * pad, .19, wristMix);
    `);
  };
  return {
    dispose() {
      if (bracelet) bracelet.visible = visible ?? true;
      skin.dispose();
      body.geometry.dispose();
      body.geometry = original;
      hand.material = originalSkin;
    },
  };
}
