"use client";

import { useEffect, useMemo, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Group, type PerspectiveCamera } from "three";
import { BenchLights } from "./bench-light";
import { Finish } from "./finish";
import { gameBench } from "./game-bench";
import { Meltdown } from "./meltdown";
import { benchAt, benchYaw, type Game, type Outing } from "./outing";
import { prodMachine } from "./prod-machine";
import { Quirks } from "./quirks";
import { squashStage } from "./squash-stage";
import { Travel } from "./travel";
import { prepareWalnut } from "./workshop-room";

function makeSet(game: Game, he: boolean, out: Outing) {
  const root = new Group(), bench = gameBench(out.evening);
  root.position.copy(benchAt);
  root.rotation.y = benchYaw;
  root.add(bench.root);
  const machine = game === "prod" ? prodMachine(he) : undefined, board = game === "squash" ? squashStage(out.squash) : undefined;
  root.add((machine ?? board)!.root);
  root.updateMatrixWorld(true);
  return { root, machine, board, dispose() { bench.dispose(); machine?.dispose(); board?.dispose(); } };
}

// The bench is built when somebody asks for a game, while Alex is still
// saying his line. He leaves once the shaders are ready.
export function GameStage({ game, he, out, reduced, instant, onEnd }: { game?: Game; he: boolean; out: Outing; reduced: boolean; instant?: boolean; onEnd: (end: "there" | "home") => void }) {
  return game ? <Bench key={game} {...{ game, he, out, reduced, instant, onEnd }} /> : null;
}

function Bench({ game, he, out, reduced, instant, onEnd }: { game: Game; he: boolean; out: Outing; reduced: boolean; instant?: boolean; onEnd: (end: "there" | "home") => void }) {
  const set = useMemo(() => makeSet(game, he, out), [game, he, out]);
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let gone = false;
    out.attach({ machine: set.machine, board: set.board, canvas: gl.domElement, camera: camera as PerspectiveCamera });
    const go = () => { if (!gone) out.start(game); };
    const patience = window.setTimeout(go, 1800);
    gl.compileAsync(set.root, camera, scene).then(go, go).finally(() => window.clearTimeout(patience));
    return () => {
      gone = true;
      window.clearTimeout(patience);
      out.attach();
      set.dispose();
    };
  }, [set, gl, scene, camera, out, game]);

  useFrame(({ clock, size }, delta) => {
    const dt = Math.min(delta, .05), t = clock.elapsedTime, aspect = size.width / size.height;
    const end = out.advance(dt, reduced || !!instant);
    out.tick(dt);
    set.machine?.render(out.view, out.turn, t, dt, reduced, out, aspect);
    set.board?.render(t, dt, reduced, out, aspect);
    out.frame(camera as PerspectiveCamera, size.width, size.height);
    if (end) onEnd(end);
  }, -1.5);
  return <primitive object={set.root} />;
}

// Phones show pictures of the workshop, not a live scene. There the bench
// gets a canvas of its own, with the same lights and the same finish.
export default function GameCanvas({ game, he, out, reduced, onEnd, onFail }: { game: Game; he: boolean; out: Outing; reduced: boolean; onEnd: (end: "there" | "home") => void; onFail: () => void }) {
  const [ready, setReady] = useState(false);
  const [props] = useState(() => ({ travel: new Travel(), control: new Meltdown(), quirks: new Quirks() }));
  useEffect(() => { let on = true; void prepareWalnut().then(() => { if (on) setReady(true); }, onFail); return () => { on = false; }; }, [onFail]);
  if (!ready) return null;
  return <Canvas flat shadows="percentage" dpr={[1, 1.5]} camera={{ near: .02, far: 6 }} gl={{ antialias: false, alpha: false }}
    onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", onFail)}>
    <BenchLights out={out} />
    <GameStage instant {...{ game, he, out, reduced, onEnd }} />
    <Finish {...props} reduced={reduced} />
  </Canvas>;
}
