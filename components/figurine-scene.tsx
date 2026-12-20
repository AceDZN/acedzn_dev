"use client";

import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ElementRef,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  useAnimations,
  useGLTF,
  Environment,
  ContactShadows,
  PerspectiveCamera,
  OrbitControls,
} from "@react-three/drei";
import { useReducedMotion } from "framer-motion";
import { LoopOnce, Spherical, Vector3 } from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

const MODEL_URL = "/Alex-figurine/alex-rigged.glb";
const AUTO_ROTATE_MAX_ANGLE = (50 * Math.PI) / 180;
const AUTO_ROTATE_SPEED = 0.18;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function Figurine({ reducedMotion }: { reducedMotion: boolean }) {
  const { scene, animations } = useGLTF(MODEL_URL);
  // Keep each mounted figure's bones independent of the cached GLB.
  const model = useMemo(() => clone(scene), [scene]);
  const { actions, mixer } = useAnimations(animations, model);

  useLayoutEffect(() => {
    const idle = actions.Idle!.reset().setEffectiveTimeScale(reducedMotion ? 0 : 1);
    const wave = actions.Wave!.reset().setLoop(LoopOnce, 1);
    const startIdle = () => {
      idle.play().crossFadeFrom(wave, 0.25, false);
    };

    if (reducedMotion) {
      idle.play();
    } else {
      wave.clampWhenFinished = true;
      wave.play();
      mixer.addEventListener("finished", startIdle);
    }
    mixer.update(0);

    return () => {
      mixer.removeEventListener("finished", startIdle);
      mixer.stopAllAction();
    };
  }, [actions, mixer, reducedMotion]);

  return <primitive object={model} position-y={-0.49} />;
}

useGLTF.preload(MODEL_URL);

interface FigurineControlsProps {
  isAutoPaused: boolean;
}

function FigurineControls({ isAutoPaused }: FigurineControlsProps) {
  const controlsRef = useRef<ElementRef<typeof OrbitControls>>(null);
  const isAutoPausedRef = useRef(isAutoPaused);
  const autoDirectionRef = useRef(-1);
  const offsetRef = useRef(new Vector3());
  const sphericalRef = useRef(new Spherical());

  useEffect(() => {
    isAutoPausedRef.current = isAutoPaused;
  }, [isAutoPaused]);

  useFrame(({ camera }, delta) => {
    const controls = controlsRef.current;

    if (
      !controls ||
      isAutoPausedRef.current ||
      controls.domElement?.matches(":hover")
    ) {
      return;
    }

    const offset = offsetRef.current.copy(camera.position).sub(controls.target);
    const spherical = sphericalRef.current.setFromVector3(offset);
    let nextAzimuth =
      controls.getAzimuthalAngle() +
      autoDirectionRef.current * AUTO_ROTATE_SPEED * delta;

    if (nextAzimuth <= -AUTO_ROTATE_MAX_ANGLE) {
      nextAzimuth = -AUTO_ROTATE_MAX_ANGLE;
      autoDirectionRef.current = 1;
    } else if (nextAzimuth >= AUTO_ROTATE_MAX_ANGLE) {
      nextAzimuth = AUTO_ROTATE_MAX_ANGLE;
      autoDirectionRef.current = -1;
    }

    spherical.theta = clamp(
      nextAzimuth,
      -AUTO_ROTATE_MAX_ANGLE,
      AUTO_ROTATE_MAX_ANGLE,
    );
    spherical.phi = Math.PI / 2;
    offset.setFromSpherical(spherical);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableZoom={false}
      enableDamping={false}
      autoRotate={false}
      minPolarAngle={Math.PI / 2}
      maxPolarAngle={Math.PI / 2}
      minAzimuthAngle={-AUTO_ROTATE_MAX_ANGLE}
      maxAzimuthAngle={AUTO_ROTATE_MAX_ANGLE}
    />
  );
}

export function FigurineScene() {
  const [isPointerOver, setIsPointerOver] = useState(false);
  const [isPointerDown, setIsPointerDown] = useState(false);
  const reducedMotion = useReducedMotion() ?? false;
  const isAutoPaused = reducedMotion || isPointerOver || isPointerDown;

  useEffect(() => {
    if (!isPointerDown) return;

    const releasePointer = () => setIsPointerDown(false);

    window.addEventListener("mouseup", releasePointer);
    window.addEventListener("pointerup", releasePointer);
    window.addEventListener("pointercancel", releasePointer);
    window.addEventListener("touchend", releasePointer);
    window.addEventListener("touchcancel", releasePointer);

    return () => {
      window.removeEventListener("mouseup", releasePointer);
      window.removeEventListener("pointerup", releasePointer);
      window.removeEventListener("pointercancel", releasePointer);
      window.removeEventListener("touchend", releasePointer);
      window.removeEventListener("touchcancel", releasePointer);
    };
  }, [isPointerDown]);

  return (
    <div
      className="relative w-full h-full"
      onMouseEnter={() => setIsPointerOver(true)}
      onMouseLeave={() => setIsPointerOver(false)}
      onMouseDown={() => setIsPointerDown(true)}
      onMouseUp={() => setIsPointerDown(false)}
      onTouchStart={() => setIsPointerDown(true)}
      onTouchEnd={() => setIsPointerDown(false)}
      onTouchCancel={() => setIsPointerDown(false)}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setIsPointerOver(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setIsPointerOver(false);
      }}
      onPointerDown={() => setIsPointerDown(true)}
      onPointerUp={() => setIsPointerDown(false)}
      onPointerCancel={() => setIsPointerDown(false)}
    >
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        className="!absolute inset-0"
      >
        <PerspectiveCamera makeDefault position={[0, 0, 3]} fov={29} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 4, 3]} intensity={1.2} castShadow />
        <directionalLight
          position={[-3, 2, -2]}
          intensity={0.45}
          color="#b79bff"
        />

        <Suspense fallback={null}>
          <Figurine reducedMotion={reducedMotion} />
          <ContactShadows
            frames={1}
            position={[0, -0.51, 0]}
            opacity={0.35}
            scale={2}
            blur={2.5}
            far={0.25}
          />
          <Environment preset="city" />
        </Suspense>

        <FigurineControls isAutoPaused={isAutoPaused} />
      </Canvas>
    </div>
  );
}
