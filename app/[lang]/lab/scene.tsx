"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Color, type DirectionalLight, type HemisphereLight, MathUtils, type Group, type PerspectiveCamera, type PointLight } from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { installBody } from "./wave";
import type { Outfit } from "@/components/alex-outfits";
import { bodyFile, rigFile } from "./rig-files";
import { frameReceiver } from "./receiver-camera";
import { DeskLinks, type DeskActions } from "./desk-links";
import { DreamBall } from "./dream-ball";
import { DreamToss, releaseTime, tossDuration } from "./dream-toss";
import { SwitchMotion } from "./switch-motion";
import { Travel } from "./travel";
import { FootShadow, Seat } from "./seat";
import { Host } from "./host";
import { Finish } from "./finish";
import { Workshop } from "./workshop";
import { LavaLamp } from "./lava-lamp";
import { Siren } from "./siren";
import { lightBench, studioMap } from "./bench-light";
import { GameStage, OutingLens } from "./game-stage";
import type { Game, Outing } from "./outing";
import { prepareWalnut } from "./workshop-room";
import { Hardware } from "./hardware";

import { TapeDeck } from "./tape-deck";
import { Backdrop, Plaster, Wall } from "./backdrop";
import { Incident } from "./incident";
import { Signal } from "./signal";
import { QuirksStage } from "./quirks-stage";
import type { Prop, Quirks } from "./quirks";
import { MeltdownStage } from "./meltdown-stage";
import type { Meltdown, MeltdownPhase } from "./meltdown";
import { rooms, type Room, type RoomState } from "./rooms";

type SceneProps = RoomState & DeskActions & {
  he: boolean;
  outfit: Outfit;
  dream: "toss" | "battle" | null;
  mist: RefObject<HTMLDivElement | null>;
  dreamButton: RefObject<HTMLButtonElement | null>;
  lavaButton: RefObject<HTMLButtonElement | null>;
  sirenButton: RefObject<HTMLButtonElement | null>;
  onDive: () => void;
  onBattle: () => void;
  knobs: RefObject<HTMLDivElement | null>;
  dialTurns: number[];
  book: boolean;
  playing: boolean;
  tuning: number;
  control: Meltdown;
  quirks: Quirks;
  outing: Outing;
  game?: Game;
  onOuting: (end: "there" | "home") => void;
  bubble: RefObject<HTMLDivElement | null>;
  onProp: (prop: Prop) => void;
  onSignal: () => void;
  corner: boolean;
  meltdown: MeltdownPhase;
  evening: boolean;
  onLamp: () => void;
  slip?: string;
  reduced: boolean;
  pillar: number;
  onLatch: (index: number) => void;
  egg: boolean;
  transitioning: boolean;
  onArrive: () => void;
  onTravel: (room: Room | undefined, phase: number) => void;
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

const daylight = {
  fill: [new Color("#f3f9ff"), new Color("#fff0df")],
  sky: [new Color("#d8e7ff"), new Color("#ffe7be")],
  sun: [new Color("#fff3eb"), new Color("#ffd7aa")],
  key: [new Color("#f7faff"), new Color("#ffebcb")],
};

const eveningLight = {
  sun: new Color("#7989ff"), fill: new Color("#5499ff"), sky: new Color("#7487ff"),
  key: new Color("#ffbe89"), rim: new Color("#82bfff"),
};
function Studio({ egg, pillar, progress, travel, dusk, outing, evening }: Pick<SceneProps, "egg" | "pillar" | "outing" | "evening"> & {
  dusk: RefObject<number>;
  progress: RefObject<number>; travel: Travel;
}) {
  // Keep the warm edge light in Finish attached to the moving desk lamp.
  const practical = useRef<PointLight>(null);
  const key = useRef<PointLight>(null);
  const fill = useRef<DirectionalLight>(null);
  const rim = useRef<DirectionalLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const sky = useRef<HemisphereLight>(null);
  const bounce = useRef<PointLight>(null);
  useFrame(({ scene }) => {
    const p = progress.current;
    const w = travel.wide;
    const { lerp } = MathUtils;
    if (outing.onBench) {
      lightBench(outing, { practical, key, glow: bounce, sun, rim, fill, sky }, scene, evening);
      return;
    }
    // Hand the lamps back after a game.
    for (const [light, x, y, z] of [[sun, -1.32, 2.28, .81], [rim, -.39, .045, -1.91], [fill, .65, .54, 1.6]] as const) {
      light.current!.position.set(x, y, z);
      light.current!.target.position.set(0, 0, 0);
      light.current!.target.updateMatrixWorld();
    }
    practical.current!.color.set("#ffcd94"); practical.current!.distance = .64;
    key.current!.distance = 1.04;
    bounce.current!.color.set("#ffbf8a"); bounce.current!.distance = .66; bounce.current!.position.set(-.43, .69, .22);
    const lift = Math.sin(Math.PI * p);
    const wave = travel.weights.contact;
    practical.current!.position.set(
      lerp(.505 - .874 * p, -.74, w),
      lerp(.727 + .34 * lift, .862 - .051 * travel.weights.contact, w) + .29 * Math.sin(w * Math.PI),
      lerp(-.045 + .034 * p, -.035, w),
    );
    practical.current!.intensity = lerp(.094 + .056 * p, .386, w);
    key.current!.position.set(lerp(.172 + .113 * p, -.294, w), lerp(.687, .67, w), lerp(.517 - .167 * p, .66, w) - .093 * wave);
    key.current!.intensity = lerp(.124, .225, w) + .038 * wave;
    key.current!.color.lerpColors(daylight.key[0], daylight.key[1], w);
    fill.current!.color.lerpColors(daylight.fill[0], daylight.fill[1], w);
    sky.current!.color.lerpColors(daylight.sky[0], daylight.sky[1], w);
    if (egg) sun.current!.color.set("#ff4d29");
    else sun.current!.color.lerpColors(daylight.sun[0], daylight.sun[1], w);
    rim.current!.intensity = lerp(2.14, 2.61, w);
    bounce.current!.intensity = lerp(.148 - .04 * p, .009, w);
    const night = dusk.current;
    // Cool the incoming window light and let warm practicals take over.
    scene.environmentIntensity = lerp(.228, .092, night);
    sky.current!.intensity = lerp(.356, .14, night);
    fill.current!.intensity = lerp(.377, .24, night);
    rim.current!.intensity *= 1 - .38 * night;
    bounce.current!.intensity *= 1 - .54 * night;
    sun.current!.intensity = lerp(2.91, .32, night);
    if (!egg) sun.current!.color.lerp(eveningLight.sun, night);
    key.current!.color.lerp(eveningLight.key, night);
    key.current!.intensity *= 1 - night * .14;
    sky.current!.color.lerp(eveningLight.sky, night);
    fill.current!.color.lerp(eveningLight.fill, night);
    rim.current!.color.set("#ffd8a3").lerp(eveningLight.rim, night);
    practical.current!.intensity *= 1 + night * .71;
  });
  const map = useMemo(() => studioMap(), []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <>
      <primitive object={map} attach="environment" />
      <color attach="background" args={["#f4ddca"]} />
      <directionalLight position={[.65, .54, 1.6]} ref={fill} intensity={.436} />
      <hemisphereLight ref={sky} args={["#d8e7ff", "#f6c59e", .356]} />
      <directionalLight position={[-1.32, 2.28, .81]} intensity={2.76} ref={sun}
        castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.00035} shadow-normalBias={.0014}
        shadow-camera-near={.1} shadow-camera-far={5}
        shadow-camera-left={-1} shadow-camera-right={1}
        shadow-camera-top={1.25} shadow-camera-bottom={-.75} shadow-radius={8} />
      <directionalLight position={[-.39, .045, -1.91]} color="#ffd8a3" ref={rim}
        castShadow shadow-mapSize={[1024,1024]} shadow-bias={-.0003} shadow-normalBias={.0015}
        shadow-camera-near={.1} shadow-camera-far={3}
        shadow-camera-left={-.86} shadow-camera-right={.86}
        shadow-camera-top={1.1} shadow-camera-bottom={-.62} shadow-radius={8} />
      <pointLight ref={key} intensity={.13} distance={1.04} />
      <pointLight name="deskLampLight" ref={practical} distance={.64} color="#ffcd94" />
      <pointLight position={[-.085, .415, .48]} distance={.32} intensity={.006} color={["#699bff","#ffb641","#54f1bf","#cb84ff"][pillar]} />
      <pointLight position={[-.43, .69, .22]} ref={bounce} distance={.66} color="#ffbf8a" />
    </>
  );
}

type SetProps = SceneProps & {
  warm: number;
  switches: SwitchMotion;
  portraitMode: boolean;
  travel: Travel;
  progress: RefObject<number>;
  dusk: RefObject<number>;
  swapPower: RefObject<number>;
};

function Station({ station, shown, ...props }: SetProps & { station?: Room; shown: boolean }) {
  const { room, travel, portraitMode, reduced } = props;
  const gear = useRef<Group>(null);
  const active = station === room;
  // Outgoing sets stay mounted until the rail clears. Keep their own content
  // during travel, even when the incoming room has no selection (Notes).
  const [lastSelection, setLastSelection] = useState(0);
  const selection = active ? props.selection : lastSelection;
  if (active && selection !== lastSelection) setLastSelection(selection);
  const away = useRef(0);
  const previous = useRef({ offset: 0, x: 0, z: 0, clearance: 0, entry: 0 });
  const serial = useRef(-1);
  const reveal = useRef(1);
  useFrame(() => {
    if (!shown) {
      away.current = 1;
      return;
    }
    const phase = travel.phase;
    const distance = station === "resume" ? 1.12 : station === "archive" ? 1.21 : station ? 1.49 : 1.79;
    if (serial.current !== travel.serial) {
      // On reversal inherit the actual position, including the recoil
      // and depth of the rail, instead of replaying from an end stop.
      const offset = active && serial.current < 0 ? 1 : away.current;
      previous.current.offset = offset;
      previous.current.entry = offset === 1 ? 0 : reveal.current;
      previous.current.x = offset === 1 ? distance : gear.current!.position.x - previous.current.clearance;
      previous.current.z = offset === 1 ? 0 : gear.current!.position.z;
      serial.current = travel.serial;
    }
    // Move the incoming trolley along the back rail while the departing
    // one rolls towards the front. Leave room for the arm to clear the deck.
    // The monitor must clear the clipboard before the hinge opens.
    const exchanging = !portraitMode && room === "resume" && travel.weights.archive > 0;
    const land = station === "notes" ? .469 : station === "resume" ? (exchanging ? .60 : .511)
      : station === "archive" ? .661 : station ? .473 : .56;
    const retire = room === "resume" ? .125 : room === "notes" ? .19 : !room ? .198 : room === "contact" ? .22 : .145;
    // The board drops from above, so it can enter before the deck clears.
    // Ease out of the rail early and spend more time braking in frame.
    const approach = MathUtils.smoothstep(phase, station === "notes" ? 0 : .043, land);
    // A trolley already in motion has cleared the hand. Don't park
    // it in the middle of the desk during a second navigation.
    const leave = retire * (1 - MathUtils.smoothstep(previous.current.offset, 0, .28));
    const slide = active ? approach * (1.52 - .52 * approach) : MathUtils.smoothstep(phase, leave, station === "archive" ? (exchanging ? .664 : .756) : !station ? .67 : .608);
    const settle = active ? Math.sin(Math.PI * MathUtils.smoothstep(phase, land - .02, land + .124)) : 0;
    const offset = away.current = MathUtils.lerp(previous.current.offset, active ? 0 : 1, slide);
    const group = gear.current!;
    group.visible = offset < 1;
    group.position.x = MathUtils.lerp(previous.current.x, active ? 0 : distance, slide) - .012 * settle;
    previous.current.clearance = station ? travel.clearance : 0;
    group.position.x += previous.current.clearance;
    group.rotation.y = offset * (station === "archive" ? -.26 : .18);
    const cross = 4 * slide * (1 - slide) * Math.abs(previous.current.offset - Number(!active));
    // The tall corkboard has to leave on the back rail too. Otherwise
    // the near edge sweeps through the face as Alex turns to wave.
    // Keep the monitor behind the printer and the contact terminal.
    const rear = station === "notes" || (station === "archive" && (room === "resume" || room === "contact"));
    const inFront = station === "resume" || (station === "contact" && travel.weights.archive > 0);
    const depth = rear || (active && !inFront) ? -.109 : .18;
    group.position.z = (1 - slide) * previous.current.z + cross * depth;
    if (station === "resume" && active) {
      // Present the clipboard closer to the lens before it hinges upright.
      const offer = MathUtils.smoothstep(phase, .13, .44) * (1 - MathUtils.smoothstep(phase, .47, .815));
      group.position.x -= (exchanging ? .215 : .43) * previous.current.offset * offer;
    }
    // Start pinning as the board descends. If the trolley reverses,
    // continue the action in progress without snapping all cards on.
    const entry = station === "notes" ? phase + .11 * Math.sin(Math.PI * phase) : phase;
    reveal.current = MathUtils.lerp(previous.current.entry, 1, entry);
  }, -1);
  return <>
    {!station && <Workshop he={props.he} travel={travel} toggle={props.onLamp} shown={shown} progress={props.progress} away={away} />}
    {!station && <LavaLamp outing={props.outing} button={props.lavaButton} onDive={props.onDive} dusk={props.dusk} progress={props.progress} {...{ travel, away, shown, reduced }} />}
    {!station && <Siren outing={props.outing} button={props.sirenButton} dusk={props.dusk} progress={props.progress} {...{ travel, away, shown, reduced }} />}
    <group ref={gear} name={station ?? "bench-equipment"}>
      {!station && <Hardware shown={shown} {...props} />}
      {(station === "contact" || station === "notes") &&
        <Signal he={props.he} away={away} travel={travel} tuning={props.tuning} room={station} {...{selection, portraitMode, reduced, shown, reveal}} egg={props.egg} email={props.email} onAction={props.onAction} />}
      {(station === "archive" || station === "resume") &&
        <TapeDeck outing={props.outing} he={props.he} knobs={props.knobs} dialTurns={props.dialTurns} playing={active && props.playing} slip={props.slip} room={station} {...{selection, portraitMode, reduced, shown, reveal}} onAction={props.onAction} />}
    </group>
  </>;
}

function Stations(props: SetProps) {
  const { room, portraitMode, travel, reduced, warm } = props;
  const [slots, setSlots] = useState<(Room | undefined)[]>([room]);
  // An interruption can leave two trolleys in view. Let both finish
  // retracting instead of unmounting the older one mid-frame.
  if (slots[0] !== room) setSlots(reduced ? [room] : [room, ...slots.filter(slot => slot !== room)]);
  // Only the set in view holds up the first frame. The rest are built one at
  // a time afterwards, or on the spot for a visitor who gets there first.
  const [built, setBuilt] = useState(slots);
  const wanted = [undefined, ...rooms].filter((station, i) =>
    built.includes(station) || slots.includes(station) || warm > i + 1);
  if (wanted.length > built.length) setBuilt(wanted);
  const [furnished, setFurnished] = useState(!!room);
  if (!furnished && (room || warm)) setFurnished(true);
  useFrame(() => {
    if (slots.length > 1 && travel.phase >= .83) setSlots([room]);
  });
  const standing = portraitMode && (room === "archive" || room === "resume");
  return <>
    <Plaster travel={travel} dusk={props.dusk} />
    {/* Baking and merging meshes during a camera move stalls the main
        thread. Prepare once per canvas and attach only the visible sets. */}
    <Wall he={props.he} progress={props.progress} {...{travel, portraitMode, standing}} />
    {furnished && <Backdrop toggle={props.onLamp} {...{travel, portraitMode, standing}} />}
    {wanted.map(station =>
      <Station key={station ?? "bench"} shown={slots.includes(station)} {...props} station={station} />
    )}
    {standing ? <FootShadow travel={travel} /> : <>
      <Chair progress={props.progress} travel={travel} room="archive" />
      <Chair progress={props.progress} travel={travel} room="notes" portrait={portraitMode} />
      <Chair progress={props.progress} travel={travel} room="contact" portrait={portraitMode} />
    </>}
  </>;
}

// Build the curved armrest and cushions once, outside the camera move.
const Chair = memo(function Chair({ travel, room, portrait, progress }: Pick<SetProps, "travel" | "progress"> & {
  room: Room; portrait?: boolean;
}) {
  const chair = useRef<Group>(null);
  useFrame(() => {
    const weight = travel.weights[room] + (room === "archive" ? travel.weights.resume : 0);
    chair.current!.visible = weight > 0;
    if (!weight) return;
    const fromDesk = portrait && (travel.weights.archive > 0 || travel.weights.resume > 0);
    if (room === "notes" && (!portrait || fromDesk)) {
      // Keep the cushion under the pelvis while the knee lifts. The
      // seated hip is 64 mm above the pad and 79 mm behind its centre.
      const { x, y, z } = travel.hips;
      // Come up behind the swinging leg, then slide under the near hip.
      const rise = fromDesk ? MathUtils.smoothstep(weight, .02, .136) : MathUtils.smoothstep(weight, 0, .12);
      const settle = MathUtils.smoothstep(weight, fromDesk ? .42 : .94, 1);
      chair.current!.position.set(
        (x + (fromDesk ? .614 : .655)) * (1 - settle) + (fromDesk ? .064 * settle : 0),
        (y - (fromDesk ? .390 : .378)) * (1 - settle) - .35 * (1 - rise),
        (z - (fromDesk ? .138 : .014)) * (1 - settle),
      );
      return;
    }
    // Roll with the hips and drop the backrest before the monitor arrives.
    const turn = 1 - travel.wide;
    const support = MathUtils.smoothstep(weight, .014, .334) * MathUtils.smoothstep(travel.wide, .355, .688);
    chair.current!.position.y = -.69 * (1 - support);
    chair.current!.position.x = (portrait ? (room === "notes" ? .064 : .045) : 0) + .13 * (travel.wide - weight)
      + turn * (.572 - .368 * progress.current);
  });
  return <group ref={chair}><Seat room={room} /></group>;
});

// The wide desk, each of the five sets, then the arcade corner.
const warmSteps = rooms.length + 3;

// Safari has no requestIdleCallback.
function whenIdle(run: () => void) {
  if (typeof requestIdleCallback === "function") {
    const id = requestIdleCallback(run, { timeout: 1200 });
    return () => cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, 180);
  return () => window.clearTimeout(id);
}

function Workbench(props: SceneProps & { asset: GLTF | null }) {
  const { asset, book, reduced, onReady, onFail } = props;
  const { room, selection } = props;
  const portraitMode = process.env.NODE_ENV === "development" && new URLSearchParams(location.search).has("portrait");
  const [toss] = useState(() => new DreamToss());
  const [switches] = useState(() => new SwitchMotion());
  const [travel] = useState(() => new Travel(room));
  const progress = useRef(Number(room || book ? 1 : 0));
  // Remember the last swivel angle while the bench rolls out of view.
  const bench = useRef(Number(book));
  const benchStart = useRef(Number(book));
  const entrance = useRef(0);
  const zoom = useRef(0);
  const dusk = useRef(Number(props.evening));
  useFrame((_, dt) => {
    if (props.dream === "toss") {
      toss.advance(toss.elapsed + Math.min(dt, .05));
      if (toss.elapsed > releaseTime) {
        const fog = MathUtils.smoothstep(toss.elapsed, releaseTime, tossDuration);
        props.mist.current?.style.setProperty("--fog", String(fog));
      }
      if (toss.elapsed >= tossDuration) props.onBattle();
    } else if (toss.elapsed) toss.advance(0);
    if (switches.advance(props.pillar, dt, reduced || book || !!room)) props.onLatch(switches.selected);
    const target = Number(props.evening);
    dusk.current = reduced ? target : MathUtils.damp(dusk.current, target, 5.5, dt);
  }, -2);
  const swapPowerRef = useRef(1);
  const gl = useThree(s => s.gl);
  const invalidate = useThree(s => s.invalidate);
  useEffect(() => { invalidate(); }, [invalidate, asset, props.evening, props.playing, reduced]);
  // Once the first frame is up, prepare everything out of view in small
  // steps, and never during a camera move.
  const [drawn, setDrawn] = useState(false);
  const [warm, setWarm] = useState(0);
  const onDrawn = useCallback(() => {
    setDrawn(true);
    onReady();
  }, [onReady]);
  const pause = useRef(0);
  useEffect(() => {
    if (!drawn || warm >= warmSteps) return;
    const step = () => {
      if (travel.phase < 1) cancel = whenIdle(step);
      else {
        // The hitch says nothing about the speed of the GPU.
        pause.current = 3;
        setWarm(warm + 1);
      }
    };
    let cancel = whenIdle(step);
    return () => cancel();
  }, [drawn, warm, travel]);
  // The arcade corner comes last.
  const [direct] = useState(props.corner);
  const [built, setBuilt] = useState(props.corner);
  if ((props.corner || props.game || warm >= warmSteps) && !built) setBuilt(true);
  const size = useThree(s => s.size);
  const { outing } = props;
  useLayoutEffect(() => {
    const frame = gl.domElement.closest<HTMLElement>("[data-canvas]");
    outing.pose(portraitMode);
    outing.setBar(frame ? -frame.offsetTop : 0);
  }, [gl, outing, size, portraitMode]);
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
    if (pause.current) {
      pause.current--;
      rate.count = rate.seconds = 0;
    } else if (!reduced && drawn && frames.current > 12 && dt < .2) {
      rate.seconds += dt;
      rate.count++;
      if (rate.seconds >= 1) {
        if (rate.count / rate.seconds < 46 && dpr > .86) state.setDpr(Math.max(.85, dpr * .8));
        rate.count = rate.seconds = 0;
      }
    }
    const camera = state.camera as PerspectiveCamera;
    // The canvas also runs underneath the top bar. Compose every view for the
    // part below it and let the outing add the strip above.
    const tall = state.size.height - props.outing.bar;
    const aspect = state.size.width / tall;
    camera.aspect = aspect;
    if (travel.advance(camera, room, reduced, dt)) {
      zoom.current = 0;
      // On a quick return to the other side of the bench, carry the
      // visible rack, leaves and wall through the rest of their turn.
      benchStart.current = travel.wide < 1 ? bench.current : Number(book);
      t.current = Number(book);
      progress.current = room ? 1 : t.current;
      entrance.current = 1;
      swapPowerRef.current = 1;
    }
    props.onTravel(room, travel.phase);
    if (room) {
      if (drawn) entrance.current = reduced ? 1 : Math.min(1, entrance.current + Math.min(dt,.05) / .85);
      const ease = (1 - entrance.current) ** 3;
      const standing = portraitMode && (room === "resume" || room === "archive");
      const phoneDesk = portraitMode && room === "contact";
      const height = portraitMode ? (standing ? .842 : phoneDesk ? .985 : .96) : Math.max(.90, 1.74 / aspect);
      if (phoneDesk) camera.position.set(-.013,.747,1.52);
      else camera.position.set(.095 * ease,.55 + .024 * ease,1.5 + .13 * ease);
      // Keep the desk at the lower edge on squarer laptop screens.
      camera.lookAt(0, phoneDesk ? .516 : standing ? .604 : .55 + (height - .90) * (portraitMode ? 0 : .24),0);
      camera.fov = 2 * Math.atan(height / 3) * 180 / Math.PI;
      if (portraitMode) camera.setViewOffset(1340,960, phoneDesk ? -246 : -173,0,1340,960);
      else if (camera.view?.enabled) camera.clearViewOffset();
      if (room === "archive") {
        const target = Number(props.playing);
        zoom.current = reduced ? target : MathUtils.clamp(
          zoom.current + Math.sign(target - zoom.current) * Math.min(dt, .06) / .738, 0, 1);
        if (zoom.current) frameReceiver(camera, state.size.width, tall, zoom.current);
      }
      camera.updateProjectionMatrix();
      travel.frame(camera, state.size.width, tall);
      frames.current++;
      // Leave the GPU to the video while the close-up is stationary.
      // Keep requesting frames until both camera and lighting have settled.
      const unsettled = travel.phase < 1 || zoom.current < 1 || Math.abs(dusk.current - Number(props.evening)) > .001;
      if (frames.current < 3 || (props.playing && !reduced && unsettled)) state.invalidate();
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
    bench.current = MathUtils.lerp(benchStart.current, p, smoothstep(travel.phase, 0, .56));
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
    const w = state.size.width, h = tall;
    camera.setViewOffset(w, h, w * .015 * p, 0, w, h);
    travel.frame(camera, w, h);
    frames.current++;
    if (frames.current < 3) state.invalidate();
  }, -2);
  return (
    <>
      {!room && !book && !props.corner && !props.transitioning && !props.game &&
        <DeskLinks onSignal={props.onSignal} onRadio={() => props.onAction(4)} travel={travel} onVisit={props.onVisit} onPreview={props.onPreview} />}
      <Studio evening={props.evening} outing={props.outing} dusk={dusk} travel={travel} progress={bench} egg={props.egg} pillar={props.pillar} />
      {!room && !book && !props.corner && !props.transitioning && !props.egg && !props.game && <DreamBall outing={props.outing} reduced={reduced} button={props.dreamButton} toss={toss} />}
      {asset && <Host toss={toss} switches={switches} travel={travel} swapPower={swapPowerRef} {...props} asset={asset} panic={props.meltdown !== "idle"} portraitMode={portraitMode} progress={progress} />}
      <Stations switches={switches} progress={bench} dusk={dusk} {...props} {...{ travel, portraitMode, warm }} swapPower={swapPowerRef} />
      {room === "contact" && props.egg && !reduced && <Incident team={selection === 1} />}
      {(warm > 0 || props.meltdown !== "idle") && <MeltdownStage control={props.control} phase={props.meltdown} reduced={reduced} />}
      <QuirksStage outing={props.outing} he={props.he} quirks={props.quirks} bubble={props.bubble} onProp={props.onProp} reduced={reduced}
        shown={!room && !book && !props.corner && !props.transitioning && !props.egg && props.meltdown === "idle" && !props.game} />
      {built && <GameStage {...{ reduced, direct }} he={props.he} out={props.outing} game={props.game} corner={props.corner} evening={props.evening}
        onEnd={props.onOuting} />}
      <OutingLens out={props.outing} />
      <Finish outing={props.outing} quirks={props.quirks} travel={travel} control={props.control} reduced={reduced} waiting={!asset} onDrawn={onDrawn} />
    </>
  );
}

// The room is built while the rig downloads, but nothing shows before both are
// in. The HTML and poster remain usable even if the model is blocked, and a
// failed download can be retried on remount.
let cached: Promise<GLTF> | undefined;
function loadRig() {
  if (cached) return cached;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return cached = Promise.all([loader.loadAsync(rigFile), loader.loadAsync(bodyFile)])
    .then(([asset, layer]) => {
      installBody(asset.scene, layer.scene);
      return asset;
    })
    .catch(error => {
      cached = undefined;
      throw error;
    });
}

// The browser only fetches this module to show the scene. Start on the model
// right away, without waiting for React to mount. Scene handles a failure.
if (typeof window !== "undefined") for (const start of [loadRig, prepareWalnut]) start().catch(() => {});

export default function Scene(props: SceneProps) {
  const [asset, setAsset] = useState<GLTF | null>(null);
  const [timber, setTimber] = useState(false);
  const { onFail } = props;
  useEffect(() => {
    let active = true;
    prepareWalnut().then(
      () => { if (active) setTimber(true); },
      () => { if (active) onFail(); },
    );
    loadRig().then(
      model => { if (active) setAsset(model); },
      () => { if (active) onFail(); },
    );
    return () => { active = false; };
  }, [onFail]);
  if (!timber) return null;
  return (
    <Canvas data-canvas frameloop={props.game ? "always" : props.reduced || props.playing || props.dream === "battle" ? "demand" : "always"} scene={{ environmentIntensity: .254 }} flat shadows="percentage" dpr={[1.25, 1.5]} camera={{ near: .02, far: 6 }}
      gl={{ antialias: false, alpha: false }}>
      <Workbench {...props} asset={asset} />
    </Canvas>
  );
}
