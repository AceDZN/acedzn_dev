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
    lead: /Shoulder$/.test(node.name) ? .078 : /(?:Left|Right)Arm$/.test(node.name) ? .033 : 0,
    delay: handDelay(node.name),
  }));
  const head = model.getObjectByName("mixamorigHead")!;
  const spine = model.getObjectByName("mixamorigSpine")!;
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
  let standing = 0, startStanding = 0;
  let reading = travel.weights.resume ?? 0, startReading = reading;
  let swingLift = 0, startLift = 0;
  let leavingBench = 0;
  const foot = model.getObjectByName("mixamorigLeftFoot")!;
  const shin = foot.parent!;
  const thigh = shin.parent!;
  const alignment = new Quaternion();
  const shoes = ["Right", "Left"].map(side => {
    const shoe = model.getObjectByName("mixamorig" + side + "Foot")!;
    return {
      shoe, calf: shoe.parent!, skin: model.getObjectByName(side + "ShinSkin"),
      start: new Vector3(), end: new Vector3(), stride: 0,
    };
  });
  // The two standing portraits are a short step apart on the desk.
  // Solve each calf to its own footprint while preserving the sole angle.
  function plantShoes(amount: number) {
    for (const { shoe, calf, skin, start, end, stride } of shoes) {
      end.lerp(start, 1 - stride);
      // Swing each shoe around the planted ankle as the legs cross.
      const lift = 4 * stride * (1 - stride);
      end.x += (shoe === foot ? -.028 : .032) * lift;
      end.y += .021 * lift;
      shoe.getWorldQuaternion(rotation);
      shoe.getWorldPosition(delta).lerp(end, amount);
      delta.sub(calf.getWorldPosition(axis));
      calf.getWorldQuaternion(parent);
      axis.set(0, 1, 0).applyQuaternion(parent);
      const ratio = delta.length() / (shoe.position.y * calf.matrixWorld.getMaxScaleOnAxis());
      shoe.position.y *= ratio;
      if (skin) skin.scale.y *= ratio;
      parent.premultiply(alignment.setFromUnitVectors(axis, delta.normalize()));
      calf.quaternion.copy(calf.parent!.getWorldQuaternion(alignment).invert()).multiply(parent);
      shoe.quaternion.copy(parent.invert()).multiply(rotation);
    }
  }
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
        startStanding = standing;
        for (const { shoe, start } of shoes) shoe.getWorldPosition(start);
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
      const onDesk = portrait && (room === "archive" || room === "resume");
      standing = MathUtils.lerp(startStanding, Number(onDesk), t);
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
      const sameDesk = startStanding * Number(onDesk);
      if (sameDesk) {
        for (const footstep of shoes) {
          const first = footstep === shoes[startReading > .5 ? 1 : 0];
          footstep.stride = MathUtils.smoothstep(t, first ? 0 : .5, first ? .5 : 1);
          footstep.shoe.getWorldPosition(footstep.end);
        }
      }
      for (const { node, end, world } of joints) {
        read(node, end);
        if (world) node.getWorldQuaternion(end.quaternion);
      }
      // Parents are visited first. Store the local destination again
      // before applying its world-space interpolant.
      const arc = 4 * t * (1 - t);
      const sameSeat = startWeight * Number(seated);
      // A redirected pose already contains part of the preceding lift.
      const inherited = startLift * (1 - t);
      const swingArc = arc * (1 - inherited);
      swingLift = inherited + swingArc;
      const transfer = swingArc * (1 - sameSeat - sameDesk);
      const lead = transfer * (1.65 - 1.55 * t);
      // Stand over the planted shoe until the next prop can support the elbow.
      const balance = sameDesk * swingArc;
      const unload = sameDesk * MathUtils.smoothstep(t, 0, .14) * MathUtils.smoothstep(1 - t, 0, .14);
      const changeChair = startStep * targetGreeting + startGreeting * targetStep;
      const push = changeChair * swingArc;
      const direction = MathUtils.clamp((to.x - from.x) * 6, -1, 1);
      // Release the cheek before rising. When the elbow already has
      // support, lift off the knee early and ease into cheek contact.
      const chin = startReading - targetReading;
      const kneeToCheek = sameSeat * targetReading * (1 - startReading);
      const reach = t + arc * (.123 * chin + .065 * (startGreeting - targetGreeting)
        + .3 * kneeToCheek * (1 - t));
      for (const { node, start, end, world, delay, farArm, lead: advance } of joints) {
        const pace = farArm ? reach : t + advance * lead;
        node.position.lerp(start.position, 1 - pace);
        node.scale.lerp(start.scale, 1 - t);
        // Fade the offset at both ends so redirected moves begin at the
        // displayed pose and the final frame lands on the exact IK target.
        // Turn the palm up with the forearm and curl the fingers as
        // they leave the knee, keeping the stagger between knuckles.
        const palmLead = farArm && node !== forearm ? .13 * kneeToCheek : 0;
        let turn = pace + (palmLead - delay) * 4 * pace * (1 - pace);
        if (sameDesk && (node === shoes[0].shoe || node === foot)) {
          turn = MathUtils.lerp(t, shoes[node === foot ? 1 : 0].stride, sameDesk);
        }
        if (world) {
          rotation.slerpQuaternions(start.quaternion, end.quaternion, turn);
          end.quaternion.copy(node.quaternion);
          node.parent!.getWorldQuaternion(parent).invert();
          node.quaternion.multiplyQuaternions(parent, rotation);
        } else node.quaternion.slerp(start.quaternion, 1 - turn);
        if (node === head && balance) {
          axis.set(0, 0, 1).applyQuaternion(node.parent!.getWorldQuaternion(parent).invert());
          node.rotateOnWorldAxis(axis, .22 * balance);
        }
        if (node === spine) {
          // Load the forward hip before the pelvis rises. The head and
          // arms below still resolve against their world orientations.
          axis.set(1, -.45 * direction + .48 * changeChair, -.78 * direction).normalize();
          axis.applyQuaternion(node.parent!.getWorldQuaternion(parent).invert());
          node.rotateOnWorldAxis(axis, .115 * lead);
          if (balance) {
            axis.set(0, 0, 1).applyQuaternion(parent);
            node.rotateOnWorldAxis(axis, .33 * balance);
          }
        }
      }
      delta.lerpVectors(from, to, t).sub(head.getWorldPosition(to));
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
      delta.x += .016 * direction * lead - .127 * balance - .019 * push;
      delta.z += .034 * lead;
      delta.y += transfer * (.033 - .047 * (1 - t) ** 3) - .025 * balance;
      model.position.add(delta);
      if (sameDesk) plantShoes(sameDesk);
      if (travel.weights.notes > 0) thigh.parent!.getWorldPosition(travel.hips);
      // For the foot and waving hand, the arc is tied to a specific room.
      // Subtract the part already in the starting pose. For a quadratic
      // arc this leaves 4t(1-t) times the squared change in room weight.
      if (targetStep !== startStep) {
        // Lead the opening desk with the heel, then roll back onto the
        // sole on arrival. The phase is mirrored when returning to Notes.
        const leaving = startStep > targetStep ? t : 1 - t;
        const roll = push * (1 - leaving) ** 3;
        stepOverDesk(arc * (targetStep - startStep) ** 2 + 2.05 * roll - .45 * push * leaving);
        axis.set(1, 0, 0).applyQuaternion(shin.getWorldQuaternion(parent).invert());
        foot.rotateOnWorldAxis(axis, 1.14 * roll);
      }
      // Lift the resting hand clear of the crossing knee. Unfold the
      // greeting away from the cheek, keeping the watch on the radius.
      const wave = 4 * reach * (1 - reach) * (targetGreeting - startGreeting) ** 2;
      const passingKnee = startWeight * targetStep + startStep * Number(seated);
      const lift = .376 + .41 * changeChair - .355 * sameSeat - .078 * passingKnee;
      // Bring the fingers in front of the thigh as it uncrosses,
      // then coast down onto the leg after the shoe has cleared it.
      swing(hand, lift * swingArc * (1 + .3 * (1 - 2 * t)), .72, -.39 * passingKnee * swingArc - .47 * push);
      const release = 1 - greeting;
      // A wide sweep would put the wrist through the cartridge rack.
      // Fold the arm in toward the torso while crossing the bench.
      const bench = Math.max(0, 1 - travel.wide);
      const tuck = MathUtils.smoothstep(bench, 0, .28);
      const sweep = MathUtils.lerp(-.47 - .66 * release * release, .245, tuck);
      // From the cheek to the stool, guide the watch around the raised
      // knee instead of passing across the other hand in silhouette.
      const clear = swingArc * (startReading * targetStep + startStep * targetReading);
      const around = .86 * clear + .39 * sameSeat * swingArc + .47 * balance;
      // Let the elbow drop toward the ribs between the two supports.
      // Counter-rotate the forearm so the relaxed hand stays below it.
      if (unload) {
        const arm = forearm.parent!;
        axis.set(0, .05, 1).normalize().applyQuaternion(arm.parent!.getWorldQuaternion(parent).invert());
        arm.rotateOnWorldAxis(axis, .32 * unload - 2.04 * balance);
      }
      swing(wrist, sweep * wave - .16 * clear + 1.96 * balance, .86 + .14 * balance, around);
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
