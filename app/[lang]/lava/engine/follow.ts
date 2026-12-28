import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import { marks, type Level } from "./course";

const { clamp, damp, lerp } = MathUtils;
export type Subject = { x: number; y: number; z: number; vx: number; vy: number; vz: number; grounded: boolean; fast: boolean; heading?: number };
// How far the view may go from him before something solid is in between, 0 to 1.
type Clear = (from: Vector3, to: Vector3) => number;
type Frame = { distance: number; pitch: number; ahead: number; fov: number };
// Tight indoors, wide in the street, epic in space. He looks out over what
// comes next, so the aim is ahead of him rather than on him.
const frames: Record<Level, Frame> = { 1: { distance: 4.5, pitch: .36, ahead: 2.2, fov: 54 }, 2: { distance: 7, pitch: .33, ahead: 4.4, fov: 55 }, 3: { distance: 6.4, pitch: .34, ahead: 4, fov: 56 }, 4: { distance: 8, pitch: .36, ahead: 4.8, fov: 55 }, 5: { distance: 9.6, pitch: .32, ahead: 6.2, fov: 55 } };

// A camera on a spring. It leads him a little, leans into carves and lets the
// visitor look around by dragging. Sideways taps never make it whip.
export class Follow {
  yaw = 0; dragged = 0;
  private tilt = 0; private idle = 0;
  private heading = 0; private open = 1;
  clear?: Clear; side?: (s: number) => { middle: number; half: number };
  private frame = { ...frames[1] };
  private eye = new Vector3(); private speed = new Vector3(); private aim = new Vector3(); private want = new Vector3();
  private floor = 1; private roll = 0; private trauma = 0; private wide = 0; private leadX = 0;
  // A staged shot takes over by weight, 0 to 1.
  private shot = 0; private shotEye = new Vector3(); private shotAim = new Vector3(); private shotFov = 50; private look = new Vector3(); private shotFrom = new Vector3(); private shotNow = new Vector3();
  private readonly camera: PerspectiveCamera; private readonly still: boolean;
  constructor(camera: PerspectiveCamera, still: boolean) { this.camera = camera; this.still = still; }
  dip(amount: number) { if (!this.still) this.speed.y -= amount; }
  drag(dx: number, dy: number) { this.dragged = clamp(this.dragged - dx * .004, -1.1, 1.1); this.tilt = clamp(this.tilt + dy * .003, -.2, .5); this.idle = 0; }
  jolt(amount: number) { if (!this.still) this.trauma = Math.min(1, this.trauma + amount); }
  stage(weight: number, eye?: Vector3, aim?: Vector3, fov = 50) { this.shot = weight; if (eye) this.shotEye.copy(eye); if (aim) this.shotAim.copy(aim); this.shotFov = fov; }
  snap(s: Subject, level: Level) { this.frame = { ...frames[level] }; this.floor = s.y; this.dragged = this.tilt = this.leadX = 0; this.yaw = this.heading = s.heading ?? 0; this.open = 1; this.compose(s, level); this.eye.copy(this.want); this.speed.set(0, 0, 0); this.trauma = this.roll = this.wide = 0; }

  private compose(s: Subject, level: Level) {
    const { frame } = this, tall = clamp(1.15 / this.camera.aspect, 1, 1.6), distance = frame.distance * tall, pitch = frame.pitch + this.tilt, flat = Math.cos(pitch) * distance;
    this.want.set(s.x * .86 + this.leadX + Math.sin(this.yaw) * flat, this.floor + .9 + Math.sin(pitch) * distance, s.z + Math.cos(this.yaw) * flat);
    if (level === 1 && s.z > -marks.street - 1) { this.want.x = clamp(this.want.x, -3.2, 3.2); this.want.y = Math.min(this.want.y, 4); this.want.z = Math.min(this.want.z, 4.55); }
    // Inside the tunnel, and between the banks of the river.
    if (level === 3) { this.want.x = clamp(this.want.x, -4.6, 4.6); this.want.y = Math.min(this.want.y, 7.2); }
    if (level === 4 && this.side) { const { middle, half } = this.side(-this.want.z); this.want.x = clamp(this.want.x, middle - half - .3, middle + half + .3); }
    this.aim.set(s.x * .92 + this.leadX - Math.sin(this.yaw) * frame.ahead, this.floor + .95, s.z - Math.cos(this.yaw) * frame.ahead);
  }
  update(s: Subject, level: Level, dt: number, t: number) {
    const goal = frames[level], ease = 1 - Math.exp(-dt * 1.3);
    for (const key of ["distance", "pitch", "ahead", "fov"] as const) this.frame[key] += (goal[key] - this.frame[key]) * ease;
    // Let go of the view and it drifts back behind him.
    this.idle += dt; if (this.idle > 1.6 && Math.hypot(s.vx, s.vz) > 2) { this.dragged = damp(this.dragged, 0, 1.4, dt); this.tilt = damp(this.tilt, 0, 1.4, dt); }
    this.heading = damp(this.heading, s.heading ?? 0, 2.2, dt); this.yaw = damp(this.yaw, this.dragged + this.heading, 7, dt);
    // Follow the ground he stands on, not every hop.
    this.floor = damp(this.floor, s.grounded ? s.y : s.y < this.floor ? s.y : Math.max(this.floor, s.y - 1), s.grounded ? 5 : 8, dt);
    this.leadX = damp(this.leadX, clamp(s.vx * .1, -.5, .5), 1.8, dt);
    this.compose(s, level);
    // A little under critical damping: it settles rather than stops.
    const k = 78, c = 15.6, step = Math.min(dt, .033);
    // Keep up with steady speed, so the distance does not stretch.
    const drift = { x: 0, y: 0, z: s.vz * c / k * .82 };
    for (const axis of ["x", "y", "z"] as const) { this.speed[axis] += ((this.want[axis] + drift[axis] - this.eye[axis]) * k - this.speed[axis] * c) * step; this.eye[axis] += this.speed[axis] * step; }
    const { camera } = this;
    camera.position.copy(this.eye); this.look.copy(this.aim);
    if (this.shot > 0) { camera.position.lerp(this.shotEye, this.shot); this.look.lerp(this.shotAim, this.shot); }
    // Never look at him through a cupboard: come closer at once, and go back
    // slowly.
    if (this.clear) {
      this.shotFrom.set(s.x, s.y + 1.25, s.z); const free = this.shot > .5 ? 1 : this.clear(this.shotFrom, camera.position);
      this.open = free < this.open ? free : damp(this.open, free, 3, dt); if (this.open < .999) camera.position.lerpVectors(this.shotFrom, this.shotNow.copy(camera.position), this.open);
    }
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const shake = this.trauma * this.trauma;
    camera.position.x += shake * .09 * (Math.sin(t * 51) + .5 * Math.sin(t * 83 + 2)); camera.position.y += shake * .08 * (Math.sin(t * 63 + 1) + .5 * Math.sin(t * 97));
    camera.up.set(0, 1, 0); camera.lookAt(this.look);
    this.roll = damp(this.roll, this.still || this.shot > .5 ? 0 : clamp(-s.vx * (s.fast ? .0115 : .0035), -.05, .05), 5, dt);
    camera.rotateZ(this.roll + shake * .014 * Math.sin(t * 47));
    // Four degrees wider when he glides or surfs.
    this.wide = damp(this.wide, s.fast && !this.still ? 4 : 0, 4, dt);
    const fov = lerp(this.frame.fov + this.wide, this.shotFov, this.shot);
    if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
}
