// Plays the lava course without a renderer: node scripts/check-lava.mjs
// Add "gaps" or "runs" to do only half of it, and "trace <platform>" to follow
// one player over one gap. Three kinds of player: one who sees everything coming, one who mistimes it,
// and one who only holds forward and jumps. The first must always arrive, the
// second must arrive with some falls, the third must not get far.
import { registerHooks } from "node:module";
registerHooks({ resolve: (name, context, next) => next(/^\.\/[a-z-]+$/.test(name) ? name + ".ts" : name, context) });
const base = "../app/[lang]/lava/engine/".replace("[", "%5B").replace("]", "%5D");
const { spots, blocks, hazards, rivers, ramps, pivots, drafts, bumps, lane, marks, geysers, geyserAt, geyserBeat, perches, parts } = await import(new URL(base + "course.ts", import.meta.url));
const { Platform, Runner, poseOf, bend, drift, CONTROL: C } = await import(new URL(base + "physics.ts", import.meta.url));

const dt = C.STEP, problems = [], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const world = () => ({ platforms: [...spots, ...blocks, ...perches, ...parts].map(spot => new Platform(spot)), pivots, drafts, bumps, lane, hazards, rivers, ramps });
const fresh = (id, clock = 0) => { const w = world(), runner = new Runner(w); runner.clock = clock; for (const p of w.platforms) if (p.spot.react === "ferry") p.clock = clock; runner.place(id); return { runner, platforms: w.platforms }; };
const next = id => spots[spots.findIndex(spot => spot.id === id) + 1];
// On a rock beside the ride he still belongs to the ride.
const last = runner => { const on = runner.ground ?? runner.left; return on?.spot.rest ? runner.world.platforms.find(one => one.spot.react === "surf" && one.spot.level === on.spot.level) : on?.parent ?? on; };
const now = (runner, id) => runner.world.platforms.find(one => one.spot.id === id);
const floor = level => level === 5 ? -7 : 0;
const pose = { };

// Would he be hit, going from here at this speed for so long? Returns when.
function danger(runner, vx, vz, seconds, vy, skip = () => false) {
  const lift = runner.ground?.spot.react === "train" ? runner.ground.vz : 0;
  for (let t = .03; t < seconds; t += .04) {
    const x = runner.x + vx * t, z = runner.z + (vz + lift) * t, y = runner.y + (vy ? Math.max(-1, vy * t - 10 * t * t) : 0);
    for (const h of hazards) {
      if (h.level !== runner.level || Math.abs(h.at[2] - z) > 100 || skip(h)) continue;
      const p = poseOf(h, runner.clock + t, pose); if (!p.on) continue;
      const c = Math.cos(p.yaw), n = Math.sin(p.yaw), dx = x - p.x, dz = z - p.z, [w, hi, d] = h.size;
      if (y > p.y + hi / 2 || y + C.TALL < p.y - hi / 2) continue;
      if (Math.abs(dx * c - dz * n) < w / 2 + C.BODY + .12 && Math.abs(dx * n + dz * c) < d / 2 + C.BODY + .12) return { h, t };
    }
  }
}
const low = (runner, h) => h.at[1] + h.size[1] / 2 - runner.y < 1.2;

function ride(runner, from, plan, m) {
  const long = Math.max(0, from.size[1] - from.size[0]) / 2, lid = runner.ground, s = -lid.z, half = from.size[0] / 2, river = rivers.find(r => s > r.from - 6 && s < r.to + 6), speed = Math.max(4, -lid.vz);
  // Which way through is clear? Looked up metre by metre, from far to near.
  const cells = 33, room = river.half - half - .1, cell = room * 2 / (cells - 1), sight = Math.round(plan.sight ?? 15);
  if (!(m.plan > 0) || m.want === undefined) {
    m.plan = .07; let cost = new Float64Array(cells);
    const xs = Array.from({ length: cells }, (_, i) => -room + i * cell), firsts = [];
    for (let k = sight; k >= 1; k--) {
      const at = s + k, ramp = ramps.find(r => at > r.s - .5 && at < r.s + r.length + 5), mid = bend(river, at), step = bend(river, at + 1) - mid, hit = xs.map(u => {
        let price = Math.abs(u) * .01;
        if (ramp) return at < ramp.s + ramp.length ? Math.max(0, Math.abs(mid + u - ramp.x) - ramp.width / 2 + .3) * 9 : price;
        for (const rock of bumps) { const dz = Math.max(0, Math.abs(-rock.z - at) - long), reach = rock.r + half + .1; if (dz < reach && Math.hypot(mid + u - drift(rock, runner.clock + k / speed), dz) < reach) price += 40; }
        return price;
      });
      const nextCost = new Float64Array(cells), best = [];
      for (let i = 0; i < cells; i++) { let low = Infinity, pick = i; for (let j = 0; j < cells; j++) { const side = Math.abs(xs[j] - xs[i] + step); if (side > .5) continue; const c = cost[j] + side * .5; if (c < low) { low = c; pick = j; } } nextCost[i] = (low === Infinity ? cost[i] + 5 : low) + hit[i]; best[i] = pick; }
      cost = nextCost; firsts[k] = best;
    }
    // From where he is, follow the best line a few metres.
    let i = clamp(Math.round((lid.x - bend(river, s) + room) / cell), 0, cells - 1), low = Infinity; const from = i;
    for (let j = Math.max(0, from - 2); j <= Math.min(cells - 1, from + 2); j++) if (cost[j] + Math.abs(j - from) * .1 < low) { low = cost[j] + Math.abs(j - from) * .1; i = j; }
    const look = Math.min(3, sight - 1); for (let k = 1; k <= look; k++) i = firsts[k][i];
    m.want = bend(river, s + look + 1) + xs[i];
  }
  m.plan -= dt;
  const input = { x: clamp((m.want + plan.wander * .5 - lid.x) * 2.2, -1, 1), z: 0, jump: false };
  const bar = hazards.find(h => !h.move && h.level === runner.level && lid.z - h.at[2] > 0 && lid.z - h.at[2] < speed * (.33 + plan.late * .7));
  if (bar) m.hop = .3; if (m.hop > 0) { m.hop -= dt; input.jump = true; }
  if (runner.z < -from.until + .5 + plan.early * 1.5) input.jump = true;
  return input;
}

function drive(runner, from, to, plan) {
  if (runner.memory?.from !== from.id) runner.memory = { from: from.id, hop: 0 };
  const m = runner.memory, own = now(runner, from.id), goal = now(runner, to.id), exit = from.exit ?? "jump";
  if (runner.state === "surf" && runner.ground) return ride(runner, from, plan, m);
  const steer = (x, z, jump = false) => { const l = Math.hypot(x, z) || 1; return { x: x / Math.max(1, l), z: z / Math.max(1, l), jump }; };
  // Off on a rock: wait until the ride has come alongside, then hop back on.
  if (runner.left?.spot.rest) { const dx = own.x - runner.x, dz = own.z - runner.z, near = Math.hypot(dx, dz) < 3.2 && !own.broken && own.y > .2; m.wait = near ? (m.wait ?? 0) + dt : 0; return runner.ground ? near && m.wait > .3 ? steer(dx, dz, true) : steer(0, 0) : steer(dx * 2, dz * 2, false); }
  if (from.react === "surf" && own.riding && runner.z > -from.until + 2) { m.hop -= dt; return { x: clamp((own.x - runner.x) * 2, -1, 1), z: clamp((own.z - runner.z) * 2, -1, 1), jump: m.hop > 0 }; }
  if (runner.pivot || m.swung) { if (runner.pivot) m.swung = true; return { x: 0, z: runner.pivot ? -1 : 0, jump: false }; }
  const [w, d] = from.size, edge = own.z + own.far, left = runner.z - edge, air = C.RUN_SPEED * .8;
  const toX = goal.x + plan.wander, eta = Math.max(.2, (runner.z - goal.z) / 6);
  const meet = to.react === "ferry" ? to.at[0] + (to.sway ?? 1) * Math.sin((goal.clock + Math.min(1, eta)) * Math.PI / 3) : toX;

  if (!runner.ground) {
    // In the air: towards the middle of the next thing, and drop once there.
    m.air = (m.air ?? 0) + dt; m.wait = 0; m.hop = 0;
    if (m.train !== undefined) return steer(0, 0, m.air < .3);
    if (m.block !== undefined && last(runner)?.spot.id === from.id && m.leapt !== true) return steer(0, -1, m.air < .4);
    // Land on the rim of a thing with an arm on it, not under the arm.
    const rim = hazards.some(h => h.move === "turn" && Math.hypot(h.at[0] - to.at[0], h.at[2] - to.at[2]) < 1) ? to.size[1] / 2 - .8 : 0;
    const side = Math.abs(goal.x - own.x) > (w + to.size[0]) / 2 + 1 ? Math.max(0, to.size[1] / 2 - 1.2) : 0;
    const dx = meet - runner.x, dz = goal.z + rim + side - runner.z, near = Math.abs(dz) < (rim || side ? .35 : to.size[1] * .25), sideways = Math.abs(dx) < to.size[0] * .2;
    if (exit === "swing") return { x: 0, z: -1, jump: m.air < .18 || (m.air > .36 + plan.late && m.air < .5 + plan.late) };
    if (exit === "bounce") return steer(sideways ? 0 : dx, near ? 0 : dz);
    const push = steer(sideways ? 0 : dx, near ? 0 : dz);
    return { ...push, jump: exit === "glide" ? !(near && sideways) : m.air < plan.hold };
  }
  m.air = 0; m.block = undefined; m.train = undefined;
  // Around what stands in the way, or over it.
  let aim = clamp(meet, own.x - w / 2 + .35, own.x + w / 2 - .35);
  const piece = runner.ground;
  if (piece.spot.part && !piece.spot.wall && from.react !== "bounce") {
    // On a boot: hop up to the roof. On a bonnet: go from its far end.
    const behind = piece.z > own.z, ready = behind || runner.z - (piece.z + piece.far) < .35; m.wait = (m.wait ?? 0) + dt;
    return { ...steer(meet - runner.x, behind ? -2 : goal.z - runner.z), jump: ready && m.wait > .1 };
  }
  const mine = runner.world.platforms.filter(p => p.parent === own && !p.spot.part && p !== runner.ground && p.z < runner.z + p.spot.size[1] / 2 + .2);
  const block = mine.filter(p => runner.z - p.z < 3.4).sort((a, b) => b.z - a.z)[0];
  if (block) {
    const room = block.spot.size[0] / 2 + .42, sides = [block.x - room, block.x + room].filter(x => Math.abs(x - own.x) < w / 2 - .02).sort((a, b) => Math.abs(a - runner.x) - Math.abs(b - runner.x));
    if (sides.length) aim = sides[0]; else { aim = block.x; if (runner.z - block.z - block.spot.size[1] / 2 < .9) { m.block = 1; return steer(0, -1, true); } }
    if (sides.length && Math.abs(runner.x - aim) > .12 && runner.z - block.z - block.spot.size[1] / 2 < .55) return steer(Math.sign(aim - runner.x), 0);
  }
  const wide = Math.abs(goal.x - own.x) > (w + to.size[0]) / 2 + 1 ? Math.max(0, to.size[1] / 2 - 1.2) : 0;
  const moving = from.react === "train", train = moving && own.riding && (own.z + from.until > .6);
  if (train) {
    // Stay in the middle of the roof, dodge the signs, hop over the signals.
    const sign = hazards.find(h => h.kind === "sign" && h.level === runner.level && runner.z - h.at[2] > -.5 && runner.z - h.at[2] < 13), signal = hazards.find(h => h.kind === "signal" && runner.z - h.at[2] > 0 && runner.z - h.at[2] < 10.5 * (.36 + plan.late * .8));
    const side = sign ? -Math.sign(sign.at[0]) * .75 : -.5;
    if (signal || m.hop > 0) { m.hop = signal && !(m.hop > 0) ? .3 : m.hop - dt; m.train = 1; return steer((side - runner.x) * 2, 0, true); }
    return steer((own.x + side + plan.wander * .5 - runner.x) * 3, clamp((own.z + 1.4 - runner.z) * 1.2, -1, 1));
  }
  const dx = aim - runner.x, onward = steer(clamp(dx * 2.2, -1, 1), -1);
  const arm = danger(runner, onward.x * air, onward.z * air, .32 + plan.late * .5, 0, h => h.move !== "turn" && h.move);
  if (arm && low(runner, arm.h)) { m.block = 1; return { ...onward, jump: true }; }
  const spins = h => h.move === "turn" || !h.move;
  const soon = danger(runner, onward.x * 6, onward.z * 6, .62 - plan.nerve * .3, 0, spins);
  const jumpNow = exit !== "walk" && exit !== "bounce" && left < plan.early + .12;
  if (jumpNow || soon) {
    const lx = meet - runner.x, lz = Math.min(-1, goal.z + wide - runner.z), l = Math.hypot(lx, lz), hop = jumpNow && danger(runner, lx / l * 6.2, lz / l * 6.2, .95 - plan.nerve * .4, C.JUMP_VEL * .8, spins);
    const far = to.react === "ferry" && Math.abs(meet - clamp(runner.x, meet - to.size[0] / 2, meet + to.size[0] / 2)) > 1.3 - plan.nerve * -1;
    m.wait = (m.wait ?? 0) + dt;
    if ((soon || hop || far) && m.wait < 14) {
      // Not now. Step out of the way if it comes for him where he stands.
      const here = danger(runner, 0, 0, .5, 0, spins);
      return here ? steer(0, left < d - .5 ? 1 : 0) : steer(clamp(dx * 2.2, -1, 1), 0);
    }
  }
  if (jumpNow) { m.leapt = true; return { ...steer(meet - runner.x, goal.z + wide - runner.z), jump: true }; }
  return onward;
}

const human = (sloppy = 1) => ({ early: .12 + random() * .6 * sloppy, hold: .5 - random() * .24 * sloppy, late: (random() - .5) * .2 * sloppy, wander: (random() - .5) * .7 * sloppy, nerve: random() * .55 * sloppy, sight: 15 - 7 * random() * sloppy });
const straight = (runner, from, to) => {
  // Forward, always, with perfect timing at every edge.
  const own = now(runner, from.id), edge = own.z + own.far, exit = from.exit ?? "jump", m = runner.memory?.from === from.id ? runner.memory : runner.memory = { from: from.id, t: 0 };
  if (runner.ground && exit !== "walk" && exit !== "bounce" && (runner.state === "surf" ? runner.z < -from.until + .8 : runner.z - edge < .3)) m.go = true;
  if (m.go) m.t += dt;
  // The view turns part of the way towards what comes next, and forward with it.
  const goal = to.at, lean = runner.state === "surf" ? 0 : clamp(Math.atan2(runner.x - goal[0], Math.max(3, runner.z - goal[2])) * .24, -.3, .3);
  return { x: -Math.sin(lean), z: -Math.cos(lean), jump: !!m.go && (exit === "glide" ? true : exit === "swing" ? m.t < .2 || m.t > .4 && m.t < .55 : m.t < .5) };
};
if (process.argv[2] === "trace") {
  const from = spots.find(s => s.id === process.argv[3]), { runner } = fresh(from.id, 41.3), plan = human(.15);
  for (const name of ["bumped", "knocked", "jumped", "landed", "bonked"]) runner[name] = (a, b, c, d) => console.log("  ", name, a?.id ?? a?.spot?.id ?? a?.toFixed?.(1), d ?? "");
  for (let i = 0; i < 1500; i++) { runner.step(drive(runner, from, next(from.id), plan), dt); if (i % 12 === 0) console.log((i / 60).toFixed(1), runner.state, "s", runner.s.toFixed(1), "x", runner.x.toFixed(2), "y", runner.y.toFixed(2), "on", last(runner)?.spot.id, "lid", now(runner, from.id).x.toFixed(2), (-now(runner, from.id).z).toFixed(1)); if (runner.y < floor(from.level) || last(runner)?.spot.id === next(from.id).id) break; }
  process.exit(0);
}
const only = process.argv[2], rounds = 24, rows = [];
for (const from of only === "runs" ? [] : spots) {
  const to = next(from.id);
  if (!to || /bus-e|exit-hall|rim|portal/.test(from.id)) continue;
  const count = player => {
    let passed = 0;
    for (let i = 0; i < rounds; i++) {
      const { runner } = fresh(from.id, 40 + i * 1.37), plan = player === "sharp" ? human(.15) : human();
      if (from.react === "bounce") Object.assign(runner, { y: runner.y + .6, ground: undefined, state: "air", vy: -3, vz: -C.RUN_SPEED, z: from.at[2] + from.size[1] * .3 });
      if (from.id === "bridge") runner.place("hall-b");
      for (let t = 0; t < 34; t += dt) {
        const start = from.id === "bridge" && last(runner)?.spot.id !== "bridge" ? spots.find(s => s.id === "hall-b") : from;
        runner.step(player === "straight" ? straight(runner, start, next(start.id)) : drive(runner, start, next(start.id), plan), dt);
        if (last(runner)?.spot.id === to.id && (runner.ground || to.react === "bounce")) { passed++; break; }
        if (runner.y < floor(from.level)) break;
      }
    }
    return passed / rounds;
  };
  const [sharp, clumsy, forward] = ["sharp", "clumsy", "straight"].map(count); rows.push({ from, to, sharp, clumsy, forward });
  if (sharp < .75) problems.push(`${from.id} > ${to.id}: a careful player makes it only ${Math.round(sharp * 100)}% of the time`);
}
const pc = v => (Math.round(v * 100) + "%").padStart(5);
console.log("".padEnd(26), "careful clumsy forward-only"); rows.forEach(({ from, to, sharp, clumsy, forward }) => console.log(`${from.level} ${from.id} > ${to.id}`.padEnd(26), pc(sharp), " ", pc(clumsy), " ", pc(forward)));
for (const level of only === "runs" ? [] : [1, 2, 3, 4, 5]) {
  const own = rows.filter(r => r.from.level === level), odds = own.reduce((p, r) => p * r.forward, 1);
  console.log(`level ${level}: a clumsy player falls ${own.reduce((n, r) => n + 1 / Math.max(.05, r.clumsy) - 1, 0).toFixed(1)} times, forward-only gets through ${(odds * 100).toFixed(2)}%`);
  if (odds > .02) problems.push(`level ${level} can be finished by holding forward`);
}

// Forgiveness.
const flat = () => { const p = { ...spots[0], id: "a", at: [0, 1, 0], size: [2, 4], level: 1 }; const r = new Runner({ platforms: [new Platform(p)], pivots: [], drafts: [], bumps: [], lane: () => 99 }); r.place("a"); return r; };
{ let count = 0; const r = flat(); r.jumped = () => count++; while (r.ground) r.step({ x: 0, z: -1, jump: false }); for (let i = 0; i < 6; i++) r.step({ x: 0, z: -1, jump: false }); r.step({ x: 0, z: -1, jump: true }); if (!count) problems.push("coyote time"); }
{ let count = 0; const r = flat(); r.jumped = () => count++; const still = jump => r.step({ x: 0, z: 0, jump }); still(false); still(true); still(false); while (r.vy > -4 || r.y > 1.28) still(false); still(true); for (let i = 0; i < 12; i++) still(true); if (count !== 2) problems.push("jump buffer"); }
{ const peak = n => { const r = flat(); let top = 0; r.step({ x: 0, z: 0, jump: false }); for (let i = 0; i < 80; i++) { r.step({ x: 0, z: 0, jump: i < n }); top = Math.max(top, r.y - 1); } return top; }; const [tap, full] = [peak(3), peak(40)]; console.log(`tap ${tap.toFixed(2)}m, hold ${full.toFixed(2)}m`); if (tap > full * .6) problems.push("variable height"); }
{ const r = flat(); Object.assign(r, { ground: undefined, state: "air", x: 0, y: .6, z: -2.4, vz: 3, vy: -2 }); for (let i = 0; i < 20; i++) r.step({ x: 0, z: 1, jump: false }); if (r.ground?.spot.id !== "a") problems.push("ledge mantle"); }
{ const r = flat(); r.z = 1.9; for (let i = 0; i < 20; i++) r.step({ x: 0, z: -1, jump: false }); const at = r.z; for (let i = 0; i < 20; i++) r.step({ x: 0, z: 0, jump: false }); console.log(`stops in ${(at - r.z).toFixed(2)}m`); if (at - r.z > .45) problems.push("slippery"); }

// Nothing solid may be walked or fallen through.
if (only !== "runs") {
  const none = { x: 0, z: 0, jump: false }, rides = spots.filter(spot => spot.react === "surf");
  for (const rock of perches) { const river = rivers.find(({ level, from, to }) => level === rock.level && -rock.at[2] > from && -rock.at[2] < to); if (river && Math.abs(rock.at[0] - bend(river, -rock.at[2])) + rock.size[0] / 2 > river.half + .3) problems.push(`${rock.id} is in the bank, level ${rock.level} at ${-rock.at[2]}`); }
  let stood = 0, back = 0; const rocks = perches.filter(({ bump }) => bump);
  for (const rock of perches) {
    // Down on to the top of it, off a ride that is close by.
    const { runner } = fresh(rides.find(({ level }) => level === rock.level).id, 20), own = now(runner, rock.id), lid = runner.ground;
    lid.riding = true; lid.x = rock.at[0]; lid.z = rock.at[2] + 5; own.clock = runner.clock; if (rock.bump) own.x = drift(rock.bump, runner.clock);
    Object.assign(runner, { x: own.x, y: rock.at[1] + (rock.bump?.sway ? .2 : 1.2), z: rock.at[2], vx: 0, vz: 0, ground: undefined, state: "air" });
    for (let i = 0; i < 60; i++) runner.step(none, dt);
    if (runner.ground === own) stood++; else { problems.push(`falls through ${rock.id} (level ${rock.level})`); continue; }
    if (!rock.bump) continue;
    // The ride comes alongside, and he can hop back on it.
    for (let t = 0; t < 9 && runner.ground !== lid && runner.y > floor(rock.level); t += dt) runner.step(drive(runner, lid.spot, next(lid.spot.id), human(.1)), dt);
    if (runner.ground === lid) back++; else problems.push(`no way back on to the ride from ${rock.id} at ${rock.at[0]}, ${-rock.at[2]} (level ${rock.level})`);
  }
  let held = 0; const flat = parts.filter(({ wall, on }) => !wall && on && !/^(mattress|tarp)/.test(on));
  for (const one of flat) {
    const { runner } = fresh(spots.find(({ level }) => level === one.level).id, 20), own = now(runner, one.id), side = one.cone ? one.cone[0] + .8 : one.round ? one.size[0] / 2 - .2 : 0;
    Object.assign(runner, { left: own, x: own.x + side, z: own.z, y: own.top(side, 0) + .8, vx: 0, vz: 0, vy: 0, ground: undefined, state: "air" }); for (let i = 0; i < 40; i++) runner.step(none, dt);
    if (runner.ground === own) held++; else problems.push(`falls through ${one.id}`);
  }
  console.log(`stands on ${held} of ${flat.length} bonnets, boots, cabs and brims`);
  // Against the side of everything that reaches down into the melt.
  let inside = 0; const massive = [...spots, ...perches].filter(spot => spot.sides && !spot.react);
  for (const spot of massive) for (const way of [-1, 0, 1]) {
    const { runner } = fresh(spots.find(({ level }) => level === spot.level).id, 20), own = now(runner, spot.id), out = way ? spot.size[0] / 2 + 1.2 : 0;
    Object.assign(runner, { left: own, x: spot.at[0] + way * out, y: spot.at[1] - .3, z: spot.at[2] + (way ? 0 : spot.size[1] / 2 + 1.2), vx: -way * 6, vz: way ? 0 : -6, vy: 0, ground: undefined, state: "air" });
    for (let t = 0; t < 1 && !runner.ground && runner.y > floor(spot.level); t += dt) { runner.step({ x: -way, z: way ? 0 : -1, jump: false }, dt); if (runner.y < spot.at[1] - .6 && runner.y > spot.at[1] - spot.sides && own.outside(runner.x, runner.z) < -.05) { inside++; problems.push(`goes into the side of ${spot.id}`); break; } }
  }
  // The express never touches anybody who stands on a platform.
  let hit = 0; for (const id of ["quay-a", "quay-b", "quay-c"]) for (const side of [-1, 1]) { const { runner } = fresh(id), own = runner.ground, [w, d] = own.spot.size; runner.knocked = () => hit++;
    for (let along = -d / 2; along <= d / 2; along += 1.5) for (let t = 0; t < 7; t += .05) { Object.assign(runner, { x: own.x + side * (w / 2 + own.margin - .01), z: own.z + along, y: own.y, vx: 0, vz: 0, ground: own, state: "run", clock: t }); runner.step(none, dt); if (runner.ground !== own) runner.place(id); } }
  if (hit) problems.push(`the express hits him on the platform, ${hit} times`);
  console.log(`stands on ${stood} of ${perches.length} rocks and ramps, gets back on the ride from ${back} of ${rocks.length}, ${inside} sides let him in, ${hit} hits on a platform`);
}


// Whole runs, checkpoints and all.
const falls = [], times = [];
for (let run = 0; run < (only === "gaps" ? 0 : 8); run++) {
  const { runner, platforms } = fresh("desk"); let check = "desk", fell = 0, t = 0, plan = human(.7), at = "", won = false; const where = [], left = {};
  for (; t < 900 && !won; t += dt) {
    const from = last(runner)?.spot ?? spots.find(s => s.id === at);
    if (from.id !== at) { at = from.id; if (from.check) check = at; plan = human(.7); left[from.level] = t; }
    // The cuts between levels.
    if (at === "bus-e" && runner.s > marks.swallow - 1) { runner.place("quay-a"); continue; }
    if (at === "exit-hall" && runner.s > marks.blast) { runner.place("shore"); continue; }
    if (at === "rim" && runner.s > marks.erupt) { runner.place("couch"); continue; }
    if (at === "portal" && runner.s > marks.portal) { won = true; break; }
    const ahead = next(from.id);
    runner.step(drive(runner, from, ahead && !/bus-e|exit-hall|rim|portal/.test(from.id) ? ahead : from, plan), dt);
    if (runner.level !== 5 && geysers.some(g => geyserAt(g, t) === 2 && Math.hypot(g.x - runner.x, g.z - runner.z) < geyserBeat.radius && runner.y < geyserBeat.height - .5 && runner.vy < 6)) runner.toss(9.5);
    if (runner.y < floor(runner.level)) { fell++; where.push(at); platforms.forEach(p => p.reset()); runner.place(check); at = ""; runner.memory = undefined; plan = human(.7); }
  }
  if (!won) problems.push(`run ${run} never arrived, stuck at ${at}`);
  falls.push(fell); times.push(t); console.log(`run ${run}: ${won ? "arrived" : "stuck at " + at} in ${t.toFixed(0)}s, ${fell} falls: ${where.slice(0, 14).join(" ")}`);
}
console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "All good.");
process.exitCode = problems.length ? 1 : 0;
