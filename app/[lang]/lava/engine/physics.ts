import type { Draft, Level, Pivot, Spot } from "./course";

// Everything worth tuning about how he moves. Metres, seconds, milliseconds.
export const CONTROL = {
  STEP: 1 / 60, MAX_DELTA: .05,
  RUN_SPEED: 6.4, ACCEL: 45, DECEL: 65, AIR_CONTROL: .75,
  JUMP_VEL: 8.5, JUMP_CUT: .5, GRAVITY: 21, FALL_MULT: 1.6, APEX_SPEED: 1.5, APEX_MULT: .65, MAX_FALL: 17,
  COYOTE_MS: 130, BUFFER_MS: 130,
  // Help that nobody should notice.
  MANTLE_HEIGHT: .45, MANTLE_REACH: .34, MANTLE_MS: 110, EDGE_SHARE: .13, EDGE_MIN: .17,
  // Bends a jump that would miss, by a share of running speed. 0 turns it off.
  ASSIST_ACCEL: 34, ASSIST_MIN: .22, ASSIST_MAX: 1.12,
  GLIDE_FALL_SPEED: 2.2, GLIDE_LAND_SPEED: 6, GLIDE_SPEED: 7.4, DRAFT_FALL_SPEED: .35,
  GRAB_RADIUS: 2.8, GRAB_HELD: 2.5, SWING_TOP: .95, SWING_PULL: 15, LAUNCH_UP: 7.4,
  SURF_SPEED: 9.5, SURF_ACCEL: 11, CARVE_SPEED: 4.4, CARVE_ACCEL: 15,
  // Level 3 only.
  SPACE_GRAVITY: .5,
} as const;
const C = CONTROL;
export const hands = 1.42;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

export class Platform {
  readonly spot: Spot;
  x: number; y: number; z: number; yaw = 0;
  tiltX = 0; tiltZ: number;
  // Lids: their own speed. Bridges: how far they have come down, 0 to 1.
  vx = 0; vz = 0; fall = 0; riding = false;
  moved = { x: 0, y: 0, z: 0, yaw: 0 };
  load = 0;
  private vy = 0; private spinX = 0; private spinZ = 0; private rode = 0; private clock = 0;
  constructor(spot: Spot) { this.spot = spot; [this.x, this.y, this.z] = spot.at; this.tiltZ = spot.slope ?? 0; }
  reset() {
    [this.x, this.y, this.z] = this.spot.at;
    this.tiltX = this.yaw = 0; this.tiltZ = this.spot.slope ?? 0; this.riding = false;
    this.vx = this.vy = this.vz = this.fall = this.spinX = this.spinZ = this.rode = this.load = 0;
    Object.assign(this.moved, { x: 0, y: 0, z: 0, yaw: 0 });
  }
  get solid() { return this.spot.react !== "bridge" || this.fall >= 1; }
  top(lx: number, lz: number) {
    const [w, d] = this.spot.size;
    return this.y + this.tiltX * clamp(lx, -w / 2, w / 2) + this.tiltZ * clamp(lz, -d / 2, d / 2);
  }
  // How far a point is outside the top face. Zero or less is inside.
  outside(x: number, z: number) {
    const [w, d] = this.spot.size, dx = Math.abs(x - this.x), dz = Math.abs(z - this.z);
    return this.spot.round ? Math.hypot(dx, dz) - w / 2 : Math.max(dx - w / 2, dz - d / 2);
  }
  // The landing area is a little larger than the thing itself.
  get margin() { return Math.min(.5, Math.max(C.EDGE_MIN, Math.min(...this.spot.size) * C.EDGE_SHARE / 2)); }
  hit(lx: number, lz: number, speed: number, vx: number) {
    const kick = Math.min(speed, 12), { react } = this.spot;
    if (react === "bounce") this.vy -= Math.max(4, kick * .6);
    else if (react === "wobble") { this.spinX -= lx * kick * 1.1 + vx * .08; this.spinZ -= lz * kick * 1.1; this.vy -= kick * .08; }
    else if (react === "sink" || react === "bob" || react === "surf") { this.vy -= kick * (react === "sink" ? .09 : .14); this.spinX -= lx * kick * .16; this.spinZ -= lz * kick * .16; }
  }
  // Rider's carve input only matters to a lid.
  update(dt: number, ridden: boolean, s: number, steer: number, bumped?: (platform: Platform) => boolean) {
    const { react = "firm", at, slope = 0, until = 0 } = this.spot, { x, y, z, yaw } = this;
    this.clock += dt;
    this.load += ((ridden ? 1 : 0) - this.load) * Math.min(1, dt * 9);
    if (react === "surf") {
      if (ridden) this.riding = true;
      if (this.riding) {
        // Brake in time to nudge the landing at the end of the lane.
        const left = this.z + until, want = left < 5 ? Math.max(0, left * 1.9) : C.SURF_SPEED;
        this.vz += clamp(-want - this.vz, -C.SURF_ACCEL * dt, 40 * dt);
        this.vx += clamp(steer * C.CARVE_SPEED - this.vx, -C.CARVE_ACCEL * dt, C.CARVE_ACCEL * dt);
        this.x += this.vx * dt; this.z += this.vz * dt;
        if (Math.abs(this.x) > 2) { this.x = clamp(this.x, -2, 2); this.vx *= -.3; }
        bumped?.(this);
        this.tiltX += (-this.vx * .035 - this.tiltX) * Math.min(1, dt * 8);
      }
      this.vy += ((at[1] - .05 * this.load + .02 * Math.sin(this.clock * 7) - this.y) * 170 - this.vy * 13) * dt;
      this.y += this.vy * dt;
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
type Bump = { x: number; z: number; r: number };
type World = { platforms: Platform[]; pivots: readonly Pivot[]; drafts: readonly Draft[]; bumps: readonly Bump[]; lane: (s: number) => number };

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
  // What he last stood on.
  private left?: Platform;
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
  bumped?: () => void;
  stopped?: () => void;
  constructor(world: World) { this.world = world; }
  get s() { return -this.z; }

  place(id: string) {
    const platform = this.world.platforms.find(({ spot }) => spot.id === id)!, { spot } = platform;
    const back = spot.react === "surf" || spot.round ? 0 : Math.max(0, spot.size[1] / 2 - 1.1);
    Object.assign(this, {
      x: platform.x, z: platform.z + back, y: platform.top(0, back), vx: 0, vy: 0, vz: 0, ground: platform, level: spot.level, state: spot.react === "surf" ? "surf" : "run",
      left: platform, pivot: undefined, near: undefined, climb: undefined, airborne: 0, coyote: 0, buffer: 0, held: true, rising: false, carried: false, canGlide: false, leap: false,
    });
  }

  step(input: Input, dt = C.STEP) {
    const { platforms } = this.world, scale = this.level === 3 ? C.SPACE_GRAVITY : 1;
    const wish = Math.hypot(input.x, input.z), unit = wish > 1 ? 1 / wish : 1, ix = input.x * unit, iz = input.z * unit;
    const pressed = input.jump && !this.held, released = !input.jump && this.held;
    this.held = input.jump;
    this.buffer = pressed ? C.BUFFER_MS / 1000 : Math.max(0, this.buffer - dt);
    for (const platform of platforms) {
      if (Math.abs(platform.z - this.z) > 45) continue;
      // An empty lid keeps going under him, so a hop lands where it began.
      const mine = platform === this.ground, chase = platform.riding && !mine ? clamp((this.x - platform.x) * 1.6, -1, 1) : ix;
      platform.update(dt, mine, this.s, platform.riding ? chase : 0, platform.spot.react === "surf" ? this.glance : undefined);
    }
    this.findPivot();

    if (this.climb) { this.vault(dt); return; }
    if (this.pivot) { this.hang(dt, pressed, released); return; }
    if (this.near && !this.ground && this.coyote <= 0) {
      const { distance } = this.toPivot(this.near);
      if (this.buffer || (input.jump && !this.leap && this.vy < 0 && distance < C.GRAB_HELD)) { this.grab(this.near); return; }
    }

    const { ground } = this, surfing = ground?.spot.react === "surf";
    if (ground && !surfing) {
      this.x += ground.moved.x; this.z += ground.moved.z;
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
      if (!ground && wish > .05) this.assist(ix, iz, scale, rate * dt, gliding);
      this.x += this.vx * dt; this.z += this.vz * dt;
    }
    // Running forwards he slides along the side of a roof instead of off it.
    // Pushing straight sideways still takes him over.
    if (ground && !surfing && !ground.spot.round && iz < -.3 && !ground.yaw) {
      const side = ground.spot.size[0] / 2 - .08, off = this.x - ground.x;
      if (Math.abs(off) > side && Math.abs(off) < side + .3 && Math.abs(this.z - ground.z) < ground.spot.size[1] / 2 && off * ix > 0) { this.x = ground.x + Math.sign(off) * side; this.vx = 0; }
    }
    const wide = this.world.lane(this.s);
    this.x = clamp(this.x, -wide, wide);

    if (this.ground) this.left = this.ground;
    this.coyote = this.ground ? C.COYOTE_MS / 1000 : Math.max(0, this.coyote - dt);
    if (this.buffer && this.coyote) {
      this.vy = C.JUMP_VEL;
      this.buffer = this.coyote = 0;
      this.carried = surfing; this.ground = undefined;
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
      this.ground = undefined; this.vy = 0; this.state = "air"; this.canGlide = false;
    }
    if (gliding) {
      const { s } = this, lifted = this.world.drafts.some(d => s > d.from - 1 && s < d.to + .6 && Math.abs(this.x - d.x) < d.width / 2);
      // Over something safe the cape sets him down instead of carrying him past.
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
      if (platform === this.left) continue;
      const [w, d] = platform.spot.size, rx = w * .3, rz = d * .3;
      // A ferry will have moved on by the time he gets there.
      const px = platform.x + (platform.spot.react === "ferry" ? platform.vx * Math.min(time, 1) : 0);
      const vx = (px + clamp(this.x + this.vx * time - px, -rx, rx) - this.x) / time, vz = (platform.z + clamp(this.z + this.vz * time - platform.z, -rz, rz) - this.z) / time, speed = Math.hypot(vx, vz);
      // Only where he is steering anyway, and only by a believable amount.
      // Right above it he may brake as hard as he needs to.
      const above = platform.outside(this.x, this.z) <= platform.margin;
      if (!above && (speed < C.RUN_SPEED * C.ASSIST_MIN || speed > fastest || vx * ix + vz * iz < speed * .8)) continue;
      const change = Math.hypot(vx - this.vx, vz - this.vz);
      if (change < cost) { cost = change; best = platform; bx = vx; bz = vz; }
    }
    if (!best) return;
    // Enough to hold its own against the stick, then a gentle pull.
    const step = Math.min(1, (budget + C.ASSIST_ACCEL * C.STEP) / (cost || 1));
    this.vx += (bx - this.vx) * step; this.vz += (bz - this.vz) * step;
  }

  // A geyser throws him up. He may open the cape at once.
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
    this.y = height; this.vy = 0; this.ground = floor; this.airborne = 0;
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
      if (!platform.solid || out > C.MANTLE_REACH + platform.margin || platform.spot.react === "surf") continue;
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

  private glance = (lid: Platform) => {
    for (const { x, z, r } of this.world.bumps) {
      const dx = lid.x - x, dz = lid.z - z, reach = r + lid.spot.size[0] / 2 - .1, gap = Math.hypot(dx, dz);
      if (gap >= reach) continue;
      // Slide round it: pushed aside, never stopped.
      const side = Math.sign(dx) || 1;
      lid.x += side * Math.min(.14, reach - gap); lid.vx = side * 2.6;
      if (lid.vz < -6.5) { lid.vz = -6; this.bumped?.(); }
      return true;
    }
    return false;
  };
}
