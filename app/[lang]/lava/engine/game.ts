import { InstancedMesh, MathUtils, Mesh, type Object3D, PlaneGeometry, Quaternion, Vector3 } from "three";
import type { Outfit } from "@/components/alex-outfits";
import { bindAlex, loadAlex } from "./alex";
import { Sound } from "./audio";
import { blocks, bumps, distance, drafts, geyserAt, geyserBeat, geysers, hazards, hoops, lane, type Level, levelAt, marks, parts, perches, pivots, ramps, rivers, spot, type Spot, spots, stickers } from "./course";
import { dress, footprint } from "./dress";
import { bursts, chipModel, embers, guides, motes, papers, smoke, steam, streaks } from "./effects";
import { hooks, hoopLights } from "./extras";
import { Follow } from "./follow";
import { printSheet } from "./kit";
import { labZone } from "./lab";
import { lavaPool } from "./lava";
import { finishes, heat } from "./materials";
import { metroZone } from "./metro";
import { obstacleField } from "./obstacles";
import { bend, CONTROL, Platform, poseOf, Runner } from "./physics";
import { screenWall } from "./screens";
import { skyDome } from "./sky";
import { spaceZone } from "./space";
import { makeStage } from "./stage";
import { streetZone } from "./street";
import { paintSkins, stream } from "./textures";
import { volcanoZone } from "./volcano";

/* SENSORY BRIEF
   Surfaces  charred laminate, chipped powder coat, dusty van roofs, worn leather
   Air       ember drift and thin smoke, then pink dust, then nothing but motes
   Colour    2000K lava from below against 9000K night; amber sun against violet; amber disk against blue-black
   Structure ribs, seams, bolts, sagging cable, balusters: nothing is a bare box
   Life      flying paper, balloons, two strangers on the balconies, turning rubble
   Light     from the floor, then low from ahead, then from the black hole
   Camera    54 degrees, sprung, 4 wider at speed, 3 degrees of roll in a carve
   Sound     sub rumble, wind that follows speed, steam hiss, a slow choir in space */

const { clamp, lerp, smoothstep, damp } = MathUtils, tick = CONTROL.STEP, SPACE = 5;
// Which light belongs to which level, see stage.ts.
const moodOf = { 1: 0, 2: 1, 3: 4, 4: 5, 5: 2 } as const;
export type Mode = "run" | "wave" | "caught" | "wake" | "portal" | "done";
export type Result = { level: Level; distance: number; time: number; best: number; record: boolean };
// wash covers the picture in one colour for a cut. 0 is clear.
export type Hud = { distance: number; danger: number; wash: number; gold: boolean };
export type Listener = { progress: (part: number) => void; level: (level: Level) => void; moved: () => void; done: (result?: Result) => void; hud: (hud: Hud) => void };
export type Options = { still: boolean; muted: boolean; outfit: Outfit; best: number };
const breathe = () => new Promise(done => setTimeout(done, 0));

export async function createGame(host: HTMLElement, listener: Listener, { still, muted, outfit, best }: Options, signal: AbortSignal) {
  const loading = loadAlex();
  // A failure is reported by the await further down.
  loading.catch(() => {});
  const skins = await paintSkins(part => listener.progress(part * .4));
  signal.throwIfAborted();
  const model = await loading;
  signal.throwIfAborted();
  listener.progress(.48);

  const stage = makeStage(host, still), { scene, camera, gl } = stage;
  const surfaces = finishes(skins), sheet = printSheet(), screens = screenWall(), sound = new Sound(muted);
  surfaces.print.map = sheet.texture;
  // Built in slices, so the page stays responsive and the bar keeps moving.
  await breathe(); const lab = labZone(surfaces, sheet); listener.progress(.58);
  await breathe(); const street = streetZone(surfaces, sheet); listener.progress(.7);
  await breathe(); const metro = metroZone(surfaces, sheet), volcano = volcanoZone(surfaces, sheet, street.plume); listener.progress(.74);
  await breathe(); const space = spaceZone(surfaces, sheet), field = obstacleField(surfaces, sheet); listener.progress(.78);
  await breathe();
  const things = [...spots, ...blocks], platforms = [...things, ...perches, ...parts].map(one => new Platform(one)), dressed = things.map((one, i) => dress(one, i, surfaces, sheet, screens.materials));
  listener.progress(.88); await breathe();
  if (signal.aborted) { stage.dispose(); signal.throwIfAborted(); }
  const lava = lavaPool([...spots.flatMap(footprint), ...lab.contacts, ...street.contacts, ...bumps.filter(({ level }) => level === 4).map(({ x, z, r }) => [x, z, r * .9] as const)]), sky = skyDome();
  const paper = papers(surfaces, sheet), pool = bursts(), mist = smoke(), sparks = embers(), stars = motes(), wind = streaks(drafts), { ring, shadow } = guides(), swingers = hooks(surfaces, sheet), halo = hoopLights(surfaces, sheet);
  const alex = bindAlex(model, outfit, () => {}), chip = chipModel();
  scene.add(lab.root, street.root, street.fire, metro.root, volcano.root, field.root, space.root, lava.mesh, sky.mesh, paper.root, pool.mesh, mist, sparks, stars, wind, ring, shadow, alex.root, swingers.root, halo.root, ...dressed.map(({ root }) => root));
  dressed[0].root.children[0].add(steam(new Vector3(.93, .27, -.45)));

  const runner = new Runner({ platforms, pivots, drafts, bumps, lane, hazards, rivers, ramps }), view = new Follow(camera, still), random = stream(Date.now() & 0xffff);
  const square = new PlaneGeometry(1, 1), gold = stickers.map(([x, y, s]) => {
    const root = chip.root.clone(), halo = new Mesh(square, chip.halo); halo.renderOrder = 4; scene.add(root, halo);
    return { root, halo, x, y, z: -s, got: 0 };
  });

  let mode: Mode = "run", level: Level = 1, clock = 0, time = 0, crack = 0, begun = false, check = "desk", far = 0, burning = 0, low = 9, streak = 0, streakUntil = 0, cheerUntil = 0, record = best;
  let next: "quay-a" | "shore" | "couch" = "couch", gap = 0, scene3 = 0, shotTime = 0, wash = 0, goldWash = false, facing = Math.PI, alive = true, spare = 0, last = 0, lastBump = 0, wantX = 0, wantZ = 0, melt = -.55, seatYaw = 0, seatSpeed = 0, lampAngle = 0, doorAngle = Math.PI, doorOpen = false, wasGliding = false, turned = 0, shown: Level | 0 = 0, falls = 0;
  const ringed = hoops.map(() => -9), edge = -spot("bus-e").at[2] + spot("bus-e").size[1] / 2;
  const keys = new Set<string>(), stick = { x: 0, z: 0, jump: false }, before = new Vector3(), now = new Vector3(), at = new Vector3(), speed = { x: 0, z: 0 };
  const spin = new Quaternion(), tilt = new Quaternion(), axis = new Vector3(), eye = new Vector3(), aim = new Vector3(), beats = geysers.map(() => 0);

  const pose = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, on: true, warn: 0 };
  view.side = volcano.reach;
  const subject = () => ({ x: at.x, y: at.y, z: at.z, vx: runner.vx, vy: runner.vy, vz: runner.speedZ, grounded: !!runner.ground, fast: runner.state === "glide" || runner.state === "surf" || Math.abs(runner.speedZ) > 8, heading: heading() });
  // The view turns part of the way towards what comes next.
  function heading() {
    if (mode !== "run" || !runner.left) return 0;
    const { spot: here } = runner.left.parent ?? runner.left, { s } = runner, river = rivers.find(one => (runner.state === "surf" || here.rest) && s > one.from && s < one.to);
    if (river) return river.sway ? clamp(Math.atan2(bend(river, s) - bend(river, s + 7), 7) * .8, -.6, .6) : 0;
    const i = spots.indexOf(here as Spot), to = spots[i + 1]; if (i < 0 || !to || to.level !== here.level) return 0;
    return clamp(Math.atan2(runner.x - to.at[0], Math.max(3, runner.z - to.at[2])) * .24, -.3, .3);
  }
  const settle = () => { before.set(runner.x, runner.y, runner.z); now.copy(before); at.copy(before); };
  function announce(next: Level) { level = next; if (shown !== next) { shown = next; listener.level(next); } }
  function restart(quick = true) {
    mode = "run"; time = far = burning = streak = streakUntil = cheerUntil = wash = gap = falls = 0; crack = quick ? 1 : 0; melt = quick ? -.3 : -.55; begun = false; low = 9; check = "desk"; spare = 0; doorOpen = false; lampAngle = 0; doorAngle = Math.PI; seatYaw = 0;
    platforms.forEach(platform => platform.reset()); gold.forEach(one => { one.got = 0; });
    runner.place("desk"); settle(); facing = Math.PI; alex.snap(facing); view.stage(0); shown = 0; announce(1); view.snap(subject(), 1); street.wave.visible = false; space.pull(0);
    listener.done();
  }
  // Back on the last safe thing, straight away. The camera cuts back with him:
  // flying there would take it through whatever stands on the way.
  function respawn() {
    burning = 0; low = 9; falls++;
    if (check === "dock") doorAngle = Math.PI;
    platforms.forEach(platform => platform.reset());
    runner.place(check); settle(); facing = Math.PI; alex.snap(facing); view.snap(subject(), level); alex.land(3); pool.throw(1, 12, runner.x, runner.y, runner.z, 1.6, .25); sound.touch("stone", .25);
    if (level === 2 && mode === "wave") { gap = 30; }
  }
  function burn() {
    burning = .001; sound.burn(); view.jolt(.6); streak = 0;
    if (level < SPACE) { pool.throw(0, 60, runner.x, melt, runner.z, 3.4); pool.throw(3, 14, runner.x, melt + .1, runner.z, 1.6, .3); }
  }

  runner.jumped = () => { alex.jump(); sound.jump(); low = 9; pool.throw(1, 4, runner.x, runner.y, runner.z, .8); begun = true; listener.moved(); };
  runner.landed = (platform, hit) => {
    const { spot: here } = platform, force = clamp(hit / 13, 0, 1);
    const { spot: whole } = platform.parent ?? platform; if (whole.check) check = whole.id;
    if (hit < .5) return;
    alex.land(hit); view.dip(force * 1.7); sound.touch(here.surface, force);
    if (hit > 3) { pool.throw(1, 4 + Math.round(force * 9), runner.x, runner.y, runner.z, 1.2 + force); if (level < SPACE) pool.throw(0, Math.round(4 + force * 10), runner.x, runner.y, runner.z, 1.1 + force * 1.4, .2); else pool.throw(4, 10, runner.x, runner.y, runner.z, 1.3, .2); }
    if (hit > 9) view.jolt(.24 + force * .16);
    // A near miss: his soles came within a hand of the melt.
    if (level < SPACE && low < .3 && hit > 2) { sound.sizzle(); view.jolt(.3); pool.throw(0, 34, runner.x, melt + .08, runner.z, 2.6, .35); }
    if (here.react === "surf" && level < SPACE) { sound.hush(); pool.throw(3, 10, runner.x, melt + .1, runner.z, 1.6, .9); }
    low = 9;
  };
  runner.grabbed = () => { sound.grab(); view.jolt(.12); };
  runner.launched = () => { sound.whoosh(); alex.jump(); };
  runner.bounced = platform => { sound.boing(); alex.jump(); view.jolt(.14); low = 9; pool.throw(level === SPACE ? 4 : 1, 16, runner.x, runner.y, runner.z, 2, .4); if (platform.spot.kind === "toaster") pool.throw(0, 14, runner.x, runner.y, runner.z, 2.2, .3); };
  // The harder the hit, the more of everything. Rubbing along a bank only sparks.
  runner.bumped = (hit, x, z, crash) => {
    const force = clamp(hit / 11, 0, 1), y = level === SPACE ? runner.y : melt + .3;
    if (hit < 1 || !crash && clock - lastBump < .09) return;
    lastBump = clock; sound.touch(level === SPACE || level === 4 ? "stone" : "metal", crash ? .9 : .2 + force * .4); pool.throw(level === SPACE ? 4 : 0, crash ? 46 : 5, x, y, z, crash ? 4 : 2, .25);
    if (crash) { sound.slam(); view.jolt(.35 + force * .2); alex.land(6); streak = 0; pool.throw(1, 10, x, y, z, 2.4, .4); if (runner.ground?.broken) { sound.shatter(); pool.throw(1, 26, runner.x, runner.y, runner.z, 3, .8); } }
  };
  runner.knocked = one => { sound.touch(one.kind === "jet" || one.kind === "fall" ? "fabric" : "metal", 1); if (one.kind === "jet" || one.kind === "fall") sound.sizzle(); sound.slam(); view.jolt(.55); streak = 0; pool.throw(1, 16, runner.x, runner.y + .8, runner.z, 3, .3); };
  runner.bonked = () => { sound.touch("wood", .5); view.jolt(.12); };
  runner.stopped = () => { pool.throw(1, 5, runner.x, runner.y, runner.z, 1.1); sound.touch("stone", .1); };
  alex.step = () => { if (runner.state === "run" && runner.ground) sound.touch(runner.ground.spot.surface, .06); };

  function rules(dt: number) {
    if (begun) time += dt;
    const { s } = runner;
    // The wave has him. Nothing can go wrong any more.
    if (mode === "caught") { far = Math.max(far, s); if (s > edge + 4.4 || runner.y < 1 || shotTime > 6) cut("quay-a"); return; }
    if (mode !== "wake") far = Math.max(far, s);
    if (level < 3) announce(levelAt(s) === 1 ? 1 : 2);
    if (!runner.ground && runner.state !== "swing") low = Math.min(low, runner.y - melt);
    // Falling into it, or off the edge of everything.
    if (runner.y < (level < SPACE ? melt - .02 : Math.min(-7, spot(check).at[1] - 9))) { burn(); return; }
    geysers.forEach((geyser, i) => {
      beats[i] = geyserAt(geyser, clock);
      if (beats[i] === 2 && level < SPACE && Math.hypot(runner.x - geyser.x, runner.z - geyser.z) < geyserBeat.radius && runner.y < geyserBeat.height - .5 && runner.vy < 6) { runner.toss(9.5); sound.sizzle(); view.jolt(.45); pool.throw(0, 40, runner.x, runner.y, runner.z, 3, .4); pool.throw(3, 8, runner.x, runner.y, runner.z, 1.5, .3); }
    });
    for (const one of gold) {
      if (one.got || Math.abs(one.z - runner.z) > 1.3) continue;
      const dx = one.x - runner.x, dz = one.z - runner.z, dy = one.y - runner.y - .75;
      if (dx * dx + dz * dz < 1.2 && Math.abs(dy) < 1.35) { one.got = clock || .001; streak = time < streakUntil ? streak + 1 : 1; streakUntil = time + 12; cheerUntil = clock + .5; sound.chime(streak); pool.throw(2, 26, one.x, one.y, one.z, 2.3, .1); }
    }
    if (!doorOpen && s > marks.street - 11.5) { doorOpen = true; sound.slam(); view.jolt(.3); pool.throw(1, 24, 0, .9, -marks.street + .4, 3, 1.4); }
    for (const from of [131.5, 135, 140.5, 141, 148.6, 152.4]) if (s > from && s - Math.max(.01, -runner.vz * dt) <= from) { sound.creak(); view.jolt(.16); }

    hoops.forEach(([x, y, at], i) => {
      const inside = s > at && s + Math.min(0, runner.vz * dt) <= at && Math.hypot(runner.x - x, runner.y + .8 - y) < 2.1;
      if (inside) { ringed[i] = clock; sound.whoosh(); sound.chime(2 + i % 4); pool.throw(4, 26, x, y, -at, 3, .6); }
    });
    if (mode === "run" && level === 2 && s > marks.wave) { mode = "wave"; gap = 34; sound.surge(); view.jolt(.6); }
    if (mode === "wave") {
      // It only roars behind him while he plays. Past the last vent the game takes
      // over: the view turns round to it and he runs the last steps by himself.
      gap = Math.max(3, gap - dt * 5.2);
      if (s > marks.swallow && runner.y > 1.9 && Math.abs(runner.x) < 1.5) { mode = "caught"; shotTime = 0; turned = view.yaw; sound.surge(); view.jolt(.5); }
    }
    if (mode === "run" && level === 3 && s > marks.blast) cut("shore");
    if (mode === "run" && level === 4 && s > marks.erupt) cut("couch");
    if (mode === "run" && level === SPACE && s > marks.portal && runner.ground) { mode = "portal"; shotTime = 0; before.set(runner.x, runner.y, runner.z); now.copy(before); sound.finale(); sound.whoosh(); }
  }

  // The melt closes over the picture, and it opens somewhere else.
  function cut(to: typeof next) { mode = "wake"; next = to; scene3 = -2.1; wash = 1; goldWash = false; sound.burn(); sound.slam(); view.jolt(.8); }
  function wake(dt: number) {
    const was = scene3; scene3 += dt;
    if (next !== "couch") {
      // Clear by the time he may move: nothing fades it after that.
      wash = scene3 < -1.3 ? 1 : 1 - smoothstep(scene3, -1.3, -.9);
      if (was < -1.4 && scene3 >= -1.4) { check = next; platforms.forEach(platform => platform.reset()); runner.place(next); announce(runner.level); far = runner.s; settle(); facing = Math.PI; alex.snap(facing); street.wave.visible = false; view.stage(0); view.snap(subject(), level); sound.surge(); pool.throw(1, 20, runner.x, runner.y, runner.z, 2.4, .5); }
      if (scene3 > -.9) { mode = "run"; scene3 = 0; }
      return;
    }
    if (was < -1.5 && scene3 >= -1.5) {
      announce(SPACE); check = "couch"; runner.place("couch"); far = runner.s; runner.z = platforms.find(one => one.spot.id === "couch")!.z - .72; settle(); facing = Math.PI; alex.snap(facing); street.wave.visible = false; view.snap(subject(), 3);
    }
    wash = scene3 < -1.5 ? 1 : 0;
    if (was < 0 && scene3 >= 0) { sound.shatter(); view.jolt(.9); pool.throw(4, 160, 0, .6, spot("couch").at[2], 7, 2.4); }
    // Up on his feet, he steps back for a run-up.
    if (scene3 > .35) { const back = spot("couch").at[2] + .3; runner.z = damp(runner.z, back, 6, dt); settle(); }
    if (scene3 > 1.15) { mode = "run"; view.stage(1); }
  }
  // Time runs slower while the wave comes down.
  const slow = () => mode === "caught" ? .5 : 1;
  function input() {
    if (mode === "caught") { wantX = clamp(-runner.x * .6, -.3, .3); wantZ = -1; return { x: wantX, z: wantZ, jump: runner.s > edge - .5, glide: false }; }
    const right = Number(keys.has("KeyD") || keys.has("ArrowRight")) - Number(keys.has("KeyA") || keys.has("ArrowLeft")) + stick.x;
    const ahead = Number(keys.has("KeyW") || keys.has("ArrowUp")) - Number(keys.has("KeyS") || keys.has("ArrowDown")) - stick.z;
    // While a staged shot plays, forward stays forward.
    const yaw = scene3 > 0 && scene3 < 2.6 && level === SPACE ? 0 : view.yaw, c = Math.cos(yaw), s = Math.sin(yaw);
    wantX = right * c - ahead * s; wantZ = -right * s - ahead * c;
    if (wantX || wantZ) begun = true;
    return { x: wantX, z: wantZ, jump: keys.has("Space") || stick.jump, glide: keys.has("ShiftLeft") || keys.has("ShiftRight") };
  }

  const bubbles = lava.bubbles.map(() => ({ rate: .3 }));
  let trail = 0;
  function show(dt: number, blend: number) {
    const t = clock, { state, s } = runner;
    at.lerpVectors(before, now, blend);
    if (burning) { at.y = lerp(at.y, melt - 1.5, burning / .42); }
    const inSpace = level === SPACE, deep = level > 2, caught = mode === "caught", waving = caught ? 1 : mode === "wave" ? .8 * (1 - clamp((gap - 3) / 31, 0, 1)) : 0, shatter = inSpace ? scene3 : -9;
    // Places come and go with him.
    lab.root.visible = paper.root.visible = !deep && s < marks.street + 25; street.root.visible = !deep && s > marks.street - 20; metro.root.visible = level === 3; volcano.root.visible = level === 4; street.fire.visible = street.root.visible || level === 4; lava.stretch(deep ? 1 : 0); space.root.visible = inSpace; lava.mesh.visible = sparks.visible = mist.visible = !inSpace; stars.visible = inSpace && scene3 > 0; paper.root.visible &&= s < 24;
    sky.mesh.visible = inSpace ? scene3 > 0 : street.root.visible || level === 4; sky.space(inSpace);
    if (inSpace) stage.mood(3, 2, smoothstep(shatter, -.02, .7)); else if (deep) stage.mood(moodOf[level], moodOf[level], 1); else stage.mood(0, 1, smoothstep(s, marks.street - 7, marks.street + 5));
    sky.mesh.position.copy(camera.position);

    const danger = inSpace || burning ? 0 : clamp(1 - (at.y - melt) / 1.15, 0, 1), heatEdge = Math.max(danger * .75, waving * .5);
    heat.uTime.value = t; heat.uLava.value = inSpace ? -90 : melt; heat.uHome.value.copy(at);
    lava.mesh.position.set(Math.round(at.x), melt, Math.round(at.z) + (caught ? Math.round(Math.min(50, shotTime * 60)) : 0)); lava.surge(waving);
    lava.bubbles.forEach((bubble, i) => {
      const old = bubble.w; bubble.w += dt * bubbles[i].rate;
      if (!inSpace && old < .84 && bubble.w >= .84) pool.throw(0, 9, bubble.x, melt + .12, bubble.y, 1.7, bubble.z * .6);
      if (bubble.w > 1.3) { bubble.set(at.x + (random() - .5) * (level === 1 ? 7.4 : level === 3 ? 10 : 15), at.z - 9 + (random() - .5) * 20, .14 + random() * .3, -random() * 1.2); bubbles[i].rate = .28 + random() * .3; }
    });

    dressed.forEach((piece, i) => {
      // Measured from where it is now: the train leaves its station.
      const platform = platforms[i], { root, seat, pivot } = piece, { spot: one, moved } = platform, back = 1 - blend, away = platform.z - at.z;
      root.visible = (deep ? one.level === level : one.level < 3) && !(platform.broken && platform.y < melt - .6) && (one.react === "surf" || away < one.size[1] / 2 + (caught ? 70 : 13) && -away < (inSpace ? 130 : level === 1 ? 56 : 92)) && (one.level !== 2 || s > marks.street - 20);
      if (!root.visible) return;
      const x = platform.x - moved.x * back, y = platform.y - moved.y * back, z = platform.z - moved.z * back, slope = platform.tiltZ - (one.slope ?? 0);
      tilt.setFromAxisAngle(axis.set(0, 0, 1), Math.atan(platform.tiltX)).multiply(spin.setFromAxisAngle(axis.set(1, 0, 0), -Math.atan(slope)));
      if (seat) {
        // The chair turns to stay behind his back.
        root.position.set(x, one.at[1], z);
        const want = platform === runner.ground ? facing + Math.PI : seatYaw, off = MathUtils.euclideanModulo(want - seatYaw + Math.PI, Math.PI * 2) - Math.PI;
        seatSpeed += (off * 60 - seatSpeed * 7) * Math.min(dt, .03); seatYaw += seatSpeed * dt; seat.position.y = (y - one.at[1]) / 1.38;
        seat.quaternion.copy(tilt).multiply(spin.setFromAxisAngle(axis.set(0, 1, 0), seatYaw));
      } else {
        root.position.set(x, y, z); root.quaternion.setFromAxisAngle(axis.set(0, 1, 0), platform.yaw - moved.yaw * back).multiply(tilt);
        if (piece.still) root.position.y += .012 * Math.sin(t * 9);
      }
      if (pivot) { const f = platform.fall; pivot.rotation.x = (f < 1 ? f * f * f : 1) * Math.PI / 2 - (f ? 0 : .04); }
      piece.update?.(t);
    });

    // Lamp and fridge door follow the swing, and settle on their own.
    const held = runner.pivot;
    lampAngle = held?.id === "lamp" ? runner.swing.angle : damp(lampAngle, .1 * Math.sin(t * 1.3), 1.2, dt);
    doorAngle = held?.id === "fridge" ? runner.swing.angle : doorAngle;
    const [lx, ly, lz] = pivots[0].at, reach = pivots[0].reach; lab.lamp.position.set(lx, ly + reach, lz); lab.lamp.rotation.x = lampAngle; lab.lamp.rotation.z = .02 * Math.sin(t * .9);
    lab.cold.position.set(pivots[1].at[0], 0, pivots[1].at[2]); lab.leaf.position.set(...pivots[1].at); lab.leaf.rotation.y = -doorAngle;
    // Once the camera reaches the fridge he is past it, and it would fill the view.
    lab.cold.visible = lab.leaf.visible = camera.position.z > pivots[1].at[2] + .4;
    if (inSpace) { const [px, py, pz] = spot("portal").at; stage.lamp.position.set(px, py + 3.4, pz + 1.8); stage.lamp.target.position.set(px, py, pz); stage.lamp.intensity = 40; stage.lamp.distance = 12; }
    else if (deep) stage.lamp.intensity = 0; else { stage.lamp.position.set(lx, ly + reach - 2.5 * Math.cos(lampAngle), lz - 2.5 * Math.sin(lampAngle)); stage.lamp.target.position.set(lx, 0, stage.lamp.position.z - Math.sin(lampAngle) * 2); stage.lamp.intensity = 34; stage.lamp.distance = 7; }
    swingers.update(t, dt, held?.id, runner.swing.angle, camera.position.z); halo.update(t, s, ringed, clock);
    const near = runner.near; ring.visible = true;
    if (near || held) { const [x, y, z] = held ? runner.handle(held, runner.swing.angle) : runner.handle(near!); ring.position.set(x, y, z); }
    ring.quaternion.copy(camera.quaternion); const glow = ring.material.uniforms; glow.uPower.value = damp(glow.uPower.value, near ? 1 : 0, 10, dt); glow.uWarm.value = damp(glow.uWarm.value, runner.ground ? 0 : 1, 9, dt); if (glow.uPower.value < .01) ring.visible = false;
    // The next pivot always carries a faint ring, long before he is in reach.
    if (!near && !held) { const next = pivots.find(pivot => -pivot.at[2] > s && -pivot.at[2] - s < 13); if (next) { ring.visible = true; ring.position.set(...runner.handle(next)); glow.uPower.value = Math.max(glow.uPower.value, .3); } }

    // Alex.
    const ax = (runner.vx - speed.x) / Math.max(dt, .004), az = (runner.vz - speed.z) / Math.max(dt, .004); speed.x = runner.vx; speed.z = runner.vz;
    const flat = Math.hypot(runner.vx, runner.vz), playing = mode === "run" || mode === "wave" || caught;
    if (state === "surf" || state === "swing") facing = Math.PI; else if (playing && Math.hypot(wantX, wantZ) > .1) facing = Math.atan2(wantX, wantZ);
    let small = 1;
    if (mode === "portal" || mode === "done") { const u = Math.min(shotTime, 4); at.set(now.x * (1 - smoothstep(u, 0, 1)), now.y + smoothstep(u, 0, 1) * .5 + u * .3, now.z - u * u * 9); small = Math.max(.02, 1 - smoothstep(u, .6, 3)); }
    alex.root.position.copy(at); alex.root.scale.setScalar(small); alex.root.visible = mode !== "done" && !(mode === "wake" && scene3 < -1.5);
    alex.update(dt, t, {
      speed: state === "surf" || state === "swing" || !playing ? 0 : flat, facing, vy: runner.vy, grounded: (!!runner.ground || mode === "wake") && mode !== "portal", danger: Math.max(danger * .7, waving, Number(!!burning)), sunk: burning ? .5 : 0,
      push: Math.sin(facing) * ax + Math.cos(facing) * az, bank: Math.cos(facing) * ax - Math.sin(facing) * az, cheer: clock < cheerUntil,
      glide: state === "glide" || mode === "portal", swing: state === "swing", surf: state === "surf", sit: mode === "wake" && scene3 < .35, angle: held?.kind === "lamp" ? runner.swing.angle * .9 : held ? .35 : 0, carve: state === "surf" ? runner.vx / CONTROL.CARVE_SPEED : 0,
    });
    const gliding = state === "glide" || mode === "portal"; if (gliding !== wasGliding) { wasGliding = gliding; alex.hat(gliding); sound.hat(gliding); if (gliding && !inSpace) pool.throw(1, 6, at.x, at.y + 1.3, at.z, 1.1, .5); }

    // Straight below him: a crisp shadow, ringed white over something safe and
    // orange over the melt.
    let floor = -99, tz = 0, tx = 0;
    for (const platform of platforms) { if (!platform.solid || platform.spot.level !== level && Math.abs(platform.z - at.z) > 12 || platform.outside(at.x, at.z) > platform.margin) continue; const top = platform.top(at.x - platform.x, at.z - platform.z); if (top <= at.y + .12 && top > floor) { floor = top; tz = platform.tiltZ; tx = platform.tiltX; } }
    const safe = floor > -90, mark = shadow.material.uniforms, height = at.y - (safe ? floor : melt), airy = smoothstep(height, .15, .8);
    shadow.visible = playing && !burning && (safe || !inSpace); shadow.position.set(at.x, (safe ? floor : melt + .1) + .02, at.z); shadow.rotation.set(-Math.atan(tz), 0, Math.atan(tx)); shadow.scale.setScalar(clamp(.92 - height * .05, .6, 1));
    mark.uPower.value = airy * (safe ? .75 : 1); mark.uWarm.value = damp(mark.uWarm.value, safe ? 0 : 1, 16, dt);

    // Steam behind a lid, a hiss where the wake closes.
    if (state === "surf" && inSpace) { trail += dt * flat * 1.6; for (; trail > 1; trail--) pool.throw(4, 1, at.x + (random() - .5) * 1.6, at.y - .1, at.z + 1.6, .5, .1); }
    else if (state === "surf" && flat > 1.5) { trail += dt * flat * 3.4; for (; trail > 1; trail--) pool.throw(3, 1, at.x + (random() - .5) * 1.3, melt + .06, at.z + .5 + random() * .7, .7, .1); if (random() < dt * 14) pool.throw(0, 2, at.x + Math.sign(runner.vx || 1) * -.9, melt + .1, at.z, 1.8, .1); sound.hush(); }
    gold.forEach((one, i) => {
      const away = at.z - one.z, seen = (deep ? levelAt(-one.z) === level : one.z > -marks.gap) && away > -.7 && away < (level === 1 ? 26 : 48), age = one.got ? (clock - one.got) * 5 : 0;
      one.root.visible = one.halo.visible = seen && age < 1; if (!one.root.visible) return;
      const y = one.y + .07 * Math.sin(t * 2.4 + i * 2), size = (level === 1 ? 1 : 1.35) * (1 + age) * (1 - age * .9);
      one.root.position.set(one.x, y, one.z); one.root.rotation.set(0, t * 1.9 + i, .12 * Math.sin(t * 1.3 + i)); one.root.scale.setScalar(size); one.halo.position.copy(one.root.position); one.halo.quaternion.copy(camera.quaternion); one.halo.scale.setScalar(size * .86);
    });

    // Staged shots.
    if (caught) {
      // Round him in an arc, from behind his back to in front of his face.
      const w = still ? 1 : smoothstep(shotTime, 0, 1.15), turn = lerp(turned, 2.765, w), r = lerp(6.6, 9.25, w);
      eye.set(at.x * .7 + Math.sin(turn) * r, lerp(5.2, 4.9, w), at.z + Math.cos(turn) * r); aim.set(at.x * .7, lerp(3.05, 4.6, w), at.z + lerp(-4.4, 5, w)); view.stage(still ? 1 : smoothstep(shotTime, 0, .25), eye, aim, lerp(55, 62, w));
      // It rears up behind him, then lunges over him as he jumps.
      const near = smoothstep(shotTime, .2, 2.4), lunge = smoothstep(s, edge - 1, edge + 4); street.wave.visible = true; street.wave.position.set(0, 0, at.z + lerp(26, 11, near) * (1 - lunge * .85)); street.wave.scale.set(1, .75 + .35 * near + lunge * .35, .8 + .3 * near);
      if (random() < dt * 40) pool.throw(0, 5, (random() - .5) * 16, 6 + random() * 6, street.wave.position.z - 4, 4, .6);
    } else if (inSpace && mode !== "portal" && mode !== "done" && !(mode === "wake" && next !== "couch")) {
      const [cx, , cz] = spot("couch").at, u = smoothstep(scene3, .15, 1.9), turn = lerp(.62, Math.PI, u), r = lerp(3.5 + Math.max(0, -scene3) * .25, 9.1, u);
      if (scene3 < 2.7) { eye.set(cx + Math.sin(turn) * r, lerp(.72, 4.1, u), cz - Math.cos(turn) * r); aim.set(lerp(cx, at.x, u), lerp(.22, .95, u), lerp(cz - .3, at.z - 6.2, u)); view.stage(1 - smoothstep(scene3, 1.7, 2.7), eye, aim, lerp(46, 55, u)); } else view.stage(0);
    } else if (mode === "portal" || mode === "done") {
      const u = shotTime; eye.set(0, now.y + lerp(4, 1.9, smoothstep(u, 0, 1.4)), now.z + lerp(9, -4, smoothstep(u, 0, 2.6)) - Math.max(0, u - 1.4) ** 2 * 7); aim.set(0, lerp(now.y + 1, space.hole.y, smoothstep(u, .2, 2.2) * .75), lerp(now.z - 6, space.hole.z, smoothstep(u, 0, 1.4))); view.stage(smoothstep(u, 0, .8), eye, aim, lerp(55, 74, smoothstep(u, .6, 3))); space.pull(Math.min(u, 3) * .7);
    } else view.stage(0);
    if (caught) view.jolt(dt * 3.4);
    view.update({ ...subject(), y: burning ? Math.max(at.y, melt) : at.y }, level, dt / slow(), t);

    if (!deep) lab.update(s, crack, dt); field.update(runner.clock, s, level);
    if (level === 3) metro.update(s); if (level === 4) volcano.update(s);
    for (const one of hazards) if (one.kind === "express" && level === 3 && Math.abs(one.at[2] - at.z) < 40) { const p = poseOf(one, runner.clock, pose); if (p.warn || p.on) sound.train(); }
    if (street.root.visible) street.update(t, s, caught ? 75 : 26);
    if (street.fire.visible) street.boil(s, (x, z) => { pool.throw(0, 3, x, .2, z, 4.5, .5); if (Math.abs(z - at.z) < 14 && random() < .2) sound.geyser(); }, i => geyserAt(geysers[i], t));
    if (inSpace) space.update(t, shatter, camera.position);
    pool.update(dt); if (paper.root.visible) paper.update(t); if (level === 1) screens.update(t, { lava: Math.max(0, melt + .55), time, chips: gold.filter(({ got }) => got).length, danger });
    sound.air(danger, burning ? 0 : flat, state === "glide", state === "surf", inSpace && scene3 > 0 ? 1 : 0, waving);
    listener.hud({ distance: mode === "portal" || mode === "done" ? 41268000 : distance(Math.max(far, 0)), danger: heatEdge, wash, gold: goldWash });
    stage.render(t, melt, at);
  }

  function frame(stamp: number) {
    if (!alive) return;
    const ms = last ? stamp - last : 16.7, dt = Math.min(ms / 1000, CONTROL.MAX_DELTA); last = stamp;
    if (ms < 100) stage.pace(ms);
    advance(dt); draw(dt);
  }
  // Kept apart so the checks can run the game without waiting for it.
  function advance(real: number) {
    const dt = real * slow(); if (mode === "caught") shotTime += real;
    clock += dt;
    if (level === 1 && crack < 7) { crack += dt; melt = damp(melt, crack > .9 ? 0 : -.55, 1.7, dt); } else if (level > 1) melt = 0;
    if (level === SPACE && mode !== "wake" && scene3 < 9) scene3 += dt;
    if (mode === "run" || mode === "wave" || mode === "caught") {
      spare += dt;
      let want = input(), under = mode;
      for (; spare >= tick && (mode === "run" || mode === "wave" || mode === "caught"); spare -= tick) {
        if (mode !== under) { under = mode; want = input(); }
        if (burning) { burning += tick; if (burning > .42) respawn(); continue; }
        before.set(runner.x, runner.y, runner.z); runner.step(want); now.set(runner.x, runner.y, runner.z); rules(tick);
      }
    } else if (mode === "wake") { input(); wake(dt); }
    else {
      shotTime += dt; wash = smoothstep(shotTime, 1.9, 2.5) * (1 - smoothstep(shotTime, 2.6, 3.6)); goldWash = true;
      if (mode === "portal" && shotTime > 2.5) { mode = "done"; const better = !record || time < record; if (better) record = time; listener.done({ level: SPACE, distance: 41268000, time, best: record, record: better }); }
    }
  }
  function draw(dt: number) { show(dt * slow(), mode === "run" || mode === "wave" || mode === "caught" ? spare / tick : 1); }

  restart(false);
  // Send everything to the card now, so that no doorway costs a frame later.
  const seen: [Object3D, boolean, boolean][] = []; scene.traverse(node => { seen.push([node, node.visible, node.frustumCulled]); node.visible = true; node.frustumCulled = false; });
  await gl.compileAsync(scene, camera);
  if (signal.aborted) { cleanup(); signal.throwIfAborted(); }
  stage.render(0, 0, at); seen.forEach(([node, visible, culled]) => { node.visible = visible; node.frustumCulled = culled; });
  listener.progress(1);
  gl.setAnimationLoop(frame);

  function cleanup() {
    if (!alive) return;
    alive = false; gl.setAnimationLoop(null); sound.dispose(); screens.dispose(); alex.dispose(); lava.dispose();
    scene.traverse(node => { if (node instanceof InstancedMesh) node.dispose(); if (node instanceof Mesh) { node.geometry.dispose(); for (const material of [node.material].flat()) { material.map?.dispose(); material.dispose(); } } });
    for (const { map, roughnessMap, normalMap } of Object.values(skins)) { map.dispose(); roughnessMap.dispose(); normalMap.dispose(); }
    stage.dispose();
  }
  return {
    restart() { sound.wake(); restart(); },
    wake() { sound.wake(); },
    key(code: string, down: boolean) { if (down) keys.add(code); else keys.delete(code); },
    release() { keys.clear(); stick.x = stick.z = 0; stick.jump = false; },
    steer(x: number, z: number) { stick.x = x; stick.z = z; },
    jump(down: boolean) { stick.jump = down; },
    look(dx: number, dy: number) { view.drag(dx, dy); },
    mute(value: boolean) { sound.mute(value); },
    pause(value: boolean) { last = 0; gl.setAnimationLoop(value ? null : frame); },
    get mode() { return mode; },
    // For the checks in scripts/ and for tuning by hand. Development only.
    inspect: process.env.NODE_ENV === "production" ? undefined : {
      runner, stage, view, platforms, bodies: dressed, alex, gold, scene, sheet, state: () => ({ mode, level, time, s: runner.s, crack, gap, scene3, falls, check, ratio: stage.ratio, calls: gl.info.render.calls, triangles: gl.info.render.triangles, state: runner.state }),
      hold(value: boolean) { gl.setAnimationLoop(value ? null : frame); last = 0; }, advance, draw,
      jumpTo(id: string) { const one = spot(id); crack = 8; melt = 0; mode = "run"; view.stage(0); announce(one.level); scene3 = one.level === SPACE ? 8 : 0; platforms.forEach(platform => platform.reset()); check = id; runner.place(id); far = runner.s; settle(); facing = Math.PI; alex.snap(facing); view.snap(subject(), one.level); },
    },
    dispose: cleanup,
  };
}
export type Game = Awaited<ReturnType<typeof createGame>>;
