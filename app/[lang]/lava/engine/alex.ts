import { Bone, Euler, Group, MathUtils, Matrix4, Mesh, Quaternion, SkinnedMesh, Vector3, type Material, type Object3D } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { bindWardrobe } from "@/components/alex-wardrobe";
import type { Outfit } from "@/components/alex-outfits";
import { bodyFile, rigFile } from "../../lab/rig-files";
import { bindWave, installBody } from "../../lab/wave";
import { scorched } from "./materials";
import { parachute } from "./parachute";

const { clamp, damp, lerp } = MathUtils;
const grown = 1.34;

// The same two files the desk uses, so they are already in the cache for
// anyone who came through the lab.
export async function loadAlex() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [asset, layer] = await Promise.all([loader.loadAsync(rigFile), loader.loadAsync(bodyFile)]);
  installBody(asset.scene, layer.scene);
  return asset.scene as Object3D;
}

export type Moves = {
  // Ground speed, facing, vertical speed, and how near the melt is (0 to 1).
  speed: number; facing: number; vy: number; grounded: boolean; danger: number;
  // Forward and sideways push, in his own axes.
  push: number; bank: number;
  cheer: boolean; sunk: number;
  // Whole-body poses, each on or off. Blended here.
  glide: boolean; swing: boolean; surf: boolean; sit: boolean;
  // How far round the swing is, how hard a lid is carving, how much is left of him.
  angle: number; carve: number;
};

export function bindAlex(model: Object3D, outfit: Outfit, redraw: () => void) {
  const root = new Group(), body = new Group();
  root.add(body); body.add(model); model.scale.setScalar(grown);
  const wardrobe = bindWardrobe(model);
  wardrobe.change(outfit, redraw);
  const fist = (side: string) => model.getObjectByName("mixamorig" + side + "HandMiddle1") ?? model.getObjectByName("mixamorig" + side + "Hand")!;
  const hat = parachute(model, [fist("Left"), fist("Right")]), ahead = new Vector3();
  const wave = bindWave(model), materials = new Set<Material>();
  model.traverse(node => {
    if (!(node instanceof Mesh)) return;
    node.castShadow = !/face|lips|under hair|crown/i.test(node.name) && !/face|lips|under hair|crown/i.test([node.material].flat()[0].name); node.receiveShadow = true; node.frustumCulled = false;
    for (const material of [node.material].flat()) materials.add(material);
  });
  materials.forEach(material => scorched(material, 0, .62, true));

  // The file rests in a chair. Recover the pose the skin was made in, and
  // describe every joint as a turn away from it in the model's own axes.
  const bind = new Map<string, Matrix4>();
  model.traverse(node => { if (node instanceof SkinnedMesh) node.skeleton.bones.forEach((bone, i) => { if (!bind.has(bone.name)) bind.set(bone.name, node.skeleton.boneInverses[i].clone().invert()); }); });
  const joints = new Map<string, { bone: Object3D; before: Quaternion; after: Quaternion }>();
  const p = new Vector3(), s = new Vector3();
  model.traverse(bone => {
    const own = bind.get(bone.name);
    if (!own || !(bone instanceof Bone)) return;
    const above = bind.get(bone.parent!.name) ?? new Matrix4(), before = new Quaternion(), after = new Quaternion();
    // Only the rotations: these matrices also carry the scale of the mesh.
    above.decompose(p, before, s); own.decompose(p, after, s);
    joints.set(bone.name.replace("mixamorig", ""), { bone, before: before.invert(), after });
  });
  const euler = new Euler(), turn = new Quaternion();
  const set = (name: string, x: number, y = 0, z = 0) => {
    const joint = joints.get(name);
    if (joint) joint.bone.quaternion.copy(joint.before).multiply(turn.setFromEuler(euler.set(x, y, z, "YXZ"))).multiply(joint.after);
  };
  const hips = joints.get("Hips")!.bone, stand = hips.position.clone();
  const face = model.getObjectByName("Face") as Mesh, mouth = model.getObjectByName("MouthInterior") as Mesh;
  const mood = (name: string, value: number) => { for (const mesh of [face, mouth]) { const i = mesh.morphTargetDictionary?.[name]; if (i !== undefined) mesh.morphTargetInfluences![i] = value; } };

  let phase = 0, run = 0, air = 0, facing = 0, squash = 0, spring = 0, lean = 0, bank = 0, fear = 0, cheer = 0, blink = 0, landing = 0, tail = 0, tailSpeed = 0, first = 1, glide = 0, hang = 0, surf = 0, sit = 0, angle = 0, carve = 0;
  // Hanging from the hat, his arms stretch like a cartoon's.
  const sleeves = ["LeftForeArm", "RightForeArm", "LeftHand", "RightHand"].map(name => { const { bone } = joints.get(name)!; return { bone, length: bone.position.clone() }; });
  return {
    root,
    // The hat comes off, or goes back on.
    hat(open: boolean) { hat.kick(open ? 5 : -5); },
    // Volume is kept: what he loses in height goes into width.
    // He leaves the ground with whichever leg is in front.
    jump() { spring += 3.1; first = Math.sin(phase) > 0 ? 1 : -1; }, land(speed: number) { spring -= Math.min(5.5, speed * .52); landing = Math.min(1, speed / 11); },
    snap(angle: number) { facing = angle; squash = spring = lean = bank = air = glide = hang = surf = sit = 0; hat.reset(); },
    // Steps are counted from the legs, so the sound always fits.
    step: undefined as (() => void) | undefined,
    update(dt: number, t: number, m: Moves) {
      const gap = MathUtils.euclideanModulo(m.facing - facing + Math.PI, Math.PI * 2) - Math.PI;
      facing += gap * (1 - Math.exp(-dt * 17));
      run = damp(run, m.grounded ? clamp(m.speed / 4.7, 0, 1) : .35, 14, dt);
      air = damp(air, m.grounded ? 0 : 1, m.grounded ? 22 : 16, dt);
      fear = damp(fear, m.danger, 5, dt); cheer = damp(cheer, Number(m.cheer), 7, dt); landing = damp(landing, 0, 7, dt);
      glide = damp(glide, Number(m.glide), m.glide ? 11 : 15, dt); hang = damp(hang, Number(m.swing), m.swing ? 22 : 9, dt); surf = damp(surf, Number(m.surf), 11, dt); sit = damp(sit, Number(m.sit), m.sit ? 60 : 5, dt); angle = damp(angle, m.angle, 14, dt); carve = damp(carve, m.carve, 9, dt);
      const before = phase;
      phase += dt * (m.grounded ? m.speed / 1.42 * Math.PI * 2 : 10);
      if (m.grounded && m.speed > 1 && Math.floor(before / Math.PI) !== Math.floor(phase / Math.PI)) this.step?.();
      spring += (-squash * 330 - spring * 21) * dt; squash = clamp(squash + spring * dt, -.26, .2);
      lean = damp(lean, clamp(m.push * .016, -.22, .26) + run * .13 * (1 - air), 9, dt); bank = damp(bank, clamp(m.bank * .02, -.2, .2), 8, dt);

      const swing = Math.sin(phase) * (1 - glide) * (1 - hang), up = clamp(m.vy / 7.7, -1, 1), rising = Math.max(0, up), falling = Math.max(0, -up), idle = (1 - run) * (1 - air), breath = Math.sin(t * 2.1);
      const crouch = Math.max(0, -squash) * 2.6 + landing * .5;
      // On a lid he stands sideways, front foot ahead.
      root.rotation.y = facing + surf * 1.15;
      body.scale.set(1 - squash * .5, 1 + squash, 1 - squash * .5);
      body.rotation.set((lean + falling * air * .1 - rising * air * .1) * (1 - surf) + glide * (.3 + .05 * Math.sin(t * 2.6)) - hang * angle, 0, -bank * (1 - hang) + surf * .05 - glide * (bank * 1.1 + .05 * Math.sin(t * 1.9)));
      // Hanging, he turns about his hands. Carving, the lid tips him.
      body.position.set(0, hang * hold * (1 - Math.cos(angle)) + glide * .05 - sit * .4, hang * hold * Math.sin(angle) - glide * .2);
      if (surf > .01) body.rotation.x += surf * carve * .42;
      const bob = Math.abs(Math.cos(phase)) * .055 * run * (1 - air);
      hips.position.copy(stand); hips.position.y += bob - crouch * .06 + breath * .003 * idle - m.sunk * .1;
      set("Hips", 0, -swing * .16 * run * (1 - air), swing * .05 * run);
      set("Spine", .05 + crouch * .5 + .04 * breath * idle, swing * .14 * run, 0); set("Spine1", .03 + crouch * .2, swing * .12 * run, 0); set("Spine2", -.02, swing * .08 * run, 0);
      set("Neck", -.04 - crouch * .3, 0, 0);
      set("Head", -glide * .22 + sit * .1 - lean * .7 - .05 + falling * air * .28 - rising * air * .12 - crouch * .2, clamp(gap, -.5, .5) * .5 + .22 * idle * Math.sin(t * .7) * (1 - surf) - surf * .95, .03 * breath * idle + bank * .5);
      for (const [side, name] of [[1, "Left"], [-1, "Right"]] as const) {
        const beat = swing * side, back = Math.max(0, -Math.cos(phase) * side), lead = side === first, pedal = beat * .34 * (1 - rising);
        // Legs: a wide cartoon stride, a tucked split in the air.
        let thigh = lerp(-beat * .98 * run - .16 * run, (lead ? -1.15 + falling * .6 : .42 - falling * .6) - pedal, air) - crouch * 1.0;
        let shin = lerp((.18 + 1.25 * back) * run, (lead ? 1.25 - falling * .8 : 1.05 - falling * .75) + pedal * .6, air) + crouch * 1.9;
        // Gliding: legs dangle and paddle. Hanging: knees up on the way through. Surfing: low
        // and wide. Sitting: as on any couch.
        const kick = .3 * Math.sin(t * 6.5 + side * 1.57);
        thigh = lerp(lerp(thigh, .12 + kick, glide), -.55 - angle * .5 + (lead ? -.4 : .1), hang); shin = lerp(lerp(shin, .6 - kick, glide), 1.05, hang);
        thigh = lerp(lerp(thigh, -.62 - Math.abs(carve) * .16 + crouch * -.4, surf), -1.5, sit); shin = lerp(lerp(shin, 1.02 + Math.abs(carve) * .2 + crouch * .8, surf), 1.45, sit);
        set(name + "UpLeg", thigh, 0, side * (.05 + .05 * idle + .1 * falling * air + .44 * surf + .1 * glide)); set(name + "Leg", shin); set(name + "Foot", clamp(-(thigh + shin) * .55 + .25 * back * run, -.7, .7) + air * .35 * rising); set(name + "ToeBase", .35 * back * run);
        // The skin was made with the arms at an angle. Hang them, pump, and throw them up
        // for balance in the air. High ones wave about when he is scared.
        const flap = fear * idle * .5 + falling * air * .8, raise = clamp(air * (.95 + .45 * falling + .2 * rising) + cheer * 1.5 + fear * idle * .55, 0, 1.75);
        let down = lerp(.56 - .1 * run, -1.35, clamp(raise / 1.75, 0, 1)) + .2 * Math.sin(t * 17 + side * 1.3) * flap * (1 - glide) * (1 - hang);
        down = lerp(lerp(lerp(down, -1.02, glide), -1.42, hang), lerp(-.05 + side * carve * .4 + .06 * Math.sin(t * 5 + side), .5, sit), Math.max(surf, sit));
        const pump = (beat * .95 * run * (1 - air) + (lead ? .55 : -.95) * air * (1 - falling * .7)) * (1 - glide) * (1 - hang) * (1 - surf) - sit * .5;
        set(name + "Shoulder", 0, 0, side * raise * .16);
        set(name + "Arm", pump, side * -.12, -side * down);
        set(name + "ForeArm", 0, -side * (.35 + 1.05 * run * (1 - air) + .35 * air + .1 * breath * idle + cheer * .3) * (1 - glide) * (1 - .8 * hang) * (1 - .4 * surf), 0);
        set(name + "Hand", 0, 0, -side * .08);
        for (const finger of ["Index", "Middle", "Ring", "Pinky"]) for (const n of [1, 2, 3]) set(name + "Hand" + finger + n, 0, 0, -side * lerp(lerp(.3 + .34 * run, .06, air), 1.15, Math.max(hang, glide)));
      }
      for (const { bone, length } of sleeves) bone.position.copy(length).multiplyScalar(1 + .75 * glide);
      // The ponytail trails a beat behind.
      tailSpeed += ((-lean * 1.6 - up * air * .9 - run * .35 - tail) * 90 - tailSpeed * 9) * dt; tail += tailSpeed * dt;
      const hair = model.getObjectByName("Ponytail"); if (hair) hair.rotation.z = rest + clamp(tail, -.9, .7) * .5;
      blink = t % 3.7 < .12 ? 1 : 0;
      const scared = Math.max(fear, m.sunk) * .95, grin = (1 - scared) * (.75 + .4 * cheer + .25 * glide);
      mood("Scared", scared); mood("Smile", grin); mood("JawOpen", .06 + .3 * cheer + .12 * air * (1 - scared)); mood("BlinkLeft", blink); mood("BlinkRight", blink);
      root.updateMatrixWorld(true); hat.update(dt, t, glide, ahead.set(Math.sin(root.rotation.y), 0, Math.cos(root.rotation.y)));
    },
    dispose() { wave.dispose(); wardrobe.dispose(); model.traverse(node => { if (node instanceof Mesh) node.geometry.dispose(); }); materials.forEach(material => material.dispose()); },
  };
}
const rest = 0;
// From his soles to his raised fists. The physics hangs him by the same length.
const hold = 1.42;
