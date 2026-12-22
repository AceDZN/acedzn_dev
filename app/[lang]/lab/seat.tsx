import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Travel } from "./travel";
import { RoundedBox } from "@react-three/drei";
import { CatmullRomCurve3, MathUtils, Vector3, type Mesh, type PlaneGeometry, type ShaderMaterial } from "three";
import type { Room } from "./rooms";

// The padded return passes just in front of the fingers, then curves
// back into the seat. A narrow welt follows the leather around the bend.
const rail = [
  [-.499,.218,.323],[-.485,.289,.436],[-.446,.307,.530],
  [-.375,.323,.575],[-.339,.32,.584],[-.314,.297,.583],
  [-.316,.205,.562],[-.358,.152,.418],[-.45,.136,.255],
];
const pad = new CatmullRomCurve3(rail.map(([x, y, z]) => new Vector3(x, y, z)));
const welt = new CatmullRomCurve3(pad.getSpacedPoints(88).map((point, i) => {
  const tangent = pad.getTangentAt(i / 88);
  const outward = new Vector3(-.28, .08, 1).projectOnPlane(tangent);
  return point.add(outward.setLength(.0207));
}));

export function Seat({ room }: { room: Room }) {
  if (room === "notes") return (
    <group position={[-.631,.296,.093]}>
      <ContactShadow position={[-.016,.0186,.009]} size={[.274,.278]} />
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[.153,.158,.036,48]} />
        <meshStandardMaterial color="#261b1a" roughness={.57} />
      </mesh>
      <mesh position-y={-.026} receiveShadow>
        <cylinderGeometry args={[.149,.143,.017,48]} />
        <meshStandardMaterial color="#996137" roughness={.35} metalness={.62} />
      </mesh>
      <mesh position-y={-.017} rotation-x={Math.PI / 2}>
        <torusGeometry args={[.156,.003,8,48]} />
        <meshStandardMaterial color="#dba566" roughness={.35} metalness={.7} />
      </mesh>
      {[0,1,2,3].map(i => (
        <group key={i} rotation-y={i * Math.PI / 2 + .79}>
          <mesh position={[.134,-.178,0]} rotation-z={.11}>
            <cylinderGeometry args={[.011,.015,.34,16]} />
            <meshStandardMaterial color="#80573a" roughness={.43} metalness={.68} />
          </mesh>
        </group>
      ))}
    </group>
  );
  return (
    <group position={[-.564,room === "contact" ? .155 : .135,.102]} rotation-y={.66}>
      {room === "contact" && <ContactShadow position={[-.09,.0536,.012]} size={[.236,.352]} />}
      <RoundedBox args={[.465,.106,.47]} radius={.048} castShadow receiveShadow>
        <meshStandardMaterial color="#292126" roughness={.52} />
      </RoundedBox>
      <mesh position={[0,-.198,0]} castShadow>
        <cylinderGeometry args={[.047,.04,.31,24]} />
        <meshStandardMaterial color="#473633" metalness={.56} />
      </mesh>
      {room === "contact" && (
        <RoundedBox args={[.452,.497,.107]} radius={.047} position={[0,.168,-.169]} rotation-x={-.16} castShadow receiveShadow>
          <meshStandardMaterial color="#2b2020" roughness={.47} />
        </RoundedBox>
      )}
      {room !== "contact" && (
        <>
          <RoundedBox args={[.49,.35,.145]} radius={.043} position={[0,.159,-.131]} rotation-x={-.17} castShadow receiveShadow>
            <meshStandardMaterial color="#30282a" roughness={.48} />
          </RoundedBox>
          <RoundedBox args={[.108,.279,.321]} radius={.039} position={[-.149,.163,.064]} rotation-x={-.22} castShadow receiveShadow>
            <meshStandardMaterial color="#302629" roughness={.45} />
          </RoundedBox>
          <group rotation-y={-.66}>
            <group position={[.564,-.135,-.102]}>
              <mesh castShadow receiveShadow>
                <tubeGeometry args={[pad,88,.021,20]} />
                <meshStandardMaterial color="#302629" roughness={.425} />
              </mesh>
              <mesh receiveShadow>
                <tubeGeometry args={[welt,88,.0013,8]} />
                <meshStandardMaterial color="#44352e" roughness={.5} />
              </mesh>
            </group>
          </group>
        </>
      )}
    </group>
  );
}

export function FootShadow({ travel }: { travel: Travel }) {
  return <>
    <ContactShadow position={[-.422,.3075,.192]} size={[.154,.233]} ankle={travel.rightAnkle} rest={.353} />
    <ContactShadow position={[-.422,.3075,.192]} size={[.137,.194]} ankle={travel.leftAnkle} rest={.365} />
  </>;
}

function ContactShadow({ position, size, ankle, rest = 0 }: {
  position: [number, number, number];
  size: [number, number];
  ankle?: Vector3;
  rest?: number;
}) {
  const mesh = useRef<Mesh<PlaneGeometry, ShaderMaterial>>(null);
  useFrame(() => {
    if (!ankle || !mesh.current) return;
    const height = ankle.y - rest;
    // As the shoe lifts, spread the shadow over a wider patch. Reduce
    // density by the same area ratio so the soft shadow doesn't darken.
    const spread = 1 + 14 * Math.max(0, height - .002);
    mesh.current.material.uniforms.strength.value = MathUtils.smoothstep(height, -.018, -.006)
      * (1 - MathUtils.smoothstep(height, .002, .036)) / (spread * spread);
    mesh.current.position.set(ankle.x + .014, position[1], ankle.z + .031);
    mesh.current.scale.setScalar(spread);
  });
  return (
    <mesh ref={mesh} position={position} rotation-x={-Math.PI / 2}>
      <planeGeometry args={size} />
      <shaderMaterial uniforms={{ strength: { value: 1 } }} transparent depthWrite={false}
        vertexShader={`
          varying vec2 coord;
          void main() {
            coord = uv - .5;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          }
        `}
        fragmentShader={`
          uniform float strength;
          varying vec2 coord;
          void main() {
            float contact = 1. - smoothstep(.03, .49, length(coord));
            gl_FragColor = vec4(.038, .014, .005, .89 * strength * contact * contact);
          }
        `}
      />
    </mesh>
  );
}
