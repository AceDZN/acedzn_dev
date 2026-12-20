"use client";

import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { DataTexture, EquirectangularReflectionMapping, FloatType, MathUtils, RGBAFormat, type PerspectiveCamera } from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { originalRig } from "@/components/alex-character";
import { Host } from "./host";
import { Finish } from "./finish";
import { Workshop } from "./workshop";
import { Hardware } from "./hardware";

type SceneProps = {
  book: boolean;
  reduced: boolean;
  pillar: number;
  egg: boolean;
  transitioning: boolean;
  onArrive: () => void;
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
      const softbox = v > .42 && v < .77 && ((u > .08 && u < .23) || (u > .65 && u < .72));
      const strip = v > .35 && v < .79 && (Math.abs(u - .93) < .02 || Math.abs(u - .52) < .025);
      const l = softbox ? 6.5 : strip ? 24 : v < .46 ? .15 : .09;
      pixels.set([l, l * (v < .46 ? .71 : .96), l * (v < .46 ? .48 : 1), 1], (y * w + x) * 4);
    }
  }
  const map = new DataTexture(pixels, w, h, RGBAFormat, FloatType);
  map.mapping = EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}

function Studio({ egg, pillar }: Pick<SceneProps, "egg" | "pillar">) {
  const map = useMemo(() => studioMap(), []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      <primitive object={map} attach="environment" />
      <color attach="background" args={["#f4ddca"]} />
      <directionalLight position={[.32, .18, 1.6]} color="#f3f9ff" intensity={.82} />
      <hemisphereLight args={["#d8e7ff", "#ffdfca", .44]} />
      <directionalLight position={[-1.75, 1.45, 1.08]} intensity={3.31} color={egg ? "#ff4d29" : "#fff2e7"}
        castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.00035} shadow-normalBias={.0014}
        shadow-camera-near={.1} shadow-camera-far={5}
        shadow-camera-left={-1} shadow-camera-right={1}
        shadow-camera-top={1.25} shadow-camera-bottom={-.75} shadow-radius={5} />
      <directionalLight position={[-.7, .555, -1.32]} color="#ffdfbc" intensity={4.1}
        castShadow shadow-mapSize={[1024,1024]} shadow-bias={-.0003} shadow-normalBias={.0015}
        shadow-camera-near={.1} shadow-camera-far={3}
        shadow-camera-left={-.86} shadow-camera-right={.86}
        shadow-camera-top={1.1} shadow-camera-bottom={-.62} shadow-radius={6} />
      <pointLight position={[.108, .607, .482]} intensity={.095} distance={.66} color="#fff7ef" />
      <pointLight position={[.49, .69, .18]} distance={.8} intensity={.16} color="#ffd399" />
      <pointLight position={[-.085, .415, .48]} distance={.32} intensity={.006} color={["#699bff","#ffb641","#54f1bf","#cb84ff"][pillar]} />
      <pointLight position={[-.43, .69, .22]} intensity={.13} distance={.66} color="#ffb773" />
    </>
  );
}

function Workbench(props: SceneProps & { asset: GLTF }) {
  const { book, reduced, onReady, onFail } = props;
  const progress = useRef(Number(book));
  const gl = useThree(s => s.gl);
  const t = useRef(Number(book));
  const frames = useRef(0);
  const sample = useRef({ seconds: 0, count: 0 });
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onFail);
    return () => canvas.removeEventListener("webglcontextlost", onFail);
  }, [gl, onFail]);

  useFrame((state, dt) => {
    // Bound the multisampled HDR buffers on high-density and ultrawide displays.
    // Only lower resolution after a full second of consistently slow frames.
    const rate = sample.current;
    const { dpr } = state.viewport;
    const limit = Math.sqrt(3_300_000 / (state.size.width * state.size.height));
    if (dpr > limit + .01) state.setDpr(limit);
    if (!reduced && frames.current > 12 && dt < .2) {
      rate.seconds += dt;
      rate.count++;
      if (rate.seconds >= 1) {
        if (rate.count / rate.seconds < 46 && dpr > .86) state.setDpr(Math.max(.85, dpr * .8));
        rate.count = rate.seconds = 0;
      }
    }
    const end = Number(book);
    t.current = reduced ? end : MathUtils.clamp(t.current + Math.sign(end - t.current) * Math.min(dt, .08) / 2.2, 0, 1);
    // Each mechanism eases its own stroke. Keep the middle of the camera
    // move close to linear so those movements have time to read.
    const p = progress.current = .38 * t.current + .62 * MathUtils.smoothstep(t.current, 0, 1);
    if (props.transitioning && (book ? p >= .9 : p <= .17)) props.onArrive();
    const camera = state.camera as PerspectiveCamera;
    const aspect = state.size.width / state.size.height;
    const height = .729 - .078 * p;
    const z = 1.32 - .08 * p + .065 * Math.sin(p * Math.PI);
    const x = .605 * p;
    camera.position.set(x, .565 + .054 * p + .06 * Math.sin(Math.PI * p), z);
    // Lift the composition on squarer screens so the desk fills the lower edge.
    const lift = Math.max(0, 1.88 / aspect - 1);
    camera.lookAt(.238 * p, .488 + .018 * p + .19 * lift, 0);
    const fov = 2 * Math.atan(height * Math.max(1, 1.88 / aspect) / (2 * z)) * 180 / Math.PI;
    if (fov !== camera.fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (++frames.current === 3) onReady();
    if (frames.current < 3) state.invalidate();
  }, -2);
  return (
    <>
      <Studio egg={props.egg} pillar={props.pillar} />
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

// Resolve the rig before mounting WebGL. The HTML and poster remain usable
// even if the model is blocked, and a failed download can be retried on remount.
let cached: Promise<GLTF> | undefined;
function loadRig() {
  return cached ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(originalRig)
    .catch(error => {
      cached = undefined;
      throw error;
    });
}

export default function Scene(props: SceneProps) {
  const [asset, setAsset] = useState<GLTF | null>(null);
  const { onFail } = props;
  useEffect(() => {
    let active = true;
    loadRig().then(
      model => { if (active) setAsset(model); },
      () => { if (active) onFail(); },
    );
    return () => { active = false; };
  }, [onFail]);
  if (!asset) return null;
  return (
    <Fallback onFail={props.onFail}>
      <Canvas frameloop={props.reduced ? "demand" : "always"} scene={{ environmentIntensity: .20 }} flat shadows="percentage" dpr={[1, 1.5]} camera={{ near: .02, far: 6 }}
        gl={{ antialias: false, alpha: false }}>
        <Workbench {...props} asset={asset} />
      </Canvas>
    </Fallback>
  );
}
