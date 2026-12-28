import type { Surface } from "./course";

// Everything is synthesised, so there is nothing to download. The context
// starts on the first press, as browsers ask.
export class Sound {
  muted: boolean;
  private ctx?: AudioContext; private out?: GainNode; private noise?: AudioBuffer; private bed?: { gain: GainNode; tone: BiquadFilterNode; wind: GainNode; pitch: BiquadFilterNode; choir: GainNode };
  private last: Record<string, number> = {};
  constructor(muted: boolean) { this.muted = muted; }
  wake() {
    if (this.ctx) { if (this.ctx.state === "suspended") void this.ctx.resume(); return; }
    if (typeof AudioContext === "undefined") return;
    const ctx = this.ctx = new AudioContext(), out = this.out = ctx.createGain(), limit = ctx.createDynamicsCompressor();
    out.gain.value = this.muted ? 0 : .8; limit.threshold.value = -14; out.connect(limit).connect(ctx.destination);
    // Four seconds of brown-ish noise serves the rumble, thuds and sizzle.
    const noise = this.noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource(), low = ctx.createBiquadFilter(), gain = ctx.createGain(), slow = ctx.createOscillator(), depth = ctx.createGain();
    source.buffer = noise; source.loop = true; low.type = "lowpass"; low.frequency.value = 95; low.Q.value = 1.1; gain.gain.value = .34;
    slow.frequency.value = .17; depth.gain.value = .11; slow.connect(depth).connect(gain.gain); source.connect(low).connect(gain).connect(out); source.start(); slow.start();
    for (const [f, level] of [[38, .1], [51.3, .05]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = level; o.connect(g).connect(out); o.start(); }
    // Wind: the same noise, thinner, and louder the faster he goes.
    const air = ctx.createBufferSource(), band = ctx.createBiquadFilter(), blow = ctx.createGain(); air.buffer = noise; air.loop = true; band.type = "bandpass"; band.frequency.value = 500; band.Q.value = .7; blow.gain.value = 0; air.connect(band).connect(blow).connect(out); air.start(0, 1.3);
    // Three slow voices for the long way out.
    const choir = ctx.createGain(), veil = ctx.createBiquadFilter(); choir.gain.value = 0; veil.type = "lowpass"; veil.frequency.value = 620; choir.connect(veil).connect(out);
    for (const f of [73.4, 110, 146.8, 185, 220.6]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sawtooth"; o.frequency.value = f; o.detune.value = Math.random() * 14 - 7; g.gain.value = .13; o.connect(g).connect(choir); o.start(); }
    this.bed = { gain, tone: low, wind: blow, pitch: band, choir };
  }
  mute(value: boolean) { this.muted = value; if (this.ctx && this.out) this.out.gain.setTargetAtTime(value ? 0 : .8, this.ctx.currentTime, .03); }
  // Once a frame: how near the melt is, how fast he moves, where he is.
  air(danger: number, speed: number, glide: boolean, surf: boolean, space: number, rumble: number) {
    const { ctx, bed } = this; if (!ctx || !bed) return;
    const t = ctx.currentTime; bed.tone.frequency.setTargetAtTime(95 + danger * 130 + rumble * 160, t, .3); bed.gain.gain.setTargetAtTime((.34 + rumble * .9) * (1 - space * .92), t, .25);
    bed.wind.gain.setTargetAtTime(Math.min(.5, speed * .008 + (glide ? .13 : 0) + (surf ? .12 : 0)), t, .12); bed.pitch.frequency.setTargetAtTime((surf ? 1900 : 420) + speed * 55, t, .15); bed.choir.gain.setTargetAtTime(space * .16, t, 1.2);
  }
  private often(key: string, gap: number) { const now = performance.now(); if (now - (this.last[key] ?? 0) < gap) return true; this.last[key] = now; return false; }
  private hiss(type: BiquadFilterType, from: number, to: number, level: number, length: number, q = .8, attack = .003) {
    const { ctx, out, noise } = this; if (!ctx || !out || !noise || this.muted) return;
    const t = ctx.currentTime, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = noise; filter.type = type; filter.Q.value = q; filter.frequency.setValueAtTime(from, t); filter.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(level, t + attack); gain.gain.exponentialRampToValueAtTime(.0005, t + length);
    source.connect(filter).connect(gain).connect(out); source.start(t, Math.random() * 3); source.stop(t + length + .02);
  }
  private tone(type: OscillatorType, from: number, to: number, level: number, length: number, delay = 0) {
    const { ctx, out } = this; if (!ctx || !out || this.muted) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), gain = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(level, t + .004); gain.gain.exponentialRampToValueAtTime(.0005, t + length);
    o.connect(gain).connect(out); o.start(t); o.stop(t + length + .02);
  }
  // Wood knocks, metal rings, plastic clacks, stone crunches.
  touch(surface: Surface, force: number) {
    const v = .07 + .3 * force, jitter = .94 + Math.random() * .12;
    if (surface === "wood") { this.tone("sine", 190 * jitter, 78, v * 1.5, .13); this.hiss("bandpass", 900, 320, v, .06, 1.4); }
    else if (surface === "metal") { this.tone("triangle", 330 * jitter, 300, v * .5, .32); this.tone("sine", 812 * jitter, 790, v * .24, .26); this.hiss("bandpass", 2600, 1200, v * .7, .05, 2); }
    else if (surface === "plastic") { this.tone("square", 150 * jitter, 70, v * .3, .07); this.hiss("bandpass", 1500, 600, v * 1.1, .055, 1.8); }
    else if (surface === "fabric") { this.hiss("lowpass", 700, 160, v * 1.6, .13); if (force > .3) this.tone("sawtooth", 420, 610, .018, .16, .05); }
    else { this.hiss("lowpass", 1300, 240, v * 1.5, .1); this.tone("sine", 120 * jitter, 55, v, .1); }
  }
  jump() { this.hiss("bandpass", 500, 1500, .07, .13, .9, .02); this.tone("sine", 210, 390, .05, .13); }
  boing() { this.tone("sine", 120, 520, .3, .3); this.tone("triangle", 240, 700, .08, .24, .02); this.hiss("bandpass", 400, 1500, .1, .2, 1); }
  sizzle() { if (!this.often("sizzle", 500)) { this.hiss("highpass", 3200, 6200, .16, .5, .6, .02); this.hiss("bandpass", 1900, 900, .08, .4, 2, .02); } }
  chime(streak: number) { const base = 659.25 * 2 ** (Math.min(streak, 7) * 2 / 12); [1, 1.25, 1.5, 2].forEach((n, i) => { this.tone("triangle", base * n, base * n * 1.002, .13 - i * .02, .42, i * .055); this.tone("sine", base * n * 2, base * n * 2, .035, .3, i * .055); }); }
  surge() { this.hiss("lowpass", 70, 260, .8, 2.2, 1.4, .7); this.tone("sine", 44, 62, .3, 2, 0); }
  grab() { this.tone("triangle", 520, 505, .12, .25); this.hiss("bandpass", 1700, 700, .16, .09, 2); this.tone("sine", 190, 150, .09, .5, .08); }
  whoosh() { this.hiss("bandpass", 380, 2300, .26, .5, .9, .12); }
  // Canvas filling with air, or clapped back on his head.
  hat(open: boolean) { if (this.often("hat", 180)) return; this.hiss("lowpass", open ? 1500 : 900, 260, .3, .16, .9, .01); if (open) { this.tone("sine", 95, 185, .2, .2); this.hiss("bandpass", 700, 1300, .12, .3, 1, .04); } else this.tone("sine", 210, 95, .16, .1); }
  hush() { if (!this.often("hush", 300)) this.hiss("highpass", 2600, 5200, .13, .8, .5, .05); }
  creak() { if (!this.often("creak", 700)) { this.tone("sawtooth", 92, 61, .05, .7); this.tone("sawtooth", 131, 88, .03, .5, .12); this.hiss("lowpass", 420, 90, .22, .9, 1, .2); } }
  train() { if (this.often("train", 5000)) return; this.tone("sawtooth", 311, 305, .07, 1); this.tone("sawtooth", 370, 363, .06, 1); this.hiss("lowpass", 160, 700, .6, 2.4, .8, .8); this.tone("sine", 52, 40, .3, 2.2); }
  slam() { this.tone("sine", 105, 34, .5, .3); this.hiss("lowpass", 1600, 110, .5, .4); this.tone("triangle", 233, 219, .1, .8); }
  geyser() { if (!this.often("geyser", 350)) { this.hiss("bandpass", 240, 1300, .3, .9, .8, .06); this.tone("sine", 70, 42, .22, .5); } }
  shatter() { this.hiss("highpass", 1500, 6500, .3, 1.3, .6, .01); [1318, 1760, 2093, 2637, 3136].forEach((f, i) => this.tone("sine", f, f * .985, .05, 1.1, i * .06 + Math.random() * .05)); this.tone("sine", 60, 30, .4, 1.4); }
  finale() { [146.8, 220, 293.7, 370, 440, 587.3].forEach((f, i) => { this.tone("triangle", f, f * 1.003, .1, 3.2, i * .13); this.tone("sine", f * 2, f * 2, .03, 2.6, i * .13); }); this.hiss("lowpass", 120, 900, .5, 3, 1, 1.4); }
  burn() { this.hiss("highpass", 1800, 5200, .32, 1.3, .5, .02); this.hiss("lowpass", 900, 90, .5, .9); this.tone("sawtooth", 260, 48, .12, .7); }
  dispose() { void this.ctx?.close(); this.ctx = undefined; }
}
