"use client";

import { Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Html, OrbitControls, PerspectiveCamera, useGLTF } from "@react-three/drei";
import { Box, Eye, Move3d, Pause, Play, RotateCcw } from "lucide-react";
import { AlexCharacter, type AlexProps, hats, moods, originalPoses, poses, speech } from "@/components/alex-character";
import { defaultOutfit } from "@/components/alex-outfits";
import { Wardrobe } from "./wardrobe";
import styles from "./studio.module.css";

function Reference() {
  const { scene } = useGLTF("/alex-figurine.glb");
  const old = useMemo(() => scene.clone(), [scene]);
  return <primitive object={old} position-y={0.49} rotation-y={-Math.PI / 2} />;
}

const frames = ["Full", "Face"] as const;
type Frame = (typeof frames)[number];

function Stool() {
  return (
    <group position={[0, 0, -.055]}>
      <mesh position-y={.144}>
        <cylinderGeometry args={[.131, .123, .019, 56]} />
        <meshStandardMaterial color="#75452b" />
      </mesh>
      <mesh position-y={.158}>
        <cylinderGeometry args={[.128, .131, .016, 56]} />
        <meshStandardMaterial color="#bb8255" roughness={.79} />
      </mesh>
      <mesh position-y={.075}>
        <cylinderGeometry args={[.036, .028, .126, 40]} />
        <meshStandardMaterial color="#68422d" />
      </mesh>
      <mesh position-y={.009}>
        <cylinderGeometry args={[.083, .104, .018, 48]} />
        <meshStandardMaterial color="#75452b" />
      </mesh>
    </group>
  );
}

function View({ frame, seated }: { frame: Frame; seated: boolean }) {
  const size = useThree((s) => s.size);
  const canvas = useThree((s) => s.gl.domElement);
  const orbit = useRef<ComponentRef<typeof OrbitControls>>(null);
  useEffect(() => {
    function slide(event: WheelEvent) {
      const controls = orbit.current;
      if (!controls || !event.altKey || event.ctrlKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const height = Math.max(1, canvas.clientHeight);
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
      const camera = controls.object;
      const span = 2 * camera.position.distanceTo(controls.target) * Math.tan(11 * Math.PI / 180);
      const next = controls.target.y - event.deltaY * unit * span / height;
      const shift = Math.min(1.02, Math.max(0, next)) - controls.target.y;
      controls.target.y += shift;
      camera.position.y += shift;
      controls.update();
    }
    canvas.addEventListener("wheel", slide, { capture: true, passive: false });
    return () => canvas.removeEventListener("wheel", slide, true);
  }, [canvas]);
  const close = frame === "Face";
  const y = close ? (seated ? 0.62 : 0.75) : (seated ? 0.42 : 0.49);
  const distance = Math.max(close ? 1.53 : 2.84, (close ? 1.24 : 1.94) * size.height / size.width);
  return (
    <>
      <PerspectiveCamera makeDefault fov={22} near={0.01} far={20} position={[0, y, distance]} />
      <OrbitControls ref={orbit} domElement={canvas} makeDefault target={[0, y, 0]} enablePan screenSpacePanning minDistance={0.42} maxDistance={5} />
    </>
  );
}

function Choices<T extends string>({ options, value, change, label }: {
  options: readonly T[];
  value: string;
  change: (v: T) => void;
  label: string;
}) {
  return (
    <div className={styles.choices} role="group" aria-label={label}>
      {options.map((item) => (
        <button key={item} aria-pressed={value === item} onClick={() => change(item)}>{item}</button>
      ))}
    </div>
  );
}

const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeMotion(notify: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

export function AlexLab() {
  const [version, setVersion] = useState<"New rig" | "Previous" | "Original">("New rig");
  const [outfit, setOutfit] = useState(defaultOutfit);
  const [mode, setMode] = useState<"Wardrobe" | "Face controls">("Wardrobe");
  const [frame, setFrame] = useState<Frame>("Full");
  const [reset, setReset] = useState(0);
  const [pose, setPose] = useState<AlexProps["pose"]>("Folded");
  const [expression, setExpression] = useState<AlexProps["expression"]>("Smile");
  const [strength, setStrength] = useState(100);
  const [hat, setHat] = useState<AlexProps["hat"]>("Bucket");
  const [blink, setBlink] = useState(0);
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const [freeze, setFreeze] = useState<boolean | null>(null);
  const paused = freeze ?? reduced;
  const original = version === "Original";
  const seated = version === "New rig" && pose === "Sitting";
  const selectedPose = version === "Previous" && (pose === "Sitting" || pose === "Walking") ? "Idle" : pose;
  return (
    <div className={styles.lab} dir="ltr">
      <section className={styles.stage} aria-label="Interactive character">
        <div className={styles.toolbar}>
          <Choices label="Camera" options={frames} value={frame} change={setFrame} />
          <button aria-label="Reset camera" onClick={() => setReset(reset + 1)}><RotateCcw size={17} /></button>
        </div>
        <Canvas flat dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
          <View key={frame + reset} frame={frame} seated={seated} />
          {seated && <Stool />}
          <hemisphereLight args={["#fffaff", "#ede2da", 1.63]} />
          <directionalLight position={[-3, 5, 4]} intensity={2.05} color="#fff6ef" />
          <directionalLight position={[3, 3, -4]} intensity={2.5} color="#ffe9d3" />
          <Suspense fallback={<Html center><span className={styles.loading}>Loading Alex…</span></Html>}>
            {original ? <Reference /> : (
              <AlexCharacter key={version} previousRig={version === "Previous"} outfit={outfit} pose={selectedPose} {...{ expression, hat, blink, paused }} strength={strength / 100} />
            )}
            <ContactShadows scale={1.3} opacity={0.48} position={[0, -0.003, 0]} blur={2.6} far={0.16} frames={seated || pose === "Walking" ? Infinity : 1} key={selectedPose} />
          </Suspense>
        </Canvas>
        <p className={styles.hint}><Move3d size={17} /><span>Drag to rotate · Right-drag to pan<br />Scroll to zoom · Alt/Option + scroll to move vertically</span></p>
      </section>
      <aside className={styles.panel}>
        <header><Box size={18} /> Character studio</header>
        <h1>Alex</h1>
        <Choices options={["New rig", "Previous", "Original"] as const} label="Model" value={version} change={setVersion} />
        {original ? (
          <section>
            <h2>Original figurine</h2>
            <p>This sculpt has a fixed smile and crossed arms. Switch to New rig to try the controls.</p>
          </section>
        ) : (
          <>
            <section>
              <h2>Pose <button onClick={() => setFreeze(!paused)}>{paused ? <Play size={14} /> : <Pause size={14} />}{paused ? "Play" : "Pause"}</button></h2>
              <Choices label="Pose" options={version === "Previous" ? originalPoses : poses} value={selectedPose} change={setPose} />
            </section>
            {version === "New rig" && (
              <div className={styles.modes}>
                <Choices options={["Wardrobe", "Face controls"] as const} value={mode} change={setMode} label="Customize" />
              </div>
            )}
            {(version === "Previous" || mode === "Face controls") ? (
              <>
                <section>
                  <h2>Expression <button onClick={() => setBlink(blink + 1)}><Eye size={16} /> Blink</button></h2>
                  <Choices label="Expression" options={moods} value={expression} change={setExpression} />
                  <label>Intensity <input type="range" min={0} max={100} value={strength} disabled={expression === "Rest"} onChange={(e) => setStrength(e.target.valueAsNumber)} /><output>{expression === "Rest" ? 0 : strength}%</output></label>
                </section>
                <section>
                  <h2>Speech shapes</h2>
                  <Choices label="Speech shapes" options={speech} value={expression} change={setExpression} />
                </section>
              </>
            ) : null}
            {(version === "Previous" || mode === "Wardrobe") && (
              <section className={styles.headwear}>
                <h2>Headwear</h2>
                <Choices label="Headwear" options={hats} value={hat} change={setHat} />
                {version === "New rig" && (
                  <Wardrobe outfit={outfit} change={setOutfit} bucket={hat === "Bucket"} reset={() => setHat("Bucket")} />
                )}
              </section>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
