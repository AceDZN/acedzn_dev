// Plays the lava course without a renderer: node scripts/check-lava.mjs
// Every gap is tried from several take-off points and with late or early
// presses, then whole runs are played by a clumsy bot.
import { registerHooks } from "node:module";
registerHooks({ resolve: (name, context, next) => next(/^\.\/[a-z-]+$/.test(name) ? name + ".ts" : name, context) });
const base = "../app/[lang]/lava/engine/".replace("[", "%5B").replace("]", "%5D");
const { spots, pivots, drafts, bumps, lane, marks, geysers, geyserAt, geyserBeat } = await import(new URL(base + "course.ts", import.meta.url));
const { Platform, Runner, CONTROL: C } = await import(new URL(base + "physics.ts", import.meta.url));

const dt = C.STEP, problems = [];
const world = () => ({ platforms: spots.map(spot => new Platform(spot)), pivots, drafts, bumps, lane });
const fresh = id => { const w = world(), runner = new Runner(w); runner.place(id); return { runner, platforms: w.platforms }; };
const next = id => spots[spots.findIndex(spot => spot.id === id) + 1];
// What he last touched. A trampoline never counts as standing.
const last = runner => runner.ground ?? runner.left;
const spotNow = (runner, spot) => runner.world.platforms.find(one => one.spot === spot || one.spot.id === spot.id) ?? { x: spot.at[0] };
const floor = level => level === 3 ? -14 : 0;

// Aim for the next spot, jump some way before the edge, then do what the gap asks for.
function drive(runner, from, to, { early, hold, late = 0, wander = 0 }) {
  const edge = from.at[2] - from.size[1] / 2, exit = from.exit ?? "jump", left = runner.z - edge;
  const memory = runner.memory ??= {};
  if (memory.from !== from.id) Object.assign(runner.memory = {}, { from: from.id, pressed: 0, regrab: 0 });
  const m = runner.memory, aimX = spotNow(runner, to).x + wander, dx = aimX - runner.x, dz = to.at[2] - runner.z, l = Math.hypot(dx, dz) || 1;
  const input = { x: dx / l, z: dz / l, jump: false };
  if (runner.state === "surf") {
    // Carve round whatever is ahead.
    const rock = bumps.find(b => b.z < runner.z + .6 && b.z > runner.z - 5.5);
    input.x = Math.max(-1, Math.min(1, ((rock ? -Math.sign(rock.x) * .9 : 0) + wander - runner.x) * 1.5)); input.z = -1;
    if (runner.z < -from.until + .5 + early) m.pressed ||= 1;
    input.jump = !!m.pressed;
    return input;
  }
  if (runner.pivot || m.swung) { if (runner.pivot) m.swung = true; return runner.pivot ? { x: 0, z: -1, jump: false } : { x: 0, z: 0, jump: false }; }
  if (exit === "walk") return input;
  if (exit === "bounce") { if (Math.abs(dz) < to.size[1] * .25) input.z = 0; return input; }
  if (runner.ground && left < early) m.pressed ||= runner.clock ?? 1;
  if (m.pressed) {
    m.since = (m.since ?? 0) + dt;
    input.jump = exit === "glide" ? true : m.since < hold;
    if (exit === "swing") input.jump = m.since < .2 || (m.since > .38 + late && m.since < .5 + late);
    // Straight above it: stop pushing and drop.
    if (!runner.ground && exit !== "swing" && Math.abs(dz) < to.size[1] * .25) { input.z = 0; if (exit === "glide") input.jump = false; }
  }
  return input;
}

const rows = [];
for (const from of spots) {
  const to = next(from.id);
  if (!to || to.level !== from.level && from.id === "bus-e" || from.id === "portal") continue;
  let passed = 0, tried = 0;
  const surf = from.react === "surf", early = surf ? [.2, 1, 2] : from.size[1] < 1 ? [.05, .2, .35] : [.12, .45, .8];
  for (const e of early) for (const hold of [.32, .5]) for (const late of [-.08, 0, .14]) for (const wander of [-.25, .25]) {
    tried++;
    const { runner } = fresh(from.id); let done = false;
    if (from.react === "bounce") { Object.assign(runner, { y: runner.y + .6, ground: undefined, state: "air", vy: -3, vz: -C.RUN_SPEED, z: from.at[2] + from.size[1] * (.35 - e * .3), x: from.at[0] + wander }); }
    if (from.id === "hall-b" || from.id === "bridge") runner.place("hall-b");
    for (let t = 0; t < 12 && !done; t += dt) {
      const start = runner.ground?.spot.id === "bridge" ? spots.find(s => s.id === "bridge") : from;
      runner.step(drive(runner, start, next(start.id), { early: e, hold, late, wander }), dt);
      if (last(runner)?.spot.id === to.id) { done = true; passed++; }
      if (runner.y < floor(from.level)) break;
    }
  }
  rows.push([`${from.id} > ${to.id}`, from.exit ?? "jump", `${passed}/${tried}`]);
  if (passed < tried * .97) problems.push(`${from.id} > ${to.id}: only ${passed} of ${tried}`);
}
rows.forEach(row => console.log(row[0].padEnd(24), row[1].padEnd(7), row[2]));

// How far each move carries on the flat, against the widest gap that needs it.
function reach(level, glide) {
  const platform = { ...spots[0], id: "flat", at: [0, 0, 0], size: [2, 2], level }, runner = new Runner({ platforms: [new Platform(platform)], pivots: [], drafts: [], bumps: [], lane: () => 99 });
  runner.place("flat"); runner.z = -.9; runner.vz = -C.RUN_SPEED; runner.step({ x: 0, z: -1, jump: false }, dt);
  runner.y = runner.ground.y; const from = runner.z;
  for (let t = 0; t < 8; t += dt) { runner.step({ x: 0, z: -1, jump: glide || t < .5 }, dt); if (!runner.ground && runner.y <= 0) break; }
  if (!glide) return from - runner.z; return from - runner.z;
}
const widest = (level, kind) => Math.max(0, ...spots.filter(s => s.level === level && (s.exit ?? "jump") === kind && s.id !== "door").map(s => { const to = next(s.id); return to && to.level === level ? s.at[2] - s.size[1] / 2 - (to.at[2] + to.size[1] / 2) : 0; }));
for (const level of [1, 2, 3]) {
  const tap = reach(level, false), gap = widest(level, "jump"), far = widest(level, "glide");
  console.log(`level ${level}: widest jump ${gap.toFixed(1)}m of ${tap.toFixed(1)}m reach` + (far ? `, widest glide ${far.toFixed(1)}m` : ""));
  if (gap > tap * .8) problems.push(`level ${level}: a ${gap.toFixed(1)}m gap leaves too little of a ${tap.toFixed(1)}m jump`);
}

// Forgiveness.
const flat = () => { const p = { ...spots[0], id: "a", at: [0, 1, 0], size: [2, 4], level: 1 }; const r = new Runner({ platforms: [new Platform(p)], pivots: [], drafts: [], bumps: [], lane: () => 99 }); r.place("a"); return r; };
{ let count = 0; const r = flat(); r.jumped = () => count++; while (r.ground) r.step({ x: 0, z: -1, jump: false }); for (let i = 0; i < 6; i++) r.step({ x: 0, z: -1, jump: false }); r.step({ x: 0, z: -1, jump: true }); if (!count) problems.push("coyote time"); }
{ let count = 0; const r = flat(); r.jumped = () => count++; const still = jump => r.step({ x: 0, z: 0, jump }); still(false); still(true); still(false); while (r.vy > -4 || r.y > 1.28) still(false); still(true); for (let i = 0; i < 12; i++) still(true); if (count !== 2) problems.push("jump buffer"); }
{ const peak = n => { const r = flat(); let top = 0; r.step({ x: 0, z: 0, jump: false }); for (let i = 0; i < 80; i++) { r.step({ x: 0, z: 0, jump: i < n }); top = Math.max(top, r.y - 1); } return top; }; const [tap, full] = [peak(3), peak(40)]; console.log(`tap ${tap.toFixed(2)}m, hold ${full.toFixed(2)}m`); if (tap > full * .6) problems.push("variable height"); }
{ const r = flat(); Object.assign(r, { ground: undefined, state: "air", x: 0, y: .6, z: -2.4, vz: 3, vy: -2 }); for (let i = 0; i < 20; i++) r.step({ x: 0, z: 1, jump: false }); if (r.ground?.spot.id !== "a") problems.push("ledge mantle"); }
{ const r = flat(); r.z = 1.9; for (let i = 0; i < 20; i++) r.step({ x: 0, z: -1, jump: false }); const at = r.z; for (let i = 0; i < 20; i++) r.step({ x: 0, z: 0, jump: false }); console.log(`stops in ${(at - r.z).toFixed(2)}m`); if (at - r.z > .45) problems.push("slippery"); }

// A beginner: holds forward from start to finish, never brakes, and leans on
// Space for as long as the gap looks scary.
for (const hold of [.12, .25, .5, .9]) {
  const { runner, platforms } = fresh("desk"); let check = "desk", fell = 0, at = "", since = 9, won = false, t = 0; const where = [];
  for (; t < 300 && !won; t += dt) {
    if (last(runner) && last(runner).spot.id !== at) { at = last(runner).spot.id; if (last(runner).spot.check) check = at; }
    const from = spots.find(s => s.id === at) ?? spots[0], to = next(from.id) ?? from, exit = from.exit ?? "jump", edge = from.at[2] - from.size[1] / 2;
    if (at === "bus-e" && runner.s > marks.swallow - 1) { runner.place("couch"); continue; }
    if (runner.s > marks.portal) { won = true; break; }
    const surf = runner.state === "surf", rock = surf && bumps.find(b => b.z < runner.z + .6 && b.z > runner.z - 5.5), off = surf ? (rock ? -Math.sign(rock.x) * .9 : 0) - runner.x : spotNow(runner, to).x - runner.x;
    since += dt; if (runner.ground && since > .3 && exit !== "walk" && exit !== "bounce" && (surf ? runner.z < -from.until + .9 : runner.z - edge < Math.min(.5, from.size[1] * .4))) since = 0;
    const swing = exit === "swing" && !runner.pivot && !runner.ground;
    runner.step({ x: Math.abs(off) > .3 ? Math.sign(off) : 0, z: -1, jump: exit === "glide" ? since < 4 && !(runner.ground && since > .1) : swing ? since < hold || since > hold + .12 : since < hold }, dt);
    if (runner.y < floor(runner.level)) { fell++; where.push(at); platforms.forEach(p => p.reset()); runner.place(check); at = ""; since = 9; }
  }
  console.log(`beginner holding ${hold}s: ${won ? "arrived" : "stuck at " + at} in ${t.toFixed(0)}s, ${fell} falls ${where.slice(0, 9).join(" ")}`);
  if (!won) problems.push(`a beginner holding ${hold}s never arrives`);
  // A light tap is not meant to clear everything, but a normal press is.
  if (hold >= .25 && fell > 2) problems.push(`a beginner holding ${hold}s falls ${fell} times`);
}

// Whole runs, with a bot that mistimes everything a little.
let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const falls = [], times = [];
for (let run = 0; run < 12; run++) {
  const { runner, platforms } = fresh("desk"); let check = "desk", fell = 0, t = 0, plan, at = "", won = false; const where = [];
  for (; t < 340 && !won; t += dt) {
    let from = last(runner)?.spot ?? spots.find(s => s.id === at);
    if (last(runner) && from.id !== at) { at = from.id; if (from.check) check = at; plan = { early: .15 + random() * .7, hold: .3 + random() * .25, late: -.08 + random() * .24, wander: (random() - .5) * .6 }; runner.memory = undefined; }
    const to = next(from.id);
    if (from.id === "bus-e" && runner.s > marks.swallow - 1) { runner.place("couch"); continue; }
    if (runner.s > marks.portal) { won = true; break; }
    runner.step(drive(runner, from, to ?? { ...from, at: [0, 0, -marks.portal - 30] }, plan), dt);
    if (geysers.some(g => geyserAt(g, t) === 2 && Math.hypot(g.x - runner.x, g.z - runner.z) < geyserBeat.radius && runner.y < geyserBeat.height)) { runner.vy = Math.max(runner.vy, 8); runner.ground = undefined; }
    if (runner.y < floor(runner.level)) { fell++; where.push(at); platforms.forEach(p => p.reset()); runner.place(check); at = ""; plan = undefined; runner.memory = undefined; }
  }
  if (!won) problems.push(`run ${run} never arrived, stuck at ${at}`);
  falls.push(fell); times.push(t); if (fell) console.log(`run ${run} fell from ${where.slice(0, 6).join(", ")}`);
}
console.log(`12 clumsy runs: ${falls.join(" ")} falls, ${Math.min(...times).toFixed(0)} to ${Math.max(...times).toFixed(0)}s`);
console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "All good.");
process.exitCode = problems.length ? 1 : 0;
