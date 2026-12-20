import { Euler, MathUtils, Quaternion, Vector3, type Object3D, type Vector2 } from "three";

const { damp, smoothstep, lerp } = MathUtils;
const torsoScale = 1.31;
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
    const scale = Math.max(right ? 1.38 : lerp(1.2, 1.47, turn * turn), distance / ((upper + lower) * (right ? .984 - turn * turn * .061 : .98)));
    const width = Math.min(1.65, scale);
    arm.scale.setScalar(width / torsoScale);
    forearm.position.copy(elbowRest).multiplyScalar(scale / width);
    hand.position.copy(wristRest).multiplyScalar(scale / width);
    hand.scale.setScalar(handScale / width);
    // The elbow lies on a circle around the shoulder-to-wrist axis.
    // Project the preferred bend direction onto that circle to avoid flips.
    const a = upper * scale, b = lower * scale;
    const along = (distance * distance + a * a - b * b) / (2 * distance);
    bend.set(right ? -1 - .25 * turn : .15, -1.33 - turn, lerp(-.08, right ? 1.54 : .08, turn));
    bend.addScaledVector(aim, -aim.dot(bend)).normalize();
    elbow.copy(aim).multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
    orientUpper(elbow);
    arm.rotateY(right ? -.38 + .14 * turn : .4);
    orientLower(wrist.sub(forearm.getWorldPosition(elbow)));
    forearm.rotateY(right ? -.26 * turn : -.82 * turn);
    hand.quaternion.copy(forearm.getWorldQuaternion(parent)).invert().multiply(palm);
  };
}

export function bindHost(model: Object3D, initialPillar: number) {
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
      neck.scale.setScalar(lerp(.82, .76, move) / torsoScale);
      model.position.set(
        lerp(.022, -.126, move) - .042 * glance,
        -.007 + idle * .001 + .012 * move + .009 * glance,
        .082 + .023 * move - .023 * glance,
      );
      model.rotation.y = lerp(-.22, .85, move);
      head.quaternion.setFromEuler(tilt.set(
        .025 - lookY + glance * .23 + lift * .12 + idle * .01,
        lerp(-.07, .35, move) + lookX + .24 * glance,
        lerp(-.15, -.255, move) + surprise * .22, "YXZ",
      )).multiply(mount).premultiply(head.parent!.getWorldQuaternion(parent).invert());

      // Desk coordinates in metres. Retract from the selected 64 mm-spaced
      // lever, clear the console, then follow its 27 mm power toggle arc.
      const pull = smoothstep(t, 0, .32);
      const support = smoothstep(t, .19, .57);
      tip.set(
        lerp(lerp(-.186 + .064 * selection, -.095, pull), .228, reach),
        lerp(lerp(.393 + .048 * lift, .372, pull) + .047 * Math.sin(pull * Math.PI), .36 + .026 * toggle, reach),
        lerp(lerp(.367, .274 - .045 * glance, pull), .305 + .027 * Math.cos(toggle - .5), reach),
      );
      const turn = smoothstep(t, 0, .72);
      right(
        tip, lerp(.20, -.23, turn), lerp(-.24 + .15 * selection, 1.42, turn),
        .04 + turn, 1 - pull, .4 + .21 * support, turn,
      );

      // A cheek-local target lets the supporting hand follow the gaze.
      face.localToWorld(cheek.set(.084, .673, .109));
      tip.set(.012 - move * .155, .318 + .051 * glance, .18).lerp(cheek, support);
      left(
        tip, lerp(.03, -1.69, support), lerp(-1.23, -.69, support),
        lerp(-.44, -1.07, support), .45 + .55 * support, .29 + .36 * support, support,
      );
      if (watch) {
        wrist.getWorldPosition(watch.position);
        forearm.getWorldQuaternion(watch.quaternion);
        watch.translateY(-.021);
      }
    },
  };
}
