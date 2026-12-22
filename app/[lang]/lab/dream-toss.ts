import { Euler, MathUtils, Quaternion, Vector3 } from "three";

const { smoothstep, lerp } = MathUtils;
export const releaseTime = 2.08;
export const tossDuration = 3.02;

const desk = new Vector3(-.308, .333, .302);
// Ball centre in the palm-down frame, just beyond the thumb joint.
const offset = new Vector3(-.001, -.055, .071);
const pickup = new Quaternion().setFromEuler(new Euler(.08, -.54, .21, "YXZ"));
const start = desk.clone().sub(offset.clone().applyQuaternion(pickup));
const inHand = pickup.clone().invert().multiply(new Quaternion().setFromEuler(new Euler(-.22, .44, -.16)));
const spinAxis = new Vector3(.5, .2, 1).normalize();
const liftTime = .71;
const windup = 1.9;
const rise = .081;
const speed = 2 * rise / (releaseTime - windup);

// The wrist leads. The ball follows a fixed point in the cupped hand until
// the fingers open, then inherits the upward speed of the launch.
export class DreamToss {
  elapsed = 0;
  reach = 0;
  grip = 0;
  roll = 0;
  open = 0;
  look = 0;
  sleep = 0;
  readonly ball = desk.clone();
  readonly wrist = new Vector3();
  readonly palm = pickup.clone();
  readonly shell = pickup.clone().multiply(inHand);
  private readonly angles = new Euler();
  private readonly spin = new Quaternion();

  advance(t: number) {
    this.elapsed = t;
    this.look = smoothstep(t, 0, .38);
    this.reach = smoothstep(t, .06, .57);
    this.grip = smoothstep(t, .46, .72) * (1 - smoothstep(t, 1.56, 2.1));
    this.open = smoothstep(t, 1.94, 2.15) * (1 - smoothstep(t, 2.24, 2.67));
    this.roll = smoothstep(t, .84, 1.59);
    this.sleep = smoothstep(t, 2.31, 2.84);

    const lift = smoothstep(t, liftTime, 1.16);
    const turn = smoothstep(t, .79, 1.63);
    const dip = smoothstep(t, 1.59, windup);
    const launch = MathUtils.clamp((t - windup) / (releaseTime - windup), 0, 1);
    const flight = Math.max(0, t - releaseTime);
    const follow = 1 - Math.exp(-flight * 18);
    const rest = smoothstep(t, 2.23, 2.95);

    const pitch = .08 - .22 * lift + .055 * turn + .075 * dip - .25 * smoothstep(t, windup, releaseTime);
    const yaw = -.54 + 1.03 * turn;
    const roll = .21 + 2.76 * this.roll;
    this.palm.setFromEuler(this.angles.set(pitch, yaw, roll, "YXZ"));
    this.wrist.set(
      lerp(start.x, -.19, turn),
      start.y + .049 * lift - .015 * turn - .042 * dip + rise * launch ** 2
        + .077 * Math.sin(Math.PI * smoothstep(t, 0, .57)),
      lerp(start.z, .201, turn),
    );
    if (t < liftTime) this.ball.copy(desk);
    else this.ball.copy(offset).applyQuaternion(this.palm).add(this.wrist);
    this.shell.copy(this.palm).multiply(inHand);
    if (flight > 0) {
      this.ball.y += flight * (speed - .91 * flight);
      this.shell.multiply(this.spin.setFromAxisAngle(spinAxis, 5 * flight));
      this.wrist.y += speed / 18 * follow - .144 * rest;
      this.palm.setFromEuler(this.angles.set(pitch - .22 * follow + .55 * rest, yaw, roll - .6 * rest, "YXZ"));
    }
  }
}
