import { Euler, MathUtils, Quaternion, Vector3, type Mesh, type MeshStandardMaterial, type Object3D, type Vector2 } from "three";

const { damp, smoothstep, lerp } = MathUtils;
const torsoScale = 1.62;

// On this Mixamo rig, palm down means local +Y points forward, +X down.
const palmDown = new Quaternion(-.5, .5, .5, -.5);
const up = new Vector3(0, 1, 0);

function bindArm(model: Object3D, side: "Right" | "Left") {
  const bone = (name: string) => model.getObjectByName("mixamorig" + side + name)!;
  const arm = bone("Arm");
  const forearm = bone("ForeArm");
  const hand = bone("Hand");
  const fingers = ["Index", "Middle", "Ring", "Pinky"].map(name =>
    [1, 2, 3, 4].map(index => bone("Hand" + name + index))
  );
  const right = side === "Right";
  const handScale = right ? 1.18 : 1.139;
  const upper = forearm.position.length();
  const lower = hand.position.length();
  const elbowRest = forearm.position.clone(), wristRest = hand.position.clone();
  const shoulder = new Vector3(), wrist = new Vector3(), elbow = new Vector3();
  const aim = new Vector3(), bend = new Vector3();
  const rotation = new Euler(), palm = new Quaternion(), parent = new Quaternion();

  // Transport the seated pose's twist along the new bone direction. Both
  // segments point along local Y, but the two arms have different rolls.
  function align(segment: Object3D) {
    const rest = segment.getWorldQuaternion(new Quaternion());
    const direction = up.clone().applyQuaternion(rest);
    return (to: Vector3) => {
      segment.parent!.getWorldQuaternion(parent).invert();
      segment.quaternion.setFromUnitVectors(direction, to.normalize())
        .multiply(rest).premultiply(parent);
    };
  }
  const orientUpper = align(arm);
  const orientLower = align(forearm);

  return (target: Vector3, pitch: number, yaw: number, roll: number, point: number, curl: number, turn: number) => {
    palm.setFromEuler(rotation.set(pitch, yaw, roll, "YXZ")).multiply(palmDown);
    for (let i = 0; i < fingers.length; i++) {
      const [base, middle, tip] = fingers[i];
      const amount = i === 0 ? .06 + .33 * point : curl + i * .045;
      base.rotation.set(.12 + (i - 1) * .03, 0, -amount);
      middle.rotation.set(0, 0, -amount * 1.35);
      tip.rotation.set(0, 0, -amount * .62);
    }
    // Solve for the wrist given a precise contact on the pad of the index.
    const index = fingers[0];
    wrist.copy(index[3].position).multiplyScalar(.75);
    for (let i = 2; i >= 0; i--) wrist.applyQuaternion(index[i].quaternion).add(index[i].position);
    wrist.multiplyScalar(-handScale).applyQuaternion(palm).add(target);
    arm.getWorldPosition(shoulder);
    const distance = aim.subVectors(wrist, shoulder).length();
    aim.normalize();
    // The toy has very short arms. Keep its hands the same size and extend
    // the sleeves only as needed, leaving a slight bend near full reach.
    const length = right ? 1.1 : lerp(1.46, 2.02, turn * turn);
    const extension = right ? lerp(.973, .942, turn * turn) : .98;
    const scale = Math.max(length, distance / ((upper + lower) * extension));
    const width = right ? 1.49 : 1.5;
    arm.scale.setScalar(width / torsoScale);
    forearm.position.copy(elbowRest).multiplyScalar(scale / width);
    hand.position.copy(wristRest).multiplyScalar(scale / width);
    hand.scale.setScalar(handScale / width);
    // The elbow lies on a circle around the shoulder-to-wrist axis.
    // Project the preferred bend direction onto that circle to avoid flips.
    const a = upper * scale, b = lower * scale;
    const along = (distance * distance + a * a - b * b) / (2 * distance);
    if (right) bend.set(lerp(-.897, -.01, turn), lerp(-.422, -1, turn), lerp(.31, .17, turn));
    else bend.set(lerp(.91, .8, turn), lerp(-1.18, -1, turn), lerp(.531, .35, turn));
    bend.addScaledVector(aim, -aim.dot(bend)).normalize();
    elbow.copy(aim).multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
    orientUpper(elbow);
    arm.rotateY(right ? -.38 - .77 * turn : .07);
    orientLower(wrist.sub(forearm.getWorldPosition(elbow)));
    forearm.rotateY(right ? .24 + .47 * turn : -.32 - .6 * turn);
    hand.quaternion.copy(forearm.getWorldQuaternion(parent)).invert().multiply(palm);
  };
}

// Lift the knee as the bench slides away. The shin arcs past its front edge.
function bindKnee(model: Object3D) {
  const thigh = model.getObjectByName("mixamorigRightUpLeg")!;
  const shin = model.getObjectByName("mixamorigRightLeg")!;
  const foot = model.getObjectByName("mixamorigRightFoot")!;
  const seat = thigh.position.clone();
  const rest = [thigh, shin, foot].map(b => b.quaternion.clone());
  const direction = new Vector3(), goal = new Vector3();
  const parent = new Quaternion(), world = new Quaternion();
  const turn = new Quaternion();
  function aim(bone: Object3D, x: number, y: number, z: number, weight: number) {
    bone.getWorldQuaternion(world);
    direction.copy(up).applyQuaternion(world);
    turn.setFromUnitVectors(direction, goal.set(x, y, z).normalize());
    bone.parent!.getWorldQuaternion(parent).invert();
    bone.quaternion.slerp(world.premultiply(turn).premultiply(parent), weight);
  }
  return (weight: number) => {
    thigh.quaternion.copy(rest[0]);
    shin.quaternion.copy(rest[1]);
    foot.quaternion.copy(rest[2]);
    // Compensate for the seated figurine’s short femur in this close lens.
    // The knee clears the left edge first, then the shoe turns across the desk.
    const swing = Math.sin(weight * Math.PI);
    thigh.parent!.getWorldQuaternion(parent).invert();
    goal.set(.153 * weight - .112 * swing, -.14 * weight, .252 * weight + .112 * swing);
    thigh.position.copy(seat).add(goal.applyQuaternion(parent));
    thigh.scale.setScalar(1 + .114 * weight);
    shin.position.y = .139 + .329 * weight;
    foot.position.y = .139 + .001 * weight;
    aim(thigh, .399, .409, .298, weight);
    aim(shin, .124, -.116, -.004, weight);
    aim(foot, .105, .031, -.018, weight);
    foot.rotateY(.12 * weight);
    foot.scale.setScalar(1 - .3 * weight);
  };
}

export function bindHost(model: Object3D, initialPillar: number) {
  const leg = bindKnee(model);
  const spine = model.getObjectByName("mixamorigSpine")!;
  const neck = model.getObjectByName("mixamorigNeck")!;
  const head = model.getObjectByName("mixamorigHead")!;
  const face = model.getObjectByName("HeadMount")!;
  const mount = face.quaternion.clone().invert();
  const cheek = new Vector3();
  const forearm = model.getObjectByName("mixamorigLeftForeArm")!;
  const wrist = model.getObjectByName("mixamorigLeftHand")!;
  const right = bindArm(model, "Right"), left = bindArm(model, "Left");
  const parent = new Quaternion(), tilt = new Euler(), tip = new Vector3();
  spine.scale.setScalar(torsoScale);

  model.traverse(part => {
    if (part.type === "Mesh" || part.type === "SkinnedMesh") part.castShadow = part.receiveShadow = true;
  });
  model.getObjectByName("Bracelet")!.visible = false;
  const hand = model.getObjectByName("WavingHand") as Mesh;
  const skin = hand.material = (hand.material as MeshStandardMaterial).clone();
  skin.color.setRGB(.77, .83, .83);
  skin.roughness = .61;
  const body = model.getObjectByName("Body") as Mesh;
  const cotton = body.material as MeshStandardMaterial;
  cotton.color.setRGB(.69, .84, .88);
  cotton.roughness = .66;
  // Use bind-space coordinates so the weave and seams travel with the cloth.
  // The right wrist also needs a fill where the bracelet was baked in.
  const dress = cotton.onBeforeCompile.bind(cotton);
  cotton.customProgramCacheKey = () => "lab-body";
  cotton.onBeforeCompile = (shader, renderer) => {
    dress(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        vec3 thread = fabricPoint;
        float cloth = (1. - smoothstep(295.,342.,thread.y)) * smoothstep(80.,100.,thread.y);
        float shirt = smoothstep(366., 390., thread.y) * (1. - smoothstep(.035,.1,warm));
        float twill = sin(6.3 * thread.y + 2.5 * (thread.x + thread.z));
        float knee = thread.y + .35 * thread.x;
        float seam = abs(thread.z + 2. + 4. * sin(thread.y * .055));
        float crease = sin(.32*knee + 1.6*sin(.088*thread.z)) * exp(-.0008*(knee-162.)*(knee-162.));
        float fold = sin(.245 * thread.y + .05 * thread.x + 2. * sin(.071*thread.x));
        float gathering = smoothstep(44.,93.,abs(thread.x)) + (1. - smoothstep(383.,435.,thread.y));
        float hem = (1. - smoothstep(1., 2.2, seam)) * cloth;
        float ridge = cloth * crease * .8 + shirt * fold * gathering * .48 + .5 * hem;
        diffuseColor.rgb *= 1. + cloth * vec3(.98, .7, .58);
        diffuseColor.rgb *= 1. + .13 * ridge + .055 * twill * (shirt + cloth);
        diffuseColor.rgb *= 1. - hem * (.22 - .15 * step(.4,fract(thread.y * .4)));
        float wrist = smoothstep(194.,217., -fabricPoint.x);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.54, .235, .1), wrist);
        roughnessFactor -= .065 * smoothstep(135., 174., abs(fabricPoint.x));
      `)
      .replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        vec2 slope = clamp(vec2(dFdx(ridge),dFdy(ridge)),vec2(-.24),vec2(.24));
        normal = normalize(normal - vec3(slope, 0.) * .75);
      `);
  };
  const portrait = model.getObjectByName("Face") as Mesh;
  const sculpt = portrait.material = (portrait.material as MeshStandardMaterial).clone();
  sculpt.roughness = .495;
  const teeth = model.getObjectByName("UpperTeeth") as Mesh;
  const ivory = teeth.material = (teeth.material as MeshStandardMaterial).clone();
  ivory.emissive.setRGB(.14, .125, .105);
  // Catchlight confined to the blue irises, so it disappears on blink.
  sculpt.onBeforeCompile = shader => {
    shader.vertexShader = "varying vec3 portraitPoint;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nportraitPoint = position;");
    shader.fragmentShader = "varying vec3 portraitPoint;\n" + shader.fragmentShader.replace(
      "#include <emissivemap_fragment>", `
        #include <emissivemap_fragment>
        vec2 local = portraitPoint.xy - vec2(portraitPoint.x < 0. ? -.117 : .112, .854);
        float iris = (1. - smoothstep(.022, .035, length(local)))
            * smoothstep(-.002, .006, diffuseColor.b - diffuseColor.r);
        float glint = 1. - smoothstep(.002, .006, distance(local, vec2(-.005, .006)));
        totalEmissiveRadiance += iris * (vec3(.004,.05,.092) + vec3(glint));
      `);
  };
  let selection = initialPillar, lookX = 0, lookY = 0, surprise = 0, lift = 0, elapsed = 0;
  return {
    model,
    dispose() { skin.dispose(); sculpt.dispose(); ivory.dispose(); },
    update(t: number, pillar: number, pointer: Vector2, egg: boolean, reduced: boolean, dt: number, watch: Object3D | null) {
      const move = smoothstep(t, .04, .57);
      const glance = Math.sin(Math.PI * smoothstep(t, .15, 1));
      const reach = smoothstep(t, .58, .86);
      const toggle = smoothstep(t, .86, .95);
      elapsed += dt;
      const idle = reduced ? 0 : Math.sin(elapsed * 1.68);
      selection = reduced ? pillar : damp(selection, pillar, 10, dt);
      lift = reduced ? 0 : damp(lift, Math.min(1, Math.abs(pillar - selection) * 3), 25, dt);
      surprise = reduced ? 0 : damp(surprise, Number(egg), 14, dt);
      lookX = reduced ? 0 : damp(lookX, pointer.x * .15, 7, dt);
      lookY = reduced ? 0 : damp(lookY, pointer.y * .10, 7, dt);
      // Lean out of the console's path, then turn back toward the visitor.
      // Keep the head on its camera path as the chest rolls under it.
      neck.scale.setScalar(lerp(.735, .657, move) / torsoScale);
      head.position.y = lerp(.078, .108, move);
      model.rotation.set(lerp(.085, .042, move), lerp(.23, 1.228, move), lerp(-.076, -.59, move), "ZXY");
      model.position.set(0, 0, 0);
      head.getWorldPosition(tip);
      model.position.set(
        lerp(.027, -.167, move) - .042 * glance,
        lerp(.57, .584, move) + idle * .001 + .009 * glance,
        lerp(.055, .077, move) - .023 * glance,
      ).sub(tip);
      leg(smoothstep(t, .5, .9));
      head.quaternion.setFromEuler(tilt.set(
        lerp(-.094, -.1, move) - lookY + glance * .23 + lift * .12 + idle * .01,
        lerp(.169, .918, move) + lookX + .24 * glance,
        lerp(-.219, -.358, move) + surprise * .22, "YXZ",
      )).multiply(mount).premultiply(head.parent!.getWorldQuaternion(parent).invert());

      // The 64 mm pitch of the angled switch bank has both X and Z components.
      // Pinch the 14 mm cap, lift to clear it, then track the power toggle arc.
      const pull = smoothstep(t, 0, .32);
      const support = smoothstep(t, .19, .57);
      tip.set(
        lerp(lerp(-.185 + .06395 * selection, -.095, pull), .233, reach),
        lerp(lerp(.3668 + .055 * lift, .372, pull) + .047 * Math.sin(pull * Math.PI), .36 + .026 * toggle, reach),
        lerp(lerp(.386 - .00575 * selection, .274 - .045 * glance, pull), .305 + .027 * Math.cos(toggle - .5), reach),
      );
      const turn = smoothstep(t, 0, .72);
      right(
        tip, lerp(.236, -.306, turn), lerp(-.488 + .05 * selection, 1.52, turn),
        lerp(.365, .91, turn), 1.244 * (1 - pull) + .976 * reach, lerp(.629, .964, support), turn,
      );

      // A cheek-local target lets the supporting hand follow the gaze.
      face.localToWorld(cheek.set(.05, .613, .109));
      tip.set(-.057 - move * .155, .332 + .051 * glance, .169).lerp(cheek, support);
      left(
        tip, lerp(-.067, -.594, support), lerp(-1.28, -1.35, support),
        lerp(-.423, -.095, support), lerp(.56, 1.51, support), lerp(.52, .677, support), support,
      );
      if (watch) {
        wrist.getWorldPosition(watch.position);
        forearm.getWorldQuaternion(watch.quaternion);
        watch.translateY(-.021);
        watch.rotateY(.256 * (1 - support));
      }
    },
  };
}
