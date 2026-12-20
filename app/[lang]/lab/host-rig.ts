import type { Room } from "./rooms";
import { Euler, MathUtils, Quaternion, Vector3, type Object3D, Vector2 } from "three";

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
  const thenar = bone("HandThumb1");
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
    room?: Room, wave = 0, standing = false) => {
    const waving = room === "contact" && !right;
    const seated = room && !standing;
    const resting = right && seated;
    const size = standing ? .625 : room === "notes" ? .73 : room ? 1.08 : 1;
    const handScale = size * (right ? lerp(1.15, standing ? 1.055 : room ? 1.014 : 1.118, turn) : waving ? 1.17 : 1.139);
    palm.setFromEuler(rotation.set(pitch, yaw, roll, "YXZ")).multiply(palmDown);
    if (!right) thenar.quaternion.copy(thumbRest);
    if (waving) {
      palm.setFromEuler(rotation.set(-1.53, .1, -.236 + wave, "ZXY")).multiply(palmDown);
      thenar.rotation.set(1.094, .06, -.124);
    }
    for (let i = 0; i < fingers.length; i++) {
      const [base, middle, tip] = fingers[i];
      const amount = waving ? .013 + i * .012 : i === 0 ? .06 + .33 * point : curl + i * (resting ? .054 : .045);
      base.rotation.set(waving ? -.236 * (i - 1) : .12 + (i - 1) * .03, 0, -amount);
      middle.rotation.set(0, 0, -amount * 1.35);
      tip.rotation.set(0, 0, -amount * .62);
      // Let the index arc over the toggle, with more of the bend
      // at its middle joint so the palm stays in line with the wrist.
      if (right && !room && i === 0) {
        base.rotation.z += .184 * turn;
        middle.rotation.z -= .184 * turn;
      }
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
      if (resting) {
        // Ease the thumb away from the palm at rest. Bring it back
        // alongside the index for the point towards the CRT.
        const relax = smoothstep(point, 0, .8);
        thenar.rotateX(-.356 * relax);
        thenar.rotateZ(-.191 * relax);
      }
    }
    // Solve for the wrist given a precise contact on the pad of the index.
    const index = fingers[0];
    wrist.copy(index[3].position).multiplyScalar(.75);
    for (let i = 2; i >= 0; i--) wrist.applyQuaternion(index[i].quaternion).add(index[i].position);
    wrist.multiplyScalar(-handScale).applyQuaternion(palm).add(target);
    arm.getWorldPosition(shoulder);
    const width = room ? size * (standing ? 1.294 : right ? 1.48 : 1.49) : lerp(1.33,1.39,turn);
    arm.scale.setScalar(width / trunk.scale.y);
    // Give the resting forearm volume all the way to the wrist. Keep
    // the dimensions of the palm independent of the forearm taper.
    const fullness = seated && !right ? 1.032 : 1;
    forearm.scale.setScalar(fullness);
    hand.scale.setScalar(handScale / (width * fullness));
    if (room) {
      // Rest each elbow against its support in the set. Preserve wrist
      // targets as the shoulders move with the head and the breath.
      if (room === "notes") {
        if (right) elbow.set(-.624,.453,.23);
        else elbow.set(-.396,.475,.158);
      } else if (room === "contact") {
        if (right) elbow.set(-.579,.485,.311);
        else elbow.set(-.335 - .025 * wave,.343,.058);
      } else if (!standing) {
        if (right) elbow.set(-.604,.48,.29);
        else elbow.set(-.174,.402,.175);
      } else if (right) elbow.set(-.49,.605,.14);
      else elbow.set(room === "archive" ? -.216 : -.231, .752, .012);
      forearm.position.set(0, elbow.distanceTo(shoulder) / width, 0);
      hand.position.set(0, elbow.distanceTo(wrist) / (width * fullness), 0);
      elbow.sub(shoulder);
    } else {
      const distance = aim.subVectors(wrist, shoulder).length();
      aim.normalize();
      // The toy has short arms. Size the hands for the lens and extend
      // the sleeves only as needed, leaving a slight bend near full reach.
      const length = right ? lerp(1.1, 1.44, turn) : lerp(1.46, 1.82, turn * turn);
      const extension = right ? lerp(.968, .933, turn * turn) : .98;
      const reach = distance / ((upper + lower) * extension);
      // Ease through the minimum arm length so the elbow doesn't snap
      // into a bend when the wrist comes back toward the shoulder.
      const blend = right ? Math.max(0, .055 - Math.abs(length - reach)) : 0;
      const scale = Math.max(length, reach) + blend * blend / .22;
      forearm.position.copy(elbowRest).multiplyScalar(scale / width);
      hand.position.copy(wristRest).multiplyScalar(scale / width);
      // The elbow lies on a circle around the shoulder-to-wrist axis.
      // Project the preferred bend direction onto that circle to avoid flips.
      const a = upper * scale, b = lower * scale;
      const along = (distance * distance + a * a - b * b) / (2 * distance);
      if (right) bend.set(lerp(-.897, -.27, turn), lerp(-.298, -1, turn), lerp(.31, .83, turn) + .39 * Math.sin(turn * Math.PI));
      else bend.set(lerp(.91, .94, turn), lerp(-1.18, -1, turn), lerp(.531, .02, turn));
      bend.addScaledVector(aim, -aim.dot(bend)).normalize();
      elbow.copy(aim).multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
    }
    // These skin-only children are installed after the IK rig is bound.
    // Stretch the full forearm but leave some ease at the rolled sleeve.
    upperSkin ??= arm.getObjectByName(side + "ArmSkin");
    lowerSkin ??= forearm.getObjectByName(side + "ForeArmSkin");
    if (upperSkin) upperSkin.scale.y = seated ? lerp(1, forearm.position.y / upper, waving ? 1 : .745) : 1;
    if (lowerSkin) {
      lowerSkin.scale.y = seated ? hand.position.y / lower : 1;
      // Shorten the inside of a tight elbow fold, leaving the wrist fixed.
      const pad = !right && seated && (room === "archive" || room === "resume") ? .016 : 0;
      lowerSkin.position.y = pad;
      lowerSkin.scale.y -= pad / lower;
    }
    orientUpper(elbow);
    arm.rotateY(standing ? (right ? -1.11 : -1.373) : room ? (right ? -1.625 : waving ? .585 : -.712) : right ? -.58 - .95 * turn : .07);
    orientLower(wrist.sub(forearm.getWorldPosition(elbow)));
    forearm.rotateY(standing ? (right ? 1.596 : -.71) : room ? (right ? -.306 : waving ? -.05 : -.57) : right ? .43 + .56 * turn : -.32 - .6 * turn);
    hand.quaternion.copy(forearm.getWorldQuaternion(parent)).invert().multiply(palm);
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
  return (knee: number[], ankle: number[], width: number, toe: number[], twist: number, weight = 1, roll = 0) => {
    thigh.quaternion.copy(rest[0]);
    shin.quaternion.copy(rest[1]);
    shoe.quaternion.copy(rest[2]);
    shin.position.y = length;
    shoe.position.y = calf;
    thigh.scale.setScalar(1);
    shin.scale.setScalar(1);
    shoe.scale.setScalar(1);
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
  let selection = initialPillar, surprise = 0, lift = 0, elapsed = 0;
  return {
    model,
    attention: attention.pose,
    update(t: number, pillar: number, pointer: Vector2, egg: boolean, reduced: boolean, dt: number, watch: Object3D | null, room?: Room, portraitMode = false, choice = 0, swapPower = 1, phase = 1) {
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
      selection = reduced ? pillar : damp(selection, pillar, 10, dt);
      lift = reduced ? 0 : damp(lift, Math.min(1, Math.abs(pillar - selection) * 3), 25, dt);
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
        const turn = follow * (contact ? -.06 : notes ? .18 : .257);
        const standing = portraitMode && !notes && !contact;
        const scale = standing ? .863 : notes ? 1.42 : contact ? 1.98 : 2.06;
        const headSize = standing ? .538 : notes ? .515 : contact ? .707 : .758;
        spine.position.copy(seatSpine);
        spine.quaternion.copy(restSpine);
        spine.scale.setScalar(scale);
        neck.scale.setScalar(headSize / scale);
        head.position.y = standing ? .099 : .091;
        supportShoulder.position.copy(shoulderRest);
        model.rotation.set(.06, standing ? .179 : notes ? .59 : contact ? .894 : .74, standing ? -.194 : notes ? -.254 : contact ? -.349 : -.173, "ZXY");
        model.rotateY(turn * .64);
        model.rotateZ(-turn * .34);
        model.position.set(0, 0, 0);
        head.getWorldPosition(tip);
        anchor.set(notes ? -.574 : contact ? -.481 : -.429, notes ? .692 : contact ? .717 : .706, .028);
        if (contact && portraitMode) anchor.set(-.465,.688,.124);
        if (standing) anchor.set(-.345,.765,.096);
        anchor.y += .002 * idle - .022 * follow * inspect;
        anchor.x += .228 * turn;
        anchor.z += .023 * follow;
        model.position.copy(anchor).sub(tip);
        // Sit forward on the cushion and preserve the head anchor by
        // offsetting the lumbar joint in its parent's local frame.
        if (!standing && !notes) {
          if (contact) correction.set(.032, portraitMode ? .008 : -.025, portraitMode ? .11 : .137);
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
        head.quaternion.setFromEuler(tilt.set((standing ? .054 : -.071) + pitch + .13 * inspect * follow,
          (standing ? .398 : .52) + yaw + turn, (standing ? -.222 : -.295) + lean + surprise * .24 + .087 * follow, "YXZ",
        )).multiply(mount).premultiply(head.parent!.getWorldQuaternion(parent).invert());
        if (standing) {
          // The résumé uses a shallower crop. Step the crossed feet back
          // on the tabletop to leave room below the soles.
          const step = room === "resume" ? -.036 : .055;
          near([-.433,.443,.129],[-.407,.343,.121+step],.826,[-.371,.285,.216+step],-.501);
          far([-.36,.455,.176],[-.451,.372,.165+step],.838,[-.42,.282,.247+step],-.028);
          right(tip.set(-.414,.459,.113), 2.111, -.29, .965, .46, .28, 1, room, 0, true);
        } else if (notes) {
          // The near shin clears the front corner. The far heel rests
          // on the desk and the toe reaches across the raised mat.
          near([-.501,.391,.378],[-.367,.28,.558],1.13,[-.313,.229,.617],.2,1,-.36);
          far([-.38,.495,.185],[-.356,.369,.254],1.09,[-.277,.308,.278],.16);
          right(tip.set(-.389,.354,.399), .385, 1.112, .53, .963, .346, 1, room);
        } else if (contact) {
          if (portraitMode) {
            near([-.467,.433,.471],[-.422,.296,.581],1.64,[-.35,.324,.621],.18,1,.12);
            right(tip.set(-.306,.368,.48), .389, 1.216, .51, 1.015, .354, 1, room);
            far([-.409,.194,.296],[-.253,.067,.238],1.45,[-.063,.018,.282],.14);
          } else {
            near([-.481,.449,.426],[-.393,.273,.548],1.57,[-.306,.248,.612],.15,1,.12);
            far([-.409,.194,.296],[-.253,.11,.328],1.45,[-.066,.064,.422],.14);
            right(tip.set(-.322,.357,.432), .373, 1.217, .495, 1.022, .365, 1, room);
          }
        } else {
          near([-.136,.47,.54],[.022,.27,.559],1.54,[.161,.286,.541],.32,1,.15);
          far([-.053,.311,.659],[-.075,.068,.514],1.29,[.04,.047,.51],.036,1,-.049);
          // Introduce the VCR with a short point across the top of the knee.
          // Open the index before the reach, then let the fingers settle.
          const show = room === "archive" ? Math.sin(Math.PI * smoothstep(phase, .34, .975)) : 0;
          tip.set(-.299 + .162 * show, .362 + .184 * show, .505 - .095 * show);
          right(tip, .378 - .58 * show, .898 + .537 * show, .502 + .482 * show, .948 - .878 * show, .355 + .433 * show, 1, room);
        }
        if (standing) {
          left(tip.set(room === "archive" ? -.253 : -.267,.596,.127), 1.322, .143, -1.008, .367, .146, 1, room, 0, true);
        } else if (contact) {
          // A greeting on arrival, followed by an occasional smaller wave.
          const phase = Math.max(0, greeting) % 9;
          const wave = reduced ? 0 : .27 * Math.sin(phase * 9) * (1 - smoothstep(phase, .9, 2.1));
          left(tip.set(-.253 - wave * .134, .778 - .03 * surprise, .216), 0, 0, 0, 0, 0, 1, room, wave);
        } else {
          face.localToWorld(cheek.set(.048, .616, .099));
          left(cheek, -.658, -1.223, -.023, 1.605, .863, 1, room);
        }
        if (watch) {
          wrist.getWorldPosition(watch.position);
          forearm.getWorldQuaternion(watch.quaternion);
          watch.scale.setScalar(standing ? .59 : notes ? .73 : 1.08);
          watch.translateY(standing ? -.011 : notes ? -.016 : -.023);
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
      head.position.y = lerp(.078, .091, move);
      model.rotation.set(lerp(.085, .042, move), lerp(.23, 1.58, move), lerp(-.076, -.45, move), "ZXY");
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
      near([-.012 - .119 * arc,.381,.43 + .068 * arc],
        [.148 - .128 * arc,.316 - .076 * arc,.535 + .099 * arc], 1.275,
        [.269 - .128 * arc,.335 - .08 * arc,.538 + .095 * arc], .566, fold, -.47);
      far([-.179,.201,.179],[-.132,.028,.172],1.32,[.023,.017,.153],.17,fold);

      head.quaternion.setFromEuler(tilt.set(
        lerp(-.094, -.1, move) + pitch + glance * .23,
        lerp(.169, .918, move) + yaw + .24 * glance,
        lerp(-.219, -.315, move) + lean + surprise * .22, "YXZ",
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
        lerp(lerp(gripX, -.086 + .082 * support, pull), .256 + depth * Math.sin(.04), reach),
        lerp(lerp(.365 + .055 * lift, .405 - .029 * support, pull) + .036 * release, .374 + .027 * Math.sin(angle), reach),
        lerp(lerp(gripZ, .418 - .047 * support, pull), .2928 + depth * Math.cos(.04), reach),
      );
      const turn = smoothstep(t, 0, .72);
      right(
        tip, lerp(.049, -.486, point), lerp(-.443 + pivot * (1 - pull), 1.241, sweep),
        lerp(.361, 1.058, turn), 1.244 * (1 - pull) + 1.361 * reach, lerp(.6, 1.039, support), turn,
      );

      // A cheek-local target lets the supporting hand follow the gaze.
      face.localToWorld(cheek.set(.048, .613, .097));
      tip.set(-.057 - move * .155, .332 + .051 * glance, .169).lerp(cheek, support);
      left(
        tip, lerp(-.067, -.526, support), lerp(-1.28, -1.39, support),
        lerp(-.423, .168, support), lerp(.56, 1.75, support), lerp(.52, .826, support), support,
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
