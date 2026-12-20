import { Euler, MathUtils, Quaternion, Vector3, type Mesh, type MeshStandardMaterial, type Object3D, type Vector2 } from "three";

const { damp, smoothstep, lerp } = MathUtils;
const torsoScale = 1.36;
const handScale = 1.07;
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
    const scale = Math.max(right ? 1.42 : lerp(1.33, 1.47, turn * turn), distance / ((upper + lower) * (right ? .984 - turn * turn * .09 : .98)));
    const width = Math.min(1.45, scale);
    arm.scale.setScalar(width / torsoScale);
    forearm.position.copy(elbowRest).multiplyScalar(scale / width);
    hand.position.copy(wristRest).multiplyScalar(scale / width);
    hand.scale.setScalar(handScale / width);
    // The elbow lies on a circle around the shoulder-to-wrist axis.
    // Project the preferred bend direction onto that circle to avoid flips.
    const a = upper * scale, b = lower * scale;
    const along = (distance * distance + a * a - b * b) / (2 * distance);
    bend.set(right ? -1 - .25 * turn : .15, -1.33 - turn, lerp(-.08, right ? 1.29 : .08, turn));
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
    thigh.scale.setScalar(1 + .4 * weight);
    shin.position.y = .139 + .152 * weight;
    foot.position.y = .139 + .08 * weight;
    aim(thigh, .16, .082, .36, weight);
    aim(shin, .136, -.059, .265, weight);
    aim(foot, .112, .10, .01, weight);
    foot.rotateY(.65 * weight);
    foot.scale.setScalar(1 - .18 * weight);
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
  skin.roughness = .56;
  const body = model.getObjectByName("Body") as Mesh;
  const cotton = body.material as MeshStandardMaterial;
  cotton.color.setRGB(.69, .84, .88);
  cotton.roughness = .66;
  // Fill the dark baked-in bracelet shadow under the separate hand mesh.
  const dress = cotton.onBeforeCompile.bind(cotton);
  cotton.customProgramCacheKey = () => "lab-body";
  cotton.onBeforeCompile = (shader, renderer) => {
    dress(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        float wrist = smoothstep(194.,217., -fabricPoint.x);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.54, .235, .1), wrist);
        roughnessFactor -= .1 * smoothstep(135., 174., abs(fabricPoint.x));
      `);
  };
  const portrait = model.getObjectByName("Face") as Mesh;
  const sculpt = portrait.material = (portrait.material as MeshStandardMaterial).clone();
  sculpt.roughness = .45;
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
        totalEmissiveRadiance += iris * (vec3(.006,.025,.045) + vec3(glint));
      `);
  };
  let selection = initialPillar, lookX = 0, lookY = 0, surprise = 0, lift = 0, elapsed = 0;
  return {
    model,
    dispose() { skin.dispose(); sculpt.dispose(); },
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
      neck.scale.setScalar(lerp(.745, .705, move) / torsoScale);
      model.position.set(
        lerp(.015, -.318, move) - .042 * glance,
        .018 + idle * .001 + .023 * move + .009 * glance,
        .06 + .023 * move - .023 * glance,
      );
      model.rotation.set(.02, lerp(-.23, .85, move), -.31 * move, "ZXY");
      leg(smoothstep(t, .5, .9));
      head.quaternion.setFromEuler(tilt.set(
        -.01 - lookY + glance * .23 + lift * .12 + idle * .01,
        lerp(.115, .55, move) + lookX + .24 * glance,
        lerp(-.15, -.39, move) + surprise * .22, "YXZ",
      )).multiply(mount).premultiply(head.parent!.getWorldQuaternion(parent).invert());

      // Desk coordinates in metres. Retract from the selected 64 mm-spaced
      // lever, clear the console, then follow its 27 mm power toggle arc.
      const pull = smoothstep(t, 0, .32);
      const support = smoothstep(t, .19, .57);
      tip.set(
        lerp(lerp(-.186 + .064 * selection, -.095, pull), .233, reach),
        lerp(lerp(.394 + .048 * lift, .372, pull) + .047 * Math.sin(pull * Math.PI), .36 + .026 * toggle, reach),
        lerp(lerp(.372, .274 - .045 * glance, pull), .305 + .027 * Math.cos(toggle - .5), reach),
      );
      const turn = smoothstep(t, 0, .72);
      right(
        tip, lerp(.075, -.11, turn), lerp(.205 + .05 * selection, 1.42, turn),
        -.05 + 1.22 * turn, 1 - pull + .71 * reach, .47 + .3 * support, turn,
      );

      // A cheek-local target lets the supporting hand follow the gaze.
      face.localToWorld(cheek.set(.067, .638, .099));
      tip.set(.012 - move * .155, .318 + .051 * glance, .18).lerp(cheek, support);
      left(
        tip, lerp(.07, -.87, support), lerp(-1.23, -1.42, support),
        lerp(-.44, -.65, support), .45 + .55 * support, .29 + .36 * support, support,
      );
      if (watch) {
        wrist.getWorldPosition(watch.position);
        forearm.getWorldQuaternion(watch.quaternion);
        watch.translateY(-.021);
      }
    },
  };
}
