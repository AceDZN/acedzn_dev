"use client";

import { useRef, type RefObject } from "react";
import type { Group } from "three";
import { useThree } from "@react-three/fiber";
import { AlexCharacter } from "@/components/alex-character";
import { sunset } from "./sunset";
import { bindHost } from "./host-rig";

const outfit = { bucket: 0, shirt: 1, trousers: 0, shoes: 0 };

type HostProps = {
  progress: RefObject<number>;
  pillar: number;
  egg: boolean;
  reduced: boolean;
};

export function Host({ progress, pillar, egg, reduced }: HostProps) {
  const actor = useRef<ReturnType<typeof bindHost> | null>(null);
  const watch = useRef<Group>(null);
  const pointer = useThree(state => state.pointer);
  return (
    <>
      <AlexCharacter
        outfit={outfit}
        shirtArt={sunset}
        pose="Sitting"
        expression={egg ? "Scared" : "Smile"}
        strength={egg ? .95 : .84}
        paused={reduced}
        hat="Bucket"
        onPose={(model, dt) => {
          if (actor.current?.model !== model) actor.current = bindHost(model, pillar);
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
