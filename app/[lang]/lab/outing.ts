import { Color, MathUtils, Matrix4, Quaternion, Raycaster, Vector2, Vector3, type PerspectiveCamera } from "three";
import type { Look, Machine, View } from "./prod-machine";
import { freshRig, type Part } from "./prod";
import { Squash, type SquashEvent } from "./squash";
import { SignalLock } from "./signal-lock";
import type { SignalStage } from "./signal-stage";
import type { SquashStage } from "./squash-stage";
import { bayFace, bayFronts, cabinetAt, type Pick } from "./corner-cabinet";

// There is a second corner in the room: a game bench with a cabinet that
// holds every game. The arcade page looks at the cabinet with Alex beside
// it, and a game moves in on the bench. Two reversible clocks drive him,
// the lights and the lens: one between the desk and the corner, and one
// between the cabinet and a game.
export type Game = "prod" | "squash" | "signal";
const { smoothstep, clamp, lerp } = MathUtils;

// The bench stands against the right hand wall, facing the desk.
export const benchAt = new Vector3(3.05, 0, .95);
export const benchYaw = -Math.PI / 2;
const axis = new Vector3(0, 1, 0);
export const onBenchAt = (x: number, y: number, z: number, to = new Vector3()) => to.set(x, y, z).applyAxisAngle(axis, benchYaw).add(benchAt);

const trip = 2;
type Shot = { eye: [number, number, number]; look: [number, number, number]; range: number; high: number; wide: number; at: number };
const page: Shot = { eye: [1.56, .84, 3.3], look: [1.56, .765, .3], range: 3, high: 1.06, wide: 2, at: .264 };
// The picture phones get has no panel beside it.
const still: Shot = { eye: [1.6, .84, 3.3], look: [1.6, .765, .3], range: 3, high: 1.02, wide: 1.25, at: .5 };

export class Outing {
  game?: Game;
  // Is the arcade page open?
  corner = false;
  playing = false;
  away = 0;
  near = 0;
  private arrived = false;
  // The shelf the visitor points at. Alex looks at it too.
  hot?: Pick;
  // Leaving faces left. On the way back he faces the desk.
  heading = -1;
  // Or he runs from the lava lamp. The camera stays behind, then dives into
  // the glass. Both clocks run back if the visitor changes their mind.
  fleeing = false;
  fled = 0;
  dive = 0;
  // Where he is off to: the lava, or the safe room.
  bound: "lava" | "mamad" = "lava";
  flee(on: boolean) { this.fleeing = on; this.heading = on ? -1 : 1; }
  // True once, as the dive begins.
  run(dt: number) {
    if (!this.fleeing && !this.fled) return false;
    const way = this.fleeing ? 1 : -1, dry = !this.dive;
    this.fled = clamp(this.fled + way * dt / 1.9, 0, 1);
    this.dive = clamp(this.dive + (this.fleeing && this.fled < .7 ? 0 : way) * dt / 1.35, 0, 1);
    return this.fleeing && dry && this.dive > 0;
  }
  plunge(camera: PerspectiveCamera, glass: Vector3) {
    const p = MathUtils.smootherstep(this.dive, 0, 1), near = p * p;
    this.gaze.copy(glass);
    this.quaternion.setFromRotationMatrix(this.facing.lookAt(camera.position, this.gaze, axis));
    camera.quaternion.slerp(this.quaternion, smoothstep(this.dive, 0, .7));
    this.stand.copy(camera.position).sub(glass).setLength(.075).add(glass);
    camera.position.lerp(this.stand, lerp(p, near, .4));
    // Over the rim of the mug.
    camera.position.y += .05 * Math.sin(Math.PI * p);
    camera.updateMatrixWorld();
  }
  // How bright the bench is. A game can switch its own lamp off.
  light = 1;
  glow = new Color("#7dffb8");
  glowPower = 1;
  mood = new Color(1, 1, 1);
  // The view the current game wants, in world space.
  eye = new Vector3(2, .7, .95);
  look = new Vector3(3, .5, .95);
  fov = 36;
  // The page writes these, the stage reads them every frame.
  view: View = { rig: freshRig(), since: 0, idle: 0 };
  turn: Look = { yaw: 0, pitch: .2 };
  heard: (event: SquashEvent) => void = () => {};
  squash = new Squash(event => this.heard(event));
  machine?: Machine;
  board?: SquashStage;
  signal = new SignalLock();
  receiver?: SignalStage;
  canvas?: HTMLCanvasElement;
  camera?: PerspectiveCamera;
  attach(set?: { machine?: Machine; board?: SquashStage; receiver?: SignalStage; canvas: HTMLCanvasElement; camera: PerspectiveCamera }) {
    this.machine = set?.machine;
    this.board = set?.board;
    this.receiver = set?.receiver;
    this.canvas = set?.canvas;
    this.camera = set?.camera;
  }
  show(view: Partial<View>) { Object.assign(this.view, view); }
  wait(seconds: number) { return this.view.idle += seconds; }
  tick(dt: number) { if (this.arrived) this.view.since += dt; }
  face(look: Look) { this.turn = look; }
  listen(heard?: (event: SquashEvent) => void) { this.heard = heard ?? (() => {}); }
  // The canvas also runs underneath the top bar. Its size never changes, so
  // nothing jumps when the bar slides away for a game.
  bar = 0;
  private ray = new Raycaster();
  private mouse = new Vector2();
  private quaternion = new Quaternion();
  private facing = new Matrix4();

  start(game: Game) {
    this.game = game;
    this.playing = true;
    this.arrived = false;
    this.heading = -1;
    this.light = 1;
    this.glowPower = 1;
    this.mood.set(1, 1, 1);
    // Straight from the desk there is no stop at the cabinet.
    if (!this.away) this.near = 1;
  }
  finish() {
    this.playing = false;
    this.heading = 1;
  }
  reset() {
    this.view = { rig: freshRig(), since: 0, idle: 0 };
    this.turn = { yaw: 0, pitch: .2 };
    this.game = undefined;
    this.playing = this.arrived = false;
  }
  // Open the page directly in the corner, without a trip from the desk.
  settle() { this.away = Number(this.corner || this.playing); this.near = Number(this.playing); }
  visit(corner: boolean) { this.corner = corner; if (!this.playing) this.heading = corner ? -1 : 1; }
  aimAt(pick?: Pick) { this.hot = pick; }
  setBar(height: number) { this.bar = height; }
  // Returns the end it has just reached.
  advance(dt: number, still: boolean, ready = true): "there" | "home" | undefined {
    const go = (from: number, to: number, seconds: number) => clamp(from + Math.sign(to - from) * (still ? 1 : Math.min(dt, .05) / seconds), Math.min(from, to), Math.max(from, to));
    if (this.playing) {
      this.away = go(this.away, 1, 3);
      this.near = go(this.near, 1, 1.9);
      if (this.arrived || this.away < 1 || this.near < 1) return;
      this.arrived = true;
      return "there";
    }
    const leaving = !!this.game;
    if (this.corner) {
      if (ready) this.away = go(this.away, 1, trip);
      this.near = go(this.near, 0, 1.9);
      if (!leaving || this.near) return;
    } else {
      this.away = go(this.away, 0, leaving ? 3 : trip);
      if (!leaving) this.near = go(this.near, 0, .8);
      if (this.away) return;
      this.near = 0;
      if (!leaving) return;
    }
    this.game = undefined;
    return "home";
  }
  // For a game he walks out first. For the arcade the camera leads.
  get leave() { return clamp(Math.max(this.away / .62, this.fled), 0, 1); }
  get pan() { return smoothstep(this.away, this.corner || !this.game ? .04 : .36, 1); }
  // Once the desk has left the frame its lights can move to the corner.
  get onBench() { return this.pan > .42; }
  // He is waiting at the cabinet, out of the way of the games.
  get beside() { return this.onBench && this.near < .5; }

  private aim(x: number, y: number) {
    if (!this.canvas || !this.camera) return;
    const area = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(this.mouse.set((x - area.left) / area.width * 2 - 1, 1 - (y - area.top) / area.height * 2), this.camera);
    return this.ray;
  }
  find(x: number, y: number): Part | undefined { const ray = this.aim(x, y); return ray && this.machine?.find(ray); }
  grab(x: number, y: number) { const ray = this.aim(x, y); return ray && this.receiver?.grab(ray); }
  point(x: number, y: number) { const ray = this.aim(x, y); if (ray) this.board?.aim(ray); }

  frame(camera: PerspectiveCamera, width: number, height: number) {
    const p = this.pan, inset = this.bar;
    if (!p && !inset) return;
    const m = camera.projectionMatrix.elements, { near, far } = camera, n = MathUtils.smootherstep(this.near, 0, 1), arc = 4 * n * (1 - n);
    const sides = [(m[8] - 1) / m[0], (m[8] + 1) / m[0], (m[9] + 1) / m[5], (m[9] - 1) / m[5]];
    sides[2] += (sides[2] - sides[3]) * inset / (height - inset);
    // The cabinet view leaves room for the panel, the bar, or neither on a phone still.
    const shot = this.shot, open = height - inset, high = shot.high / 2 / shot.range * Math.max(1, shot.wide * open / width), ratio = high / open;
    const from = [-shot.at * 2 * ratio * width, (1 - shot.at) * 2 * ratio * width, high + 2 * ratio * inset, -high];
    const tall = Math.tan(this.fov * Math.PI / 360), across = tall * width / height;
    const [left, right, top, bottom] = [-across, across, tall, -tall].map((game, i) => near * lerp(sides[i], lerp(from[i], game, n), p));
    // Look first, then walk over.
    const move = smoothstep(p, .12, 1), look = smoothstep(p, 0, .86);
    onBenchAt(...shot.eye, this.stand).lerp(this.eye, n);
    onBenchAt(...shot.look, this.gaze).lerp(this.look, n);
    this.stand.x -= .22 * arc;
    camera.position.lerp(this.stand, move);
    camera.position.y += .07 * Math.sin(Math.PI * move);
    this.quaternion.setFromRotationMatrix(this.facing.lookAt(this.stand, this.gaze, axis));
    camera.quaternion.slerp(this.quaternion, look);
    camera.projectionMatrix.makePerspective(left, right, top, bottom, near, far, camera.coordinateSystem);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }
  // The shelves are ordinary buttons in the page, laid over the cabinet once
  // the camera has settled in front of it.
  shelves?: HTMLElement;
  hang(shelves?: HTMLElement) { this.shelves = shelves; this.laid = ""; }
  private laid = "";
  private corners = new Vector3();
  lay(camera: PerspectiveCamera, width: number, height: number) {
    const set = this.shelves, open = this.corner && !this.playing && this.away === 1 && !this.near;
    const key = open ? [width, height, this.bar].join() : "";
    if (!set || key === this.laid) return;
    this.laid = key;
    set.hidden = !open;
    if (!open) return;
    bayFronts.forEach(({ edges: [left, right, bottom, top] }, i) => {
      const at = (x: number, y: number) => {
        const p = onBenchAt(cabinetAt.x + x, cabinetAt.y + y, cabinetAt.z + bayFace, this.corners).project(camera);
        return [(p.x + 1) * width / 2, (1 - p.y) * height / 2 - this.bar];
      };
      const [x, y] = at(left, top), [x2, y2] = at(right, bottom), { style } = set.children[i] as HTMLElement;
      style.left = x + "px"; style.top = y + "px"; style.width = x2 - x + "px"; style.height = y2 - y + "px";
    });
  }
  // Bench space. Height of the picture at that range, how wide it has to be
  // against that, and where its centre sits across the window.
  private shot: Shot = page;
  pose(portrait: boolean) { this.shot = portrait ? still : page; }
  private stand = new Vector3();
  private gaze = new Vector3();
}
