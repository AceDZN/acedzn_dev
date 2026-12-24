"use client";

import { bindPoseTravel } from "./pose-travel";
import type { Travel } from "./travel";
import { useEffect, useRef, type RefObject } from "react";
import { MathUtils, type Group, type Mesh, type Object3D } from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Outfit } from "@/components/alex-outfits";
import { AlexRig } from "@/components/alex-character";
import { sunset } from "./sunset";
import type { Room } from "./rooms";
import { bindHost } from "./host-rig";
import { portrait } from "./portrait";
import { Watch } from "./watch";
import { ponytail } from "./ponytail";
import { bindExit } from "./exit";

function screenPrint(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d")!;
  context.save();
  context.fillStyle = "#19171f";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width * .195, canvas.height * .069);
  context.scale(.61, .521);
  sunset(canvas);
  context.restore();
}

type HostProps = {
  outfit: Outfit;
  toss: import("./dream-toss").DreamToss;
  quirks: import("./quirks").Quirks;
  outing: import("./outing").Outing;
  switches: import("./switch-motion").SwitchMotion;
  asset: GLTF;
  travel: Travel;
  progress: RefObject<number>;
  swapPower: RefObject<number>;
  pillar: number;
  egg: boolean;
  panic: boolean;
  reduced: boolean;
  room?: Room;
  portraitMode?: boolean;
  selection?: number;
};

// Blend the same smile into the face and inner lip. Preserve the rig's
// blink, surprise and damping while he glances down at the reader.
function expression(model: Object3D) {
  const face = model.getObjectByName("Face") as Mesh;
  const mouth = model.getObjectByName("MouthInterior") as Mesh;
  const brow = face.morphTargetDictionary!;
  const features = face.morphTargetInfluences!;
  const lips = mouth.morphTargetInfluences!;
  const lipShape = mouth.morphTargetDictionary!;
  let closed = 0, departure = 0, journey = -1;
  return (p: number, still: boolean, startled: boolean, interest: number, room: Room | undefined, travel: Travel, sleep: number) => {
    const { phase, serial } = travel;
    // Keep the current lip position if the user redirects a turn.
    if (journey !== serial) {
      journey = serial;
      departure = closed;
    }
    const { smoothstep, lerp } = MathUtils;
    const turn = lerp(departure, 1, smoothstep(phase, .05, .32))
      * (1 - smoothstep(phase, .54, .91));
    // The longer About ↔ Projects dolly has its own reversible clock.
    const bench = room ? 0 : smoothstep(p, .16, .4) * (1 - smoothstep(p, .55, .79));
    closed = still || startled ? 0 : Math.max(turn, bench, sleep * .85);
    // Demand rendering has no idle frames for the rig’s smile to settle.
    if (still) {
      for (const mesh of [face, mouth]) {
        const morphs = mesh.morphTargetDictionary!;
        const weights = mesh.morphTargetInfluences!;
        if ("Smile" in morphs) weights[morphs.Smile] = startled ? 0 : 1.215;
        if ("Scared" in morphs) weights[morphs.Scared] = startled ? .95 : 0;
      }
    }
    lips[lipShape.Curious] = features[brow.Curious] = 0;
    if (!still && !startled && room) {
      // A focused look at the incoming machine. Use the same blend on
      // both surfaces of the mouth to keep the lip seam closed.
      const inspect = room === "contact" ? 0 : Math.sin(Math.PI * MathUtils.smoothstep(phase, .18, .96));
      const curious = Math.min(.41, .27 * inspect + .14 * interest) * (1 - closed);
      lips[lipShape.Smile] = features[brow.Smile] *= 1 - curious * .73;
      lips[lipShape.Curious] = features[brow.Curious] = curious;
      if (room === "contact") {
        const wink = MathUtils.smoothstep(phase, .43, .51) - MathUtils.smoothstep(phase, .55, .655);
        features[brow.BlinkRight] = Math.max(wink, features[brow.BlinkRight]);
      }
    }
    // A quieter expression when reading or lining up the switch.
    // Use the same resting pose for the stills and reduced motion.
    const ease = room === "notes" ? .71 : room === "resume" ? .8
      : room === "archive" ? .86 : room === "contact" ? 1 : lerp(.94, .77, p);
    const smile = features[brow.Smile] * ease;
    // The rig's MBP shape seals both lips. Relax the cheeks first,
    // keeping the brows responsive even while the mouth is closed.
    lips[lipShape.Smile] = features[brow.Smile] = smile * (1 - closed);
    const seal = startled ? 0 : (1 - ease) * .58;
    lips[lipShape.MBP] = features[brow.MBP] = lerp(seal, .94, smoothstep(closed, .24, 1));
    const glance = Math.max(interest, Math.sin(Math.PI * p));
    const open = features[brow.Smile] * (.046 + .017 * p - .039 * glance);
    features[brow.JawOpen] = open;
    lips[lipShape.JawOpen] = open;
    // His cheeks push the lids up when he smiles. A wide-open stare
    // never reads as him, so keep a trace of the squint between blinks.
    const squint = startled ? 0 : .13 * Math.min(1, smile);
    for (const lid of [brow.BlinkLeft, brow.BlinkRight]) features[lid] = Math.max(squint, features[lid]);
    const eyesOpen = 1 - Math.max(features[brow.BlinkLeft], features[brow.BlinkRight]);
    features[brow.BrowLeft] = (.245 + .29 * glance) * smile * eyesOpen;
    features[brow.BrowRight] = (.26 + .09 * glance) * smile * eyesOpen;
  };
}

export function Host({ outfit, toss, quirks, outing, switches, asset, travel, progress, swapPower, pillar, egg, panic, reduced, room, portraitMode, selection }: HostProps) {
  const actor = useRef<(ReturnType<typeof bindHost> & { move: ReturnType<typeof bindPoseTravel>; walk: ReturnType<typeof bindExit>; dispose: () => void; animate: ReturnType<typeof expression> }) | null>(null);
  const watch = useRef<Group>(null);
  // He joins a room that is already running. Move him ahead of the furniture
  // that follows his hands and hips, whatever order they mounted in.
  useFrame(() => actor.current?.move.before(watch.current), -1.1);
  const pointer = useThree(state => state.pointer);
  useEffect(() => () => {
    actor.current?.dispose();
    actor.current = null;
  }, []);
  return (
    <>
      <AlexRig
        asset={asset}
        priority={-.1}
        eyelids={() => Math.max(toss.sleep, quirks.sleep)}
        outfit={outfit}
        shirtArt={screenPrint}
        pose="Sitting"
        expression={egg ? "Scared" : "Smile"}
        strength={egg ? .95 : 1.215}
        paused={reduced}
        hat="Bucket"
        onPose={(model, dt) => {
          if (actor.current?.model !== model) {
            actor.current?.dispose();
            const bound = bindHost(model, pillar);
            const disposePortrait = portrait(model, bound.attention.gaze, travel, !!portraitMode);
            const move = bindPoseTravel(model, travel);
            const hair = ponytail();
            model.getObjectByName("HeadMount")!.add(hair);
            actor.current = {
              ...bound,
              move,
              walk: bindExit(model),
              animate: expression(model),
              dispose() {
                hair.removeFromParent();
                hair.geometry.dispose();
                hair.material.dispose();
                move.dispose();
                disposePortrait();
              },
            };
          }
          actor.current.update(progress.current, room ? selection ?? 0 : pillar, pointer, egg, reduced, dt, watch.current, room, portraitMode, selection, swapPower.current, travel.phase, switches, toss, panic ? 1 : 0);
          actor.current.move.after(room, !!portraitMode, watch.current);
          actor.current.walk(outing, watch.current, dt);
          actor.current.animate(progress.current, reduced, egg, actor.current.attention.interest, room, travel, Math.max(toss.sleep, quirks.sleep));
        }}
      />
      <group ref={watch}>
        <Watch />
      </group>
    </>
  );
}
