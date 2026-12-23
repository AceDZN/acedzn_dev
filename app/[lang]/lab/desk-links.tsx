import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import type { Room } from "./rooms";
import type { Point } from "./workshop-model";
import type { Travel } from "./travel";

// Small hit volumes follow the silhouettes in the About pose. The bench
// artwork stays merged for drawing and we never raycast all its triangles.
const links: { to: Room | "radio" | "signal"; at: Point; size: Point; yaw: number }[] = [
  { to: "archive", at: [-479, 381, 12], size: [202, 174, 168], yaw: .74 },
  { to: "resume", at: [371, 356, 103], size: [145, 122, 108], yaw: -.57 },
  { to: "notes", at: [218, 310, 358], size: [170, 21, 258], yaw: -.256 },
  { to: "radio", at: [530, 372, 20], size: [166, 154, 129], yaw: -.61 },
  // The orange scope in the radio, just proud of the radio itself.
  { to: "signal", at: [489, 417, 79], size: [112, 54, 16], yaw: -.61 },
  { to: "contact", at: [594, 411, 107], size: [48, 106, 49], yaw: -.61 },
];

export type DeskActions = {
  onPreview: (room?: Room) => void;
  onVisit: (room: Room) => void;
};

export function DeskLinks({ travel, onPreview, onVisit, onRadio, onSignal }: DeskActions & { travel: Travel; onRadio: () => void; onSignal: () => void }) {
  const canvas = useThree(state => state.gl.domElement);
  useEffect(() => () => {
    canvas.style.removeProperty("cursor");
    onPreview();
  }, [canvas, onPreview]);

  return <group scale={.001}>
    {links.map(({to, at, size, yaw}) =>
      <mesh key={to} position={at} rotation={[0,yaw,0]}
        onPointerOver={event => {
          if (travel.phase < 1) return;
          event.stopPropagation();
          canvas.style.setProperty("cursor", "pointer");
          onPreview(to === "radio" || to === "signal" ? undefined : to);
        }}
        onPointerOut={() => {
          canvas.style.removeProperty("cursor");
          onPreview();
        }}
        onClick={event => {
          if (travel.phase < 1) return;
          event.stopPropagation();
          if (to === "radio") onRadio();
          else if (to === "signal") onSignal();
          else onVisit(to);
        }}>
        <boxGeometry args={size} />
        <meshBasicMaterial visible={false} />
      </mesh>
    )}
  </group>;
}
