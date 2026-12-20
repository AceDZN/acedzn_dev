import { RoundedBox } from "@react-three/drei";
import type { Room } from "./rooms";

export function Seat({ room }: { room: Room }) {
  if (room === "notes") return (
    <group position={[-.638,.278,.082]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[.141,.14,.037,48]} />
        <meshStandardMaterial color="#38231d" roughness={.47} />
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
      {room !== "contact" && (
        <>
          <RoundedBox args={[.49,.326,.147]} radius={.043} position={[0,.147,-.142]} rotation-x={-.17} castShadow receiveShadow>
            <meshStandardMaterial color="#30282a" roughness={.48} />
          </RoundedBox>
          <RoundedBox args={[.083,.15,.39]} radius={.039} position={[-.155,.101,.201]} castShadow receiveShadow>
            <meshStandardMaterial color="#302629" roughness={.45} />
          </RoundedBox>
        </>
      )}
    </group>
  );
}
