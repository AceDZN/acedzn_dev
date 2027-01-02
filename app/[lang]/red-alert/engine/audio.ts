// Everything is synthesised, so there is nothing to download. The context
// starts on the first press, as browsers ask.
export class Sound {
  muted: boolean;
  private ctx?: AudioContext; private out?: GainNode; private noise?: AudioBuffer;
  constructor(muted: boolean) { this.muted = muted; }
  wake() {
    if (this.ctx) { if (this.ctx.state === "suspended") void this.ctx.resume(); return; }
    if (typeof AudioContext === "undefined") return;
    const ctx = this.ctx = new AudioContext(), out = this.out = ctx.createGain(), limit = ctx.createDynamicsCompressor();
    out.gain.value = this.muted ? 0 : .8; limit.threshold.value = -14; out.connect(limit).connect(ctx.destination);
    const noise = this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    // The room itself: a sealed box with a fan in it.
    const air = ctx.createBufferSource(), low = ctx.createBiquadFilter(), hum = ctx.createGain();
    air.buffer = noise; air.loop = true; low.type = "lowpass"; low.frequency.value = 210; hum.gain.value = .09; air.connect(low).connect(hum).connect(out); air.start();
    for (const [f, level] of [[50, .018], [100, .012]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = level; o.connect(g).connect(out); o.start(); }
  }
  mute(value: boolean) { this.muted = value; if (this.ctx && this.out) this.out.gain.setTargetAtTime(value ? 0 : .8, this.ctx.currentTime, .03); }
  private hiss(type: BiquadFilterType, from: number, to: number, level: number, length: number, q = .8, attack = .003, delay = 0) {
    const { ctx, out, noise } = this; if (!ctx || !out || !noise || this.muted) return;
    const t = ctx.currentTime + delay, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = noise; filter.type = type; filter.Q.value = q; filter.frequency.setValueAtTime(from, t); filter.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(level, t + attack); gain.gain.exponentialRampToValueAtTime(.0005, t + length);
    source.connect(filter).connect(gain).connect(out); source.start(t, Math.random() * 2); source.stop(t + length + .02);
  }
  private tone(type: OscillatorType, from: number, to: number, level: number, length: number, delay = 0) {
    const { ctx, out } = this; if (!ctx || !out || this.muted) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), gain = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(level, t + .004); gain.gain.exponentialRampToValueAtTime(.0005, t + length);
    o.connect(gain).connect(out); o.start(t); o.stop(t + length + .02);
  }
  // One rise and fall, heard through a wall. Deliberately soft and short, and a
  // toy next to the real thing: nobody in the next room should jump.
  siren() {
    const { ctx, out } = this; if (!ctx || !out || this.muted) return;
    const t = ctx.currentTime, wall = ctx.createBiquadFilter(), gain = ctx.createGain();
    wall.type = "lowpass"; wall.frequency.value = 520; wall.Q.value = .4;
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(.16, t + .5); gain.gain.setValueAtTime(.16, t + 1.5); gain.gain.linearRampToValueAtTime(.03, t + 2.1); gain.gain.linearRampToValueAtTime(0, t + 3.4);
    for (const detune of [0, 7]) {
      const o = ctx.createOscillator(); o.type = "triangle"; o.detune.value = detune;
      o.frequency.setValueAtTime(310, t); o.frequency.linearRampToValueAtTime(560, t + 1.3); o.frequency.linearRampToValueAtTime(430, t + 3.4);
      o.connect(wall); o.start(t); o.stop(t + 3.5);
    }
    wall.connect(gain).connect(out);
  }
  step() { this.hiss("lowpass", 700, 200, .12, .07); }
  slam() { this.tone("sine", 96, 38, .5, .32); this.hiss("lowpass", 1500, 120, .45, .35); this.tone("triangle", 212, 204, .07, .7); this.hiss("bandpass", 2400, 900, .1, .08, 2, .003, .05); }
  latch() { this.hiss("bandpass", 1800, 700, .16, .06, 2); this.tone("square", 140, 90, .05, .06, .03); }
  // Each key a little different, like a real board.
  key() { const pitch = 1700 + Math.random() * 1500; this.hiss("bandpass", pitch, pitch * .6, .085, .028, 2.4, .001); this.tone("sine", 150 + Math.random() * 40, 90, .035, .03); }
  line() { this.hiss("bandpass", 1300, 700, .1, .05, 1.6, .001); this.tone("sine", 120, 70, .06, .05); }
  // Far ones roll. Near ones also knock on the wall.
  boom(near: number) {
    this.tone("sine", 58 + near * 22, 24, .35 + near * .4, 1 + near * .6); this.hiss("lowpass", 240 + near * 380, 40, .5 + near * .45, 1.4 + near, .7, .012);
    if (near > .6) { this.hiss("bandpass", 900, 200, .2, .25, 1, .002); this.hiss("highpass", 2400, 5200, .035, .9, .5, .05, .12); }
  }
  ding() { this.tone("sine", 880, 878, .1, .22); this.tone("sine", 1318.5, 1316, .08, .34, .09); }
  sent() { this.hiss("bandpass", 600, 2400, .07, .16, 1.2, .03); this.tone("sine", 520, 780, .05, .12); }
  commit(streak: number) { const base = 523.25 * 2 ** (Math.min(streak, 9) / 12); [1, 1.25, 1.5].forEach((n, i) => this.tone("triangle", base * n, base * n * 1.002, .1 - i * .02, .3, i * .06)); }
  // The long calm tone, then a small fanfare for whoever kept typing.
  clear() { this.tone("sine", 392, 392, .09, 1.1); this.tone("sine", 587.3, 587.3, .05, 1.1); [392, 493.9, 587.3, 784].forEach((f, i) => { this.tone("triangle", f, f * 1.002, .1, .7, 1 + i * .11); this.tone("sine", f * 2, f * 2, .025, .5, 1 + i * .11); }); }
  dispose() { void this.ctx?.close(); this.ctx = undefined; }
}
