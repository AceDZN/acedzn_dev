"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { Group } from "three";
import { useThree } from "@react-three/fiber";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AlexRig } from "@/components/alex-character";
import { sunset } from "./sunset";
import { bindHost } from "./host-rig";
import { portrait } from "./portrait";
import { ponytail } from "./ponytail";

const outfit = { bucket: 0, shirt: 1, trousers: 0, shoes: 0 };

function screenPrint(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d")!;
  context.save();
  context.fillStyle = "#19171f";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width * .195, canvas.height * .049);
  context.scale(.61, .58);
  sunset(canvas);
  context.restore();
}

type HostProps = {
  asset: GLTF;
  progress: RefObject<number>;
  pillar: number;
  egg: boolean;
  reduced: boolean;
};

export function Host({ asset, progress, pillar, egg, reduced }: HostProps) {
  const actor = useRef<(ReturnType<typeof bindHost> & { dispose: () => void }) | null>(null);
  const watch = useRef<Group>(null);
  const pointer = useThree(state => state.pointer);
  useEffect(() => () => actor.current?.dispose(), []);
  return (
    <>
      <AlexRig
        asset={asset}
        outfit={outfit}
        shirtArt={screenPrint}
        pose="Sitting"
        expression={egg ? "Scared" : "Smile"}
        strength={egg ? .95 : 1}
        paused={reduced}
        hat="Bucket"
        onPose={(model, dt) => {
          if (actor.current?.model !== model) {
            actor.current?.dispose();
            const bound = bindHost(model, pillar);
            const disposePortrait = portrait(model);
            const hair = ponytail();
            model.getObjectByName("HeadMount")!.add(hair);
            actor.current = {
              ...bound,
              dispose() {
                hair.removeFromParent();
                hair.geometry.dispose();
                hair.material.dispose();
                disposePortrait();
              },
            };
          }
          actor.current.update(progress.current, pillar, pointer, egg, reduced, dt, watch.current);
        }}
      />
      <group ref={watch}>
        <mesh receiveShadow>
          <cylinderGeometry args={[.029, .034, .023, 32]} />
          <meshStandardMaterial color="#29211c" roughness={.62} />
        </mesh>
        <mesh position-x={-.03} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[.018, .019, .009, 40]} />
          <meshStandardMaterial color="#e8bd83" roughness={.28} metalness={.84} />
        </mesh>
        <mesh position-x={-.035} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[.016, .0165, .002, 40]} />
          <meshStandardMaterial color="#0f1521" roughness={.14} metalness={.33} />
        </mesh>
      </group>
    </>
  );
}
