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
  }));
  const head = model.getObjectByName("mixamorigHead")!;
  const wrist = model.getObjectByName("mixamorigLeftHand")!;
  const forearm = wrist.parent!;
  const from = new Vector3(), to = new Vector3(), delta = new Vector3();
  const hand = model.getObjectByName("mixamorigRightHand")!;
  const axis = new Vector3(0, 0, 1);
  const parent = new Quaternion(), rotation = new Quaternion();
  let serial = travel.serial, blended = false;
  const palm = bindWave(model);
  let cloth: ReturnType<typeof seatedTrousers> | undefined;
  let weight = 0, startWeight = 0, watchSize = 1;
  let greeting = travel.weights.contact, startGreeting = greeting;
  let step = travel.weights.notes, startStep = step;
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
  function swing(hand: Object3D, angle: number, carry = 0) {
    const elbow = hand.parent!;
    hand.getWorldQuaternion(rotation);
    axis.set(0,0,1).applyQuaternion(elbow.parent!.getWorldQuaternion(parent).invert());
    elbow.rotateOnWorldAxis(axis, angle);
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
        startGreeting = greeting;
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
      palm.greet(greeting);
      const targetStep = Number(room === "notes");
      step = MathUtils.lerp(startStep, targetStep, t);
      if (t === 1) return;
      head.getWorldPosition(to);
      for (const { node, end, world } of joints) {
        read(node, end);
        if (world) node.getWorldQuaternion(end.quaternion);
      }
      // Parents are visited first. Store the local destination again
      // before applying its world-space interpolant.
      for (const { node, start, end, world } of joints) {
        node.position.lerp(start.position, 1 - t);
        node.scale.lerp(start.scale, 1 - t);
        if (world) {
          rotation.slerpQuaternions(start.quaternion, end.quaternion, t);
          end.quaternion.copy(node.quaternion);
          node.parent!.getWorldQuaternion(parent).invert();
          node.quaternion.multiplyQuaternions(parent, rotation);
        } else node.quaternion.slerp(start.quaternion, 1 - t);
      }
      delta.lerpVectors(from, to, t).sub(head.getWorldPosition(to));
      // The elbow and cushion stay planted when only the deck changes.
      const sameSeat = startWeight * Number(seated);
      delta.y += .019 * Math.sin(t * Math.PI) * (1 - sameSeat);
      model.position.add(delta);
      if (travel.weights.notes > 0) thigh.parent!.getWorldPosition(travel.hips);
      if (targetStep !== startStep) stepOverDesk(4 * t * (1 - t) * Math.abs(targetStep - startStep));
      // Lift the resting hand clear of the crossing knee. Unfold the
      // greeting away from the cheek, keeping the watch on the radius.
      const arc = Math.sin(t * Math.PI);
      const wave = 4 * t * (1 - t) * Math.abs(targetGreeting - startGreeting);
      swing(hand, (.376 - .31 * sameSeat) * arc);
      const release = 1 - greeting;
      swing(wrist, -(.47 + .66 * release * release) * wave, .86);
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
