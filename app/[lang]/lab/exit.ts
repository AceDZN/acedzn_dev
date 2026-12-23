import { MathUtils, Matrix4, Quaternion, SkinnedMesh, Vector2, Vector3, type Object3D } from "three";
import { bayCentre } from "./corner-cabinet";
import { benchYaw, onBenchAt, type Outing } from "./outing";

const { smoothstep, lerp } = MathUtils;

// Where he waits while somebody browses the cabinet, turned towards it.
const waits = { x: 1.86, z: .6 }, facing = -.2;

// He pushes back from the desk, stands and walks out of the frame. This runs
// on top of the seated pose, so it can stop or reverse at any point.
export function bindExit(model: Object3D) {
  const bone = (name: string) => model.getObjectByName("mixamorig" + name)!;
  const hips = bone("Hips"), spine = bone("Spine"), neck = bone("Neck"), head = bone("Head"), wrist = bone("LeftHand");
  const limbs = (["Left", "Right"] as const).map(side => ({
    s: side === "Left" ? 1 : -1, arm: bone(side + "Arm"), forearm: bone(side + "ForeArm"), hand: bone(side + "Hand"),
    thigh: bone(side + "UpLeg"), shin: bone(side + "Leg"), foot: bone(side + "Foot"),
  }));
  const from = new Vector3(), to = new Vector3(), pivot = new Vector3(), up = new Vector3(0, 1, 0), forward = new Vector3(), side = new Vector3();
  const turn = new Quaternion(), still = new Quaternion(), parent = new Quaternion(), world = new Quaternion();

  // How each arm bone sits on its parent in the pose the skin was made in.
  // The seated arms are rolled around their own length to reach the desk, and
  // left like that the skin wrings itself at the elbow once they hang.
  const rest = new Map<Object3D, Quaternion>();
  function learn() {
    const bind = new Map<string, Matrix4>();
    model.traverse(node => {
      if (node instanceof SkinnedMesh) node.skeleton.bones.forEach((joint, i) => bind.set(joint.name, node.skeleton.boneInverses[i]));
    });
    const own = (node: Object3D) => bind.get(node.name) ?? node.children.map(child => bind.get(child.name)).find((_, i) => node.children[i].name.endsWith("Skin"));
    for (const { arm, forearm, hand } of limbs) for (const node of [arm, forearm, hand]) {
      const child = own(node), above = own(node.parent!);
      if (child && above) rest.set(node, new Quaternion().setFromRotationMatrix(above.clone().multiply(child.clone().invert())));
    }
  }
  function spin(node: Object3D, amount: Quaternion) {
    node.getWorldQuaternion(world);
    node.parent!.getWorldQuaternion(parent).invert();
    node.quaternion.copy(parent.multiply(amount).multiply(world));
    node.updateWorldMatrix(false, true);
  }
  // Swing a bone towards a direction given as down, forward and outward.
  function aim(node: Object3D, end: Object3D, ahead: number, out: number, weight: number) {
    node.getWorldPosition(from);
    end.getWorldPosition(to).sub(from).normalize();
    from.set(0, -1, 0).addScaledVector(forward, ahead).addScaledVector(side, out).normalize();
    spin(node, turn.setFromUnitVectors(to, from).slerp(still, 1 - weight));
  }

  const spot = new Vector3(), shelf = new Vector3();
  const gaze = new Vector2();
  return (out: Outing, watch: Object3D | null, dt: number) => {
    const beside = out.beside, l = beside ? 1 : out.leave;
    model.visible = beside || l < 1;
    if (watch) watch.visible = model.visible;
    if (!l || !model.visible) return;
    const rise = smoothstep(l, 0, .34), face = beside ? (benchYaw + facing - .23) / 1.32 : smoothstep(l, .12, .42) * out.heading, go = beside ? 0 : Math.max(0, (l - .26) / .74), walk = beside ? 0 : smoothstep(l, .22, .4);
    const step = go * 9.4, swing = Math.sin(step) * walk;
    model.updateWorldMatrix(true, true);
    hips.getWorldPosition(pivot);
    // Turn on the spot, around the hips.
    turn.setFromAxisAngle(up, face * 1.32);
    model.position.sub(pivot).applyQuaternion(turn).add(pivot);
    model.quaternion.premultiply(turn);
    model.position.x -= 1.25 * go * go * (1.6 - .6 * go);
    model.position.y += .145 * rise + .011 * Math.abs(Math.cos(step)) * walk;
    model.position.z += .05 * rise;
    if (beside) {
      onBenchAt(waits.x, 0, waits.z, spot);
      model.position.x += spot.x - pivot.x;
      model.position.z += spot.z - pivot.z;
    }
    model.updateWorldMatrix(true, true);
    const angle = beside ? benchYaw + facing : lerp(.23, face * 1.55, walk);
    forward.set(Math.sin(angle), 0, Math.cos(angle));
    // At the desk the upper body is enlarged for the camera. Standing, that
    // reads as a barrel, so ease it back and keep the head and arms as is.
    const slim = lerp(1, .84, rise);
    spine.scale.multiplyScalar(slim);
    neck.scale.divideScalar(slim);
    for (const { arm } of limbs) arm.scale.divideScalar(slim);
    spine.updateWorldMatrix(true, true);
    // Straighten the back that was leaning over the switches.
    spine.getWorldQuaternion(world);
    side.set(0, 1, 0).applyQuaternion(world);
    spin(spine, turn.setFromUnitVectors(side, from.copy(up).addScaledVector(forward, .07).normalize()).slerp(still, 1 - .8 * rise));
    // Level the head and look where he is going.
    side.set(0, 1, 0).applyQuaternion(head.getWorldQuaternion(world));
    spin(head, turn.setFromUnitVectors(side, up).slerp(still, 1 - .7 * walk));
    side.crossVectors(up, forward);
    const loose = smoothstep(l, .03, .3);
    if (!rest.size) learn();
    // At the desk each arm is stretched to its target. Even them out.
    for (const joint of ["forearm", "hand"] as const) {
      const size = (limbs[0][joint].position.y + limbs[1][joint].position.y) / 2;
      for (const limb of limbs) {
        const node = limb[joint], length = lerp(node.position.y, size, loose);
        for (const skin of node.parent!.children) if (skin.name.endsWith("ArmSkin")) skin.scale.y *= length / node.position.y;
        node.position.y = length;
      }
    }
    for (const { s, arm, forearm, hand, thigh, shin, foot } of limbs) {
      const beat = swing * s;
      for (const node of [arm, forearm, hand]) node.quaternion.slerp(rest.get(node) ?? node.quaternion, loose);
      arm.updateWorldMatrix(false, true);
      aim(arm, forearm, -.06 + .42 * beat, .2 * s, loose);
      aim(forearm, hand, .24 + .5 * beat, .06 * s, loose);
      aim(thigh, shin, .08 - .5 * beat, .04 * s, rise);
      aim(shin, foot, -.12 - .4 * Math.max(0, beat), 0, rise);
    }
    // He looks over at the shelf the visitor is considering.
    to.set(0, 0, 0);
    if (beside && out.hot) {
      bayCentre(out.hot, shelf);
      onBenchAt(shelf.x, shelf.y, shelf.z + .1, spot).sub(head.getWorldPosition(from));
      to.set(.36 * Math.atan2(spot.dot(side), spot.dot(forward)), -.5 * Math.atan2(spot.y, Math.hypot(spot.x, spot.z)), 0);
    }
    gaze.set(MathUtils.damp(gaze.x, to.x, 4.5, dt), MathUtils.damp(gaze.y, to.y, 4.5, dt));
    if (beside && gaze.lengthSq() > 1e-6) {
      spin(head, turn.setFromAxisAngle(up, gaze.x));
      spin(head, turn.setFromAxisAngle(side, gaze.y));
    }
    if (watch) {
      wrist.getWorldPosition(watch.position);
      wrist.parent!.getWorldQuaternion(watch.quaternion);
      watch.translateY(-.021);
    }
  };
}
