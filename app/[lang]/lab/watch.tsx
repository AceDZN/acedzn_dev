import { useEffect, useMemo } from "react";
import { BackSide } from "three";
import { surface } from "./workshop-model";

function finishes() {
  const leather = surface(512, 96, c => {
    c.fillStyle = "#1d1918";
    c.fillRect(0, 0, 512, 96);
    for (let i = 0; i < 512; i += 32) {
      c.fillStyle = "#100e0e";
      c.fillRect(i, 0, 2, 96);
      c.fillStyle = "#463934";
      c.fillRect(i + 3, 0, 2, 96);
      c.fillStyle = "#a68358";
      c.fillRect(i, 7, 22, 3);
      c.fillRect(i, 86, 22, 3);
    }
  });
  const dial = surface(160, 160, c => {
    c.translate(80, 80);
    c.fillStyle = "#161821";
    c.fillRect(-80, -80, 160, 160);
    c.fillStyle = "#e7c287";
    for (let i = 0; i < 60; i++) {
      c.fillRect(-2, -76, i % 5 ? 2 : 5, i % 5 ? 6 : 15);
      c.rotate(Math.PI / 30);
    }
    c.rotate(-Math.PI / 3);
    c.fillRect(-4, -44, 8, 48);
    c.rotate(2 * Math.PI / 3);
    c.fillRect(-3, -59, 6, 65);
    c.rotate(Math.PI / 2);
    c.fillStyle = "#f36942";
    c.fillRect(-1, -62, 3, 79);
  });
  return { leather, dial };
}

export function Watch() {
  const { leather, dial } = useMemo(() => finishes(), []);
  useEffect(() => () => { leather.dispose(); dial.dispose(); }, [leather, dial]);
  return (
    <group position-y={-.005} scale={[.958, .96, .958]}>
      <mesh receiveShadow>
        <cylinderGeometry args={[.028, .0305, .022, 40, 1, true]} />
        <meshStandardMaterial map={leather} roughness={.51} bumpMap={leather} bumpScale={.0006} />
      </mesh>
      {/* A hollow strap follows the tapered forearm. Solid cylinder caps
          would cut across the skin when viewed down the wrist. */}
      <mesh>
        <cylinderGeometry args={[.022, .024, .022, 40, 1, true]} />
        <meshStandardMaterial color="#603b26" side={BackSide} />
      </mesh>
      <mesh position-y={.011} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[.022, .028, 40]} />
        <meshStandardMaterial color="#4a3022" />
      </mesh>
      <mesh position-y={-.011} rotation-x={Math.PI / 2}>
        <ringGeometry args={[.024, .0305, 40]} />
        <meshStandardMaterial color="#392117" />
      </mesh>
      <mesh position-x={-.03} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[.017, .018, .007, 40]} />
        <meshStandardMaterial color="#b98754" roughness={.28} metalness={.84} />
      </mesh>
      <mesh position-x={-.0337} rotation-y={-Math.PI / 2}>
        <circleGeometry args={[.0153, 40]} />
        <meshStandardMaterial map={dial} roughness={.41} />
      </mesh>
      <mesh position={[-.03, .018, 0]}>
        <cylinderGeometry args={[.003, .003, .0035, 16]} />
        <meshStandardMaterial color="#dca665" roughness={.31} metalness={.85} />
      </mesh>
    </group>
  );
}
