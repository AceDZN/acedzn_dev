import { MathUtils, Quaternion, Vector3, type Object3D, type SkinnedMesh } from "three";
import { openPalm } from "./wave";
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
  const right = model.getObjectByName("mixamorigRightForeArm")!;
  const axis = new Vector3(0, 0, 1);
  const parent = new Quaternion(), rotation = new Quaternion();
  let serial = travel.serial, blended = false;
  let palm: (() => void) | undefined;
  let cloth: ReturnType<typeof seatedTrousers> | undefined;
  let weight = 0, startWeight = 0, watchSize = 1;
  return {
    before(watch: Object3D | null) {
      if (serial !== travel.serial) {
        serial = travel.serial;
        head.getWorldPosition(from);
        startWeight = weight;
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
      if (t > (room === "contact" ? .59 : .31)) {
        if (room === "contact") palm ??= openPalm(model);
        else if (palm) { palm(); palm = undefined; }
      }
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
      delta.y += .019 * Math.sin(t * Math.PI);
      model.position.add(delta);
      // Lift the resting hand clear of the crossing knee. Unfold the
      // greeting away from the cheek, keeping the watch on the radius.
      const arc = Math.sin(t * Math.PI);
      const wave = 4 * travel.weights.contact * (1 - travel.weights.contact);
      function swing(elbow: Object3D, angle: number) {
        const hand = elbow.getObjectByName(elbow.name.replace("ForeArm", "Hand"))!;
        hand.getWorldQuaternion(rotation);
        axis.set(0,0,1).applyQuaternion(elbow.parent!.getWorldQuaternion(parent).invert());
        elbow.rotateOnWorldAxis(axis, angle);
        hand.quaternion.copy(elbow.getWorldQuaternion(parent).invert()).multiply(rotation);
      }
      swing(right, .39 * arc);
      swing(forearm, -.47 * wave);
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
      palm?.();
    },
  };
}
