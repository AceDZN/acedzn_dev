import { type Block, type Bump, type Draft, gorge, type Hazard, type Level, type Pivot, type Ramp, type River, type Spot } from "./course";

// Everything worth tuning about how he moves. Metres, seconds, milliseconds.
export const CONTROL = {
  STEP: 1 / 60, MAX_DELTA: .05,
  RUN_SPEED: 6.4, ACCEL: 45, DECEL: 65, AIR_CONTROL: .75,
  JUMP_VEL: 8.5, JUMP_CUT: .5, GRAVITY: 21, FALL_MULT: 1.6, APEX_SPEED: 1.5, APEX_MULT: .65, MAX_FALL: 17,
  COYOTE_MS: 130, BUFFER_MS: 130,
  // Help that nobody should notice.
  MANTLE_HEIGHT: .45, MANTLE_REACH: .34, MANTLE_MS: 110, EDGE_SHARE: .13, EDGE_MIN: .17,
  // Bends a jump that would miss, by a share of running speed. 0 turns it off.
  ASSIST_ACCEL: 9, ASSIST_MIN: .22, ASSIST_MAX: 1.05, ASSIST_CONE: .93,
  GLIDE_FALL_SPEED: 2.2, GLIDE_LAND_SPEED: 6, GLIDE_SPEED: 7.4, DRAFT_FALL_SPEED: .35,
  GRAB_RADIUS: 2.8, GRAB_HELD: 2.5, SWING_TOP: .95, SWING_PULL: 15, LAUNCH_UP: 7.4,
  SURF_SPEED: 10, SURF_ACCEL: 10, CARVE_SPEED: 7, CARVE_ACCEL: 24,
  // Rides against rocks: how springy, what counts as a crash, and how many it takes.
  BOUNCE: .45, CRASH_SPEED: 5, CRACKS: 3, MEND_S: 6,
  TRAIN_SPEED: 10.5, TRAIN_ACCEL: 5,
  // His own size, and what a swinging thing does to it.
  BODY: .27, TALL: 1.5, KNOCK: 6.2, KNOCK_UP: 4.6, STUN_MS: 380,
  // The last level only.
  SPACE_GRAVITY: .5,
} as const;
const C = CONTROL;
export const hands = 1.42;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

// Where a moving hazard is at a given moment, and how fast it goes. Off means
// harmless: a jet between two bursts.
export type Pose = { x: number; y: number; z: number; yaw: number; vx: number; vz: number; on: boolean; warn: number };
export function poseOf(h: Hazard, t: number, out: Pose): Pose {
  const { at: [x, y, z], move, period = 3, phase = 0, reach = 0 } = h, u = t / period + phase, a = u * Math.PI * 2, part = u - Math.floor(u);
  out.x = x; out.y = y; out.z = z; out.yaw = 0; out.vx = out.vz = 0; out.on = true; out.warn = 0;
  if (move === "slide") { out.x = x + reach * Math.sin(a); out.vx = reach * Math.PI * 2 / period * Math.cos(a); }
  else if (move === "swing") { const { drop = 4 } = h, angle = reach * Math.sin(a); out.x = x + Math.sin(angle) * drop; out.y = y + (1 - Math.cos(angle)) * drop; out.yaw = 0; out.vx = reach * Math.PI * 2 / period * Math.cos(a) * drop; }
  else if (move === "turn") out.yaw = a;
  // Down the line and away, then round again from the far end.
  else if (move === "rush") { const { share = 1 } = h, gone = Math.min(1, part / share); out.on = part < share; out.warn = part > .88 ? 1 : 0; out.z = z - reach + gone * reach * 2; out.vz = reach * 2 / period / share; if (h.rise) out.y = y + (part - .5) * -2 * h.rise; }
  else if (move === "pulse") { const { share = .4 } = h; out.on = part < share; out.warn = part > 1 - .3 ? (part - .7) / .3 : 0; }
  return out;
}

export class Platform {
  readonly spot: Spot & Partial<Pick<Block, "wall" | "on">>;
  x: number; y: number; z: number; yaw = 0;
  tiltX = 0; tiltZ: number;
  // Lids: their own speed. Bridges: how far they have come down, 0 to 1.
  vx = 0; vz = 0; fall = 0; riding = false;
  moved = { x: 0, y: 0, z: 0, yaw: 0 };
  load = 0;
  // Rides: cracks so far, and whether the ride has left the surface.
  hurt = 0; flying = false; parent?: Platform;
  // How far it has come, and how long it has been getting nowhere.
  best = 0; stalled = 0;
  private vy = 0; private spinX = 0; private spinZ = 0; private rode = 0; clock = 0;
  constructor(spot: Platform["spot"]) { this.spot = spot; [this.x, this.y, this.z] = spot.at; this.tiltZ = spot.slope ?? 0; }
  reset() {
    [this.x, this.y, this.z] = this.spot.at;
    this.tiltX = this.yaw = 0; this.tiltZ = this.spot.slope ?? 0; this.riding = false;
    this.vx = this.vy = this.vz = this.fall = this.spinX = this.spinZ = this.rode = this.load = this.hurt = this.stalled = 0; this.best = this.z; this.flying = false;
    Object.assign(this.moved, { x: 0, y: 0, z: 0, yaw: 0 });
  }
  get solid() { return this.hurt < C.CRACKS && (this.spot.react !== "bridge" || this.fall >= 1); }
  get broken() { return this.hurt >= C.CRACKS; }
  top(lx: number, lz: number) {
    const [w, d] = this.spot.size, { cone } = this.spot;
    if (cone) return this.y - Math.max(0, Math.hypot(lx, lz) - cone[0]) * cone[1];
    return this.y + this.tiltX * clamp(lx, -w / 2, w / 2) + this.tiltZ * clamp(lz, -d / 2, d / 2);
  }
  // How far a point is outside the top face. Zero or less is inside.
  outside(x: number, z: number) {
    const [w] = this.spot.size, dx = Math.abs(x - this.x), lz = z - this.z;
    return this.spot.round ? Math.hypot(dx, lz) - w / 2 : Math.max(dx - w / 2, this.far - lz, lz - this.near);
  }
  // Both ends of the flat top, from the middle of the model.
  get far() { return (this.spot.trim?.[0] ?? 0) - this.spot.size[1] / 2; }
  get near() { return this.spot.size[1] / 2 - (this.spot.trim?.[1] ?? 0); }
  // The landing area is a little larger than the thing itself.
  get margin() { return this.spot.rim ?? Math.min(.5, Math.max(C.EDGE_MIN, Math.min(...this.spot.size) * C.EDGE_SHARE / 2)); }
  hit(lx: number, lz: number, speed: number, vx: number) {
    const kick = Math.min(speed, 12), { react } = this.spot;
    if (react === "bounce") this.vy -= Math.max(4, kick * .6);
    else if (react === "wobble") { this.spinX -= lx * kick * 1.1 + vx * .08; this.spinZ -= lz * kick * 1.1; this.vy -= kick * .08; }
    else if (react === "sink" || react === "bob" || react === "surf") { this.vy -= kick * (react === "sink" ? .09 : .14); this.spinX -= lx * kick * .16; this.spinZ -= lz * kick * .16; }
  }
  // Rider's carve input only matters to a lid.
  update(dt: number, ridden: boolean, s: number, steer: number, around?: (platform: Platform, dt: number) => number, wait?: { x: number; z: number }) {
    const { react = "firm", at, slope = 0, until = 0 } = this.spot, { x, y, z, yaw } = this;
    this.clock += dt;
    this.load += ((ridden ? 1 : 0) - this.load) * Math.min(1, dt * 9);
    if (this.spot.bump) this.x = drift(this.spot.bump, this.clock);
    else if (react === "surf") {
      if (ridden) this.riding = true;
      if (this.riding && wait) {
        // He got off on to a rock: it comes alongside, and even back up.
        if (this.broken && this.y < at[1] - 1.6) { this.hurt = 0; this.x = wait.x; this.z = wait.z; this.vx = this.vz = 0; }
        const dx = wait.x - this.x, dz = wait.z - this.z, pull = Math.min(1, dt * 6);
        this.vx += (clamp(dx * 2.6, -6, 6) - this.vx) * pull; this.vz += (clamp(dz * 2.6, -6, 6) - this.vz) * pull;
        this.x += this.vx * dt; this.z += this.vz * dt; this.tiltX += -this.tiltX * Math.min(1, dt * 8); this.best = this.z; this.stalled = 0;
      } else if (this.riding) {
        // Brake in time to nudge the landing at the end of the lane.
        const left = this.z + until, want = left < 5 ? Math.max(0, left * 1.9) : C.SURF_SPEED;
        this.vz += clamp(-want - this.vz, -C.SURF_ACCEL * dt, 40 * dt);
        this.vx += clamp(steer * C.CARVE_SPEED - this.vx, -C.CARVE_ACCEL * dt, C.CARVE_ACCEL * dt);
        this.x += this.vx * dt; this.z += this.vz * dt;
        if (this.hurt && !this.broken) this.hurt = Math.max(0, this.hurt - dt / C.MEND_S);
        this.tiltX += (-this.vx * .03 + (this.hurt > .4 ? .03 * Math.sin(this.clock * 21) * this.hurt : 0) - this.tiltX) * Math.min(1, dt * 8);
      }
      const ramp = this.riding ? around?.(this, dt) ?? 0 : 0, rest = at[1] - .05 * this.load + .02 * Math.sin(this.clock * 7);
      if (ramp > 0 && at[1] + ramp >= this.y - .3) { this.vy = Math.max(0, (at[1] + ramp - this.y) / dt); this.vy = Math.min(this.vy, 9); this.y = at[1] + ramp; this.flying = true; this.tiltZ += (-.2 - this.tiltZ) * Math.min(1, dt * 14); }
      else if (this.flying) {
        this.vy -= C.GRAVITY * (this.spot.level === 5 ? C.SPACE_GRAVITY : 1) * dt; this.y += this.vy * dt; this.tiltZ += (this.vy * -.02 - this.tiltZ) * Math.min(1, dt * 5);
        if (this.y <= rest) { this.flying = false; this.vy *= .35; }
      } else {
        this.vy += ((rest - this.y) * 170 - this.vy * 13) * dt; this.y += this.vy * dt; this.tiltZ += -this.tiltZ * Math.min(1, dt * 6);
        if (this.broken) this.y -= dt * 2;
      }
    } else if (react === "train") {
      if (ridden) this.riding = true;
      if (this.riding) {
        const left = this.z + until, want = left < 12 ? Math.max(0, left * .9) : C.TRAIN_SPEED;
        this.vz += clamp(-want - this.vz, -C.TRAIN_ACCEL * dt, 14 * dt); if (left < .02) this.vz = 0;
        this.z += this.vz * dt; this.tiltX = Math.abs(this.vz) > .5 ? .006 * Math.sin(this.clock * 9) : 0;
      }
    } else if (this.parent) { this.x = at[0] + this.parent.x - this.parent.spot.at[0]; this.y = at[1] + this.parent.y - this.parent.spot.at[1]; this.z = at[2] + this.parent.z - this.parent.spot.at[2];
    } else if (react === "ferry") {
      const { sway = 1 } = this.spot, turn = Math.PI * 2 / 6, a = this.clock * turn;
      this.x = at[0] + sway * Math.sin(a); this.vx = sway * turn * Math.cos(a);
      this.y += (at[1] - .05 * this.load - this.y) * Math.min(1, dt * 10); this.tiltX = -.02 * Math.cos(a) * Math.sign(sway);
    } else if (react === "drop") {
      // Shivers when he steps on it, gives way a moment later, comes back.
      if (ridden || this.fall) this.fall += dt;
      const sunk = Math.max(0, this.fall - 1.1);
      this.y = this.fall > 4 ? Math.min(at[1], this.y + dt * 3) : at[1] - .03 * this.load - Math.min(1.9, sunk * sunk * 3);
      this.tiltX = this.fall && this.fall < 4 ? .02 * Math.sin(this.clock * 46) * Math.min(1, this.fall * 2) : 0;
      if (this.fall > 4 && this.y >= at[1]) this.fall = 0;
    } else if (react === "bridge") {
      if (this.fall || s > until) this.fall = Math.min(1, this.fall + dt / .8);
    } else if (react === "spin") this.yaw += dt * .32;
    else if (react !== "firm") {
      this.rode = clamp(this.rode + (ridden ? dt : -dt), 0, 3);
      const wobble = react === "wobble", bob = react === "bob", flap = react === "flap";
      const rest = at[1] - (react === "sink" ? .02 * this.load + .05 * this.rode : .05 * this.load) + (bob ? .035 * Math.sin(this.clock * 1.5 + at[0] * 9) : flap ? .16 * Math.sin(this.clock * 1.4) : 0);
      const lean = bob ? .02 * Math.sin(this.clock * 1.1 + at[2]) : flap ? .035 * Math.sin(this.clock * .9) : 0;
      this.vy += ((rest - this.y) * 170 - this.vy * (wobble ? 11 : react === "bounce" ? 7 : 15)) * dt;
      this.spinX += ((lean - this.tiltX) * 150 - this.spinX * (wobble ? 7 : 11)) * dt;
      this.spinZ += ((slope - this.tiltZ) * 150 - this.spinZ * (wobble ? 7 : 11)) * dt;
      this.y += this.vy * dt;
      this.tiltX = clamp(this.tiltX + this.spinX * dt, -.16, .16);
      this.tiltZ = clamp(this.tiltZ + this.spinZ * dt, slope - .16, slope + .16);
    }
    this.moved.x = this.x - x; this.moved.y = this.y - y; this.moved.z = this.z - z; this.moved.yaw = this.yaw - yaw;
  }
}

export type Input = { x: number; z: number; jump: boolean; glide?: boolean };
export type State = "run" | "air" | "glide" | "swing" | "surf" | "mantle";
type World = { platforms: Platform[]; pivots: readonly Pivot[]; drafts: readonly Draft[]; bumps: readonly Bump[]; lane: (s: number) => number; ramps?: readonly Ramp[]; rivers?: readonly River[]; hazards?: readonly Hazard[] };
// The middle of the way a ride takes, at any distance.
export const bend = (river: River, s: number) => { const u = clamp((s - river.from) / (river.to - river.from), 0, 1); return river.sway ? river.sway * Math.sin(u * Math.PI * 2 * (river.waves ?? 1)) * Math.min(1, u * 8, (1 - u) * 8) : 0; };
export const drift = (b: Bump, t: number) => b.x + (b.sway ? b.sway * Math.sin(t * Math.PI * 2 / (b.period ?? 4) + b.z) : 0);

// Gravity for one moment of a jump: soft at the top, heavy on the way down.
export const pull = (vy: number, scale: number) => C.GRAVITY * scale * (Math.abs(vy) < C.APEX_SPEED ? C.APEX_MULT : vy < 0 ? C.FALL_MULT : 1);
export function airtime(vy: number, drop: number, scale: number) {
  let y = 0, t = 0;
  while ((vy > 0 || y > -drop) && t < 5) { vy = Math.max(-C.MAX_FALL, vy - pull(vy, scale) * C.STEP); y += vy * C.STEP; t += C.STEP; }
  return t;
}

// Node runs this file as it is for the course check, so no parameter
// properties and nothing from three.js.
export class Runner {
  x = 0; y = 0; z = 0; vx = 0; vy = 0; vz = 0;
  state: State = "run";
  level: Level = 1;
  ground?: Platform; pivot?: Pivot;
  // Where a door or a lamp is in its swing.
  swing = { angle: 0, speed: 0, time: 0, fromX: 0, fromY: 0, fromZ: 0 };
  // Within reach of a pivot, for the glowing ring.
  near?: Pivot;
  airborne = 0;
  // Seconds since the start. Everything that moves by itself reads it.
  clock = 0;
  // The speed of the train he jumped from stays with him in the air.
  frame = 0; stun = 0;
  // The ride he hopped off. It stays below him, unless it hits something.
  private mount?: Platform;
  private safe = 0; private pose: Pose = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, on: true, warn: 0 };
  // What he last stood on.
  left?: Platform;
  private readonly world: World;
  private coyote = 0; private buffer = 0; private held = false; private rising = false;
  // Speed from a launch is kept until he steers or lands.
  private carried = false; private canGlide = false; private leap = false;
  private climb?: { platform: Platform; time: number; x: number; y: number; z: number; lx: number; lz: number };
  jumped?: () => void;
  landed?: (platform: Platform, speed: number) => void;
  grabbed?: (pivot: Pivot) => void;
  launched?: (pivot: Pivot) => void;
  bounced?: (platform: Platform) => void;
  // How hard, where, and whether it cracked.
  bumped?: (speed: number, x: number, z: number, crash: boolean) => void;
  knocked?: (hazard: Hazard) => void;
  bonked?: (platform: Platform) => void;
  stopped?: () => void;
  constructor(world: World) {
    this.world = world;
    for (const platform of world.platforms) if (platform.spot.on) platform.parent = world.platforms.find(({ spot }) => spot.id === platform.spot.on);
  }
  // Over the ground, whatever he stands on.
  get speedZ() { return this.vz + (this.ground?.spot.react === "train" ? this.ground.vz : this.frame); }
  get s() { return -this.z; }

  place(id: string) {
    const platform = this.world.platforms.find(({ spot }) => spot.id === id)!, { spot } = platform;
    const back = spot.react === "surf" || spot.round ? 0 : Math.max(0, spot.size[1] / 2 - 1.1);
    Object.assign(this, {
      x: platform.x, z: platform.z + back, y: platform.top(0, back), vx: 0, vy: 0, vz: 0, ground: platform, level: spot.level, state: spot.react === "surf" ? "surf" : "run",
      left: platform, pivot: undefined, near: undefined, climb: undefined, airborne: 0, coyote: 0, buffer: 0, held: true, rising: false, carried: false, canGlide: false, leap: false, frame: 0, stun: 0, safe: .8, mount: undefined,
    });
  }

  step(input: Input, dt = C.STEP) {
    const { platforms } = this.world, scale = this.level === 5 ? C.SPACE_GRAVITY : 1;
    this.clock += dt; this.stun = Math.max(0, this.stun - dt); this.safe = Math.max(0, this.safe - dt);
    if (this.stun) input = { x: 0, z: 0, jump: false };
    const wish = Math.hypot(input.x, input.z), unit = wish > 1 ? 1 / wish : 1, ix = input.x * unit, iz = input.z * unit;
    const pressed = input.jump && !this.held, released = !input.jump && this.held;
    this.held = input.jump;
    this.buffer = pressed ? C.BUFFER_MS / 1000 : Math.max(0, this.buffer - dt);
    for (const platform of platforms) {
      if (Math.abs(platform.z - this.z) > 45) continue;
      // An empty lid keeps going under him, so a hop lands where it began.
      const mine = platform === this.ground, surf = platform.spot.react === "surf", { left } = this;
      if (platform.spot.bump) platform.clock = this.clock;
      const chase = platform.riding && !mine && surf ? clamp((this.x - platform.x) * 1.6, -1, 1) : ix;
      platform.update(dt, mine, this.s, platform.riding ? chase : 0, surf ? this.course : undefined, surf && !mine && left?.spot.rest ? this.beside(left, platform) : undefined);
    }
    this.findPivot();

    if (this.climb) { this.vault(dt); return; }
    if (this.pivot) { this.hang(dt, pressed, released); return; }
    if (this.struck()) return;
    if (this.near && !this.ground && this.coyote <= 0) {
      const { distance } = this.toPivot(this.near);
      if (this.buffer || (input.jump && !this.leap && this.vy < 0 && distance < C.GRAB_HELD)) { this.grab(this.near); return; }
    }

    const { ground } = this, surfing = ground?.spot.react === "surf";
    if (ground && !surfing) {
      this.x += ground.moved.x; this.z += ground.moved.z + (ground.spot.belt ?? 0) * dt;
      if (ground.moved.yaw) { const c = Math.cos(ground.moved.yaw), s = Math.sin(ground.moved.yaw), dx = this.x - ground.x, dz = this.z - ground.z; this.x = ground.x + dx * c + dz * s; this.z = ground.z - dx * s + dz * c; }
    }

    // Glide: hold on after the top of a jump, or Shift at any time in the air.
    const wantsGlide = input.glide || (input.jump && this.canGlide);
    if (!ground && pressed) this.canGlide = true;
    if (!ground) this.state = wantsGlide && this.vy < .4 ? "glide" : "air";
    const gliding = this.state === "glide";

    if (surfing) {
      // Feet planted: the lid does the moving.
      this.state = "surf";
      this.vx = ground.vx; this.vz = ground.vz;
      const settle = 1 - Math.exp(-dt * 7);
      this.x += ground.moved.x + (ground.x - this.x) * settle; this.z += ground.moved.z + (ground.z - this.z) * settle;
    } else {
      const control = ground ? 1 : C.AIR_CONTROL, now = Math.hypot(this.vx, this.vz), along = wish > .05 ? (this.vx * ix + this.vz * iz) / (Math.hypot(ix, iz) || 1) : 0;
      // Extra speed from a launch is never braked by pushing the same way.
      const top = gliding ? this.world.drafts.find(d => d.speed && this.s > d.from && this.s < d.to - 5)?.speed ?? C.GLIDE_SPEED : !ground && along > C.RUN_SPEED ? along : C.RUN_SPEED;
      let tx = ix * top, tz = iz * top, rate = (wish > .05 && along >= 0 ? C.ACCEL : C.DECEL) * control;
      if (wish <= .05 && !ground && (this.carried || gliding)) { tx = this.vx; tz = this.vz; rate = 0; }
      if (this.carried && wish > .05) { rate = along > 0 ? 14 : 30; }
      const dx = tx - this.vx, dz = tz - this.vz, gap = Math.hypot(dx, dz);
      if (gap) { const change = Math.min(1, rate * dt / gap); this.vx += dx * change; this.vz += dz * change; }
      if (ground && wish <= .05 && now > 4.5 && Math.hypot(this.vx, this.vz) <= 4.5) this.stopped?.();
      if (!ground && wish > .05 && !this.frame) this.assist(ix, iz, scale, rate * dt, gliding);
      if (this.mount && !ground) {
        const { mount } = this, gap = mount.z - this.z;
        if (mount.broken || Math.abs(mount.vz - this.vz) > 3 || Math.abs(gap) > 1.6 || gliding) this.mount = undefined; else this.vz = mount.vz + gap * 3;
      }
      this.x += this.vx * dt; this.z += (this.vz + (ground ? 0 : this.frame)) * dt;
      this.shove();
    }
    // Running forwards he slides along the side of a roof instead of off it.
    // Pushing straight sideways still takes him over.
    if (ground && !surfing && !ground.spot.round && iz < -.3 && !ground.yaw && !this.stun) {
      const side = ground.spot.size[0] / 2 - .08, off = this.x - ground.x;
      if (Math.abs(off) > side && Math.abs(off) < side + .3 && Math.abs(this.z - ground.z) < ground.spot.size[1] / 2 && off * ix > 0 && Math.abs(ix) < .6) { this.x = ground.x + Math.sign(off) * side; this.vx = 0; }
    }
    const wide = this.world.lane(this.s);
    this.x = clamp(this.x, -wide, wide);
    // Banks and kerbs hold him as they hold the ride.
    const river = this.world.rivers?.find(one => this.s > one.from && this.s < one.to);
    const cliff = this.level === 4 ? this.world.rivers?.find(one => one.level === 4) : river?.level === 2 ? river : undefined;
    if (cliff && !surfing) { const middle = bend(cliff, this.s), room = (this.level === 4 ? gorge(this.s) : cliff.half) - C.BODY; if (this.x < middle - room) { this.x = middle - room; this.vx = Math.max(0, this.vx); } else if (this.x > middle + room) { this.x = middle + room; this.vx = Math.min(0, this.vx); } }

    if (this.ground) this.left = this.ground;
    this.coyote = this.ground ? C.COYOTE_MS / 1000 : Math.max(0, this.coyote - dt);
    if (this.buffer && this.coyote) {
      this.vy = C.JUMP_VEL; if (this.ground?.spot.react === "train") this.frame = this.ground.vz; else if (surfing && ground.flying) this.vy += Math.max(0, ground.moved.y / dt) * .5;
      this.buffer = this.coyote = 0;
      this.carried = surfing; this.mount = surfing && ground.z + (ground.spot.until ?? 0) > 5 ? ground : undefined; this.ground = undefined;
      this.rising = this.canGlide = this.leap = true; this.state = "air";
      this.jumped?.();
    }
    if (this.rising && !input.jump) { this.vy *= C.JUMP_CUT; this.rising = false; }
    if (this.vy <= 0) { this.rising = false; this.leap = false; }

    const before = this.y;
    if (this.ground) {
      const floor = this.ground;
      if (floor.outside(this.x, this.z) <= floor.margin && floor.solid) { this.y = floor.top(this.x - floor.x, this.z - floor.z); return this.hop(); }
      // Straight on to a neighbour of about the same height.
      const next = platforms.find(one => one !== floor && one.solid && one.outside(this.x, this.z) <= one.margin && Math.abs(one.top(this.x - one.x, this.z - one.z) - this.y) < .3);
      if (next?.spot.react === "bounce") { this.land(next, next.top(this.x - next.x, this.z - next.z), 3); return; }
      if (next) { this.ground = next; this.y = next.top(this.x - next.x, this.z - next.z); this.landed?.(next, 0); return; }
      if (floor.spot.react === "train") this.frame = floor.vz;
      this.ground = undefined; this.vy = 0; this.state = "air"; this.canGlide = false;
    }
    if (gliding) {
      const { s } = this, lifted = this.world.drafts.some(d => s > d.from - 1 && s < d.to + .6 && Math.abs(this.x - d.x) < d.width / 2);
      // Over something safe the hat sets him down instead of carrying him past.
      const over = this.world.platforms.some(one => one !== this.left && one.solid && one.outside(this.x, this.z) <= 0 && one.y < this.y && this.y - one.y < 7);
      const fall = -(over ? C.GLIDE_LAND_SPEED : lifted ? C.DRAFT_FALL_SPEED : C.GLIDE_FALL_SPEED * (scale < 1 ? .8 : 1));
      this.vy = this.vy < fall ? Math.min(fall, this.vy + 42 * dt) : Math.max(fall, this.vy - pull(this.vy, scale) * dt);
    } else this.vy = Math.max(-C.MAX_FALL, this.vy - pull(this.vy, scale) * dt);
    this.y += this.vy * dt;
    this.airborne += dt;
    this.settle(before);
  }

  // Would he miss? Then lean the jump towards the first thing he can still
  // reach by going a little slower, faster or to the side. A jump that already
  // ends somewhere safe is left alone.
  private assist(ix: number, iz: number, scale: number, budget: number, gliding: boolean) {
    let best: Platform | undefined, bx = 0, bz = 0, cost = Infinity;
    const fastest = Math.max(C.RUN_SPEED, Math.hypot(this.vx, this.vz)) * C.ASSIST_MAX;
    for (const platform of this.world.platforms) {
      if (!platform.solid || Math.abs(platform.z - this.z) > 16) continue;
      const time = gliding ? (this.y - platform.y) / C.GLIDE_FALL_SPEED : airtime(this.vy, this.y - platform.y, scale);
      if (time < .03) continue;
      if (platform.outside(this.x + this.vx * time, this.z + this.vz * time) <= 0) return;
      if (platform === this.left || platform.spot.part || platform.spot.rest && (this.mount || platform.spot.kind === "ramp")) continue;
      const [w, d] = platform.spot.size, rx = w * .3, rz = d * .3;
      // A ferry will have moved on by the time he gets there.
      const px = platform.x + (platform.spot.react === "ferry" ? platform.vx * Math.min(time, 1) : 0);
      const vx = (px + clamp(this.x + this.vx * time - px, -rx, rx) - this.x) / time, vz = (platform.z + clamp(this.z + this.vz * time - platform.z, -rz, rz) - this.z) / time, speed = Math.hypot(vx, vz);
      // Only where he is steering anyway, and only by a believable amount.
      // Right above it he may brake as hard as he needs to.
      const above = platform.outside(this.x, this.z) <= platform.margin;
      if (!above && (speed < C.RUN_SPEED * C.ASSIST_MIN || speed > fastest || vx * ix + vz * iz < speed * C.ASSIST_CONE * Math.hypot(ix, iz))) continue;
      const change = Math.hypot(vx - this.vx, vz - this.vz);
      if (change < cost) { cost = change; best = platform; bx = vx; bz = vz; }
    }
    if (!best) return;
    // Enough to hold its own against the stick, then a gentle pull.
    const step = Math.min(1, (budget + C.ASSIST_ACCEL * C.STEP) / (cost || 1));
    this.vx += (bx - this.vx) * step; this.vz += (bz - this.vz) * step;
  }

  // A geyser throws him up. He may open the hat at once.
  toss(speed: number) { this.ground = undefined; this.pivot = undefined; this.climb = undefined; this.vy = speed; this.state = "air"; this.canGlide = true; this.coyote = 0; this.rising = this.leap = false; }
  // Walking on to a lid starts it, and stepping off one ends the ride.
  private hop() { if (this.state !== "surf" && this.state !== "run") this.state = "run"; if (this.ground?.spot.react !== "surf") this.state = "run"; }

  private settle(before: number) {
    if (this.vy > 0) { this.reachUp(); return; }
    let floor: Platform | undefined, height = -Infinity;
    for (const platform of this.world.platforms) {
      if (!platform.solid || platform.outside(this.x, this.z) > platform.margin) continue;
      const top = platform.top(this.x - platform.x, this.z - platform.z);
      if (this.y <= top && before >= top - .12 && top > height) { floor = platform; height = top; }
    }
    if (!floor) { this.reachUp(); return; }
    this.land(floor, height, -this.vy);
  }
  private land(floor: Platform, height: number, speed: number) {
    if (this.frame) { this.vz += this.frame - (floor.spot.react === "train" || floor.parent ? floor.parent?.vz ?? floor.vz : 0); this.frame = 0; }
    this.mount = undefined; this.y = height; this.vy = 0; this.ground = floor; this.airborne = 0;
    this.carried = this.canGlide = this.leap = false;
    this.state = floor.spot.react === "surf" ? "surf" : "run";
    floor.hit(this.x - floor.x, this.z - floor.z, speed, this.vx);
    this.landed?.(floor, speed);
    if (floor.spot.react !== "bounce") return;
    // Thrown straight back up, with whatever speed he came in with.
    this.vy = floor.spot.power ?? 11; this.ground = undefined; this.left = floor; this.state = "air"; this.coyote = this.buffer = 0; this.rising = false;
    this.bounced?.(floor);
  }
  // Feet just under a rim, and heading for it: help him over.
  private reachUp() {
    if (this.vy > 2.5) return;
    for (const platform of this.world.platforms) {
      const out = platform.outside(this.x, this.z);
      if (!platform.solid || out > C.MANTLE_REACH + platform.margin || platform.spot.react === "surf" || platform.spot.part && platform.spot.wall) continue;
      const lx = this.x - platform.x, lz = this.z - platform.z, below = platform.top(lx, lz) - this.y;
      if (below <= 0 || below > C.MANTLE_HEIGHT + .06) continue;
      if (out > 0 && this.vx * -lx + this.vz * -lz <= 0) continue;
      const [w, d] = platform.spot.size, inset = Math.min(.3, w * .3, d * .3), reach = w / 2 - inset, l = Math.hypot(lx, lz) || 1;
      const round = platform.spot.round ? Math.min(1, reach / l) : 0;
      this.climb = { platform, time: 0, x: lx, y: this.y - platform.y, z: lz, lx: round ? lx * round : clamp(lx, -reach, reach), lz: round ? lz * round : clamp(lz, -d / 2 + inset, d / 2 - inset) };
      this.state = "mantle";
      return;
    }
  }
  private vault(dt: number) {
    const climb = this.climb!, { platform } = climb;
    climb.time += dt * 1000 / C.MANTLE_MS;
    const t = Math.min(1, climb.time), lx = mix(climb.x, climb.lx, ease(t)), lz = mix(climb.z, climb.lz, ease(t));
    this.x = platform.x + lx; this.z = platform.z + lz;
    this.y = mix(platform.y + climb.y, platform.top(lx, lz), 1 - (1 - t) ** 2);
    if (t < 1) return;
    this.climb = undefined;
    this.land(platform, platform.top(lx, lz), 2);
  }

  // Where the thing to hold is right now.
  handle(pivot: Pivot, angle = pivot.kind === "door" ? Math.PI : 0): [number, number, number] {
    const [x, y, z] = pivot.at;
    // A door handle travels from the near side, out into the gap, and round.
    return pivot.kind === "door" ? [x + Math.sin(angle) * pivot.reach, y, z - Math.cos(angle) * pivot.reach] : [x, y + pivot.reach * (1 - Math.cos(angle)), z - pivot.reach * Math.sin(angle)];
  }
  private toPivot(pivot: Pivot) {
    const [x, y, z] = this.handle(pivot);
    return { distance: Math.hypot(this.x - x, this.y + 1 - y, this.z - z), ahead: this.z - z };
  }
  private findPivot() {
    this.near = this.pivot ? undefined : this.world.pivots.find(pivot => { const { distance, ahead } = this.toPivot(pivot); return distance < C.GRAB_RADIUS && ahead > -1.5; });
  }
  private grab(pivot: Pivot) {
    this.pivot = pivot; this.state = "swing"; this.buffer = 0; this.ground = undefined; this.near = undefined;
    const back = (this.z - pivot.at[2]) / pivot.reach;
    this.swing = { angle: pivot.kind === "door" ? Math.PI : -clamp(Math.asin(clamp(back, -.4, .85)), -.2, 1), speed: Math.max(0, -this.vz) / pivot.reach, time: 0, fromX: this.x, fromY: this.y, fromZ: this.z };
    this.grabbed?.(pivot);
  }
  private hang(dt: number, pressed: boolean, released: boolean) {
    const pivot = this.pivot!, { swing } = this, door = pivot.kind === "door";
    swing.time += dt;
    let done: boolean;
    if (door) {
      // It swings open under his weight, all the way round to the far side.
      swing.speed = Math.min(4.6, swing.speed + 9 * dt);
      swing.angle -= swing.speed * dt;
      done = swing.angle < .95 || (swing.angle < 1.5 && (pressed || released));
    } else {
      // Always enough push for the far side of the arc.
      const k = C.SWING_PULL / pivot.reach, need = 2 * k * (Math.cos(swing.angle) - Math.cos(C.SWING_TOP + .25));
      swing.speed = Math.max(swing.speed - k * Math.sin(swing.angle) * dt, Math.sqrt(Math.max(.4, need)));
      swing.angle += swing.speed * dt;
      done = swing.angle > C.SWING_TOP || (swing.angle > .4 && (pressed || released));
    }
    const [hx, hy, hz] = this.handle(pivot, swing.angle), t = ease(Math.min(1, swing.time / .16)), x = this.x, z = this.z;
    this.x = mix(swing.fromX, hx, t); this.y = mix(swing.fromY, hy - hands, t); this.z = mix(swing.fromZ, hz, t);
    this.vx = (this.x - x) / dt; this.vz = (this.z - z) / dt;
    if (!done) return;
    // Let go: up, and exactly as fast as the next landing needs.
    const target = this.world.platforms.find(({ spot }) => spot.id === pivot.to)!, time = airtime(C.LAUNCH_UP, this.y - target.y, 1);
    this.vx = clamp((target.x - this.x) / time, -5, 5); this.vz = clamp((target.z - this.z) / time, -12, -2.5); this.vy = C.LAUNCH_UP;
    this.pivot = undefined; this.state = "air"; this.carried = true; this.canGlide = this.leap = this.rising = false; this.airborne = 0;
    this.launched?.(pivot);
  }

  // Where a ride waits for him: next to the rock he is on, on its roomier side.
  private beside(rock: Platform, ride: Platform) {
    const { x, z, spot: { size: [w] } } = rock, river = this.world.rivers?.find(one => -z > one.from - 6 && -z < one.to + 6), middle = river ? bend(river, -z) : 0;
    return { x: x + (x > middle ? -1 : 1) * (w / 2 + ride.spot.size[0] / 2 + .3), z: z - .3 };
  }

  // Everything a ride meets: banks, rocks and ramps. Returns the height of a
  // ramp under it.
  private course = (ride: Platform, dt: number) => {
    const s = -ride.z, half = ride.spot.size[0] / 2, river = this.world.rivers?.find(one => s > one.from - 6 && s < one.to + 6);
    if (river) {
      const middle = bend(river, s), off = ride.x - middle, room = river.half - half;
      if (Math.abs(off) > room) {
        const side = Math.sign(off), speed = Math.max(0, ride.vx * side);
        ride.x = middle + side * room; ride.vx = -side * Math.max(1.2, speed * C.BOUNCE);
        // Rubbing along the bank costs speed.
        if (ride.vz < -5) ride.vz += 26 * dt;
        this.bumped?.(1.5 + speed, ride.x + side * half, ride.z, false);
      }
    }
    // A long ride is two circles, so its nose counts too.
    const nose = Math.max(0, (ride.spot.size[1] - ride.spot.size[0]) / 2), waiting = ride !== this.ground && this.left?.spot.rest;
    if (ride.y < ride.spot.at[1] + .75) for (const rock of this.world.bumps) for (const end of nose ? [-nose, nose] : [0]) {
      if (Math.abs(rock.z - ride.z) > 5) continue;
      const dx = ride.x - drift(rock, this.clock), dz = ride.z + end - rock.z, reach = rock.r + half - .06, gap = Math.hypot(dx, dz) || .001;
      if (gap >= reach) continue;
      const nx = dx / gap, nz = dz / gap, into = -(ride.vx * nx + ride.vz * nz);
      ride.x += nx * (reach - gap); ride.z += nz * (reach - gap);
      // Pinned against the middle of it: slip off to the nearer side.
      if (Math.abs(nx) < .4 && Math.abs(ride.vz) < 1) ride.vx += (nx < 0 ? -1 : 1) * 16 * dt;
      if (into <= 0) continue;
      ride.vx += nx * into * (1 + C.BOUNCE); ride.vz += nz * into * (1 + C.BOUNCE);
      const crash = into > C.CRASH_SPEED && !waiting; if (crash) ride.hurt += 1;
      this.bumped?.(into, ride.x - nx * half, ride.z + end - nz * half, crash);
    }
    // Wedged in somewhere: kicked back out towards the middle, for another go.
    if (waiting) ride.stalled = 0; else if (ride.z < ride.best - .3) { ride.best = ride.z; ride.stalled = 0; } else if ((ride.stalled += dt) > 2.4) {
      const middle = river ? bend(river, s) : 0; ride.stalled = 0; ride.best = ride.z + 5; ride.vz = 9; ride.vx = clamp((middle - ride.x) * 2.4, -7, 7); this.bumped?.(4, ride.x, ride.z - half, false);
    }
    for (const ramp of this.world.ramps ?? []) {
      const along = (s + half * .5 - ramp.s) / ramp.length;
      if (along > 0 && along < 1 && Math.abs(ride.x - ramp.x) < ramp.width / 2 + half * .3) return ramp.rise * along;
    }
    return 0;
  };

  // Things with sides: he runs into them, and gets on top only by jumping.
  private shove() {
    for (const block of this.world.platforms) {
      const { spot } = block, wall = spot.wall ?? spot.sides;
      if (!wall || block === this.ground || !block.solid || Math.abs(block.z - this.z) > spot.size[1] / 2 + 1) continue;
      const lx = this.x - block.x, lz = this.z - block.z, [w] = block.spot.size, along = lz - (block.far + block.near) / 2, px = w / 2 + C.BODY - Math.abs(lx), pz = (block.near - block.far) / 2 + C.BODY - Math.abs(along), top = block.top(lx, lz);
      // Feet near the rim: he pulls himself up instead.
      if (px <= 0 || pz <= 0 || this.y > top - (spot.wall ? .12 : C.MANTLE_HEIGHT + .05) || this.y + C.TALL < top - wall) continue;
      if (spot.round) {
        const far = Math.hypot(lx, lz) || .01, deep = w / 2 + C.BODY - far; if (deep <= 0) continue;
        const nx = lx / far, nz = lz / far, into = -(this.vx * nx + this.vz * nz), out = Math.min(deep, .2); this.x += nx * out; this.z += nz * out;
        if (into > 0) { if (into > 4) this.bonked?.(block); this.vx += nx * into; this.vz += nz * into; }
        continue;
      }
      if (px < pz) { const side = Math.sign(lx) || 1; this.x += side * Math.min(px, .2); if (this.vx * side < 0) this.vx = 0; }
      else { const side = Math.sign(along) || 1, hard = -this.vz * side; this.z += side * Math.min(pz, .2); if (hard > 0) { if (hard > 4) this.bonked?.(block); this.vz = 0; } }
    }
  }

  // Swinging, sliding, spinning and rushing things throw him off his feet.
  private struck() {
    if (this.safe) return false;
    for (const hazard of this.world.hazards ?? []) {
      if (hazard.level !== this.level || Math.abs(hazard.at[2] - this.z) > 9 + (hazard.move === "rush" ? hazard.reach ?? 0 : 0)) continue;
      const p = poseOf(hazard, this.clock, this.pose);
      if (!p.on) continue;
      const [w, h, d] = hazard.size;
      if (this.y > p.y + h / 2 || this.y + C.TALL < p.y - h / 2) continue;
      const c = Math.cos(p.yaw), n = Math.sin(p.yaw), dx = this.x - p.x, dz = this.z - p.z, lx = dx * c - dz * n, lz = dx * n + dz * c;
      if (Math.abs(lx) > w / 2 + C.BODY || Math.abs(lz) > d / 2 + C.BODY) continue;
      // Away from it, and along with it.
      let kx = p.vx, kz = p.vz - this.speedZ * .6;
      if (hazard.move === "turn") { const spin = Math.PI * 2 / (hazard.period ?? 3); kx = dz * spin; kz = -dx * spin; }
      if (Math.hypot(kx, kz) < 1) { kx = dx; kz = dz + .5; }
      const l = Math.hypot(kx, kz) || 1;
      Object.assign(this, { vx: kx / l * C.KNOCK, vz: kz / l * C.KNOCK, vy: C.KNOCK_UP, ground: undefined, climb: undefined, state: "air", carried: true, rising: false, canGlide: false, leap: false, coyote: 0, buffer: 0, frame: 0, mount: undefined, stun: C.STUN_MS / 1000, safe: .9 });
      this.knocked?.(hazard);
      return true;
    }
    return false;
  }
}
