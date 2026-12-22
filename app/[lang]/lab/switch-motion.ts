import { MathUtils } from "three";

const { lerp, smoothstep } = MathUtils;

// One clock for the fingertips, four mechanically interlocked toggles and LED.
// The finger lands on the back stop before pulling the cap towards the viewer.
export class SwitchMotion {
  selected = 0;
  position = 0;
  lift = 0;
  depth = 0;
  private target = 0;
  private time = 1;
  private start = 0;
  private startDepth = 0;
  private startLift = 0;
  private duration = 1;
  private pulls = [1, 0, 0, 0];
  private from = this.pulls.slice();

  angle(i: number) {
    return lerp(-.41, .41, this.pulls[i]);
  }

  advance(index: number, dt: number, immediate: boolean) {
    if (index !== this.target) {
      this.target = index;
      this.from = this.pulls.slice();
      this.start = this.position;
      this.startDepth = this.depth;
      this.startLift = this.lift;
      this.duration = .38 + .065 * Math.abs(this.start - index);
      this.time = 0;
    }
    if (this.time === 1) return false;
    this.time = immediate ? 1 : Math.min(1, this.time + Math.min(dt, .05) / this.duration);
    const t = this.time;
    const travel = smoothstep(t, .09, .61);
    this.position = lerp(this.start, index, travel);
    this.lift = lerp(this.startLift, 1, smoothstep(t, 0, .24)) * (1 - smoothstep(t, .46, .73));
    const pull = smoothstep(t, .74, .98);
    // A redirect onto the already engaged lever needs no second pull.
    this.depth = lerp(this.startDepth, -.027 * (1 - this.from[index]), travel) * (1 - pull);
    for (let i = 0; i < this.pulls.length; i++) {
      this.pulls[i] = lerp(this.from[i], Number(i === index), pull);
    }
    if (t < .98) return false;
    this.time = 1;
    this.selected = index;
    return true;
  }
}
