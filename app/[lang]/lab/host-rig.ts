import type { Room } from "./rooms";
import { Euler, MathUtils, Matrix4, Quaternion, Vector3, type Object3D, Vector2 } from "three";

const { damp, smoothstep, lerp } = MathUtils;
const torsoScale = 1.62;

// On this Mixamo rig, palm down means local +Y points forward, +X down.
const palmDown = new Quaternion(-.5, .5, .5, -.5);
const up = new Vector3(0, 1, 0);

// Flexion at each joint from index to pinky. The two short fingers
// fold under the palm while the index stays loose along the seat.
const restingCurl = [[.448, .636, .235], [.628, .764, .3], [.694, .802, .335], [.792, .878, .372]];

const deskCurl = [[.246, .39, .225], [.183, .369, .197], [.27, .442, .245], [.517, .675, .33]];
// The index and middle finger lead the wave. The outer fingers stay
// loosely cupped and lag a little as the wrist changes direction.
const waveCurl = [
  [.091, .249, .09, .14],
  [.057, .163, .056, .024],
  [.094, .218, .091, -.08],
  [.153, .32, .136, -.195],
];
// Flexion at MCP, PIP and DIP plus the lateral angle. The index
// fingertip remains the IK target throughout the change of grip.
const switchGrip = [
  [.71, 1.37, .614, .085],
  [.84, 1.314, .661, .118],
  [.998, 1.096, .687, .152],
];
const matCurl = [.372, .458, .547, .748];
const lipCurl = [
  [.196, .939, .479, -.258],
  [.786, .874, .439, .168],
  [.27, .56, .217, -.043],
  [.444, .656, .328, -.148],
];
// Holding on to his hat, in the space of the head: the hand beside the
// brim, in line with the forearm, with the fingers wrapped over the crown.
const clutchAt = {
  wrist: new Vector3(-.25, .73, .16), fingers: new Vector3(.45, .9, -.12).normalize(), palm: new Vector3(.75, -.1, -.65),
  bend: new Vector3(-1, -.6, 0), curl: [.2, .38, .22],
};

// Hands at rest in the chair, in the space of the room. The right palm lies
// on the padded arm with the fingers over its front edge, the left one cups
// the raised knee. Each finger: flexion at MCP, PIP and DIP, then the spread.
const chairArm = {
  wrist: [-.39, .37, .52], fingers: [.35, -.05, .9], palm: [0, -1, -.1],
  curl: [[.6, .5, .3, .1], [.65, .55, .3, .03], [.7, .6, .3, -.04], [.7, .65, .3, -.12]],
};
const kneeCap = {
  wrist: [-.165, .512, .49], fingers: [.4, -.3, .8], palm: [-.1, -1, -.3],
  curl: [[.4, .35, .2, .12], [.42, .38, .2, .03], [.45, .42, .2, -.05], [.45, .45, .25, -.13]],
};
type Rest = typeof chairArm & { amount: number };

type Clutch = { amount: number; wrist: Vector3; palm: Quaternion };

type ArmMotion = {
  rest?: Rest;
  clutch?: Clutch;
  toss?: import("./dream-toss").DreamToss;
  wave?: number;
  standing?: boolean;
  portrait?: boolean;
  flex?: number;
  leadElbow?: number;
};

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
  const thenar = bone("HandThumb1");
  const thumbMiddle = bone("HandThumb2");
  const thumbEnd = bone("HandThumb3");
  const endRest = thumbEnd.quaternion.clone();
  const middleRest = thumbMiddle.quaternion.clone();
  const thumbRest = thenar.quaternion.clone();
  const thumb = right ? [
    new Euler(.201, .653, -.642),
    new Euler(.235, -.275, -.185),
    new Euler(.025, 0, .006),
  ].map((angle, i) => {
    const joint = bone("HandThumb" + (i + 1));
    return { joint, rest: joint.quaternion.clone(), grip: new Quaternion().setFromEuler(angle) };
  }) : [];
  let upperSkin: Object3D | undefined, lowerSkin: Object3D | undefined;
  const upper = forearm.position.length();
  const lower = hand.position.length();
  const elbowRest = forearm.position.clone(), wristRest = hand.position.clone();
  const shoulder = new Vector3(), wrist = new Vector3(), elbow = new Vector3();
  const aim = new Vector3(), bend = new Vector3();
  const rotation = new Euler(), palm = new Quaternion(), parent = new Quaternion();
  const along = new Vector3(), across = new Vector3(), facing = new Vector3(), basis = new Matrix4();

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

  return (target: Vector3, pitch: number, yaw: number, roll: number, point: number, curl: number, turn: number,
    room?: Room, { wave = 0, standing = false, portrait = false, flex = 0, leadElbow = 0, toss, clutch, rest }: ArmMotion = {}) => {
    const waving = room === "contact" && !right;
    const seated = room && !standing;
    const resting = right && seated;
    const size = standing ? .625 : room === "notes" ? .73 : room ? 1.08 : 1;
    const handScale = size * (right ? lerp(1.15, standing ? 1.055 : room ? 1.014 : 1.118, turn) : waving ? 1.123 : 1.139);
    palm.setFromEuler(rotation.set(pitch, yaw, roll, "YXZ")).multiply(palmDown);
    if (!right) {
      thenar.quaternion.copy(thumbRest);
      thumbMiddle.quaternion.copy(middleRest);
      thumbEnd.quaternion.copy(endRest);
      if (!room) {
        thenar.rotateX(.19 * turn);
        thenar.rotateZ(lerp(.175, .19, turn));
      }
    }
    if (waving) {
      palm.setFromEuler(rotation.set(-1.31, .12, -.242 + wave + flex, "ZXY")).multiply(palmDown);
      thenar.rotation.set(.777 - .43 * flex, .275, -.125);
      thumbMiddle.rotation.set(.134, -.118, .058);
      thumbEnd.rotateX(-.044 - .23 * flex);
    }
    // Ease open the fingers over the leather return. Let the
    // ring finger support the hand while the middle finger relaxes.
    const drape = resting && (room === "archive" || room === "resume")
      ? smoothstep(point, .25, 1.05) : 0;
    const support = !right && room === "resume" && !standing ? turn : 0;
    const curlStep = resting ? (room === "contact" ? -.01 : .019) : .045;
    for (let i = 0; i < fingers.length; i++) {
      const [base, middle, tip] = fingers[i];
      if (waving) {
        const [knuckle, bend, end, spread] = waveCurl[i];
        const lag = flex * (.16 + i * .116);
        base.rotation.set(spread + .12 * flex * (i - 1), 0, -knuckle - lag);
        middle.rotation.set(0, 0, -bend - lag);
        tip.rotation.set(0, 0, -end - .42 * lag);
        continue;
      }
      const amount = i === 0 ? .06 + .33 * point : curl + i * curlStep;
      base.rotation.set(resting ? .05 - (i - 1) * .012 : .12 + (i - 1) * .03, 0, -amount);
      middle.rotation.set(0, 0, -amount * 1.35);
      tip.rotation.set(0, 0, -amount * .62);
      if (!right && !room) {
        // The pinky trails the index as the palm leaves the mat.
        const fold = smoothstep(turn, .055 * i, .82 + .055 * i);
        const [knuckle, bend, end, spread] = lipCurl[i];
        base.rotation.x = lerp(base.rotation.x, spread, fold);
        base.rotation.z = lerp(-matCurl[i], -knuckle, fold);
        middle.rotation.z = lerp(-.23, -bend, fold);
        tip.rotation.z = lerp(-.11, -end, fold);
      }
      if (resting && room === "contact") {
        // Let the longer fingers take weight on the worktop while the
        // two outer fingers curl back into the palm at different heights.
        base.rotation.x = .123 + (i - 1) * .046;
        const [rootCurl, midCurl, endCurl] = deskCurl[i];
        base.rotation.z = -rootCurl;
        middle.rotation.z = -midCurl;
        tip.rotation.z = -endCurl;
      }
      if (drape) {
        const [rootCurl, midCurl, endCurl] = restingCurl[i];
        // The résumé hand rests more open on the chair. Let the
        // middle and ring fingers settle first.
        const relax = room === "resume" ? .129 - .038 * i : 0;
        base.rotation.x = lerp(base.rotation.x, .153 + (i - 1.5) * .077, drape);
        base.rotation.z = lerp(base.rotation.z, -rootCurl + relax, drape);
        middle.rotation.z = lerp(middle.rotation.z, -midCurl + relax, drape);
        tip.rotation.z = lerp(tip.rotation.z, -endCurl, drape);
      }
      // Let the knuckles carry the cheek. Distribute the bend across
      // the fingers so the little finger curls in beneath the others.
      if (support) {
        base.rotation.z = lerp(base.rotation.z, -.827 - i * .067, support);
        middle.rotation.z = lerp(middle.rotation.z, -.91 - i * .042, support);
        tip.rotation.z = lerp(tip.rotation.z, -.35 - i * .03, support);
      }
      if (right && !room && i > 0) {
        const [knuckle, bend, end, spread] = switchGrip[i - 1];
        const close = smoothstep(turn, .18 - i * .05, 1 - i * .05);
        base.rotation.set(lerp(base.rotation.x, spread, close), 0, lerp(base.rotation.z, -knuckle, close));
        middle.rotation.z = lerp(middle.rotation.z, -bend, close);
        tip.rotation.z = lerp(tip.rotation.z, -end, close);
      }
      if (right && !room && i === 0) {
        // Bend the index at its middle joint to clear the toggle.
        base.rotation.z += .153 * turn;
        middle.rotation.z -= .153 * turn;
      }
    }
    // Oppose the thumb and let the index curl around the selected cap.
    // Open the grip before the console arrives, restoring the seated thumb.
    if (right) {
      const pinch = (1 - smoothstep(turn, 0, .21)) * (1 - flex);
      if (pinch > 0) {
        const [base, middle, tip] = fingers[0];
        base.rotation.x = lerp(base.rotation.x, .171, pinch);
        base.rotation.z = lerp(base.rotation.z, -.603, pinch);
        middle.rotation.z = lerp(middle.rotation.z, -.734, pinch);
        tip.rotation.z = lerp(tip.rotation.z, -.325, pinch);
      }
      for (const { joint, rest, grip } of thumb) joint.quaternion.slerpQuaternions(rest, grip, pinch);
      if (resting) {
        // Ease the thumb away from the palm at rest. Bring it back
        // alongside the index for the point towards the CRT.
        const relax = smoothstep(point, 0, .8);
        thenar.rotateX(lerp(-.356, -.094, drape) * relax);
        thenar.rotateZ(lerp(-.191, -.33, drape) * relax);
      }
    }
    if (waving) {
      // Sweep from the elbow. The fingers can flex without dragging the wrist.
      wrist.copy(target);
    } else {
      // On the switches, solve back from the index pad to the wrist.
      const index = fingers[0];
      wrist.copy(index[3].position).multiplyScalar(.75);
      for (let i = 2; i >= 0; i--) wrist.applyQuaternion(index[i].quaternion).add(index[i].position);
      wrist.multiplyScalar(-handScale).applyQuaternion(palm).add(target);
    }
    arm.getWorldPosition(shoulder);
    if (toss?.reach) {
      const { reach, grip, open, roll } = toss;
      // As the shell settles into the palm, loosen the knuckles before
      // fanning out the fingertips for release.
      const cup = roll * (1 - open) * (1 - grip);
      wrist.lerp(toss.wrist, reach);
      palm.slerp(parent.copy(toss.palm).multiply(palmDown), reach);
      for (let i = 0; i < fingers.length; i++) {
        const [base, middle, end] = fingers[i];
        base.rotation.x = lerp(base.rotation.x, (.115 + .054 * grip + .06 * open) * (i - 1.1), reach);
        base.rotation.z = lerp(base.rotation.z, -.055 - i * .035 - grip * (.19 + i * .042) - .16 * cup, reach);
        middle.rotation.z = lerp(middle.rotation.z, -.13 - (.79 - i * .059) * grip - i * .033 - .12 * cup, reach);
        end.rotation.z = lerp(end.rotation.z, -.085 - .42 * grip - .069 * cup, reach);
      }
      thenar.quaternion.slerp(parent.setFromEuler(rotation.set(-.69 + .12 * grip, .72, -.82 - .25 * grip)), reach);
      thumbMiddle.quaternion.slerp(parent.setFromEuler(rotation.set(.16, -.26, -.37 - .23 * grip)), reach);
      thumbEnd.quaternion.slerp(parent.setFromEuler(rotation.set(.13, 0, -.16 * grip)), reach);
    }
    if (rest?.amount) {
      const { amount, curl } = rest;
      wrist.lerp(bend.fromArray(rest.wrist), amount);
      along.fromArray(rest.fingers).normalize();
      across.fromArray(rest.palm).cross(along).normalize();
      palm.slerp(parent.setFromRotationMatrix(basis.makeBasis(facing.crossVectors(along, across), along, across)), amount);
      for (let i = 0; i < fingers.length; i++) {
        const [base, middle, end] = fingers[i], [knuckle, joint, last, spread] = curl[i];
        base.rotation.x = lerp(base.rotation.x, spread, amount);
        base.rotation.z = lerp(base.rotation.z, -knuckle, amount);
        middle.rotation.z = lerp(middle.rotation.z, -joint, amount);
        end.rotation.z = lerp(end.rotation.z, -last, amount);
      }
      thenar.quaternion.slerp(thumbRest, amount);
      thumbMiddle.quaternion.slerp(middleRest, amount);
      thumbEnd.quaternion.slerp(endRest, amount);
    }
    if (clutch?.amount) {
      const { amount } = clutch;
      wrist.lerp(clutch.wrist, amount);
      palm.slerp(clutch.palm, amount);
      for (let i = 0; i < fingers.length; i++) {
        const [base, middle, end] = fingers[i], [knuckle, joint, last] = clutchAt.curl;
        base.rotation.x = lerp(base.rotation.x, .1 * (i - 1.2), amount);
        base.rotation.z = lerp(base.rotation.z, -knuckle - i * .03, amount);
        middle.rotation.z = lerp(middle.rotation.z, -joint - i * .04, amount);
        end.rotation.z = lerp(end.rotation.z, -last, amount);
      }
    }
    const width = room ? size * (standing ? 1.294 : right ? 1.48 : 1.49) : lerp(1.33,1.39,turn);
    arm.scale.setScalar(width / trunk.scale.y);
    // Give the resting forearm volume all the way to the wrist. Keep
    // the dimensions of the palm independent of the forearm taper.
    // The raised wrist is unloaded. Match the forearm to the heel
    // of the palm while retaining the hand's independent scale.
    const fullness = waving ? .884 : seated && !right ? 1.032 : 1;
    forearm.scale.setScalar(fullness);
    hand.scale.setScalar(handScale / (width * fullness));
    if (room) {
      // Rest each elbow against its support in the set. Preserve wrist
      // targets as the shoulders move with the head and the breath.
      if (room === "notes") {
        if (right) elbow.set(-.645,.459,.247);
        else elbow.set(-.474,.407,-.103);
      } else if (room === "contact") {
        if (right && portrait) elbow.set(-.596,.482,.387);
        else if (right) elbow.set(-.614,.51,.311);
        else {
          // Hold the elbow beside the ribs. Reaching down to the desk
          // stretched both segments just to keep the wave at eye level.
          if (portrait) elbow.set(-.365, .448, .131);
          else elbow.set(-.339, .436, .081);
          wrist.copy(target).sub(elbow).applyAxisAngle(aim.set(0, 0, 1), wave).add(elbow);
        }
      } else if (!standing) {
        if (right) elbow.set(-.604,.48,.29);
        else if (room === "archive") elbow.set(-.22,.46,.24);
        else elbow.set(-.154,.402,.17);
      } else if (right) elbow.set(room === "archive" ? -.464 : -.501,.605,room === "archive" ? .181 : .14);
      else elbow.set(room === "archive" ? -.214 : -.229, .747, .034);
      forearm.position.set(0, elbow.distanceTo(shoulder) / width, 0);
      hand.position.set(0, elbow.distanceTo(wrist) / (width * fullness), 0);
      elbow.sub(shoulder);
    } else {
      const distance = aim.subVectors(wrist, shoulder).length();
      aim.normalize();
      // The toy has short arms. Size the hands for the lens and extend
      // the sleeves only as needed, leaving a slight bend near full reach.
      const length = right ? lerp(1.1, 1.44, turn) + .054 * (toss?.roll ?? 0) : lerp(1.46, 1.82, turn * turn);
      const extension = right ? lerp(.968, .933, turn * turn) : .98;
      const reach = distance / ((upper + lower) * extension);
      // Ease through the minimum arm length so the elbow doesn't snap
      // into a bend when the wrist comes back toward the shoulder.
      const blend = right ? Math.max(0, .055 - Math.abs(length - reach)) : 0;
      const scale = Math.max(length, reach) + blend * blend / .22;
      // The raised elbow leads the wrist forward beside the player.
      const lead = right ? 0 : .176 * turn;
      const a = upper * scale * (1 + lead), b = lower * scale * (1 - .47 * lead);
      forearm.position.copy(elbowRest).setLength(a / width);
      hand.position.copy(wristRest).setLength(b / width);
      // The elbow lies on a circle around the shoulder-to-wrist axis.
      // Project the preferred bend direction onto that circle to avoid flips.
      const foot = (distance * distance + a * a - b * b) / (2 * distance);
      if (right) bend.set(lerp(-.897, -.27, turn), lerp(-.298, -1, turn), lerp(.31, .83, turn) + .39 * Math.sin(turn * Math.PI));
      else bend.set(lerp(.91, .94, turn), lerp(-1.18, -1, turn), lerp(.531, .069, turn));
      if (toss?.reach) {
        bend.y -= 1.22 * toss.reach + .83 * toss.roll;
        bend.x -= 2.3 * toss.roll;
      }
      if (clutch?.amount) bend.lerp(clutchAt.bend, clutch.amount);
      bend.addScaledVector(aim, -aim.dot(bend)).normalize();
      elbow.copy(aim).multiplyScalar(foot).addScaledVector(bend, Math.sqrt(Math.max(0, a * a - foot * foot)));
      if (!right && leadElbow > 0) {
        // Carry the elbow past the hinge before the cartridge rack swings up.
        const clearRack = smoothstep(turn, .008, .607);
        elbow.lerp(bend.set(.203 - .249 * clearRack, .419 + .054 * turn, .048 - .172 * clearRack)
          .sub(shoulder), leadElbow);
        forearm.position.set(0, elbow.length() / width, 0);
        hand.position.set(0, aim.subVectors(wrist, shoulder).sub(elbow).length() / width, 0);
      }
    }
    // These skin-only children are installed after the IK rig is bound.
    // Stretch the full forearm but leave some ease at the rolled sleeve.
    upperSkin ??= arm.getObjectByName(side + "ArmSkin");
    lowerSkin ??= forearm.getObjectByName(side + "ForeArmSkin");
    const sleeveFit = !seated ? .45 : waving ? 1 : right ? .79 : .918;
    if (upperSkin) upperSkin.scale.y = lerp(1, forearm.position.y / upper, sleeveFit);
    if (lowerSkin) lowerSkin.scale.y = hand.position.y / lower;
    orientUpper(elbow);
    arm.rotateY(standing ? (right ? -1.11 : -1.373) : room ? (right ? -1.625 : waving ? 0 : -.712) : right ? -.58 - .95 * turn : .07);
    // Share the turn with the upper arm so the skin at the elbow
    // never has to absorb a half-turn between adjacent bones.
    if (toss?.roll) arm.rotateY(1.05 * toss.roll);
    orientLower(wrist.sub(forearm.getWorldPosition(elbow)));
    forearm.rotateY(standing ? (right ? 1.596 : -.71) : room ? (right ? -.306 : waving ? -.05 : -.57) : right ? .43 + .56 * turn : -.32 - .6 * turn);
    if (toss?.reach) forearm.rotateY(2.09 * toss.roll - .32 * toss.reach);
    hand.quaternion.copy(forearm.getWorldQuaternion(parent)).invert().multiply(palm);
    // Pronation belongs along the radius. Transfer axial twist to the
    // forearm without moving the fingers off their contact target.
    if (!right || toss?.reach || clutch?.amount) {
      const q = hand.quaternion;
      const twist = 2 * Math.atan2(q.y * Math.sign(q.w), Math.abs(q.w));
      const transfer = twist * .78 * (right ? Math.max(toss?.reach ?? 0, clutch?.amount ?? 0) : 1);
      forearm.rotateY(transfer);
      q.premultiply(parent.setFromAxisAngle(up, -transfer));
    }
  };
}

// Solve seated legs from the knee and the ankle. Keep shoe size independent
// of the shin length. This allows the foot to land on the stool or desk.
function bindSeatedLeg(model: Object3D, side: "Right" | "Left") {
  const thigh = model.getObjectByName("mixamorig" + side + "UpLeg")!;
  const shin = model.getObjectByName("mixamorig" + side + "Leg")!;
  const shoe = model.getObjectByName("mixamorig" + side + "Foot")!;
  const rest = [thigh, shin, shoe].map(b => b.quaternion.clone());
  const axis = new Vector3(), delta = new Vector3();
  const world = new Quaternion(), parent = new Quaternion(), rotation = new Quaternion();
  function aim(bone: Object3D, target: Vector3) {
    const length = delta.subVectors(target, bone.getWorldPosition(axis)).length();
    bone.getWorldQuaternion(world);
    rotation.setFromUnitVectors(axis.copy(up).applyQuaternion(world), delta.normalize());
    bone.parent!.getWorldQuaternion(parent).invert();
    bone.quaternion.copy(world.premultiply(rotation).premultiply(parent));
    return length;
  }
  const target = new Vector3(), start = new Vector3();
  const length = shin.position.y, calf = shoe.position.y;
  const toeJoint = shoe.getObjectByName("mixamorig" + side + "ToeBase")!;
  let thighSkin: Object3D | undefined, shinSkin: Object3D | undefined;
  return (knee: number[], ankle: number[], width: number, toe: number[], twist: number, weight = 1, roll = 0, tension = .7) => {
    thigh.quaternion.copy(rest[0]);
    shin.quaternion.copy(rest[1]);
    shoe.quaternion.copy(rest[2]);
    shin.position.y = length;
    shoe.position.y = calf;
    thigh.scale.setScalar(1);
    shin.scale.setScalar(1);
    shoe.scale.setScalar(1);
    thighSkin ??= thigh.getObjectByName(side + "ThighSkin");
    shinSkin ??= shin.getObjectByName(side + "ShinSkin");
    if (thighSkin) thighSkin.scale.y = 1;
    if (shinSkin) shinSkin.scale.y = 1;
    if (!weight) return;
    const thighScale = lerp(1, width, weight);
    const shinScale = lerp(1, .88, weight);
    const kneePoint = shin.getWorldPosition(start).lerp(target.fromArray(knee), weight);
    thigh.scale.setScalar(thighScale);
    shin.position.y = aim(thigh, kneePoint) / thighScale;
    thigh.rotateY(roll * weight);
    const anklePoint = shoe.getWorldPosition(start).lerp(target.fromArray(ankle), weight);
    shin.scale.setScalar(shinScale);
    shoe.position.y = aim(shin, anklePoint) / (thighScale * shinScale);
    if (thighSkin) thighSkin.scale.y = lerp(1, shin.position.y / length, tension);
    if (shinSkin) shinSkin.scale.y = shoe.position.y / calf;
    const toePoint = toeJoint.getWorldPosition(start).lerp(target.fromArray(toe), weight);
    shoe.scale.setScalar(lerp(1, .81, weight));
    aim(shoe, toePoint);
    shoe.rotateY(twist * weight);
  };
}

// Lead a turn with the eyes. The head follows through more slowly, then
// resolves the gesture with a small nod as the visitor regains eye contact.
function bindAttention() {
  const gaze = new Vector2();
  const pose = { gaze, yaw: 0, pitch: 0, roll: 0, interest: 0 };
  let previousRoom: Room | undefined;
  let previousPick: number | undefined;
  let sinceEntry = 0, sincePick = 0;
  function update(dt: number, room: Room | undefined, pick: number, cursor: Vector2,
    still: boolean, progress: number, power: number, surprise: number) {
    const entering = room !== previousRoom || previousPick === undefined;
    const step = Math.min(dt, .06);
    // A direct URL starts in the final pose. On later visits the body is
    // still turning at .95 s, just as the greeting starts.
    if (entering) sinceEntry = previousPick === undefined ? .77 : 0;
    else sinceEntry += step;
    sincePick = entering || pick < 0 ? 2 : pick !== previousPick ? 0 : sincePick + step;
    previousRoom = room;
    previousPick = pick;
    if (still) {
      sinceEntry = sincePick = 2;
      gaze.set(0, 0);
      pose.yaw = pose.pitch = pose.roll = pose.interest = 0;
      return;
    }

    // Follow the printer all the way through its feed. The other actions
    // settle sooner. On the pinboard, glance up or down at the selected row.
    const hold = room === "resume" ? .84 : room === "archive" ? .56 : .42;
    const action = smoothstep(sincePick, 0, .09) * (1 - smoothstep(sincePick, hold, hold + .3));
    const arriving = 1 - smoothstep(sinceEntry, .89, 1.44);
    const swap = room ? 0 : (1 - power) * smoothstep(progress, .7, .9);
    const watch = Math.max(room && room !== "contact" ? arriving * .89 : 0, action, swap);
    const topRow = room === "notes" && pick < 2;
    const targetPitch = topRow ? -.08 : room === "resume" ? .1 : room === "archive" ? .065 : .165;
    const targetYaw = room === "notes" ? (pick % 2 ? .29 : .205)
      : room ? .225 : progress > .5 ? .167 : -.245 + .047 * pick;
    const nod = Math.sin(Math.PI * smoothstep(sincePick, hold + .11, hold + .52));
    const greeting = room === "contact" ? Math.sin(Math.PI * smoothstep(sinceEntry, .95, 1.49)) : 0;
    const breath = Math.sin(1.63 * sinceEntry + .3 * Math.sin(sinceEntry));
    const turn = room ? 0 : Math.sin(Math.PI * smoothstep(progress, .07, .91));
    const focus = Math.max(watch, turn, surprise);
    const x = cursor.x * (1 - focus), y = cursor.y * (1 - focus);
    const yaw = .098 * x + targetYaw * watch + surprise * .17 + .009 * Math.sin(sinceEntry * .86);
    const pitch = -.066 * y + targetPitch * watch + .046 * nod + .063 * greeting
      + .011 * breath - .062 * surprise;
    const roll = .043 * watch + .046 * greeting - .014 * Math.sin(sinceEntry * 1.27);
    pose.yaw = damp(pose.yaw, yaw, 9, step);
    pose.pitch = damp(pose.pitch, pitch, 11, step);
    pose.roll = damp(pose.roll, roll, 9, step);
    pose.interest = damp(pose.interest, Math.max(watch, turn, greeting), 13, step);
    gaze.x = damp(gaze.x, .003 * x + .019 * targetYaw * watch + .0035 * turn + .004 * surprise, 34, step);
    gaze.y = damp(gaze.y, .002 * y - .019 * targetPitch * watch - .0035 * turn - .003 * surprise, 34, step);
  }
  return { pose, update };
}

export function bindHost(model: Object3D, initialPillar: number) {
  const near = bindSeatedLeg(model, "Right"), far = bindSeatedLeg(model, "Left");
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
  const clavicle = supportShoulder.parent!;
  const clavicleRest = clavicle.quaternion.clone();
  const roll = new Quaternion(), anchor = new Vector3(), correction = new Vector3();
  const restSpine = spine.quaternion.clone(), seatSpine = spine.position.clone();
  spine.scale.setScalar(torsoScale);

  model.traverse(part => {
    if (part.type === "Mesh" || part.type === "SkinnedMesh") part.castShadow = part.receiveShadow = true;
  });
  const attention = bindAttention();
  let greeting = 0, waving = false;
  let alarm = 0;
  const clutch: Clutch = { amount: 0, wrist: new Vector3(), palm: new Quaternion() };
  const along = new Vector3(), across = new Vector3(), facing = new Vector3(), basis = new Matrix4();
  let selection = initialPillar, surprise = 0, lift = 0, elapsed = 0;
  return {
    model,
    attention: attention.pose,
    update(t: number, pillar: number, pointer: Vector2, egg: boolean, reduced: boolean, dt: number, watch: Object3D | null, room?: Room, portraitMode = false, choice = 0, swapPower = 1, phase = 1, switches?: import("./switch-motion").SwitchMotion, toss?: import("./dream-toss").DreamToss, panic = 0) {
      alarm = reduced ? panic : damp(alarm, panic, 9, Math.min(dt, .05));
      const move = smoothstep(t, .04, .57);
      const glance = Math.sin(Math.PI * smoothstep(t, .15, 1));
      const reach = smoothstep(t, .58, .86);
      const toggle = smoothstep(t, .86, .95) * swapPower;
      elapsed += dt;
      if (room === "contact") {
        if (!waving) greeting = elapsed === dt ? 0 : -.84;
        else greeting += dt;
      }
      waving = room === "contact";
      const idle = reduced ? 0 : Math.sin(elapsed * 1.68);
      selection = switches?.position ?? pillar;
      lift = switches?.lift ?? 0;
      surprise = reduced ? 0 : damp(surprise, Number(egg), 14, dt);
      attention.update(dt, room, room ? choice : pillar, pointer, reduced, t, swapPower, surprise);
      const { yaw, pitch, roll: lean } = attention.pose;
      clavicle.quaternion.copy(clavicleRest);
      if (room) {
        const notes = room === "notes", contact = room === "contact";
        // Lead the mechanism into view. The printer gets a quick lean
        // over the page, the monitor a look to the right, and the board
        // a little upward tilt. The elbow stays planted while the chin moves.
        const follow = Math.sin(Math.PI * smoothstep(phase, .18, .978));
        const inspect = room === "resume" ? 1 : notes ? -.48 : .54;
        const reading = room === "resume" && !portraitMode;
        const turn = follow * (contact ? -.06 : notes ? .18 : reading ? .35 : .257);
        const standing = portraitMode && !notes && !contact;
        const scale = standing ? .912 : notes ? 1.51 : contact ? 2.01 : 2.12;
        const headSize = standing ? .558 : notes ? .56 : contact ? .731 : .8;
        spine.position.copy(seatSpine);
        spine.quaternion.copy(restSpine);
        spine.scale.setScalar(scale);
        neck.scale.setScalar(headSize / scale);
        head.position.y = standing ? .1 : notes ? .094 : .1;
        supportShoulder.position.copy(shoulderRest);
        model.rotation.set(.06, standing ? .179 : notes ? .59 : contact ? .894 : .74, standing ? -.194 : notes ? -.17 : contact ? -.18 : -.14, "ZXY");
        model.rotateY(turn * .64 - (reading ? .077 : 0));
        model.rotateZ(-turn * .34);
        model.position.set(0, 0, 0);
        head.getWorldPosition(tip);
        // Frame the face just below the brim line. Keep the knee, wrist and
        // desk targets in world space when the torso leans into the light.
        anchor.set(notes ? -.551 : contact ? -.495 : -.408, notes ? .673 : contact ? .698 : .681, .028);
        if (contact && portraitMode) anchor.set(-.478,.677,.124);
        if (standing) anchor.set(-.345,.754,.096);
        anchor.y += .002 * idle - .022 * follow * inspect;
        if (reading) anchor.add(correction.set(-.016, -.012, .016));
        anchor.x += .228 * turn;
        anchor.z += .023 * follow;
        model.position.copy(anchor).sub(tip);
        // Sit forward on the cushion and preserve the head anchor by
        // offsetting the lumbar joint in its parent's local frame.
        if (!standing && !notes) {
          if (contact) correction.set(.032, portraitMode ? -.048 : -.081, portraitMode ? .11 : .137);
          else correction.set(.117, -.054, .313);
          model.position.add(correction);
          spine.parent!.getWorldQuaternion(parent).invert();
          spine.position.sub(correction.applyQuaternion(parent));
        }
        if (standing) {
          clavicle.parent!.getWorldQuaternion(parent).invert();
          // Lift the collarbone with the elbow so the shirt follows the bend.
          clavicle.quaternion.premultiply(roll.setFromAxisAngle(correction.set(0,0,1).applyQuaternion(parent),.893));
          supportShoulder.parent!.getWorldQuaternion(parent).invert();
          supportShoulder.position.add(correction.set(-.012,.007,.03).applyQuaternion(parent).divideScalar(scale));
        }
        head.quaternion.setFromEuler(tilt.set((standing ? .054 : .035) + pitch + .13 * inspect * follow,
          (standing ? .398 : .42) + yaw + turn, (standing ? -.222 : -.2) + lean + surprise * .24 + .087 * follow, "YXZ",
        )).multiply(mount).premultiply(head.parent!.getWorldQuaternion(parent).invert());
        if (standing) {
          // The résumé uses a shallower crop. Step the crossed feet back
          // on the tabletop to leave room below the soles.
          const back = room === "resume";
          const step = back ? -.036 : .055;
          // Roll the planted foot back onto its sole as the shin tilts.
          near([-.433,.443,.129],[-.407,back ? .352 : .354,.121+step],.826,
            [-.371,back ? .263 : .257,.216+step], back ? -.66 : -.38);
          far([-.36,.455,.176],[-.451,back ? .364 : .367,.165+step],.838,[-.42,.273,.247+step],-.028);
          // On the archive poster lead the eye toward the CRT.
          // Leave the résumé hand relaxed alongside the hip.
          if (back) right(tip.set(-.424,.467,.109), 1.975, -.619, .934, .46, .28, 1, room, { standing: true });
          else right(tip.set(-.266,.629,.225), -.17, 1.192, .875, .075, .84, 1, room, { standing: true });
        } else if (notes) {
          // Only the desktop toe reaches the 3 mm mat. Plant the whole
          // sole on walnut in portrait, where the mat sits farther right.
          near([-.537,.385,.351],[-.492,.213,.403],1.23,[-.411,.162,.472],.2,1,-.36,.54);
          far([-.375,.514,.185], [-.35, portraitMode ? .3718 : .3721, .262], 1.19,
            [-.269, portraitMode ? .291 : .299, .306], portraitMode ? .444 : .465);
          right(tip.set(-.39,.342,.439), .57, .902, .309, 1.24, .427, 1, room);
        } else if (contact) {
          if (portraitMode) {
            near([-.467,.433,.471],[-.422,.296,.581],1.64,[-.35,.324,.621],.18,1,.12);
            tip.set(-.254,.304,.443);
            far([-.409,.194,.296],[-.253,.067,.238],1.45,[-.063,.018,.282],.14);
          } else {
            near([-.478,.423,.434],[-.392,.272,.555],1.57,[-.298,.247,.605],.15,1,.12);
            far([-.409,.194,.296],[-.253,.11,.328],1.45,[-.066,.064,.422],.14);
            tip.set(-.302,.306,.383);
          }
          // Drape the forearm over the raised knee and curl the fingers onto the desk.
          right(tip, .339, 1.205, .405, .83, .335, 1, room, { portrait: portraitMode });
        } else {
          // Settle into a shallower cross to read the résumé. The heel
          // follows the knee, then the toe rocks once before resting.
          const toe = .024 * Math.sin(Math.PI * smoothstep(phase, .53, .95));
          if (reading) near([-.168,.47,.532],[.006,.276,.543],1.54,[.151,.293 + toe,.526],.16,1,.15,0);
          else near([-.132,.48,.54],[.022,.287,.559],1.54,[.161,.292,.541],.32,1,.15,0);
          far([-.053,.325,.659],[-.075,.068,.514],1.29,[.04,.047,.51],.036,1,-.049);
          // Lift the index towards the VCR on arrival in Archive.
          // The near hand stays relaxed on the chair in Résumé.
          if (reading) {
            right(tip.set(-.352, .3225, .538), .715, .937, .272, 1.05, .323, 1, room, { rest: { ...chairArm, amount: 1 } });
          } else {
            const show = Math.sin(Math.PI * smoothstep(phase, .39, .975));
            tip.set(lerp(-.353, -.137, show), lerp(.326, .546, show), lerp(.54, .41, show));
            right(tip, lerp(.757, -.202, show), lerp(1.135, 1.435, show), lerp(.18, .984, show),
              lerp(1.05, .07, show), lerp(.323, .788, show), 1, room, { rest: { ...chairArm, amount: 1 - smoothstep(show, 0, .6) } });
          }
        }
        if (standing) {
          left(tip.set(room === "archive" ? -.25 : -.268,.597,.14), 1.311, -.2, -.802, .833, .322, 1, room, { standing: true });
        } else if (contact) {
          // A greeting on arrival, followed by an occasional smaller wave.
          const cycle = Math.max(0, greeting) % 9;
          const amplitude = reduced ? 0 : (greeting < 9 ? 1 : .65)
            * smoothstep(cycle, 0, .22) * (1 - smoothstep(cycle, .88, 2.18));
          const sweep = -(.055 + .107 * Math.sin(cycle * 8)) * amplitude;
          const flex = -.103 * Math.sin(cycle * 8 - .56) * amplitude;
          tip.set(portraitMode ? -.272 : -.261,
            (portraitMode ? .64 : .632) - .03 * surprise, portraitMode ? .195 : .145);
          left(tip, 0, 0, 0, 0, 0, 1, room, { wave: sweep, portrait: portraitMode, flex });
        } else if (notes) {
          // Plant the palm behind the raised leg, with the thumb wrapping the desk edge.
          left(tip.set(-.398,.315,.116), -.045, .52, .09, .54, .24, 1, room);
        } else if (room === "archive") {
          left(tip.set(-.123,.50325,.493), .368, -.048, -.123, .81, .21, 1, room, { rest: { ...kneeCap, amount: 1 } });
        } else {
          face.localToWorld(cheek.set(.048, .616, .099));
          left(cheek, -.952, -1.607, -.08, 1.605, .863, 1, room);
        }
        if (watch) {
          wrist.getWorldPosition(watch.position);
          forearm.getWorldQuaternion(watch.quaternion);
          watch.scale.setScalar(standing ? .59 : notes ? .73 : contact ? .91 : 1.08);
          watch.translateY(-.021 * watch.scale.x);
        }
        if (portraitMode && !standing) {
          const offset = notes ? .064 : .045;
          model.position.x += offset;
          if (watch) watch.position.x += offset;
        }
        return;
      }
      // Lean out of the console's path, then turn back toward the visitor.
      // Keep the head on its camera path as the chest rolls under it.
      spine.position.copy(seatSpine);
      spine.quaternion.copy(restSpine);
      spine.scale.setScalar(torsoScale);
      neck.scale.setScalar(lerp(.735, .694, move) / torsoScale);
      // Sit upright with a long neck. Tipping the chest under a level head
      // pushes the shoulders up behind the ears like a hump.
      head.position.y = lerp(.08, .106, move);
      model.rotation.set(lerp(.085, .042, move), lerp(.23, 1.58, move), lerp(-.076, -.1, move), "ZXY");
      model.position.set(0, 0, 0);
      head.getWorldPosition(tip);
      anchor.set(
        lerp(.04, -.147, move) - .042 * glance,
        lerp(.562, .58, move) + idle * .001 + .009 * glance,
        lerp(.055, .077, move) - .023 * glance,
      );
      model.position.copy(anchor).sub(tip);
      // Rotate and widen the upper body around the chin, keeping the
      // pelvis on its seated path and both hand targets in world space.
      // Settle into the back of the chair as the torso leans forward.
      const settle = smoothstep(t, .45, .87);
      model.position.x -= .047 * settle;
      model.position.y -= .049 * settle;
      model.position.z += .063 * settle;
      spine.getWorldQuaternion(roll);
      spine.parent!.getWorldQuaternion(parent).invert();
      spine.quaternion.setFromEuler(tilt.set(.048 * move, -.119 * move, -.088 * move, "ZXY"))
        .multiply(roll).premultiply(parent);
      spine.scale.setScalar(torsoScale + .086 * move);
      neck.scale.setScalar(lerp(.735, .694, move) / spine.scale.y);
      head.getWorldPosition(correction);
      spine.position.add(anchor.sub(correction).applyQuaternion(parent));
      supportShoulder.parent!.getWorldQuaternion(parent).invert();
      correction.set(.05, -.052, .029).applyQuaternion(parent);
      supportShoulder.position.copy(shoulderRest).addScaledVector(correction, move / spine.scale.y);
      // Keep both femurs anchored to the pelvis. Fold the nearer knee
      // towards the camera before the foot swings over the farther thigh.
      const fold = smoothstep(t, .46, .94);
      const arc = Math.sin(fold * Math.PI);
      near([-.032 - .119 * arc,.375,.43 + .068 * arc],
        [.148 - .128 * arc,.316 - .076 * arc,.535 + .099 * arc], 1.275,
        [.269 - .128 * arc,.335 - .08 * arc,.538 + .095 * arc], .566, fold, -.34,.19);
      far([-.111,.258,.412],[-.132,.028,.172],1.32,[.023,.017,.153],.17,fold);

      const focus = toss?.look ?? 0;
      if (toss && focus) {
        const gaze = attention.pose.gaze;
        gaze.x = lerp(gaze.x, -.006, focus);
        gaze.y = lerp(gaze.y, .034 * (toss.ball.y - .612), focus);
      }
      head.quaternion.setFromEuler(tilt.set(
        lerp(.02, -.02, move) + pitch + glance * .23 + focus * (.6 - (toss?.ball.y ?? 0)),
        lerp(.169, .918, move) + yaw + .24 * glance + focus * ((toss?.ball.x ?? 0) - .18),
        lerp(-.16, -.25, move) + lean + surprise * .22 + focus * .15 - (toss?.sleep ?? 0) * .22, "YXZ",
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
      const shift = switches?.depth ?? 0;
      const gripX = .086 * shift - .18642 + .06376 * selection - .00953 * cos + .01231 * sin;
      const gripZ = shift + .37866 - .0055 * selection + .00953 * sin + .01231 * cos;
      // The power toggle pivots on the player, which is yawed by .04.
      // Follow the cap in world space with the pad against its left side.
      const angle = toggle - .5;
      const depth = .027 * Math.cos(angle);
      tip.set(
        lerp(lerp(gripX, -.086 + .082 * support, pull), .256 + depth * Math.sin(.04), reach),
        lerp(lerp(.365 + .055 * lift, .405 - .029 * support, pull) + .036 * release, .374 + .027 * Math.sin(angle), reach),
        lerp(lerp(gripZ, .418 - .047 * support, pull), .2928 + depth * Math.cos(.04), reach),
      );
      const turn = smoothstep(t, 0, .72);
      // The red button film. He lets go of the switches and grabs his hat.
      // The hand rides on the head, so it stays put while he looks around.
      clutch.amount = alarm > .001 ? alarm : 0;
      if (clutch.amount) {
        face.localToWorld(clutch.wrist.copy(clutchAt.wrist));
        // Swing out in front of his face on the way up.
        clutch.wrist.z += .1 * Math.sin(Math.PI * alarm);
        along.copy(clutchAt.fingers);
        across.crossVectors(clutchAt.palm, along).normalize();
        clutch.palm.setFromRotationMatrix(basis.makeBasis(facing.crossVectors(along, across), along, across))
          .premultiply(face.getWorldQuaternion(parent));
      }
      right(
        tip, lerp(.049, -.537, point), lerp(-.443 + pivot * (1 - pull), 1.316, sweep),
        lerp(.361, 1.083, turn), 1.244 * (1 - pull) + 1.27 * reach, lerp(.6, .916, support), turn,
        undefined, { toss, clutch, flex: Math.max(toss?.reach ?? 0, alarm) },
      );

      // Lift clear before the player crosses the mat, then drape the
      // fingers just outside the left edge as the rack locks upright.
      const brace = smoothstep(t, .21, .77);
      const clear = smoothstep(t, .14, .39) * (1 - smoothstep(t, .39, .73));
      tip.set(lerp(-.066, .017, brace) - .103 * clear,
        lerp(.30345, .4138, brace) + .04 * glance + .092 * clear, lerp(.177, .2285, brace));
      left(
        tip, lerp(-.119, .314, brace) - .19 * clear, lerp(-1.28, .22, brace),
        lerp(-.214, .138, brace), .787, .31, brace,
        undefined, { leadElbow: smoothstep(t, .11, .34) },
      );
      if (watch) {
        wrist.getWorldPosition(watch.position);
        forearm.getWorldQuaternion(watch.quaternion);
        watch.scale.setScalar(1);
        watch.translateY(-.021);
        watch.rotateY(.256 * (1 - support));
      }
    },
  };
}
