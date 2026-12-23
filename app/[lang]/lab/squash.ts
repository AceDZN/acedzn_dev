import type { Species } from "./insects";

// The rules of Bug Squash, in metres on the bench. No renderer in here, so a
// whole run can be simulated in a test.
export type SquashPhase = "ready" | "wave" | "break" | "won" | "lost";
export type Bug = {
  id: number; kind: Species; x: number; z: number; heading: number; hp: number; speed: number; size: number;
  stride: number; age: number; wobble: number; hurt: number; scared: number; fade: number; stun: number; brood: number;
};
export type Hit = { x: number; z: number; kind?: Species; dead?: boolean; power: number };
export type SquashEvent = "slam" | "squash" | "clank" | "bite" | "spare" | "oops" | "wave" | "hotfix" | "blink" | "won" | "lost";

export const waves = 6, fullCore = 5, hotfixAt = 8;
export const core = { x: 0, z: -.045, r: .052 };
const field = { x: .47, z: .27 };
// Parts too tall to climb: left, right, back and front edges. The beetles
// walk around these. Everything lower they simply climb.
const walls: [number, number, number, number][] = [[-.298, -.226, -.21, -.056], [-.214, -.062, -.21, -.034], [.163, .254, -.152, .028], [.186, .299, .077, .166]];
// Walking distance to the core from every centimetre of the bench, once.
// Going downhill on this map leads around any obstacle.
const cell = .01, cols = 111, rows = 57, left = -.55, back = -.22, girth = .027;
const far = new Float32Array(cols * rows).fill(1e6);
const inside = (x: number, z: number) => walls.some(([l, r, b, f]) => x > l - girth && x < r + girth && z > b - girth && z < f + girth);
{
  const start = Math.round((core.z - back) / cell) * cols + Math.round((core.x - left) / cell);
  far[start] = 0;
  const open = [start];
  while (open.length) {
    const at = open.shift()!, cx = at % cols, cz = Math.floor(at / cols);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx, z = cz + dz, next = z * cols + x, cost = far[at] + Math.hypot(dx, dz) * cell;
      if (x < 0 || z < 0 || x >= cols || z >= rows || cost >= far[next] - 1e-6 || inside(left + x * cell, back + z * cell)) continue;
      far[next] = cost;
      open.push(next);
    }
  }
}
function route(x: number, z: number) {
  const cx = Math.round((x - left) / cell), cz = Math.round((z - back) / cell);
  let least = 1e6, goal = { x: core.x, z: core.z };
  // Look a few cells ahead for a smooth path, but never across a wall.
  for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
    const gx = cx + dx, gz = cz + dz, reach = Math.hypot(dx, dz) * cell;
    if (gx < 0 || gz < 0 || gx >= cols || gz >= rows || reach < .02) continue;
    const cost = far[gz * cols + gx] + reach, tx = left + gx * cell, tz = back + gz * cell;
    if (cost < least - 1e-6 && !inside((x + tx) / 2, (z + tz) / 2)) { least = cost; goal = { x: tx, z: tz }; }
  }
  return Math.hypot(x - core.x, z - core.z) < .1 ? core : goal;
}
function outside(bug: { x: number; z: number }) {
  for (const [l, r, b, f] of walls) {
    const gaps = [bug.x - l + girth, r + girth - bug.x, bug.z - b + girth, f + girth - bug.z], least = Math.min(...gaps);
    if (least <= 0) continue;
    const side = gaps.indexOf(least);
    if (side < 2) bug.x += side ? least : -least; else bug.z += side > 2 ? least : -least;
  }
}
const kinds: Record<Species, { hp: number; speed: number; size: number; points: number }> = {
  scarab: { hp: 1, speed: .052, size: .062, points: 10 },
  runner: { hp: 1, speed: .118, size: .05, points: 20 },
  rhino: { hp: 3, speed: .034, size: .08, points: 40 },
  ghost: { hp: 1, speed: .05, size: .058, points: 50 },
  gold: { hp: 1, speed: .045, size: .06, points: 0 },
  stag: { hp: 9, speed: .021, size: .15, points: 300 },
};
const line = (wave: number): Species[] => {
  const list: Species[] = [];
  const add = (kind: Species, count: number) => { for (let i = 0; i < count; i++) list.push(kind); };
  add("scarab", 4 + wave * 2);
  if (wave > 1) add("runner", wave);
  if (wave > 1) add("gold", 1 + Math.floor(wave / 3));
  if (wave > 2) add("rhino", wave - 1);
  if (wave > 3) add("ghost", wave - 1);
  return list;
};

export class Squash {
  phase: SquashPhase = "ready";
  wave = 0;
  score = 0;
  combo = 0;
  best = 0;
  health = fullCore;
  charge = 0;
  squashed = 0;
  bugs: Bug[] = [];
  hits: Hit[] = [];
  aim = { x: 0, z: .12 };
  private queue: Species[] = [];
  private spawnIn = 0;
  private rest = 0;
  private since = 9;
  private serial = 0;
  private emit: (event: SquashEvent) => void;
  private random: () => number;
  constructor(emit: (event: SquashEvent) => void = () => {}, random = Math.random) {
    this.emit = emit;
    this.random = random;
  }

  clear() { this.phase = "ready"; this.bugs = []; }
  nudge(x: number, z: number) {
    this.aim.x = Math.max(-.46, Math.min(.46, this.aim.x + x));
    this.aim.z = Math.max(-.22, Math.min(.28, this.aim.z + z));
  }
  start() {
    Object.assign(this, { wave: 0, score: 0, combo: 0, best: 0, health: fullCore, charge: 0, squashed: 0, bugs: [], hits: [] });
    this.next();
  }
  private next() {
    this.wave++;
    this.phase = "break";
    this.rest = 2.1;
    this.queue = line(this.wave).map(kind => ({ kind, order: this.random() })).sort((a, b) => a.order - b.order).map(({ kind }) => kind);
    if (this.wave % 3 === 0) this.queue.splice(Math.floor(this.queue.length / 2), 0, "stag");
    this.emit("wave");
  }
  spawn(kind: Species, x?: number, z?: number) {
    const { hp, speed, size } = kinds[kind];
    if (x === undefined || z === undefined) {
      // Three open sides. The back edge belongs to the connectors.
      const side = this.random();
      if (side < .36) { x = -field.x; z = (this.random() - .4) * .42; }
      else if (side < .72) { x = field.x; z = (this.random() - .4) * .42; }
      else { x = (this.random() - .5) * .8; z = field.z; }
    }
    const pace = speed * (.88 + .24 * this.random()) * (1 + .045 * (this.wave - 1));
    this.bugs.push({ id: ++this.serial, kind, x, z, heading: Math.atan2(core.x - x, core.z - z), hp, speed: pace, size, stride: this.random() * 6, age: 0, wobble: this.random() * 6.3, hurt: 0, scared: 0, fade: 1, stun: 0, brood: 4 });
  }

  step(dt: number) {
    if (this.phase === "ready" || this.phase === "won" || this.phase === "lost") return;
    this.since += dt;
    if (this.combo && this.since > 2.4) this.combo = 0;
    if (this.phase === "break") {
      this.rest -= dt;
      if (this.rest > 0) return;
      this.phase = "wave";
      this.spawnIn = 0;
    }
    this.spawnIn -= dt;
    if (this.spawnIn <= 0 && this.queue.length) {
      this.spawn(this.queue.shift()!);
      this.spawnIn = Math.max(.42, 1.55 - .13 * this.wave) * (.7 + .6 * this.random());
    }
    for (const bug of [...this.bugs]) this.move(bug, dt);
    if (this.phase === "wave" && !this.queue.length && !this.bugs.length) {
      if (this.wave === waves) { this.phase = "won"; this.score += this.health * 100; this.emit("won"); }
      else this.next();
    }
  }
  private move(bug: Bug, dt: number) {
    bug.age += dt;
    bug.hurt = Math.max(0, bug.hurt - dt * 4);
    bug.stun = Math.max(0, bug.stun - dt);
    const near = Math.hypot(bug.x - this.aim.x, bug.z - this.aim.z);
    if (bug.kind === "ghost") {
      // It cannot be observed. Hover too long and it is somewhere else.
      bug.scared = near < .085 ? bug.scared + dt : Math.max(0, bug.scared - dt);
      if (bug.scared > .42) {
        const a = this.random() * 6.3, out = Math.max(.17, Math.hypot(bug.x - core.x, bug.z - core.z));
        bug.x = Math.max(-field.x, Math.min(field.x, core.x + Math.cos(a) * out));
        bug.z = Math.max(-.2, Math.min(field.z, core.z + Math.sin(a) * out));
        bug.scared = 0; bug.fade = 0;
        this.emit("blink");
      }
      bug.fade = Math.min(1, bug.fade + dt * 1.8);
    }
    if (bug.stun) return;
    if (bug.kind === "stag") {
      bug.brood -= dt;
      if (bug.brood < 0) { bug.brood = 4.4; for (const s of [-1, 1]) this.spawn("runner", bug.x + s * .07, bug.z + .03); }
    }
    const zig = bug.kind === "runner" ? .95 * Math.sin(bug.age * 5 + bug.wobble) : .34 * Math.sin(bug.age * 1.7 + bug.wobble);
    const goal = route(bug.x, bug.z);
    const want = Math.atan2(goal.x - bug.x, goal.z - bug.z) + zig;
    bug.heading += Math.atan2(Math.sin(want - bug.heading), Math.cos(want - bug.heading)) * Math.min(1, dt * 7);
    // Stop and sniff, the way real ones do.
    const pause = bug.kind === "runner" || bug.kind === "stag" ? 1 : Math.sin(bug.age * 1.1 + bug.wobble * 3) > .86 ? .1 : 1;
    const go = bug.speed * pause * dt;
    bug.x += Math.sin(bug.heading) * go;
    bug.z += Math.cos(bug.heading) * go;
    // Nobody walks through anybody.
    for (const other of this.bugs) {
      const gap = Math.hypot(bug.x - other.x, bug.z - other.z), room = (bug.size + other.size) * .42;
      if (other === bug || gap >= room || gap < 1e-5) continue;
      const push = Math.min(room - gap, dt * .09) / gap;
      bug.x += (bug.x - other.x) * push; bug.z += (bug.z - other.z) * push;
    }
    outside(bug);
    bug.stride += go / bug.size * 17;
    if (Math.hypot(bug.x - core.x, bug.z - core.z) > core.r + bug.size * .34) return;
    this.bugs.splice(this.bugs.indexOf(bug), 1);
    if (bug.kind === "gold") { this.health = Math.min(fullCore, this.health + 1); this.score += 100; this.emit("spare"); return; }
    this.hurt(bug.kind === "stag" ? 3 : 1);
    this.emit("bite");
  }
  private hurt(by: number) {
    this.health = Math.max(0, this.health - by);
    this.combo = 0;
    if (this.health) return;
    this.phase = "lost";
    this.emit("lost");
  }

  // The hammer lands. Returns nothing: the stage reads `hits`.
  slam(x: number, z: number) {
    const playing = this.phase === "wave" || this.phase === "break";
    const hot = playing && this.charge >= hotfixAt;
    const reach = hot ? .17 : .03;
    if (hot) { this.charge = 0; this.emit("hotfix"); }
    this.hits.push({ x, z, power: hot ? 1 : 0 });
    this.emit("slam");
    if (!playing) return;
    for (const bug of [...this.bugs]) {
      const gap = Math.hypot(bug.x - x, bug.z - z);
      if (gap > reach + bug.size * .42 || bug.kind === "gold" && hot) continue;
      if (bug.kind === "ghost" && bug.fade < .35) continue;
      bug.hp -= hot ? 3 : 1;
      if (bug.hp > 0) {
        bug.hurt = 1; bug.stun = .28;
        const away = Math.atan2(bug.x - x, bug.z - z);
        bug.x += Math.sin(away) * .014; bug.z += Math.cos(away) * .014;
        this.hits.push({ x: bug.x, z: bug.z, kind: bug.kind, power: 0 });
        this.emit("clank");
        continue;
      }
      this.bugs.splice(this.bugs.indexOf(bug), 1);
      this.hits.push({ x: bug.x, z: bug.z, kind: bug.kind, dead: true, power: 0 });
      if (bug.kind === "gold") { this.hurt(1); this.emit("oops"); if (this.phase as SquashPhase === "lost") return; continue; }
      this.combo++;
      this.since = 0;
      this.squashed++;
      this.charge = Math.min(hotfixAt, this.charge + 1);
      this.best = Math.max(this.best, this.combo);
      this.score += kinds[bug.kind].points * Math.min(5, 1 + Math.floor(this.combo / 4));
      this.emit("squash");
    }
  }
}
export const multiplier = (combo: number) => Math.min(5, 1 + Math.floor(combo / 4));
