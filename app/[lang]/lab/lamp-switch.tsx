import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect } from "react";
import type { Group } from "three";

// Mount the shade and arm as their own hit target. The lamp follows the
// sliding furniture, including the mirrored pose on the project bench.
export function LampSwitch({ lamp, toggle }: { lamp: Group; toggle: () => void }) {
  const canvas = useThree(state => state.gl.domElement);
  useEffect(() => () => { canvas.style.removeProperty("cursor"); }, [canvas]);
  return <primitive object={lamp}
    onPointerMove={(event: ThreeEvent<PointerEvent>) => {
      if (!lamp.visible) return;
      event.stopPropagation();
      canvas.style.setProperty("cursor", "pointer");
    }}
    onPointerOut={() => canvas.style.removeProperty("cursor")}
    onClick={(event: ThreeEvent<MouseEvent>) => {
      if (!lamp.visible) return;
      event.stopPropagation();
      toggle();
    }}
  />;
}
