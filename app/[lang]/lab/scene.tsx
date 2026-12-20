"use client";

import { Component, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { DataTexture, EquirectangularReflectionMapping, FloatType, MathUtils, RGBAFormat, type Group, type PerspectiveCamera, type PointLight } from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { originalRig } from "@/components/alex-character";
import { Travel } from "./travel";
import { FootShadow, Seat } from "./seat";
import { Host } from "./host";
import { Finish } from "./finish";
import { Workshop } from "./workshop";
import { Hardware } from "./hardware";

import { TapeDeck } from "./tape-deck";
import { Backdrop, Plaster } from "./backdrop";
import { Incident } from "./incident";
import { Signal } from "./signal";
import { titles, type Room, type RoomState } from "./rooms";

type SceneProps = RoomState & {
  book: boolean;
  reduced: boolean;
  pillar: number;
  egg: boolean;
  transitioning: boolean;
  onArrive: () => void;
  onReady: () => void;
  onFail: () => void;
  activeProject: string;
  onProject: (slug: string) => void;
  onEmployer: (index: number) => void;
  onEject: () => void;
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
      // Lat-long panorama. Keep gaps between the window panes so small
      // curved details reflect distinct edges, even on brushed brass.
      const left = u > .83 && u < .971 && v > .435 && v < .84;
      const sash = Math.abs(u - .9) < .005 || Math.abs(v - .675) < .009;
      const strip = u > .525 && u < .564 && v > .41 && v < .8;
      const skylight = v > .8 && v < .92 && u < .45;
      const practical = Math.abs(u - .274) < .046 && Math.abs(v - .61) < .142;
      const floor = Math.max(0, 1 - v * 2);
      const room = .067 + floor * .53;
      const daylight = left && !sash ? 13 : strip ? 21 : skylight ? 5.4 : 0;
      const amber = practical ? 22 : 0;
      const i = (y * w + x) * 4;
      pixels[i] = daylight * .95 + room + amber;
      pixels[i + 1] = daylight + room * .59 + amber * .69;
      pixels[i + 2] = daylight * 1.09 + room * .29 + amber * .47;
      pixels[i + 3] = 1;
    }
  }
  const map = new DataTexture(pixels, w, h, RGBAFormat, FloatType);
  map.mapping = EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}

function Studio({ egg, pillar, progress, room }: Pick<SceneProps, "egg" | "pillar" | "room"> & { progress: RefObject<number> }) {
  // Keep the warm edge light in Finish attached to the moving desk lamp.
  const practical = useRef<PointLight>(null);
  const key = useRef<PointLight>(null);
  useFrame(() => {
    if (room) {
      practical.current!.position.set(-.74, .887, -.11);
      practical.current!.intensity = .212;
      key.current!.position.set(-.294, .67, .66);
      key.current!.intensity = .293;
      return;
    }
    const p = progress.current;
    const lift = Math.sin(Math.PI * p);
    practical.current!.position.set(.505 - .874 * p, .727 + .34 * lift, -.045 + .034 * p);
    practical.current!.intensity = .094 + .056 * p;
    key.current!.intensity = .13;
    key.current!.position.set(.172 + .113 * p, .687, .517 - .167 * p);
  });
  const map = useMemo(() => studioMap(), []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      <primitive object={map} attach="environment" />
      <color attach="background" args={["#f4ddca"]} />
      <directionalLight position={[.65, .54, 1.6]} color={room ? "#fff0df" : "#f3f9ff"} intensity={.502} />
      <hemisphereLight args={[room ? "#ffe7be" : "#d8e7ff", "#ffd2af", .29]} />
      <directionalLight position={[-1.32, 2.28, .81]} intensity={2.76} color={egg ? "#ff4d29" : room ? "#ffd7aa" : "#fff3eb"}
        castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.00035} shadow-normalBias={.0014}
        shadow-camera-near={.1} shadow-camera-far={5}
        shadow-camera-left={-1} shadow-camera-right={1}
        shadow-camera-top={1.25} shadow-camera-bottom={-.75} shadow-radius={11} />
      <directionalLight position={[-.39, .045, -1.91]} color="#ffd8a3" intensity={room ? 2.42 : 2.64}
        castShadow shadow-mapSize={[1024,1024]} shadow-bias={-.0003} shadow-normalBias={.0015}
        shadow-camera-near={.1} shadow-camera-far={3}
        shadow-camera-left={-.86} shadow-camera-right={.86}
        shadow-camera-top={1.1} shadow-camera-bottom={-.62} shadow-radius={8} />
      <pointLight ref={key} intensity={.13} distance={1.04} color={room ? "#ffebcb" : "#f7faff"} />
      <pointLight name="deskLampLight" ref={practical} distance={.64} color="#ffcd94" />
      <pointLight position={[-.085, .415, .48]} distance={.32} intensity={.006} color={["#699bff","#ffb641","#54f1bf","#cb84ff"][pillar]} />
      <pointLight position={[-.43, .69, .22]} intensity={room ? .009 : .108} distance={.66} color="#ffbf8a" />
    </>
  );
}

type SetProps = SceneProps & {
  portraitMode: boolean;
  travel: Travel;
  progress: RefObject<number>;
  swapPower: RefObject<number>;
};

function Station({ station, ...props }: SetProps & { station?: Room }) {
  const { room, travel, portraitMode, reduced, selection } = props;
  const gear = useRef<Group>(null);
  const active = station === room;
  const bench = useRef(0);
  const away = useRef(0);
  const previous = useRef(0);
  const serial = useRef(-1);
  const reveal = useRef(1);
  useFrame(() => {
    if (active) bench.current = props.progress.current;
    const phase = travel.phase;
    if (serial.current !== travel.serial) {
      previous.current = active && serial.current < 0 ? 1 : away.current;
      serial.current = travel.serial;
    }
    // The outgoing trolley clears the desk before the replacement
    // reaches it. Ease the brake and give the loaded trolley a small recoil.
    const slide = active ? MathUtils.smoothstep(phase, .26, .82) : MathUtils.smoothstep(phase, .015, .49);
    const settle = active ? Math.sin(Math.PI * MathUtils.smoothstep(phase, .78, .95)) : 0;
    const offset = away.current = MathUtils.lerp(previous.current, active ? 0 : 1, slide);
    const group = gear.current!;
    group.visible = offset < 1;
    group.position.x = offset * (station === "resume" ? 1.12 : station ? 1.49 : 1.79) - .012 * settle;
    group.rotation.y = offset * (station === "archive" ? -.26 : .18);
    reveal.current = active ? phase : 1;
  }, -1);
  return <>
    {!station && <Workshop progress={bench} away={away} />}
    <group ref={gear} name="equipment">
      {!station && <Hardware {...props} progress={bench} />}
      {(station === "contact" || station === "notes") &&
        <Signal room={station} {...{selection, portraitMode, reduced, titles, reveal}} egg={props.egg} email={props.email} onAction={props.onAction} />}
      {(station === "archive" || station === "resume") &&
        <TapeDeck room={station} {...{selection, portraitMode, reduced, reveal}} onAction={props.onAction} />}
    </group>
  </>;
}

function Stations(props: SetProps) {
  const { room, portraitMode, travel, reduced } = props;
  const [slots, setSlots] = useState<(Room | undefined)[]>([room]);
  if (slots[0] !== room) setSlots(reduced ? [room] : [room, slots[0]]);
  useFrame(() => {
    if (slots.length > 1 && travel.phase >= .83) setSlots([room]);
  });
  const standing = portraitMode && (room === "archive" || room === "resume");
  return <>
    <Plaster travel={travel} />
    {slots.some(Boolean) && <Backdrop {...{travel, portraitMode, standing}} />}
    {slots.map(station => <Station key={station ?? "bench"} {...props} station={station} />)}
    {standing ? <FootShadow /> : <>
      {(slots.includes("archive") || slots.includes("resume")) && <Chair travel={travel} room="archive" />}
      {slots.includes("notes") && <Chair travel={travel} room="notes" portrait={portraitMode} />}
      {slots.includes("contact") && <Chair travel={travel} room="contact" portrait={portraitMode} />}
    </>}
  </>;
}

function Chair({ travel, room, portrait }: { travel: Travel; room: Room; portrait?: boolean }) {
  const chair = useRef<Group>(null);
  useFrame(() => {
    const weight = travel.weights[room] + (room === "archive" ? travel.weights.resume : 0);
    // Keep a cushion beneath Alex while the next seat slides in.
    const support = MathUtils.smoothstep(weight, .018, .41);
    chair.current!.position.y = -.69 * (1 - support);
    chair.current!.position.x = (portrait ? (room === "notes" ? .064 : .045) : 0) - .12 * (1 - weight);
  });
  return <group ref={chair}><Seat room={room} /></group>;
}

function Workbench(props: SceneProps & { asset: GLTF }) {
  const { book, reduced, onReady, onFail } = props;
  const { room, selection } = props;
  const portraitMode = process.env.NODE_ENV === "development" && new URLSearchParams(location.search).has("portrait");
  const [travel] = useState(() => new Travel(room));
  const progress = useRef(Number(room || book ? 1 : 0));
  const entrance = useRef(0);
  const swapPowerRef = useRef(1);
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
    const camera = state.camera as PerspectiveCamera;
    const aspect = state.size.width / state.size.height;
    if (travel.advance(camera, room, reduced, dt)) {
      t.current = Number(book);
      progress.current = room ? 1 : t.current;
      entrance.current = 1;
      swapPowerRef.current = 1;
    }
    if (room) {
      entrance.current = reduced ? 1 : Math.min(1, entrance.current + Math.min(dt,.05) / .85);
      const ease = (1 - entrance.current) ** 3;
      const standing = portraitMode && (room === "resume" || room === "archive");
      const height = portraitMode ? (standing ? .842 : room === "contact" ? .87 : .96) : Math.max(.90, 1.74 / aspect);
      camera.position.set(.095 * ease,.55 + .024 * ease,1.5 + .13 * ease);
      // Keep the desk at the lower edge on squarer laptop screens.
      camera.lookAt(0, standing ? .604 : .55 + (height - .90) * (portraitMode ? 0 : .24),0);
      camera.fov = 2 * Math.atan(height / 3) * 180 / Math.PI;
      if (portraitMode) camera.setViewOffset(1340,960, room === "contact" ? -205 : -173,0,1340,960);
      else if (camera.view?.enabled) camera.clearViewOffset();
      camera.updateProjectionMatrix();
      travel.frame(camera, state.size.width, state.size.height);
      if (++frames.current === 3) onReady();
      if (frames.current < 3) state.invalidate();
      return;
    }

    const end = Number(book);
    t.current = reduced ? end : MathUtils.clamp(t.current + Math.sign(end - t.current) * Math.min(dt, .08) / 2.32, 0, 1);
    // Ease twice so the camera slows during the magazine lift. Keeping a
    // linear component lets it coast through the midpoint in both directions.
    const { smoothstep } = MathUtils;
    const p = progress.current = .64 * t.current + .12 * (
      smoothstep(t.current, 0, 1) + smoothstep(t.current, 0, .5) + smoothstep(t.current, .5, 1)
    );
    if (props.transitioning && (book ? p >= .83 : p <= .17)) props.onArrive();
    const height = .729 - .078 * p;
    const z = 1.32 - .08 * p + .065 * Math.sin(p * Math.PI);
    const x = .605 * p;
    camera.position.set(x, .565 + .054 * p + .06 * Math.sin(Math.PI * p), z);
    // Lift the composition on squarer screens so the desk fills the lower edge.
    const lift = Math.max(0, 1.88 / aspect - 1);
    camera.lookAt(.238 * p, .488 + .018 * p + .19 * lift, 0);
    const fov = 2 * Math.atan(height * Math.max(1, 1.88 / aspect) / (2 * z)) * 180 / Math.PI;
    // Frame the full depth of the employer plaques just outside the
    // reader panel. A lens shift preserves the angle of the toggle.
    camera.fov = fov;
    const { width: w, height: h } = state.size;
    camera.setViewOffset(w, h, w * .015 * p, 0, w, h);
    travel.frame(camera, w, h);
    if (++frames.current === 3) onReady();
    if (frames.current < 3) state.invalidate();
  }, -2);
  return (
    <>
      <Studio room={room} progress={progress} egg={props.egg} pillar={props.pillar} />
      <Stations {...props} {...{ travel, progress, portraitMode }} swapPower={swapPowerRef} />
      {room === "contact" && props.egg && !reduced && <Incident team={selection === 1} />}
      <Host travel={travel} swapPower={swapPowerRef} {...props} portraitMode={portraitMode} progress={progress} />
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
      <Canvas frameloop={props.reduced ? "demand" : "always"} scene={{ environmentIntensity: .235 }} flat shadows="percentage" dpr={[1.25, 1.5]} camera={{ near: .02, far: 6 }}
        gl={{ antialias: false, alpha: false }}>
        <Workbench {...props} asset={asset} />
      </Canvas>
    </Fallback>
  );
}
