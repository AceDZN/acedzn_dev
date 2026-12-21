import { MathUtils, Quaternion, Vector3, type Object3D, type SkinnedMesh } from "three";
import { bindWave } from "./wave";
import { seatedTrousers } from "./trousers";
import type { Travel } from "./travel";
import type { Room } from "./rooms";

function transform() {
  return { position: new Vector3(), quaternion: new Quaternion(), scale: new Vector3() };
}

function read(node: Object3D, into: ReturnType<typeof transform>) {
  into.position.copy(node.position);
  into.quaternion.copy(node.quaternion);
  into.scale.copy(node.scale);
}

// Lead with the index and let the last joint of each finger settle
// after its knuckle. The wrist turns just behind the forearm.
function handDelay(name: string) {
  if (name.endsWith("Hand")) return .026;
  const digit = /Hand(Thumb|Index|Middle|Ring|Pinky)([123])$/.exec(name);
  if (!digit) return 0;
  const order = ["Index", "Thumb", "Middle", "Ring", "Pinky"].indexOf(digit[1]);
  return .024 * (order - 2) + .018 * (Number(digit[2]) - 1);
}

// Keep the animation mixer and the two-bone solvers working on clean poses.
// Save the displayed pose before the mixer advances, then blend after IK.
// Interpolate wrist and head orientation independently of shoulder roll.
export function bindPoseTravel(model: Object3D, travel: Travel) {
  const nodes = [model];
  model.traverse(node => {
    if (node.type === "Bone") nodes.push(node);
  });
  const joints = nodes.map(node => ({
    node, start: transform(), end: transform(),
    world: /(?:Head|Arm|Hand|Leg|Foot)$/.test(node.name),
    farArm: /Left(?:ForeArm|Hand)/.test(node.name),
    delay: handDelay(node.name),
  }));
  const head = model.getObjectByName("mixamorigHead")!;
  const wrist = model.getObjectByName("mixamorigLeftHand")!;
  const forearm = wrist.parent!;
  const from = new Vector3(), to = new Vector3(), delta = new Vector3();
  const hand = model.getObjectByName("mixamorigRightHand")!;
  const index = [1, 2, 3].map(i => model.getObjectByName("mixamorigRightHandIndex" + i)!);
  const axis = new Vector3(0, 0, 1);
  const parent = new Quaternion(), rotation = new Quaternion();
  let serial = travel.serial, blended = false;
  const palm = bindWave(model);
  let cloth: ReturnType<typeof seatedTrousers> | undefined;
  let weight = 0, startWeight = 0, watchSize = 1;
  let greeting = travel.weights.contact, startGreeting = greeting;
  let step = travel.weights.notes, startStep = step;
  let reading = travel.weights.resume ?? 0, startReading = reading;
  let swingLift = 0, startLift = 0;
  let leavingBench = 0;
  const foot = model.getObjectByName("mixamorigLeftFoot")!;
  const shin = foot.parent!;
  const thigh = shin.parent!;
  function stepOverDesk(lift: number) {
    // Fold at the hip to clear the rolling leaf, then extend the knee
    // slightly on the descent. Keep the sole pointing at the worktop.
    foot.getWorldQuaternion(rotation);
    axis.set(-1,0,0).applyQuaternion(thigh.parent!.getWorldQuaternion(parent).invert());
    thigh.rotateOnWorldAxis(axis, .32 * lift);
    axis.set(-1,0,0).applyQuaternion(thigh.getWorldQuaternion(parent).invert());
    shin.rotateOnWorldAxis(axis, .54 * lift);
    foot.quaternion.copy(shin.getWorldQuaternion(parent).invert()).multiply(rotation);
  }
  function swing(hand: Object3D, angle: number, carry: number, yaw = 0) {
    const elbow = hand.parent!;
    hand.getWorldQuaternion(rotation);
    axis.set(0,0,1).applyQuaternion(elbow.parent!.getWorldQuaternion(parent).invert());
    elbow.rotateOnWorldAxis(axis, angle);
    if (yaw) {
      axis.set(0,1,0).applyQuaternion(parent);
      elbow.rotateOnWorldAxis(axis, yaw);
    }
    // Carry the palm through the same arc as the forearm. A small
    // counter-rotation keeps the relaxed wrist from looking rigid.
    hand.quaternion.slerp(elbow.getWorldQuaternion(parent).invert().multiply(rotation), 1 - carry);
  }

  return {
    before(watch: Object3D | null) {
      if (serial !== travel.serial) {
        serial = travel.serial;
        head.getWorldPosition(from);
        startWeight = weight;
        startStep = step;
        startReading = reading;
        startGreeting = greeting;
        startLift = swingLift;
        leavingBench = 1 - travel.wide;
        watchSize = watch?.scale.x ?? 1;
        for (const { node, start, world } of joints) {
          read(node, start);
          if (world) node.getWorldQuaternion(start.quaternion);
        }
      }
      if (blended) {
        for (const { node, end } of joints) {
          node.position.copy(end.position);
          node.quaternion.copy(end.quaternion);
          node.scale.copy(end.scale);
        }
        blended = false;
      }
    },
    after(room: Room | undefined, portrait: boolean, watch: Object3D | null) {
      const t = MathUtils.smoothstep(travel.phase, .055, .82);
      const seated = !portrait && (room === "archive" || room === "resume");
      if (seated && !cloth) cloth = seatedTrousers(model.getObjectByName("Body") as SkinnedMesh);
      weight = MathUtils.lerp(startWeight, Number(seated), t);
      cloth?.update(weight);
      const targetGreeting = Number(room === "contact");
      greeting = MathUtils.lerp(startGreeting, targetGreeting, t);
      const targetStep = Number(room === "notes");
      step = MathUtils.lerp(startStep, targetStep, t);
      const targetReading = Number(room === "resume");
      reading = MathUtils.lerp(startReading, targetReading, t);
      if (t === 1) {
        swingLift = 0;
        return;
      }
      head.getWorldPosition(to);
      for (const { node, end, world } of joints) {
        read(node, end);
        if (world) node.getWorldQuaternion(end.quaternion);
      }
      // Parents are visited first. Store the local destination again
      // before applying its world-space interpolant.
      const arc = 4 * t * (1 - t);
      const sameSeat = startWeight * Number(seated);
      // Release the cheek before rising. When the elbow already has
      // support, lift off the knee early and ease into cheek contact.
      const chin = startReading - targetReading;
      const kneeToCheek = sameSeat * targetReading * (1 - startReading);
      const reach = t + arc * (.123 * chin + .065 * (startGreeting - targetGreeting)
        + .3 * kneeToCheek * (1 - t));
      for (const { node, start, end, world, delay, farArm } of joints) {
        const pace = farArm ? reach : t;
        node.position.lerp(start.position, 1 - pace);
        node.scale.lerp(start.scale, 1 - t);
        // Fade the offset at both ends so redirected moves begin at the
        // displayed pose and the final frame lands on the exact IK target.
        // Turn the palm up with the forearm and curl the fingers as
        // they leave the knee, keeping the stagger between knuckles.
        const lead = farArm && node !== forearm ? .13 * kneeToCheek : 0;
        const turn = pace + (lead - delay) * 4 * pace * (1 - pace);
        if (world) {
          rotation.slerpQuaternions(start.quaternion, end.quaternion, turn);
          end.quaternion.copy(node.quaternion);
          node.parent!.getWorldQuaternion(parent).invert();
          node.quaternion.multiplyQuaternions(parent, rotation);
        } else node.quaternion.slerp(start.quaternion, 1 - turn);
      }
      delta.lerpVectors(from, to, t).sub(head.getWorldPosition(to));
      // The captured pose includes any unfinished swing. As that pose
      // blends out, open up the remaining range for the next gesture.
      const inherited = startLift * (1 - t);
      const swingArc = arc * (1 - inherited);
      swingLift = inherited + swingArc;
      // Fold the index as the cap clears the pad, then open it again
      // before the gesture toward the CRT. Blend to a loose grip so a
      // redirected move cannot add a second curl to an already bent joint.
      if (leavingBench && room) {
        const release = leavingBench * MathUtils.smoothstep(travel.phase, .105, .27)
          * (1 - MathUtils.smoothstep(travel.phase, .29, .52));
        const [base, middle, tip] = index;
        base.rotation.z = MathUtils.lerp(base.rotation.z, -.54, release);
        middle.rotation.z = MathUtils.lerp(middle.rotation.z, -.91, release);
        tip.rotation.z = MathUtils.lerp(tip.rotation.z, -.405, release);
      }
      // The elbow and cushion stay planted when only the deck changes.
      delta.y += .019 * swingArc * (1 - sameSeat);
      model.position.add(delta);
      if (travel.weights.notes > 0) thigh.parent!.getWorldPosition(travel.hips);
      // For the foot and waving hand, the arc is tied to a specific room.
      // Subtract the part already in the starting pose. For a quadratic
      // arc this leaves 4t(1-t) times the squared change in room weight.
      if (targetStep !== startStep) stepOverDesk(arc * (targetStep - startStep) ** 2);
      // Lift the resting hand clear of the crossing knee. Unfold the
      // greeting away from the cheek, keeping the watch on the radius.
      const wave = 4 * reach * (1 - reach) * (targetGreeting - startGreeting) ** 2;
      const passingKnee = startWeight * targetStep + startStep * Number(seated);
      const lift = .376 - .355 * sameSeat - .078 * passingKnee;
      // Bring the fingers in front of the thigh as it uncrosses,
      // then coast down onto the leg after the shoe has cleared it.
      swing(hand, lift * swingArc * (1 + .3 * (1 - 2 * t)), .72, -.39 * passingKnee * swingArc);
      const release = 1 - greeting;
      // A wide sweep would put the wrist through the cartridge rack.
      // Fold the arm in toward the torso while crossing the bench.
      const bench = Math.max(0, 1 - travel.wide);
      const tuck = MathUtils.smoothstep(bench, 0, .28);
      const sweep = MathUtils.lerp(-.47 - .66 * release * release, .245, tuck);
      // From the cheek to the stool, guide the watch around the raised
      // knee instead of passing across the other hand in silhouette.
      const clear = swingArc * (startReading * targetStep + startStep * targetReading);
      const around = .86 * clear + .39 * sameSeat * swingArc;
      swing(wrist, sweep * wave - .16 * clear, .86, around);
      if (watch) {
        wrist.getWorldPosition(watch.position);
        forearm.getWorldQuaternion(watch.quaternion);
        watch.scale.setScalar(MathUtils.lerp(watchSize, watch.scale.x, t));
        watch.translateY(-.021 * watch.scale.x);
      }
      blended = true;
    },
    dispose() {
      cloth?.dispose();
      palm.dispose();
    },
  };
}
