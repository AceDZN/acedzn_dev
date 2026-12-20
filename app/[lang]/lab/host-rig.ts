import { Euler, MathUtils, Quaternion, Vector3, type Object3D, type Vector2 } from "three";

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
  const trunk = model.getObjectByName("mixamorigSpine")!;
  const right = side === "Right";
  const thumb = right ? [
    new Euler(.201, .653, -.642),
    new Euler(.235, -.275, -.185),
    new Euler(.025, 0, .006),
  ].map((angle, i) => {
    const joint = bone("HandThumb" + (i + 1));
    return { joint, rest: joint.quaternion.clone(), grip: new Quaternion().setFromEuler(angle) };
  }) : [];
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
    const handScale = right ? lerp(1.18, 1.122, turn) : 1.139;
    palm.setFromEuler(rotation.set(pitch, yaw, roll, "YXZ")).multiply(palmDown);
    for (let i = 0; i < fingers.length; i++) {
      const [base, middle, tip] = fingers[i];
      const amount = i === 0 ? .06 + .33 * point : curl + i * .045;
      base.rotation.set(.12 + (i - 1) * .03, 0, -amount);
      middle.rotation.set(0, 0, -amount * 1.35);
      tip.rotation.set(0, 0, -amount * .62);
    }
    // Oppose the thumb and let the index curl around the selected cap.
    // Open the grip before the console arrives, restoring the seated thumb.
    if (right) {
      const pinch = 1 - smoothstep(turn, 0, .21);
      if (pinch > 0) {
        const [base, middle, tip] = fingers[0];
        base.rotation.x = lerp(base.rotation.x, .171, pinch);
        base.rotation.z = lerp(base.rotation.z, -.603, pinch);
        middle.rotation.z = lerp(middle.rotation.z, -.734, pinch);
        tip.rotation.z = lerp(tip.rotation.z, -.325, pinch);
      }
      for (const { joint, rest, grip } of thumb) joint.quaternion.slerpQuaternions(rest, grip, pinch);
    }
    // Solve for the wrist given a precise contact on the pad of the index.
    const index = fingers[0];
    wrist.copy(index[3].position).multiplyScalar(.75);
    for (let i = 2; i >= 0; i--) wrist.applyQuaternion(index[i].quaternion).add(index[i].position);
    wrist.multiplyScalar(-handScale).applyQuaternion(palm).add(target);
    arm.getWorldPosition(shoulder);
    const distance = aim.subVectors(wrist, shoulder).length();
    aim.normalize();
    // The toy has short arms. Size the hands for the lens and extend
    // the sleeves only as needed, leaving a slight bend near full reach.
    const length = right ? lerp(1.1, 1.44, turn) : lerp(1.46, 1.847, turn * turn);
    const extension = right ? lerp(.968, .926, turn * turn) : .98;
    const reach = distance / ((upper + lower) * extension);
    // Ease through the minimum arm length so the elbow doesn't snap
    // into a bend when the wrist comes back toward the shoulder.
    const blend = right ? Math.max(0, .055 - Math.abs(length - reach)) : 0;
    const scale = Math.max(length, reach) + blend * blend / .22;
    const width = right ? 1.49 : 1.5;
    arm.scale.setScalar(width / trunk.scale.y);
    forearm.position.copy(elbowRest).multiplyScalar(scale / width);
    hand.position.copy(wristRest).multiplyScalar(scale / width);
    hand.scale.setScalar(handScale / width);
    // The elbow lies on a circle around the shoulder-to-wrist axis.
    // Project the preferred bend direction onto that circle to avoid flips.
    const a = upper * scale, b = lower * scale;
    const along = (distance * distance + a * a - b * b) / (2 * distance);
    if (right) bend.set(lerp(-.897, .108, turn), lerp(-.298, -1, turn), lerp(.31, .728, turn) + .39 * Math.sin(turn * Math.PI));
    else bend.set(lerp(.91, 1.63, turn), lerp(-1.18, -1, turn), lerp(.531, .02, turn));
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
    // Lift the knee before swinging the foot around the front corner.
    // Both offsets vanish at rest, including when reversing back to About.
    const lift = swing * weight;
    const clearance = lerp(.225, .085, smoothstep(weight, .31, .735));
    thigh.parent!.getWorldQuaternion(parent).invert();
    goal.set(.432 * weight - clearance * swing, -.149 * weight, .524 * weight + .128 * swing);
    thigh.position.copy(seat).add(goal.applyQuaternion(parent));
    // Adjust bone length independently of cloth width. Preserve the shoe
    // size as the nearer leg turns across the lens.
    const width = 1 + .5 * weight;
    const calf = 1 - .08 * weight;
    thigh.scale.setScalar(width);
    shin.scale.setScalar(calf / width);
    shin.position.y = (.139 + .05 * weight) * (1 + .914 * weight) / width;
    foot.position.y = (.139 + .024 * weight) * (1 + .067 * weight) / calf;
    aim(thigh, .017, .365, -.019, weight + .246 * lift);
    thigh.rotateY(-.11 * weight);
    aim(shin, .168, -.16, -.02, weight);
    shin.rotateY(.085 * weight);
    aim(foot, .105, .031, -.018, weight);
    foot.rotateY(.22 * weight);
    foot.scale.setScalar((1 - .3 * weight) * (1 + .067 * weight) / calf);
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
  const supportShoulder = model.getObjectByName("mixamorigLeftArm")!;
  const shoulderRest = supportShoulder.position.clone();
  const roll = new Quaternion(), anchor = new Vector3(), correction = new Vector3();
  const restSpine = spine.quaternion.clone(), seatSpine = spine.position.clone();
  spine.scale.setScalar(torsoScale);

  model.traverse(part => {
    if (part.type === "Mesh" || part.type === "SkinnedMesh") part.castShadow = part.receiveShadow = true;
  });
  let selection = initialPillar, lookX = 0, lookY = 0, surprise = 0, lift = 0, elapsed = 0;
  return {
    model,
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
      spine.position.copy(seatSpine);
      spine.quaternion.copy(restSpine);
      spine.scale.setScalar(torsoScale);
      neck.scale.setScalar(lerp(.735, .657, move) / torsoScale);
      head.position.y = lerp(.078, .108, move);
      model.rotation.set(lerp(.085, .042, move), lerp(.23, 1.36, move), lerp(-.076, -.57, move), "ZXY");
      model.position.set(0, 0, 0);
      head.getWorldPosition(tip);
      anchor.set(
        lerp(.027, -.16, move) - .042 * glance,
        lerp(.57, .584, move) + idle * .001 + .009 * glance,
        lerp(.055, .077, move) - .023 * glance,
      );
      model.position.copy(anchor).sub(tip);
      // Rotate and widen the upper body around the chin, keeping the
      // pelvis on its seated path and both hand targets in world space.
      spine.getWorldQuaternion(roll);
      spine.parent!.getWorldQuaternion(parent).invert();
      spine.quaternion.setFromEuler(tilt.set(.098 * move, .106 * move, -.124 * move, "ZXY"))
        .multiply(roll).premultiply(parent);
      spine.scale.setScalar(torsoScale + .21 * move);
      neck.scale.setScalar(lerp(.735, .657, move) / spine.scale.y);
      head.getWorldPosition(correction);
      spine.position.add(anchor.sub(correction).applyQuaternion(parent));
      supportShoulder.parent!.getWorldQuaternion(parent).invert();
      correction.set(.05, -.052, .029).applyQuaternion(parent);
      supportShoulder.position.copy(shoulderRest).addScaledVector(correction, move / spine.scale.y);
      leg(smoothstep(t, .39, 1));
      head.quaternion.setFromEuler(tilt.set(
        lerp(-.094, -.1, move) - lookY + glance * .23 + lift * .12 + idle * .01,
        lerp(.169, .918, move) + lookX + .24 * glance,
        lerp(-.219, -.315, move) + surprise * .22, "YXZ",
      )).multiply(mount).premultiply(head.parent!.getWorldQuaternion(parent).invert());

      // The 64 mm pitch of the angled switch bank has both X and Z components.
      // Pinch the 14 mm cap and lift to clear the bank.
      const pull = smoothstep(t, 0, .32);
      const support = smoothstep(t, .19, .57);
      const release = smoothstep(t, 0, .075) * (1 - smoothstep(t, .09, .32));
      // Bring the forearm around the front of the sliding player. Lead
      // with the knuckles while the elbow follows the shoulders.
      const sweep = smoothstep(t, .07, .41);
      const point = smoothstep(t, .38, .81);
      // Turn around the selected cap as the arm reaches across the bank,
      // preserving the fingertip offset in the local frame of the pinch.
      const pivot = .18 * selection;
      const sin = Math.sin(pivot), cos = Math.cos(pivot);
      const gripX = -.18642 + .06376 * selection - .01068 * cos + .01234 * sin;
      const gripZ = .37866 - .0055 * selection + .01068 * sin + .01234 * cos;
      // The power toggle pivots on the player, which is yawed by .04.
      // Follow the cap in world space with the pad against its left side.
      const angle = toggle - .5;
      const depth = .027 * Math.cos(angle);
      tip.set(
        lerp(lerp(gripX, -.086 + .082 * support, pull), .2529 + depth * Math.sin(.04), reach),
        lerp(lerp(.365 + .055 * lift, .401 - .025 * support, pull) + .036 * release, .374 + .027 * Math.sin(angle), reach),
        lerp(lerp(gripZ, .414 - .043 * support, pull), .2928 + depth * Math.cos(.04), reach),
      );
      const turn = smoothstep(t, 0, .72);
      right(
        tip, lerp(-.033, -.45, point), lerp(-.66 + pivot * (1 - pull), 1.161, sweep),
        lerp(.21, .93, turn), 1.244 * (1 - pull) + 1.023 * reach, lerp(.6, 1.014, support), turn,
      );

      // A cheek-local target lets the supporting hand follow the gaze.
      face.localToWorld(cheek.set(.051, .584, .103));
      tip.set(-.057 - move * .155, .332 + .051 * glance, .169).lerp(cheek, support);
      left(
        tip, lerp(-.067, -.676, support), lerp(-1.28, -1.35, support),
        lerp(-.423, -.095, support), lerp(.56, 1.775, support), lerp(.52, .679, support), support,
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
