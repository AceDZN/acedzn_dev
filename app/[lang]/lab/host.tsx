"use client";

import { seatedTrousers } from "./trousers";
import { useEffect, useRef, type RefObject } from "react";
import type { Group, Mesh, Object3D, SkinnedMesh } from "three";
import { useThree } from "@react-three/fiber";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AlexRig } from "@/components/alex-character";
import { sunset } from "./sunset";
import type { Room } from "./rooms";
import { bindHost } from "./host-rig";
import { portrait } from "./portrait";
import { Watch } from "./watch";
import { openPalm } from "./wave";
import { FootShadow, Seat } from "./seat";
import { ponytail } from "./ponytail";

const outfit = { bucket: 0, shirt: 1, trousers: 0, shoes: 0 };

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
  asset: GLTF;
  progress: RefObject<number>;
  swapPower: RefObject<number>;
  pillar: number;
  egg: boolean;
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
  return (p: number, still: boolean, startled: boolean, interest: number) => {
    // Demand rendering has no idle frames for the rig’s smile to settle.
    if (still) {
      for (const mesh of [face, mouth]) {
        const morphs = mesh.morphTargetDictionary!;
        const weights = mesh.morphTargetInfluences!;
        if ("Smile" in morphs) weights[morphs.Smile] = startled ? 0 : 1.215;
        if ("Scared" in morphs) weights[morphs.Scared] = startled ? .95 : 0;
      }
    }
    const smile = features[brow.Smile];
    const glance = Math.max(interest, Math.sin(Math.PI * p));
    const open = smile * (.046 + .017 * p - .039 * glance);
    features[brow.JawOpen] = open;
    mouth.morphTargetInfluences![mouth.morphTargetDictionary!.JawOpen] = open;
    const eyesOpen = 1 - Math.max(features[brow.BlinkLeft], features[brow.BlinkRight]);
    features[brow.BrowLeft] = (.245 + .29 * glance) * smile * eyesOpen;
    features[brow.BrowRight] = (.26 + .09 * glance) * smile * eyesOpen;
  };
}

export function Host({ asset, progress, swapPower, pillar, egg, reduced, room, portraitMode, selection }: HostProps) {
  const trousers = useRef<ReturnType<typeof seatedTrousers> | null>(null);
  const actor = useRef<(ReturnType<typeof bindHost> & { dispose: () => void; animate: ReturnType<typeof expression> }) | null>(null);
  const watch = useRef<Group>(null);
  const pointer = useThree(state => state.pointer);
  useEffect(() => () => {
    actor.current?.dispose();
    actor.current = null;
  }, []);
  return (
    <>
      {room && (portraitMode && (room === "archive" || room === "resume") ? <FootShadow /> : (
        <group position-x={portraitMode ? (room === "notes" ? .064 : .045) : 0}>
          <Seat room={room} />
        </group>
      ))}
      <AlexRig
        asset={asset}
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
            const disposePortrait = portrait(model, bound.attention.gaze);
            const disposePalm = room === "contact" ? openPalm(model) : undefined;
            const hair = ponytail();
            model.getObjectByName("HeadMount")!.add(hair);
            actor.current = {
              ...bound,
              animate: expression(model),
              dispose() {
                hair.removeFromParent();
                hair.geometry.dispose();
                hair.material.dispose();
                disposePalm?.();
                trousers.current?.dispose();
                trousers.current = null;
                disposePortrait();
              },
            };
          }
          actor.current.update(progress.current, room ? selection ?? 0 : pillar, pointer, egg, reduced, dt, watch.current, room, portraitMode, selection, swapPower.current);
          if (!portraitMode && (room === "archive" || room === "resume") && !trousers.current) {
            trousers.current = seatedTrousers(model.getObjectByName("Body") as SkinnedMesh);
          }
          actor.current.animate(progress.current, reduced, egg, actor.current.attention.interest);
        }}
      />
      <group ref={watch}>
        <Watch />
      </group>
    </>
  );
}
