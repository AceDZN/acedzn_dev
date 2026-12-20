import { MathUtils, Quaternion, Vector3, type PerspectiveCamera } from "three";
import { rooms, type Room } from "./rooms";

const { smoothstep, lerp } = MathUtils;

// Camera, rig, mechanism and scenery share one clock. A new destination
// can interrupt a move at any point, including a browser back gesture.
export class Travel {
  phase = 1;
  // Shared furniture stays put between stations that use the same set.
  weights = { archive: 0, resume: 0, notes: 0, contact: 0 };
  private start = { ...this.weights };

  get wide() {
    const { archive, resume, notes, contact } = this.weights;
    return MathUtils.clamp(archive + resume + notes + contact, 0, 1);
  }

  serial = 0;
  private direction = 1;
  private position = new Vector3();
  private rotation = new Quaternion();
  private fov = 0;
  private shift = 0;
  private room?: Room;

  constructor(room?: Room) {
    this.room = room;
    if (room) this.weights[room] = 1;
  }

  advance(camera: PerspectiveCamera, room: Room | undefined, reduced: boolean, dt: number) {
    const changed = room !== this.room;
    if (changed) {
      Object.assign(this.start, this.weights);
      this.position.copy(camera.position);
      this.rotation.copy(camera.quaternion);
      this.fov = camera.fov;
      this.shift = camera.view?.enabled ? camera.view.offsetX / camera.view.fullWidth : 0;
      this.direction = !room || (this.room && rooms.indexOf(room) < rooms.indexOf(this.room)) ? -1 : 1;
      this.room = room;
      this.serial++;
      this.phase = reduced ? 1 : 0;
    } else if (this.phase < 1) {
      this.phase = reduced ? 1 : Math.min(1, this.phase + Math.min(.06, dt) / 1.35);
    } else return false;
    const t = smoothstep(this.phase, .08, .82);
    for (const key of rooms) this.weights[key] = lerp(this.start[key], Number(room === key), t);
    return changed;
  }

  frame(camera: PerspectiveCamera, width: number, height: number) {
    if (this.phase === 1) return;
    const t = smoothstep(this.phase, 0, 1);
    const arc = Math.sin(t * Math.PI);
    const glide = this.direction * arc;
    // Dolly past the equipment, pivot toward Alex, then ease into the
    // destination framing. A little roll leads the lateral acceleration.
    camera.position.lerp(this.position, 1 - t);
    camera.position.x += glide * .245;
    camera.position.y += .082 * arc;
    camera.position.z += .124 * arc;
    camera.quaternion.slerp(this.rotation, 1 - t);
    camera.rotateY(glide * .152 + arc * .078);
    camera.rotateX(-.044 * arc);
    camera.rotateZ(.022 * glide * Math.cos(t * Math.PI));
    camera.fov = lerp(this.fov, camera.fov, t) - arc * 1.8;
    const end = camera.view?.enabled ? camera.view.offsetX / camera.view.fullWidth : 0;
    camera.setViewOffset(width, height, width * lerp(this.shift, end, t), 0, width, height);
  }
}
