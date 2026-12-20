"use client";

import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { DataTexture, EquirectangularReflectionMapping, FloatType, MathUtils, RGBAFormat, type PerspectiveCamera } from "three";
import { Host } from "./host";
import { Finish } from "./finish";
import { Workshop } from "./workshop";
import { Hardware } from "./hardware";

type SceneProps = {
  book: boolean;
  reduced: boolean;
  pillar: number;
  egg: boolean;
  onReady: () => void;
  onFail: () => void;
  onLoad: () => void;
  onPillar: (index: number) => void;
  onEgg: () => void;
};

// Broad softboxes and warm wood bounce for the metal and enamel highlights.
function studioMap() {
  const w = 512, h = 256;
  const pixels = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      const window = v > .42 && v < .77 && ((u > .08 && u < .23) || (u > .65 && u < .72));
      const strip = v > .35 && v < .79 && (Math.abs(u - .93) < .02 || Math.abs(u - .52) < .025);
      const l = window ? 5 : strip ? 9 : v < .46 ? .44 : .16;
      pixels.set([l, l * (v < .46 ? .63 : .91), l * (v < .46 ? .33 : .83), 1], (y * w + x) * 4);
    }
  }
  const map = new DataTexture(pixels, w, h, RGBAFormat, FloatType);
  map.mapping = EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}

function Studio({ egg }: { egg: boolean }) {
  const map = useMemo(() => studioMap(), []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      <primitive object={map} attach="environment" />
      <color attach="background" args={["#f4ddca"]} />
      <directionalLight position={[.42, .16, 1.6]} color="#fff6ec" intensity={.69} />
      <hemisphereLight args={["#fffbf7", "#ffdab7", .7]} />
      <directionalLight position={[-1.25, 1.83, 1.3]} intensity={2.12} color={egg ? "#ff4d29" : "#ffebda"}
        castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.00035} shadow-normalBias={.0014}
        shadow-camera-near={.1} shadow-camera-far={5}
        shadow-camera-left={-1} shadow-camera-right={1}
        shadow-camera-top={1.25} shadow-camera-bottom={-.75} shadow-radius={6} />
      <directionalLight position={[.88, .68, -.95]} color="#ffe2bf" intensity={2.3} />
    </>
  );
}

function Workbench({ props }: { props: SceneProps }) {
  const { book, reduced, onReady, onFail } = props;
  const progress = useRef(Number(book));
  const gl = useThree(s => s.gl);
  const t = useRef(Number(book));
  const frames = useRef(0);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onFail);
    return () => canvas.removeEventListener("webglcontextlost", onFail);
  }, [gl, onFail]);

  useFrame((state, dt) => {
    const end = Number(book);
    t.current = reduced ? end : MathUtils.clamp(t.current + Math.sign(end - t.current) * Math.min(dt, .08) / 2.2, 0, 1);
    const p = progress.current = MathUtils.smootherstep(t.current, 0, 1);
    const camera = state.camera as PerspectiveCamera;
    const aspect = state.size.width / state.size.height;
    const height = .74 - .026 * p;
    const z = 1.32 - .08 * p + .065 * Math.sin(p * Math.PI);
    const x = .265 * p;
    camera.position.set(x, .565 - .005 * p + .06 * Math.sin(Math.PI * p), z);
    camera.lookAt(x, .49 + .035 * p, 0);
    const fov = 2 * Math.atan(height * Math.max(1, 1.88 / aspect) / (2 * z)) * 180 / Math.PI;
    if (fov !== camera.fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (++frames.current === 3) onReady();
  }, -2);
  return (
    <>
      <Studio egg={props.egg} />
      <Workshop progress={progress} />
      <Hardware {...props} progress={progress} />
      <Host {...props} progress={progress} />
      <Finish />
    </>
  );
}

class Fallback extends Component<{ onFail: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function Scene(props: SceneProps) {
  return (
    <Fallback onFail={props.onFail}>
      <Canvas scene={{ environmentIntensity: .28 }} flat shadows="percentage" dpr={[1, 1.5]} camera={{ near: .02, far: 6 }}
        gl={{ antialias: true, alpha: false }}>
        <Suspense fallback={null}>
          <Workbench props={props} />
        </Suspense>
      </Canvas>
    </Fallback>
  );
}
