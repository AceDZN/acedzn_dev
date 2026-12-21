import { MathUtils, Quaternion, Vector3, type PerspectiveCamera } from "three";
import { rooms, type Room } from "./rooms";

const { smoothstep, lerp } = MathUtils;

// Camera, rig, mechanism and scenery share one clock. A new destination
// can interrupt a move at any point, including a browser back gesture.
export class Travel {
  phase = 1;
  // World-space anchor for the stool while the host changes seats.
  hips = new Vector3();
  leftAnkle = new Vector3();
  rightAnkle = new Vector3();
  // Shared furniture stays put between stations that use the same set.
  weights = { archive: 0, resume: 0, notes: 0, contact: 0 };
  private start = { ...this.weights };

  get wide() {
    const { archive, resume, notes, contact } = this.weights;
    return MathUtils.clamp(archive + resume + notes + contact, 0, 1);
  }

  // Leave space for the far foot to swing around the end of the desk.
  // The equipment riding on that leaf must follow the same displacement.
  get clearance() {
    const { notes, archive, resume } = this.weights;
    // In the two library poses the sneaker sweeps in front of the desk.
    // Only the other approaches pass through the edge of the tabletop.
    const need = 1 - smoothstep(notes + archive + resume, .92, 1);
    const opening = 1 - Math.max(0, 1 - notes / .25) ** 2;
    return .319 * need * opening * (1 - smoothstep(notes, .57, .952));
  }

  serial = 0;
  private dolly = 0;
  private startDolly = 0;
  private direction = 1;
  private position = new Vector3();
  private rotation = new Quaternion();
  private focus = new Vector3();
  private fov = 0;
  private shift = 0;
  private rise = 0;
  private room?: Room;

  constructor(room?: Room) {
    this.room = room;
    if (room) this.weights[room] = 1;
  }

  advance(camera: PerspectiveCamera, room: Room | undefined, reduced: boolean, dt: number) {
    const changed = room !== this.room;
    if (changed) {
      Object.assign(this.start, this.weights);
      this.startDolly = this.dolly;
      this.position.copy(camera.position);
      this.rotation.copy(camera.quaternion);
      this.fov = camera.fov;
      this.shift = camera.view?.enabled ? camera.view.offsetX / camera.view.fullWidth : 0;
      this.rise = camera.view?.enabled ? camera.view.offsetY / camera.view.fullHeight : 0;
      this.direction = !room || (this.room && rooms.indexOf(room) < rooms.indexOf(this.room)) ? -1 : 1;
      this.room = room;
      this.serial++;
      this.phase = reduced ? 1 : 0;
    } else if (this.phase < 1) {
      this.phase = reduced ? 1 : Math.min(1, this.phase + Math.min(.06, dt) / 1.35);
    } else return false;
    // Lead the hip lift (.055) slightly when the shoe has to cross the leaf.
    const stepping = room === "notes" || this.start.notes > 0;
    const t = smoothstep(this.phase, stepping ? .045 : .08, .82);
    for (const key of rooms) this.weights[key] = lerp(this.start[key], Number(room === key), t);
    return changed;
  }

  frame(camera: PerspectiveCamera, width: number, height: number) {
    if (this.phase === 1) {
      this.dolly = 0;
      return;
    }
    const t = smoothstep(this.phase, 0, 1);
    // Track the action at its own height. Skim the desk on the way to the
    // printer, tilt up to the board, arc around the screen or meet the wave.
    const printer = this.room === "resume";
    const board = this.room === "notes";
    const tape = this.room === "archive";
    const wave = this.room === "contact";
    const { notes, contact } = this.weights;
    // Follow the face while the knee clears the desk. Widen again just
    // as the foot comes down, keeping the hand and greeting in frame.
    const passingDesk = !this.room || board || wave;
    const sharedSeat = (printer || tape) && this.start.archive + this.start.resume > .99;
    // Clear the centre column before the résumé text enters.
    // A redirected shot already contains some of the previous dolly.
    // Only use the remaining travel so successive turns cannot compound.
    const path = sharedSeat ? smoothstep(this.phase, 0, .798) : t;
    const close = 4 * path * (1 - path);
    const inherited = this.startDolly * (1 - t);
    const arc = close * (1 - inherited);
    this.dolly = inherited + arc;
    const glide = this.direction * arc;
    const wide = this.wide;
    const x = -.429 * wide - .145 * notes - .099 * contact;
    const y = .513 + .097 * wide + .028 * contact - .006 * notes;
    camera.position.lerp(this.position, 1 - t);
    // Between the two seated shots follow Alex's glance as the deck
    // changes. Hold the portrait framing until the incoming gear lands.
    if (sharedSeat) {
      camera.position.x -= (.367 - this.direction * .054) * arc;
      camera.position.y += .05 * arc;
      camera.position.z -= .264 * arc;
    } else {
      camera.position.x += glide * .084 + (printer ? -.144 : tape ? -.283 : -.115) * arc;
      camera.position.y += (printer ? .181 : board ? -.058 : wave ? .071 : .107) * arc;
      camera.position.z -= (tape ? .39 : .234) * arc;
    }
    camera.quaternion.slerp(this.rotation, 1 - t);
    const lead = printer ? .256 : board || tape ? .286 : wave ? .323 : .042;
    const rise = printer ? -.017 : tape ? .055 : wave ? -.077 : -.015;
    if (sharedSeat) this.focus.set(-.234,.657,.111);
    else if (passingDesk) this.focus.set(x + lead * wide - .095, y + rise + .06, .08);
    else this.focus.set(x + lead * wide, y + rise, .04);
    if (camera.rotation.order !== "YXZ") camera.rotation.reorder("YXZ");
    const dx = camera.position.x - this.focus.x;
    const dz = camera.position.z - this.focus.z;
    const range = Math.hypot(dx, dz);
    const pitch = Math.atan2(this.focus.y - camera.position.y, range);
    camera.rotation.y = lerp(camera.rotation.y, Math.atan2(dx, dz), close);
    camera.rotation.x = lerp(camera.rotation.x, pitch, close);
    camera.rotation.x += .008 * Math.sin(2 * Math.PI * t) * arc;
    camera.rotation.z += .024 * glide * Math.cos(t * Math.PI);
    const heightAtFocus = (sharedSeat ? .752 : printer ? .821 : board ? .724 : wave ? .786 : .726) * Math.max(1, 1.72 * height / width);
    const fov = 2 * Math.atan(heightAtFocus / (2 * range)) * 180 / Math.PI;
    camera.fov = lerp(lerp(this.fov, camera.fov, t), fov, close);
    const end = camera.view?.enabled ? camera.view.offsetX / camera.view.fullWidth : 0;
    const yEnd = camera.view?.enabled ? camera.view.offsetY / camera.view.fullHeight : 0;
    camera.setViewOffset(width, height, width * lerp(this.shift, end, t), height * lerp(this.rise, yEnd, t), width, height);
  }
}
