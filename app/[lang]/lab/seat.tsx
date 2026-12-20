import { RoundedBox } from "@react-three/drei";
import type { Room } from "./rooms";

export function Seat({ room }: { room: Room }) {
  if (room === "notes") return (
    <group position={[-.643,.291,.24]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[.17,.176,.046,48]} />
        <meshStandardMaterial color="#38231d" roughness={.47} />
      </mesh>
      <mesh position-y={-.031} receiveShadow>
        <cylinderGeometry args={[.165,.159,.017,48]} />
        <meshStandardMaterial color="#996137" roughness={.35} metalness={.62} />
      </mesh>
      {[-1,1].map(side => (
        <mesh key={side} position={[.103 * side,-.178,0]} rotation-z={.11 * side}>
          <cylinderGeometry args={[.011,.015,.34,16]} />
          <meshStandardMaterial color="#80573a" roughness={.43} metalness={.68} />
        </mesh>
      ))}
    </group>
  );
  return (
    <group position={[-.564,room === "contact" ? .24 : .135,.102]} rotation-y={.66}>
      <RoundedBox args={[.465,.106,.47]} radius={.048} castShadow receiveShadow>
        <meshStandardMaterial color="#292126" roughness={.52} />
      </RoundedBox>
      <mesh position={[0,-.198,0]} castShadow>
        <cylinderGeometry args={[.047,.04,.31,24]} />
        <meshStandardMaterial color="#473633" metalness={.56} />
      </mesh>
      {room !== "contact" && (
        <>
          <RoundedBox args={[.49,.35,.145]} radius={.043} position={[0,.159,-.131]} rotation-x={-.17} castShadow receiveShadow>
            <meshStandardMaterial color="#30282a" roughness={.48} />
          </RoundedBox>
          <RoundedBox args={[.118,.279,.399]} radius={.039} position={[-.175,.132,.109]} castShadow receiveShadow>
            <meshStandardMaterial color="#302629" roughness={.45} />
          </RoundedBox>
        </>
      )}
    </group>
  );
}

export function FootShadow() {
  return (
    <mesh position={[-.429,.3075,.223]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[.275,.316]} />
      <shaderMaterial transparent depthWrite={false}
        vertexShader={`
          varying vec2 coord;
          void main() {
            coord = uv - .5;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }
        `}
        fragmentShader={`
          varying vec2 coord;
          void main() {
            float contact = 1. - smoothstep(.03, .49, length(coord));
            gl_FragColor = vec4(.038, .014, .005, .89 * contact * contact);
          }
        `}
      />
    </mesh>
  );
}
