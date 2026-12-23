import { Color, MathUtils, Matrix4, Quaternion, Raycaster, Vector2, Vector3, type PerspectiveCamera } from "three";
import type { Look, Machine, View } from "./prod-machine";
import { freshRig, type Part } from "./prod";
import { Squash, type SquashEvent } from "./squash";
import type { SquashStage } from "./squash-stage";

// Alex leaves his chair and the camera turns to the game bench in the corner
// of the same room. One reversible clock drives him, the lights and the lens.
export type Game = "prod" | "squash";
const { smoothstep, clamp, lerp } = MathUtils;
const seconds = 3;

// The bench stands against the right hand wall, facing the desk.
export const benchAt = new Vector3(3.05, 0, .95);
export const benchYaw = -Math.PI / 2;

export class Outing {
  game?: Game;
  clock = 0;
  // Leaving faces left. On the way back he faces the desk.
  heading = -1;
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
  canvas?: HTMLCanvasElement;
  camera?: PerspectiveCamera;
  attach(set?: { machine?: Machine; board?: SquashStage; canvas: HTMLCanvasElement; camera: PerspectiveCamera }) {
    this.machine = set?.machine;
    this.board = set?.board;
    this.canvas = set?.canvas;
    this.camera = set?.camera;
  }
  show(view: Partial<View>) { Object.assign(this.view, view); }
  wait(seconds: number) { return this.view.idle += seconds; }
  tick(dt: number) { if (this.clock === 1) this.view.since += dt; }
  face(look: Look) { this.turn = look; }
  listen(heard?: (event: SquashEvent) => void) { this.heard = heard ?? (() => {}); }
  // Height of the top bar the canvas grows into.
  bar = 0;
  evening = false;
  private ray = new Raycaster();
  private mouse = new Vector2();
  private bound = 0;
  private quaternion = new Quaternion();
  private facing = new Matrix4();
  private up = new Vector3(0, 1, 0);

  start(game: Game) {
    this.game = game;
    this.bound = 1;
    this.heading = -1;
    this.light = 1;
    this.glowPower = 1;
    this.mood.set(1, 1, 1);
  }
  finish() {
    this.bound = 0;
    this.heading = 1;
  }
  reset(bar = 0, evening = false) {
    this.bar = bar;
    this.evening = evening;
    this.view = { rig: freshRig(), since: 0, idle: 0 };
    this.turn = { yaw: 0, pitch: .2 };
    this.game = undefined;
    this.bound = this.clock = 0;
  }
  // Returns the end it has just reached.
  advance(dt: number, still: boolean): "there" | "home" | undefined {
    if (this.clock === this.bound) return;
    const step = still ? 1 : Math.min(dt, .05) / seconds;
    this.clock = clamp(this.clock + Math.sign(this.bound - this.clock) * step, 0, 1);
    if (this.clock !== this.bound) return;
    if (this.bound) return "there";
    this.game = undefined;
    return "home";
  }
  get leave() { return clamp(this.clock / .62, 0, 1); }
  get pan() { return smoothstep(this.clock, .36, 1); }
  // Once the desk has left the frame its lights can move to the bench.
  get onBench() { return this.pan > .42; }

  // The top bar slides away and the canvas grows into its place. Until the
  // turn starts, keep the picture exactly where it was.
  inset(height: number) { return this.bar && height > window.innerHeight - 2 ? this.bar : 0; }

  private aim(x: number, y: number) {
    if (!this.canvas || !this.camera) return;
    const area = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(this.mouse.set((x - area.left) / area.width * 2 - 1, 1 - (y - area.top) / area.height * 2), this.camera);
    return this.ray;
  }
  find(x: number, y: number): Part | undefined { const ray = this.aim(x, y); return ray && this.machine?.find(ray); }
  point(x: number, y: number) { const ray = this.aim(x, y); if (ray) this.board?.aim(ray); }

  frame(camera: PerspectiveCamera, width: number, height: number) {
    const p = this.pan, inset = this.inset(height);
    if (!p && !inset) return;
    const m = camera.projectionMatrix.elements, { near, far } = camera;
    const sides = [(m[8] - 1) / m[0], (m[8] + 1) / m[0], (m[9] + 1) / m[5], (m[9] - 1) / m[5]];
    sides[2] += (sides[2] - sides[3]) * inset / (height - inset);
    const high = Math.tan(this.fov * Math.PI / 360), wide = high * width / height;
    const [left, right, top, bottom] = [-wide, wide, high, -high].map((to, i) => near * lerp(sides[i], to, p));
    // Look first, then walk over.
    const move = smoothstep(p, .12, 1), look = smoothstep(p, 0, .86);
    camera.position.lerp(this.eye, move);
    camera.position.y += .07 * Math.sin(Math.PI * move);
    this.quaternion.setFromRotationMatrix(this.facing.lookAt(this.eye, this.look, this.up));
    camera.quaternion.slerp(this.quaternion, look);
    camera.projectionMatrix.makePerspective(left, right, top, bottom, near, far, camera.coordinateSystem);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }
}
