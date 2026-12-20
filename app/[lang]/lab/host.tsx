"use client";

import { useRef, type RefObject } from "react";
import { useThree } from "@react-three/fiber";
import { AlexCharacter } from "@/components/alex-character";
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
  const pointer = useThree(state => state.pointer);
  return (
    <AlexCharacter
      outfit={outfit}
      pose="Sitting"
      expression={egg ? "Scared" : "Smile"}
      strength={egg ? .95 : .84}
      paused={reduced}
      hat="Bucket"
      onPose={(model, dt) => {
        if (actor.current?.model !== model) actor.current = bindHost(model, pillar);
        actor.current.update(progress.current, pillar, pointer, egg, reduced, dt);
      }}
    />
  );
}
