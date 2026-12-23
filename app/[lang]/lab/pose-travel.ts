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
  const palmWorld = new Quaternion();
  // Upper arm by the ribs, forearm carried forward at waist height.
  const hanging = new Vector3(.28, -.92, .1).normalize(), reaching = new Vector3(.62, -.22, .7).normalize();
  const shoes = ["Right", "Left"].map(side => {
    const shoe = model.getObjectByName("mixamorig" + side + "Foot")!;
    return {
      shoe, calf: shoe.parent!, skin: model.getObjectByName(side + "ShinSkin"),
      start: new Vector3(), end: new Vector3(),
    };
  });
  const supportStart = new Quaternion();
  const openStance = new Vector3(-.325, .358, .176);
  // The front foot comes free first. Let it carry the weight while the
  // other shoe steps back, then bring it across the planted ankle again.
  function plantShoes(amount: number, stride: number, open: number, lift: number) {
    for (const { shoe, calf, skin, start, end } of shoes) {
      end.lerp(start, 1 - stride);
      if (shoe === foot) {
        end.lerp(openStance, open);
        // The return step lands farther back, so it needs less travel
        // toward camera to clear the tip of the supporting shoe.
        end.z += (.065 - .019 * stride) * lift;
        // Brush the tabletop with the toe before rolling the heel down.
        end.y += (.029 - .008 * stride) * lift;
      } else {
        const rise = 4 * stride * (1 - stride);
        end.x -= .009 * rise;
        // With the knee bent, the outside tread sits lower relative
        // to the ankle. Keep the loaded heel at tabletop height.
        end.y += .021 * rise + .003 * open * stride;
      }
      shoe.getWorldQuaternion(rotation);
      if (shoe === foot) {
        // Roll the inside edge onto the sole before accepting the weight.
        rotation.premultiply(alignment.setFromAxisAngle(axis.set(0, 0, 1), .435 * amount * open));
        // Let the toes trail the lifted heel, then unfold before contact.
        rotation.premultiply(alignment.setFromAxisAngle(axis.set(1, 0, 0), amount * (.118 * open + .105 * lift)));
      } else {
        // Preserve the angle of the planted sole through the transfer.
        // Only roll onto the final edge as the hips return to the prop.
        rotation.slerp(supportStart, amount * open);
        rotation.premultiply(alignment.setFromAxisAngle(axis.set(1, 0, 0), .34 * amount * stride * (1 - stride)));
      }
      shoe.getWorldPosition(delta).lerp(end, amount);
      placeAnkle(shoe, calf, skin, amount * open);
    }
  }
  const hipPoint = new Vector3(), knee = new Vector3(), reachAxis = new Vector3();
  const pole = new Vector3();
  function bendKnee(shoe: Object3D, calf: Object3D, step: number) {
    // Intersect the two spheres around hip and ankle in the plane of
    // the animated knee. The clips use different leg proportions, so take
    // both segment lengths from this frame before anchoring the sole.
    const hip = calf.parent!;
    hip.getWorldPosition(hipPoint);
    calf.getWorldPosition(knee).sub(hipPoint);
    const upper = knee.length();
    const lower = shoe.position.y * calf.matrixWorld.getMaxScaleOnAxis();
    const distance = reachAxis.subVectors(delta, hipPoint).length();
    if (distance < 1e-6) return;
    reachAxis.divideScalar(distance);
    const projected = (upper * upper + distance * distance - lower * lower) / (2 * distance);
    // Ease into extension instead of snapping the knee straight.
    const softness = .009 * step;
    const excess = Math.max(0, softness - Math.abs(upper - projected));
    const rounding = softness ? excess * excess / (4 * softness) : 0;
    const along = MathUtils.clamp(projected, -upper, upper) - rounding;
    axis.copy(knee).projectOnPlane(reachAxis);
    // The interpolated thigh can point straight at the ankle as the
    // feet pass. Guide the bend toward the toes through that singularity.
    if (step) {
      pole.set(shoe === foot ? .42 : -.38, 0, 1).projectOnPlane(reachAxis);
      axis.lerp(pole.setLength(.065), step);
    }
    if (axis.lengthSq() < 1e-10) return;
    axis.setLength(Math.sqrt(Math.max(0, upper * upper - along * along))).addScaledVector(reachAxis, along);
    hip.parent!.getWorldQuaternion(parent).invert();
    axis.applyQuaternion(parent);
    alignment.setFromUnitVectors(knee.normalize().applyQuaternion(parent), axis.normalize());
    hip.quaternion.premultiply(alignment);
  }
  // Match the lower-leg mesh to the solved knee-to-ankle distance.
  function placeAnkle(shoe: Object3D, calf: Object3D, skin: Object3D | undefined, step = 0) {
    bendKnee(shoe, calf, step);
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

  function trackFeet() {
    foot.getWorldPosition(travel.leftAnkle);
    shoes[0].shoe.getWorldPosition(travel.rightAnkle);
  }

  return {
    before(watch: Object3D | null) {
      if (serial !== travel.serial) {
        serial = travel.serial;
        head.getWorldPosition(from);
        startWeight = weight;
        startStanding = standing;
        shoes[0].shoe.getWorldQuaternion(supportStart);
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
      // Use the entire portrait strip for the three steps. The first
      // and last frames still match the static posters.
      const onDesk = portrait && (room === "archive" || room === "resume");
      const sameDesk = startStanding * Number(onDesk);
      const phase = MathUtils.lerp((travel.phase - .055) / .765, (travel.phase - .014) / .913, sameDesk);
      const t = MathUtils.smoothstep(phase, 0, 1);
      const seated = !portrait && (room === "archive" || room === "resume");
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
        if (onDesk || targetStep) trackFeet();
        swingLift = 0;
        return;
      }
      head.getWorldPosition(to);
      // The portrait sequence from the library to Notes plays in either
      // direction. Push from the elbow, then compress onto the stool.
      const sit = startStanding * targetStep;
      const passingKnee = startWeight * targetStep + startStep * Number(seated);
      const brace = sit * Math.sin(Math.PI * MathUtils.smoothstep(travel.phase, .025, .35));
      const load = sit * Math.sin(Math.PI * MathUtils.smoothstep(travel.phase, .28, .68));
      const settle = sit * Math.sin(Math.PI * MathUtils.smoothstep(travel.phase, .48, .681));
      const stride = MathUtils.smoothstep(phase, .334, .575);
      const out = MathUtils.smoothstep(phase, .008, .334);
      const back = MathUtils.smoothstep(phase, .575, .943);
      const open = out - back;
      const liftFoot = 4 * open * (1 - open);
      if (sameDesk || sit) for (const { shoe, end } of shoes) shoe.getWorldPosition(end);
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
          // Transfer the rotation along with the foot. Turning a loaded
          // ankle in place makes the toe skate even if its origin is fixed.
          turn = MathUtils.lerp(t, node === foot ? back : stride, sameDesk);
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
          node.rotateOnWorldAxis(axis, .115 * lead + .12 * brace + .136 * load + .062 * settle);
          if (sit) {
            axis.set(0, 0, 1).applyQuaternion(parent);
            node.rotateOnWorldAxis(axis, .14 * brace - .065 * load);
          }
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
      if (sameDesk) {
        const shift = MathUtils.smoothstep(phase, .151, .404) * MathUtils.smoothstep(1 - phase, .29, .552);
        // Let the pelvis rise and follow the supporting foot as the
        // forearm releases the desk, with a soft bend on each landing.
        delta.x += sameDesk * (.089 * shift - .004 * liftFoot);
        const landing = Math.sin(Math.PI * MathUtils.smoothstep(phase, .765, 1));
        delta.y += sameDesk * (.017 * open + .007 * shift - .004 * open * stride - .009 * landing);
        // Bring the pelvis over the back foot before the other leg
        // swings out. This keeps the standing knee soft at full reach.
        delta.z += sameDesk * (.028 * (1 - stride) * (open + .51 * liftFoot));
      }
      // Concentrate compression at contact and let it recover before
      // the raised shoe settles on the desk.
      delta.y += .018 * brace - .022 * load * load;
      delta.x += .016 * load - .016 * brace;
      model.position.add(delta);
      if (sameDesk) plantShoes(sameDesk, stride, open, liftFoot);
      // On the chair the right ankle rests across the other knee. Unload
      // the thigh first, then swing the heel clear before lowering it.
      if (!portrait && (startWeight || seated)) {
        const { shoe, calf } = shoes[0];
        const hip = calf.parent!;
        const crossing = Math.abs(startWeight - Number(seated));
        // Free the heel before the shin swings out. Reverse this order
        // on the way in so the knee settles before the ankle goes slack.
        const crossed = weight;
        const release = swingArc * (sameSeat * .039 + crossing * (.084 + .142 * crossed));
        axis.set(-1, -.62, 0).normalize().applyQuaternion(hip.parent!.getWorldQuaternion(parent).invert());
        hip.rotateOnWorldAxis(axis, release);
        axis.set(0, 0, 1).applyQuaternion(hip.getWorldQuaternion(parent).invert());
        calf.rotateOnWorldAxis(axis, release * (.62 + .8 * crossed));
        shoe.rotateX(-.5 * release - .09 * crossing * swingArc * (1 - crossed));
      }
      // Open the ankles on the way off the desk. Pass the front shoe
      // around the toe of the other one before the legs change depth.
      const dismount = startStanding - Number(onDesk);
      const away = dismount > 0 ? phase : 1 - phase;
      if (dismount) {
        const clear = dismount ** 2 * MathUtils.smoothstep(away, 0, .33) * MathUtils.smoothstep(1 - away, .07, .56);
        foot.getWorldQuaternion(rotation);
        axis.set(0, 1, 0).applyQuaternion(thigh.parent!.getWorldQuaternion(parent).invert());
        thigh.rotateOnWorldAxis(axis, .39 * clear);
        axis.set(-.54, 0, 1).normalize().applyQuaternion(thigh.getWorldQuaternion(parent).invert());
        shin.rotateOnWorldAxis(axis, .48 * clear);
        foot.quaternion.copy(shin.getWorldQuaternion(parent).invert()).multiply(rotation);
      }
      if (travel.weights.notes > 0) {
        thigh.parent!.getWorldPosition(travel.hips);
        if (sit) {
          // Bring the pelvis down onto the seat before the heel settles.
          // Absorb the landing and keep the weight over the cushion.
          const catchSeat = sit * MathUtils.smoothstep(travel.phase, .29, .565);
          delta.set(-.553, .346 - .008 * settle, .025).sub(travel.hips).multiplyScalar(catchSeat);
          model.position.add(delta);
          travel.hips.add(delta);
        }
      }
      // For the foot and waving hand, the arc is tied to a specific room.
      // Subtract the part already in the starting pose. For a quadratic
      // arc this leaves 4t(1-t) times the squared change in room weight.
      if (targetStep !== startStep) {
        // Lead the opening desk with the heel, then roll back onto the
        // sole on arrival. The phase is mirrored when returning to Notes.
        const leaving = startStep > targetStep ? t : 1 - t;
        const roll = push * (1 - leaving) ** 3;
        // Start extending the far leg before the body settles onto
        // the stool, keeping the heel on one uninterrupted arc.
        const clearance = 1 - .24 * passingKnee * MathUtils.smoothstep(step, .51, .94);
        stepOverDesk(arc * (targetStep - startStep) ** 2 * clearance + 2.05 * roll - .45 * push * leaving);
        axis.set(1, 0, 0).applyQuaternion(shin.getWorldQuaternion(parent).invert());
        foot.rotateOnWorldAxis(axis, 1.14 * roll);
      }
      if (dismount) {
        // Hold the soles above the worktop until the leaf retracts.
        const hold = dismount ** 2 * (1 - MathUtils.smoothstep(away, sit ? .265 : .19, sit ? .49 : .39));
        const pass = MathUtils.smoothstep(away, 0, .19);
        const aroundToe = pass * hold * (1 - Math.abs(targetStep - startStep));
        if (hold) for (const { shoe, calf, skin, start } of shoes) {
          if (sit && shoe === foot) continue;
          shoe.getWorldPosition(delta);
          const level = shoe === foot ? .364 + .03 * pass : .352 + .006 * pass;
          if (shoe === foot) {
            delta.z += .056 * aroundToe;
            delta.x += .032 * aroundToe * MathUtils.smoothstep(away, .16, .3);
          }
          delta.y += Math.max(0, level - delta.y) * hold;
          // Keep the supporting heel in its footprint until the push ends.
          shoe.getWorldQuaternion(rotation);
          if (sit && shoe !== foot) {
            const planted = sit * (1 - MathUtils.smoothstep(away, .255, .45));
            delta.lerp(start, planted);
            delta.y += .006 * planted * MathUtils.smoothstep(away, .09, .31);
            rotation.slerp(supportStart, planted);
          }
          placeAnkle(shoe, calf, skin);
        }
      }
      if (sit) {
        // Keep the swing in front of the stool, with one continuous
        // rise and fall independent of the pelvis settling into the seat.
        const { start, end, skin } = shoes[1];
        const u = MathUtils.clamp((travel.phase - .11) / .539, 0, 1);
        const lift = 16 * u * u * (1 - u) * (1 - u);
        foot.getWorldQuaternion(rotation);
        foot.getWorldPosition(delta);
        end.lerp(start, 1 - MathUtils.smoothstep(u, 0, 1));
        end.y += .074 * lift;
        const plant = MathUtils.smoothstep(u, .48, 1);
        delta.x += sit * ((end.x - delta.x) * plant + .037 * lift);
        delta.z += sit * ((end.z - delta.z) * plant + .02 * lift);
        delta.y = MathUtils.lerp(delta.y, end.y, sit);
        placeAnkle(foot, shin, skin);
      }
      if (onDesk || travel.weights.notes) trackFeet();
      // Lift the resting hand clear of the crossing knee. Unfold the
      // greeting away from the cheek, keeping the watch on the radius.
      const wave = 4 * reach * (1 - reach) * (targetGreeting - startGreeting) ** 2;
      const kneeToWave = startWeight * targetGreeting + startGreeting * Number(seated);
      if (kneeToWave) {
        // Bring the elbow across before letting the wrist descend.
        // The shoulder leads on the way back from the wave too.
        const arm = hand.parent!.parent!;
        const clear = kneeToWave * swingArc * MathUtils.smoothstep(greeting, .32, .84);
        axis.set(0, 0, 1).applyQuaternion(arm.parent!.getWorldQuaternion(parent).invert());
        arm.rotateOnWorldAxis(axis, .39 * clear);
      }
      const lift = .376 + .233 * kneeToWave + .41 * changeChair - .355 * sameSeat - .078 * passingKnee;
      // Bring the fingers in front of the thigh as it uncrosses,
      // then coast down onto the leg after the shoe has cleared it.
      swing(hand, lift * swingArc * (1 + .3 * (1 - 2 * t)), .72, -(.39 * passingKnee + .32 * kneeToWave) * swingArc - .47 * push);
      if (kneeToWave) {
        hand.rotateZ(-.16 * kneeToWave * swingArc * (1 - 2 * t));
        for (const joint of index) joint.rotateZ(-.083 * kneeToWave * swingArc);
      }
      if (passingKnee) {
        // Release the armrest through the heel of the hand. Delay
        // finger extension until the elbow has started to straighten.
        const press = passingKnee * Math.sin(Math.PI * MathUtils.smoothstep(targetStep ? t : 1 - t, 0, .38));
        hand.rotateZ(-.22 * press);
        for (const joint of index) joint.rotateZ(-.12 * press);
      }
      const release = 1 - greeting;
      // A wide sweep would put the wrist through the cartridge rack.
      // Fold the arm in toward the torso while crossing the bench.
      const bench = Math.max(0, 1 - travel.wide);
      const tuck = MathUtils.smoothstep(bench, 0, .28);
      const sweep = MathUtils.lerp(-.47 - .66 * release * release, .245, tuck);
      // From the cheek to the stool, guide the watch around the raised
      // knee instead of passing across the other hand in silhouette.
      const clear = swingArc * (startReading * targetStep + startStep * targetReading);
      const around = .86 * clear + .39 * sameSeat * swingArc + .53 * balance;
      // Let the elbow drop toward the ribs between the two supports.
      // Counter-rotate the forearm so the relaxed hand stays below it.
      if (unload || sit) {
        const arm = forearm.parent!;
        axis.set(0, .05, 1).normalize().applyQuaternion(arm.parent!.getWorldQuaternion(parent).invert());
        arm.rotateOnWorldAxis(axis, .13 * unload - 2.21 * balance - .37 * brace + .10 * load);
      }
      // The shortest turn between the console and the knee sweeps the hand
      // across his face. Let the arm hang by the ribs on the way instead.
      const kneeStart = startWeight - startReading, kneeEnd = Number(seated) - targetReading;
      const under = swingArc * Math.max(0, leavingBench * kneeEnd + kneeStart * Number(!room));
      if (under) {
        const arm = forearm.parent!, amount = MathUtils.smoothstep(under, 0, .8);
        wrist.getWorldQuaternion(palmWorld);
        for (const [bone, aim] of [[arm, hanging], [forearm, reaching]] as const) {
          bone.getWorldQuaternion(rotation);
          alignment.setFromUnitVectors(axis.set(0, 1, 0).applyQuaternion(rotation), aim);
          rotation.premultiply(parent.identity().slerp(alignment, amount));
          bone.quaternion.copy(bone.parent!.getWorldQuaternion(parent).invert()).multiply(rotation);
        }
        // Let the wrist trail the forearm halfway, palm down.
        wrist.quaternion.slerp(forearm.getWorldQuaternion(parent).invert().multiply(palmWorld), .5 * amount);
      }
      swing(wrist, sweep * wave - .16 * clear + 2.05 * balance + .19 * brace - .18 * load, .86 + .14 * balance, around);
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
