import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type RefObject } from "react";
import { MathUtils, type Group, type MeshStandardMaterial, Vector3 } from "three";
import type { DreamToss } from "./dream-toss";
import { surface } from "./workshop-model";

function glint() {
  return surface(128, 128, ctx => {
    ctx.translate(64, 64);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 64);
    glow.addColorStop(0, "#fffcc6");
    glow.addColorStop(.35, "#ffcb5999");
    glow.addColorStop(1, "#ffa03400");
    ctx.fillStyle = glow;
    ctx.fillRect(-64, -64, 128, 128);
    ctx.fillStyle = "#ffffef";
    ctx.fill(new Path2D("M0 -59 Q4 -5 42 0 Q4 5 0 59 Q-4 5 -42 0 Q-4 -5 0 -59Z"));
  });
}

export function DreamBall({ toss, button, reduced, outing }: {
  outing: import("./outing").Outing;
  toss: DreamToss; button: RefObject<HTMLButtonElement | null>; reduced: boolean;
}) {
  const body = useRef<Group>(null);
  const shell = useRef<Group>(null);
  const glints = useRef<Group>(null);
  const [spark] = useState(glint);
  useEffect(() => () => spark.dispose(), [spark]);
  // Reduced motion uses a demand-driven canvas. Redraw the static stars
  // only when hover or keyboard focus changes.
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    const el = button.current;
    if (!reduced || !el) return;
    const redraw = () => invalidate();
    const events = ["pointerenter", "pointerleave", "focus", "blur"];
    events.forEach(event => el.addEventListener(event, redraw));
    return () => events.forEach(event => el.removeEventListener(event, redraw));
  }, [button, invalidate, reduced]);
  const hover = useRef(0);
  const cap = useRef<MeshStandardMaterial>(null);
  const projected = useRef(new Vector3());
  useFrame(({ camera, size }, dt) => {
    const ball = body.current!;
    const el = button.current;
    const lit = !toss.elapsed && el?.matches(":hover, :focus-visible");
    hover.current = lit ? hover.current + Math.min(.05, dt) : 0;
    const t = hover.current;
    const light = reduced ? Number(!!lit) : MathUtils.damp(cap.current!.emissiveIntensity, lit ? 1 : 0, 22, dt);
    cap.current!.emissiveIntensity = light;
    // Rock about the contact point, leaving the pointer target stationary.
    const rock = reduced ? 0 : .34 * Math.sin(23 * t) * Math.exp(-3.9 * t);
    ball.position.copy(toss.ball);
    ball.position.x -= .037 * rock;
    shell.current!.quaternion.copy(toss.shell);
    if (rock) shell.current!.rotateZ(rock);
    const stars = glints.current!;
    stars.visible = !toss.elapsed && light > .015;
    if (stars.visible) {
      stars.quaternion.copy(camera.quaternion);
      stars.children.forEach((star, i) => {
        const pulse = reduced ? 1 : .73 + .27 * Math.sin(7 * t - i * 2.1);
        star.scale.setScalar((.72 - i * .15) * pulse * light);
      });
    }
    if (!el || toss.elapsed) return;
    const p = projected.current.copy(toss.ball).project(camera);
    const x = Math.round((1 + p.x) * size.width / 2);
    const y = Math.round((1 - p.y) * size.height / 2 - outing.bar);
    const width = Math.max(44, Math.ceil(size.height * camera.projectionMatrix.elements[5] * .037 / 1.02));
    if (el.style.left !== x + "px") el.style.setProperty("left", x + "px");
    if (el.style.top !== y + "px") el.style.setProperty("top", y + "px");
    if (el.style.width !== width + "px") el.style.setProperty("width", width + "px");
  });
  return (
    <group ref={body} scale={.037}>
      <group ref={glints} visible={false}>
        {[[.61,.81,.68],[-.81,.51,.68],[.99,.27,.46]].map(([x,y,z],i) =>
          <sprite key={i} position={[x,y,z]}>
            <spriteMaterial map={spark} depthWrite={false} transparent toneMapped={false}/>
          </sprite>)}
      </group>
      <group ref={shell}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[.992,48,32]} />
          <meshStandardMaterial color="#13141b" roughness={.4} />
        </mesh>
        {[-1,1].map(side => <mesh key={side} rotation-z={side === 1 ? 0 : Math.PI} castShadow receiveShadow>
          <sphereGeometry args={[1,48,24,0,Math.PI*2,0,Math.PI/2 - .087]} />
          <meshStandardMaterial color={side === 1 ? "#df0925" : "#f4f5fd"} roughness={.24} metalness={.07}/>
        </mesh>)}
        <group rotation-x={Math.PI/2}>
          <mesh position-y={.963}>
            <cylinderGeometry args={[.323,.343,.105,48]}/>
            <meshStandardMaterial color="#15151a" roughness={.38}/>
          </mesh>
          <mesh position-y={1.013}>
            <cylinderGeometry args={[.238,.245,.044,48]}/>
            <meshStandardMaterial color="#e2e3eb" roughness={.29}/>
          </mesh>
          <mesh position-y={1.038}>
            <cylinderGeometry args={[.159,.175,.043,48]}/>
            <meshStandardMaterial ref={cap} color="#fafbff" emissive="#fff9e7" emissiveIntensity={0} roughness={.2}/>
          </mesh>
        </group>
      </group>
    </group>
  );
}
