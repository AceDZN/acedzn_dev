"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Group, HalfFloatType, WebGLRenderTarget, type PerspectiveCamera } from "three";
import { BenchLights } from "./bench-light";
import { gameCabinet } from "./corner-cabinet";
import { Finish } from "./finish";
import { gameBench } from "./game-bench";
import { Meltdown } from "./meltdown";
import { benchAt, benchYaw, type Game, type Outing } from "./outing";
import { prodMachine } from "./prod-machine";
import { Quirks } from "./quirks";
import { signalStage } from "./signal-stage";
import { squashStage } from "./squash-stage";
import { Travel } from "./travel";
import { prepareWalnut } from "./workshop-room";

type StageProps = {
  he: boolean; out: Outing; reduced: boolean; evening: boolean; game?: Game; corner?: boolean; instant?: boolean;
  // The page was opened here, so there is no trip to wait for.
  direct?: boolean;
  onEnd: (end: "there" | "home") => void;
};

// The second corner of the room. It is built the first time somebody heads
// there, and the camera waits until its shaders are ready.
export function GameStage({ he, out, reduced, evening, game, corner = false, direct = false, instant, onEnd }: StageProps) {
  const root = useRef<Group>(null);
  const { gl, scene, camera, invalidate } = useThree();
  const set = useMemo(() => ({ bench: gameBench(), cabinet: gameCabinet(he) }), [he]);
  const piece = useMemo(() => {
    const machine = game === "prod" ? prodMachine(he) : undefined, board = game === "squash" ? squashStage(out.squash) : undefined;
    if (game === "signal") out.signal.speak(he);
    const receiver = game === "signal" ? signalStage(out.signal) : undefined;
    return { machine, board, receiver, root: (machine ?? board ?? receiver)?.root, dispose() { machine?.dispose(); board?.dispose(); receiver?.dispose(); } };
  }, [game, he, out]);
  const ready = useRef(direct), first = useRef(true);
  useEffect(() => () => { set.bench.dispose(); set.cabinet.dispose(); }, [set]);
  useEffect(() => { set.bench.night(evening); }, [set, evening]);
  useLayoutEffect(() => {
    out.visit(corner);
    if (first.current && direct) out.settle();
    first.current = false;
    invalidate();
  }, [out, corner, direct, invalidate]);
  useEffect(() => {
    let gone = false;
    out.attach({ machine: piece.machine, board: piece.board, receiver: piece.receiver, canvas: gl.domElement, camera: camera as PerspectiveCamera });
    const go = () => {
      if (gone) return;
      ready.current = true;
      if (game) out.start(game);
    };
    const patience = window.setTimeout(go, 1800);
    // Compile for an offscreen target, the way Finish draws the scene.
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    gl.setRenderTarget(target);
    gl.compileAsync(root.current!, camera, scene).then(go, go).finally(() => window.clearTimeout(patience));
    gl.setRenderTarget(null);
    return () => {
      gone = true;
      target.dispose();
      window.clearTimeout(patience);
      out.attach();
      piece.dispose();
    };
  }, [piece, gl, scene, camera, out, game]);

  useFrame(({ clock, size }, delta) => {
    const dt = Math.min(delta, .05), t = clock.elapsedTime, aspect = size.width / size.height;
    const end = out.advance(dt, reduced || !!instant, ready.current);
    out.tick(dt);
    root.current!.visible = out.away > 0;
    if (out.away) set.cabinet.move(t, dt, out.hot, reduced);
    piece.machine?.render(out.view, out.turn, t, dt, reduced, out, aspect);
    piece.board?.render(t, dt, reduced, out, aspect);
    piece.receiver?.render(t, dt, reduced, out, aspect);
    set.bench.close(out.near > .985 && out.away === 1);
    set.bench.shine(1 - out.near * (1 - out.light));
    if (end) onEnd(end);
  }, -1.8);
  return <group ref={root} position={benchAt} rotation-y={benchYaw} visible={direct}>
    <primitive object={set.bench.root} />
    <primitive object={set.cabinet.root} />
    {piece.root && <primitive object={piece.root} />}
  </group>;
}

// Phones show pictures of the workshop, not a live scene. There the bench
// gets a canvas of its own, with the same lights and the same finish.
export default function GameCanvas({ onFail, ...stage }: StageProps & { onFail: () => void }) {
  const [ready, setReady] = useState(false);
  const [props] = useState(() => ({ travel: new Travel(), control: new Meltdown(), quirks: new Quirks() }));
  useEffect(() => { let on = true; void prepareWalnut().then(() => { if (on) setReady(true); }, onFail); return () => { on = false; }; }, [onFail]);
  if (!ready) return null;
  return <Canvas flat shadows="percentage" dpr={[1, 1.5]} camera={{ near: .02, far: 6 }} gl={{ antialias: false, alpha: false }}
    onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", onFail)}>
    <BenchLights out={stage.out} evening={stage.evening} />
    <GameStage instant {...stage} />
    <OutingLens out={stage.out} />
    <Finish {...props} outing={stage.out} reduced={stage.reduced} />
  </Canvas>;
}

// Applied last, on top of whatever the desk camera was doing.
export function OutingLens({ out }: { out: Outing }) {
  useFrame(({ camera, size }) => {
    out.frame(camera as PerspectiveCamera, size.width, size.height);
    out.lay(camera as PerspectiveCamera, size.width, size.height);
  }, -1.5);
  return null;
}
