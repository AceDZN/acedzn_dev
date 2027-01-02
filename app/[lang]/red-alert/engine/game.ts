import { BufferAttribute, BufferGeometry, Color, MathUtils, Mesh, PMREMGenerator, Quaternion, Matrix4, PointLight, Points, PointsMaterial, Vector3 } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Outfit } from "@/components/alex-outfits";
import { bindAlex, loadAlex } from "../../lava/engine/alex";
import { printSheet } from "../../lava/engine/kit";
import { finishes, heat } from "../../lava/engine/materials";
import { makeStage } from "../../lava/engine/stage";
import { paintSkins, stream } from "../../lava/engine/textures";
import { Sound } from "./audio";
import { buildLaptop, buildRoom, CHAIR_YAW } from "./room";
import { buildHome } from "./home";
import { asks, code, commits } from "./script";

/* SENSORY BRIEF
   Surfaces  painted concrete, a steel door, white garden plastic, cardboard with marker on it
   Air       still, then dust off the ceiling with every boom
   Colour    one 2700K bulb against cold walls, and a blue screen on his face
   Life      a fan, a swinging bulb, a phone that will not leave him alone
   Camera    a doll's house with the fourth wall off, shaken from outside
   Sound     room hum, soft keys, booms far and near, a phone, a calm tone at the end */

const { clamp, damp } = MathUtils;
// The ten minutes he has to stay in, and how long they take here.
export const STAY = 600, ROUND = 70;
const EACH = 6, ARRIVE = 3.1;
export type Phase = "ready" | "siren" | "play" | "clear";
export type Result = { lines: number; commits: number; booms: number; best: number; record: boolean };
export type Listener = {
  progress: (part: number) => void; phase: (phase: Phase) => void; done: (result?: Result) => void;
  // Seconds left in the room, how fast he is going (0 to 1), and whether the keys answer.
  hud: (left: number, flow: number, stuck: boolean) => void;
  code: (above: readonly string[], line: string, lines: number) => void;
  ask: (which: number | null) => void; boom: (count: number, near: boolean) => void; commit: (count: number, message: string) => void;
};
export type Options = { still: boolean; muted: boolean; outfit: Outfit; best: number; he: boolean };
const breathe = () => new Promise(done => setTimeout(done, 0));
const ease = (v: number) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };

export async function createShelter(host: HTMLElement, listener: Listener, { still, muted, outfit, best, he }: Options, signal: AbortSignal) {
  const loading = loadAlex();
  // A failure is reported by the await further down.
  loading.catch(() => {});
  const skins = await paintSkins(part => listener.progress(part * .62));
  signal.throwIfAborted();
  const model = await loading;
  signal.throwIfAborted();
  listener.progress(.72);

  const stage = makeStage(host, still), { scene, camera, gl, lamp } = stage;
  const surfaces = finishes(skins, 0), sheet = printSheet(), sound = new Sound(muted), random = stream(Date.now() & 0xffff);
  surfaces.print.map = surfaces.sleek.map = sheet.texture;
  await breathe(); const room = buildRoom(surfaces, sheet, he), laptop = buildLaptop(surfaces, sheet); await breathe(); const home = buildHome(surfaces, sheet, still); listener.progress(.9);
  await breathe();
  if (signal.aborted) { stage.dispose(); signal.throwIfAborted(); }
  const alex = bindAlex(model, outfit, () => {});
  alex.step = () => sound.step();
  // Dust that lets go of the ceiling.
  const grains = 160, spots = new Float32Array(grains * 3).fill(-99), falls = new Float32Array(grains), dustShape = new BufferGeometry();
  dustShape.setAttribute("position", new BufferAttribute(spots, 3));
  const dust = new Points(dustShape, new PointsMaterial({ color: "#8f8676", size: .016, transparent: true, opacity: .6, depthWrite: false })); dust.frustumCulled = false;
  const hall = new PointLight("#ffc98a", 0, 6, 1.6); hall.position.copy(room.glow);
  scene.add(room.root, home.root, home.world, alex.root, dust, hall); alex.root.add(laptop.root);
  stage.mood(6, 6, 0); heat.uLava.value = -50;
  // The stage reflects a room with a glowing floor. This one has plain walls.
  const pmrem = new PMREMGenerator(gl), walls = pmrem.fromScene(new RoomEnvironment(), .04); pmrem.dispose();
  scene.environment = walls.texture; scene.environmentIntensity = .16;
  // Clear plastic and bare metal are nothing but what they reflect.
  for (const [name, shine] of [["pet", .75], ["alloy", .42], ["sleek", .3], ["gloss", .26], ["enamel", .2]] as const) { surfaces[name].envMap = walls.texture; surfaces[name].envMapIntensity = shine; }
  // A long lens from further away: a doll's house, and nothing close enough to the glass to fade.
  camera.fov = 41;
  lamp.color.set("#ffd2a0"); lamp.angle = 1.25; lamp.penumbra = .9; lamp.distance = 7; lamp.decay = .8;
  // The bulb throws the shadows here, so they swing when it does.
  lamp.castShadow = true; lamp.shadow.mapSize.setScalar(Math.min(window.screen.width, window.screen.height) < 500 ? 1024 : 2048); lamp.shadow.radius = 5; lamp.shadow.bias = -.0006; lamp.shadow.normalBias = .02; lamp.shadow.camera.near = .12;
  // Not quite black: under a wide brim there would be no face left.
  lamp.shadow.intensity = .72;
  // The cold light behind his shoulders is close to the wall, and would burn a hole in the paint.
  stage.edge.intensity = 1.5;

  // Where he sits, in the scene's units, and the way he faces.
  const seatYaw = CHAIR_YAW, ahead = new Vector3(Math.sin(seatYaw), 0, Math.cos(seatYaw));
  // Where he stands before he sits, and where he ends up: well back in the seat, feet flat on the floor.
  const front = room.chair.clone().addScaledVector(ahead, .34), sitAt = room.chair.clone().addScaledVector(ahead, -.015);
  sitAt.y = room.seat - .005;
  const tune = { settle: 9 };
  // The laptop in his own axes: on his knees, and flat against his side like a book, lid out.
  const lap = { at: new Vector3(0, .128, .232), turn: new Quaternion() }, tucked = { at: new Vector3(.178, .54, .03), turn: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(1, 0, 0), new Vector3(0, -1, 0))) };
  // Leaning in, top edge to his ribs, so neither the arm nor the body goes through it.
  tucked.turn.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), .28));
  const power = { lamp: 6.2 }, open = 2.9, lidOpen = 1.95, order = asks.map((_, i) => i);
  let phase: Phase = "ready", alive = true, last = 0, clock = 0, into = 0, elapsed = 0, record = best;
  let lines = 0, made = 0, booms = 0, at = 0, typed = 0, flow = 0, flinch = 0, fear = 0, ask: number | null = null, nextAsk = 0, asked = 0, nextBoom = 0, echo = 0;
  let shake = 0, flicker = 0, swing = 0, swingSpeed = 0, sway = 0, swaySpeed = 0, doorAngle = open, lid = 0, pulse = 0, drop = 0, seated = 0, onLap = 0, slammed = false, sat = false, grain = 0, spin = 9, hand = 0, nextTap = 0;
  const hue = new Color(.62, .86, 1), warm = new Color("#ffd8a0");
  const above: string[] = [], place = new Vector3(), look = new Vector3(), eye = new Vector3(), focus = new Vector3();
  const moves = { speed: 0, facing: seatYaw, vy: 0, grounded: true, danger: 0, push: 0, bank: 0, cheer: false, sunk: 0, glide: false, swing: false, surf: false, sit: false, angle: 0, carve: 0, lounge: 0, settle: tune.settle };

  // ---- His hands. Every pose is a spot on the laptop, so they stay on it wherever it goes.
  type Grip = { at: Vector3; along: Vector3; palm: Vector3; curl: [number, number, number, number] };
  const taps = [0, 0], fingers = [0, 0], drift = [0, 0], gaps = [[0, 0, 0, 0], [0, 0, 0, 0]], top = { at: new Vector3(), up: new Vector3() }, hang = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()], half = { w: .17, d: .115 };
  const grips = [1, -1].map(() => ({ at: new Vector3(), along: new Vector3(), palm: new Vector3(), curl: [0, 0, 0, 0] as [number, number, number, number], weight: 0 })), pick: Grip = { at: new Vector3(), along: new Vector3(), palm: new Vector3(), curl: [0, 0, 0, 0] };
  const world = [new Vector3(), new Vector3(), new Vector3(), new Vector3()], spun = new Quaternion();
  // On the keys: wrists wide, fingers in, one finger down for every key pressed.
  const keys = (i: number, side: number) => {
    const down = taps[i];
    pick.at.set(side * (.076 + drift[i] * .012), .057 - .003 * down, -.035 + drift[i] * .007); pick.along.set(-side * .2, -.06, 1); pick.palm.set(-side * .1, -1, 0);
    for (let f = 0; f < 4; f++) { pick.curl[f] = .95; gaps[i][f] = fingers[i] === f ? .012 * (1 - down) : .002 + f % 2 * .002; }
  };
  // By the lid, while it opens and shuts.
  const rim = (_: number, side: number) => {
    const a = laptop.lid.rotation.x;
    pick.at.set(side * .07, .03 + Math.sin(a) * half.d * 2, half.d - Math.cos(a) * half.d * 2 - .03); pick.along.set(-side * .25, .1 + .5 * Math.sin(a), 1); pick.palm.set(0, -1, .3); pick.curl.fill(.5);
  };
  // Both sides of it, tight, when the wall shakes.
  const edges = (_: number, side: number) => { pick.at.set(side * (half.w + .03), -.004, -.005); pick.along.set(-side * .18, -.12, 1); pick.palm.set(-side, -.1, 0); pick.curl.fill(.75); };
  // At his side: the left hand hangs over the lid and its fingers hook under the lower edge.
  const cup = () => { pick.at.set(0, .056, half.d + .014); pick.along.set(0, -.12, 1); pick.palm.set(0, -1, 0); pick.curl.fill(.58); };

  function shed(count: number) {
    for (let i = 0; i < count; i++, grain = (grain + 1) % grains) {
      spots.set([(random() * 2 - 1) * room.half.x * .92, room.ceiling - .02 - random() * .05, (random() * 2 - 1) * room.half.z * .9], grain * 3);
      falls[grain] = .25 + random() * .6;
    }
  }
  function begin() {
    phase = "siren"; into = elapsed = lines = made = booms = at = typed = flow = flinch = fear = asked = 0; ask = null; above.length = 0; slammed = sat = false;
    doorAngle = open; lid = seated = onLap = 0; taps.fill(0); laptop.root.visible = alex.root.visible = true; moves.sit = false; alex.snap(Math.PI / 2); place.copy(room.hall);
    nextBoom = 4.2; nextAsk = 7.5; echo = 0;
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    laptop.draw([]); room.phone.color.set("#000");
    listener.ask(null); listener.code([], "", 0); listener.done(); listener.phase(phase);
    sound.siren();
  }
  function boom(near: boolean) {
    const force = near ? 1 : .45;
    booms++; sound.boom(force); home.boom(near); shake += .025 + .07 * force; flinch = Math.max(flinch, .3 + .3 * force); fear = 1; flicker = Math.max(flicker, .35 + .5 * force);
    swingSpeed += (random() < .5 ? -1 : 1) * (1.4 + 2.6 * force); swaySpeed += (random() - .5) * 3 * force; shed(Math.round(24 + 60 * force)); alex.land(2 + 4 * force); flow *= .55; spin = Math.min(spin, near ? 1.5 : 5);
    listener.boom(booms, near);
  }
  function tap() {
    const i = hand = 1 - hand; taps[i] = 1; fingers[i] = Math.floor(random() * 4); drift[i] = random() * 2 - 1;
  }
  function press() {
    if (phase !== "play" || ask !== null || flinch > 0) return;
    pulse = 1; tap(); flow = Math.min(1, flow + .05); sound.key();
    typed += 2 + Math.round(flow * 3);
    while (typed >= code[at % code.length].length) {
      typed -= code[at % code.length].length; above.push(code[at % code.length]); at++; lines++;
      // Empty lines are free.
      while (!code[at % code.length]) { above.push(""); at++; }
      if (above.length > 12) above.splice(0, above.length - 12);
      laptop.draw(above); sound.line();
      if (lines % EACH === 0) { made++; sound.commit(made); listener.commit(made, commits[(made - 1) % commits.length]); }
    }
    listener.code(above, code[at % code.length].slice(0, typed), lines);
  }
  function answer() {
    if (phase !== "play" || ask === null) return;
    ask = null; nextAsk = elapsed + 6.5 + random() * 4; sound.sent(); room.phone.color.set("#000"); listener.ask(null);
  }
  function finish() {
    phase = "clear"; into = 0; ask = null; room.phone.color.set("#000"); sound.clear();
    const won = lines > record; record = Math.max(record, lines);
    listener.ask(null); listener.phase(phase); listener.done({ lines, commits: made, booms, best: record, record: won && lines > 0 });
  }

  function hands(dt: number, settled: number) {
    laptop.root.updateWorldMatrix(true, false); laptop.root.getWorldQuaternion(spun);
    laptop.root.localToWorld(top.at.set(0, .0135, 0)); top.up.set(0, 1, 0).applyQuaternion(spun);
    const moving = lid > .02 && lid < .97, shaken = flinch > 0 && phase === "play";
    for (const i of [0, 1]) {
      const side = i ? -1 : 1, grip = grips[i], carried = settled < .5;
      taps[i] = damp(taps[i], 0, 13, dt);
      if (carried) cup(); else if (shaken) edges(i, side); else if (moving || lid < .5) rim(i, side); else keys(i, side);
      // The right hand is free until the laptop is down. Hands glide from one grip to the next.
      const wanted = carried && i ? 0 : 1, speed = shaken ? 26 : 15;
      if (grip.weight < .02) { grip.at.copy(pick.at); grip.along.copy(pick.along); grip.palm.copy(pick.palm); }
      for (const part of ["at", "along", "palm"] as const) grip[part].lerp(pick[part], 1 - Math.exp(-speed * dt));
      pick.curl.forEach((c, f) => { grip.curl[f] = damp(grip.curl[f], c, 30, dt); }); grip.weight = damp(grip.weight, wanted, 9, dt);
      const [at, along, palm, elbow] = world;
      if (grip.weight < .99) {
        // Nothing in this hand. It hangs by his side with the palm to his leg, and swings when he walks.
        const [shoulder, knuckles, fore, inward, back] = hang, name = i ? "Right" : "Left", calm = 1 - Math.min(1, moves.speed / 1.4);
        alex.arm(name, shoulder, knuckles, fore);
        inward.set(-side, 0, .12).applyQuaternion(alex.root.quaternion); back.set(side * .3, -.1, -1).applyQuaternion(alex.root.quaternion);
        at.set(side * .07, -.335, .045).applyQuaternion(alex.root.quaternion).add(shoulder); along.set(-side * .04, -1, .16).applyQuaternion(alex.root.quaternion);
        alex.hold(name, knuckles.lerp(at, calm), fore.lerp(along, calm), inward, back, 1, [.3, .36, .4, .44]);
      }
      laptop.root.localToWorld(at.copy(grip.at)); along.copy(grip.along).applyQuaternion(spun); palm.copy(grip.palm).applyQuaternion(spun);
      elbow.set(side * (carried ? 1.3 : .55), -.75, -.5).applyQuaternion(alex.root.quaternion);
      alex.hold(i ? "Right" : "Left", at, along, palm, elbow, grip.weight, grip.curl, carried || shaken ? undefined : { ...top, gaps: gaps[i] });
    }
  }
  function advance(dt: number) {
    clock += dt; into += dt;
    const t = clock;
    if (phase === "siren") {
      // In through the door with the laptop held out in front of him. It shuts behind him,
      // he turns his back to the chair and sits.
      const run = 1.3, turn = 1.62, legs = [room.hall, room.sill, front], reach = [legs[0].distanceTo(legs[1]), legs[1].distanceTo(legs[2])], whole = reach[0] + reach[1];
      if (into < run) {
        // Fast through the door, slowing into the room.
        const u = into / run, gone = (1 - (1 - u) ** 1.7) * whole, leg = gone < reach[0] ? 0 : 1;
        place.lerpVectors(legs[leg], legs[leg + 1], leg ? (gone - reach[0]) / reach[1] : gone / reach[0]);
        moves.facing = Math.atan2(legs[leg + 1].x - legs[leg].x, legs[leg + 1].z - legs[leg].z); moves.speed = 1.7 * (1 - u) ** .7 * whole / run * 1.5;
      } else if (into < turn) { place.copy(front); moves.facing = seatYaw; moves.speed = 0; }
      else { place.lerpVectors(front, sitAt, ease((into - turn) / .5)); moves.facing = seatYaw; moves.sit = true; }
      if (into > turn + .3 && !sat) { sat = true; alex.land(2.4); sound.latch(); }
      doorAngle = open * (1 - ease((into - .8) / .5) ** 2);
      if (into > 1.28 && !slammed) { slammed = true; sound.slam(); shake += .05; shed(26); swingSpeed += 1.6; }
      lid = ease((into - 2.3) / .6);
      if (into > ARRIVE) { phase = "play"; into = 0; listener.phase(phase); listener.code(above, "", 0); }
    } else if (phase === "play") {
      elapsed += dt;
      if (elapsed >= nextBoom) { boom(random() < .42); echo = random() < .4 ? elapsed + .35 + random() * .3 : 0; nextBoom = elapsed + 5.5 + random() * 6; }
      if (echo && elapsed >= echo) { echo = 0; boom(random() < .3); }
      if (ask === null && elapsed >= nextAsk && elapsed < ROUND - 5) { ask = order[asked++ % order.length]; sound.ding(); listener.ask(ask); }
      if (ask !== null) room.phone.color.setScalar(.75 + .25 * Math.sin(t * 9)).multiply(hue);
      if (elapsed >= ROUND) finish();
    } else if (phase === "clear") {
      // He hears that he may go. He goes when the push is through: lid down, up, and out
      // to the door, which has opened for him.
      lid = 1 - ease((into - 1.7) / .45);
      const up = 2.25, walk = 2.85, last = 1.15;
      if (into > up) { moves.sit = false; place.lerpVectors(sitAt, front, ease((into - up) / .5)); }
      if (into > walk) {
        const u = clamp((into - walk) / last, 0, 1);
        place.lerpVectors(front, leave, ease(u)); moves.speed = u < 1 ? 1.5 : 0;
        moves.facing = u < 1 ? Math.atan2(leave.x - front.x, leave.z - front.z) : .45;
      }
      doorAngle = open * ease((into - 2.3) / .8);
    }
    drop = damp(drop, phase === "ready" ? 0 : 1, 2.6, dt);
    flinch = Math.max(0, flinch - dt); fear = damp(fear, 0, 2.2, dt); flow = Math.max(0, flow - dt * (ask === null ? .3 : .6)); pulse = damp(pulse, 0, 9, dt); flicker = damp(flicker, 0, 3.2, dt); shake = damp(shake, 0, 5.5, dt);
    seated = damp(seated, Number(moves.sit), tune.settle, dt);
    moves.lounge = seated; moves.danger = fear * .9;
    if (phase === "ready") alex.root.visible = false; else { alex.root.position.copy(place); alex.update(dt, t, moves); }
    onLap = damp(onLap, Number(moves.sit && (phase !== "siren" || into > 1.8)), moves.sit ? 9 : 12, dt);
    const settled = ease(onLap);
    laptop.root.position.lerpVectors(tucked.at, lap.at, settled); laptop.root.quaternion.copy(tucked.turn).slerp(lap.turn, settled);
    // Mid-way it swings round in front of him, not through him.
    laptop.root.position.z += Math.sin(settled * Math.PI) * .12; laptop.root.position.y += Math.sin(settled * Math.PI) * .05 - .26 * seated * (1 - settled);
    laptop.lid.rotation.x = lid * lidOpen; laptop.light.intensity = lid * (.1 + .03 * pulse + .004 * Math.sin(t * 31));
    if (phase === "clear" && into < 1.5 && t > nextTap) { nextTap = t + .09 + random() * .08; tap(); }
    if (phase !== "ready") hands(dt, settled);
    room.door.rotation.y = doorAngle; hall.intensity = 5 * Math.min(1, doorAngle / .8);

    // The bulb is a pendulum. A boom gives it a push and the power a fright.
    swingSpeed += (-swing * 16 - swingSpeed * .5) * dt; swing += swingSpeed * dt; swaySpeed += (-sway * 16 - swaySpeed * .5) * dt; sway += swaySpeed * dt;
    room.bulb.rotation.set(still ? 0 : sway * .5, 0, still ? 0 : swing);
    const glow = 1 - flicker * (.45 + .55 * Math.abs(Math.sin(t * 47) * Math.sin(t * 13)));
    room.glass.getWorldPosition(lamp.position); lamp.target.position.set(lamp.position.x + .2 + swing * .5, 0, lamp.position.z - .25); lamp.intensity = power.lamp * glow; room.glass.material.color.copy(warm).multiplyScalar(3.4 * glow);
    home.update(dt, t, phase === "siren" || phase === "play", glow);
    spin = damp(spin, 9, .7, dt); room.blades.rotation.z += dt * spin;
    for (let i = 0; i < grains; i++) {
      const k = i * 3; if (spots[k + 1] < -1) continue;
      spots[k + 1] -= falls[i] * dt; spots[k] += Math.sin(t * 1.7 + i) * .03 * dt;
      if (spots[k + 1] < .01) spots[k + 1] = -99;
    }
    dustShape.attributes.position.needsUpdate = true;
    listener.hud(Math.max(0, ROUND - elapsed), flow, flinch > 0 || ask !== null);
  }

  // First the whole house in its city. Then the lens follows him in, and sits high enough to clear the editor.
  const view = { wide: 2.3, rise: .12, far: 3.6, y: .64, drop: .2, pull: .75, yaw: .36, pitch: .2, x: .04 };
  function draw() {
    // Tall screens stand further back, so the room still fits across.
    const tall = clamp(1.32 / camera.aspect, 1, 2.1), far = (view.far + view.wide * (1 - drop) + view.pull * drop) * tall, yaw = view.yaw + (still ? 0 : .025 * Math.sin(clock * .23)), pitch = view.pitch, jolt = still ? 0 : shake;
    look.set(view.x, view.y + view.rise * (1 - drop) - view.drop * drop + (tall - 1) * .2, 0); eye.set(look.x + Math.sin(yaw) * Math.cos(pitch) * far, look.y + Math.sin(pitch) * far + .3, look.z + Math.cos(yaw) * Math.cos(pitch) * far);
    camera.position.set(eye.x + (random() - .5) * jolt, eye.y + (random() - .5) * jolt, eye.z);
    camera.lookAt(look.x + (random() - .5) * jolt * .6, look.y + (random() - .5) * jolt * .6, look.z);
    focus.copy(phase === "ready" ? room.chair : alex.root.position); focus.y = 0;
    // Nothing stands between him and the lens here, so the see-through tunnel the finishes cut towards the hero is folded away.
    heat.uTime.value = clock; heat.uHome.value.copy(camera.position);
    stage.render(clock, -50, focus);
  }
  function frame(now: number) {
    if (!alive) return;
    const ms = last ? now - last : 16; last = now;
    advance(Math.min(.05, ms / 1000)); draw(); stage.pace(ms);
  }
  laptop.root.visible = false; laptop.draw([]);
  const leave = room.sill.clone(); leave.x += .12;
  // Compile everything before the curtain goes up.
  alex.root.position.copy(sitAt); alex.update(.016, 0, moves); gl.compile(scene, camera); draw();
  listener.progress(1); listener.phase(phase);
  gl.setAnimationLoop(frame);

  function cleanup() {
    if (!alive) return;
    alive = false; gl.setAnimationLoop(null); sound.dispose(); alex.dispose(); laptop.dispose(); home.dispose(); hall.dispose(); walls.dispose();
    scene.traverse(node => { if (node instanceof Mesh || node instanceof Points) { node.geometry.dispose(); for (const material of [node.material].flat()) { material.map?.dispose(); material.dispose(); } } });
    for (const { map, roughnessMap, normalMap } of Object.values(skins)) { map.dispose(); roughnessMap.dispose(); normalMap.dispose(); }
    stage.dispose();
  }
  return {
    start() { sound.wake(); begin(); },
    wake() { sound.wake(); },
    press, answer,
    mute(value: boolean) { sound.mute(value); },
    pause(value: boolean) { last = 0; gl.setAnimationLoop(value ? null : frame); },
    get phase() { return phase; },
    // For tuning by hand. Development only.
    inspect: process.env.NODE_ENV === "production" ? undefined : { stage, room, alex, laptop, scene, moves, sitAt, place, lap, tucked, grips, order, view, power, boom, finish, tune, front, skip(seconds: number) { elapsed += seconds; },
      // The browser may be asleep. This moves time by hand and draws the result.
      step(seconds: number) { for (let left = seconds; left > 0; left -= 1 / 60) advance(1 / 60); draw(); }, state: () => ({ phase, elapsed, lines, made, booms, flow, ask, calls: gl.info.render.calls, triangles: gl.info.render.triangles, ratio: stage.ratio }) },
    dispose: cleanup,
  };
}
export type Shelter = Awaited<ReturnType<typeof createShelter>>;
