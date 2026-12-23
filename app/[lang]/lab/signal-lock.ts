import recorded from "./tuner-messages.json";
import voices from "./tuner-voices.json";

// Signal Lock. Five voices are buried in the static. Turn the two knobs until
// your own wave lies on theirs, then hold it there for a moment.
export type Wave = { pitch: number; gain: number };
type Message = { at: Wave; drift: number; sender: string[]; text: string[] };
// The last two are worth writing down.
export const messages: Message[] = recorded;
// Written by scripts/record-signals.mjs. Without a clip the voice is a synth.
const clips: Record<"en" | "he", string[]> = voices;
export const hold = 1.1;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export type SignalPhase = "ready" | "tune" | "heard" | "done";
export class SignalLock {
  phase: SignalPhase = "ready";
  station = 0;
  mine: Wave = { pitch: .5, gain: .5 };
  target: Wave = { pitch: .5, gain: .5 };
  // How readable the signal is, and how far off the knobs are.
  clear = 0;
  off = 1;
  held = 0;
  time = 0;
  muted = false;
  he = false;
  private radio?: ReturnType<typeof receiver>;
  private heard: () => void = () => {};
  listen(heard?: () => void) { this.heard = heard ?? (() => {}); }
  speak(he: boolean) { this.he = he; }

  begin() {
    if (!this.radio) try { this.radio = receiver(); this.radio.mute(this.muted); } catch { /* No audio device. */ }
    Object.assign(this, { time: 0, held: 0, station: 0, mine: { pitch: .5, gain: .5 } });
    this.enter("tune");
  }
  // On to the following station, or the end of the log.
  next() {
    if (this.phase !== "heard") return;
    if (this.station + 1 === messages.length) return this.enter("done");
    this.station++;
    this.enter("tune");
  }
  set({ pitch = this.mine.pitch, gain = this.mine.gain }: Partial<Wave>) {
    if (this.phase === "tune") this.mine = { pitch: clamp(pitch), gain: clamp(gain) };
  }
  mute(muted: boolean) { this.muted = muted; this.radio?.mute(muted); }
  step(dt: number, t: number, still: boolean) {
    const { at, drift } = messages[this.station], live = this.phase === "tune";
    if (live) this.time += dt;
    // The later stations wander off frequency. Follow them.
    const sway = still || !live ? 0 : drift;
    this.target = { pitch: at.pitch + sway * Math.sin(this.time * .8), gain: at.gain + sway * Math.sin(this.time * .57 + 1) };
    if (!live) { this.clear = Number(this.phase !== "ready"); return; }
    this.off = Math.hypot((this.mine.pitch - this.target.pitch) * 1.5, this.mine.gain - this.target.gain);
    this.clear = clamp(1.22 - this.off * 4);
    this.held = this.off < .085 ? this.held + dt : Math.max(0, this.held - dt * 1.5);
    this.radio?.tune(this.clear, this.off, t);
    if (this.held >= hold) this.enter("heard");
  }
  get locked() { return this.phase === "done" ? messages.length : this.station + Number(this.phase === "heard"); }
  get line() { return messages[this.station].text[Number(this.he)]; }
  get sender() { return messages[this.station].sender[Number(this.he)]; }
  // Letters settle one by one as the signal clears up.
  scramble(t: number) {
    return this.clear === 1 ? this.line : [...this.line].map((letter, i) => /[\s.,:]/.test(letter) || (i * .618) % 1 < this.clear * 1.02 - .06 ? letter : "▒░▓#%/"[(i * 7 + Math.floor(t * 9)) % 6]).join("");
  }
  private enter(phase: SignalPhase) {
    this.phase = phase;
    this.held = 0;
    const own = clips[this.he ? "he" : "en"], { radio, station } = this;
    if (phase !== "tune") radio?.quiet();
    void radio?.speak(phase === "done" ? undefined : own[station], phase === "tune");
    if (own[station + 1]) void radio?.load(own[station + 1]);
    this.heard();
  }
  clearUp() {
    this.radio?.close();
    this.radio = undefined;
    Object.assign(this, { phase: "ready", station: 0, held: 0, time: 0, clear: 0, mine: { pitch: .5, gain: .5 } });
  }
}

export function paintScope(c: CanvasRenderingContext2D, w: number, h: number, game: SignalLock, t: number, still: boolean) {
  const { clear, held, phase } = game, on = phase !== "ready";
  // Old phosphor: the last sweep fades instead of vanishing.
  c.globalAlpha = still || !on ? 1 : .42;
  c.fillStyle = "#070d0a";
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 1;
  c.lineWidth = 1.5;
  c.strokeStyle = on ? "#7dffb81f" : "#7dffb80d";
  c.beginPath();
  for (let i = 1; i < 12; i++) { c.moveTo(w * i / 12, 0); c.lineTo(w * i / 12, h); }
  for (let i = 1; i < 6; i++) { c.moveTo(0, h * i / 6); c.lineTo(w, h * i / 6); }
  for (let i = 1; i < 60; i++) { c.moveTo(w * i / 60, h / 2 - 5); c.lineTo(w * i / 60, h / 2 + 5); }
  c.stroke();
  if (!on) return;
  const wave = ({ pitch, gain }: Wave, color: string, width: number, rough: number) => {
    c.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const u = x / w * 760, fuzz = rough ? (Math.sin(u * 12.9 + Math.floor(t * 22) * 7) + Math.sin(u * 4.7 + t * 31)) * rough : 0;
      c.lineTo(x, h / 2 + Math.sin(x / w * Math.PI * 2 * (1.5 + pitch * 6) + (still ? 0 : t * 2.2)) * h * .41 * (.12 + .88 * gain) + fuzz);
    }
    c.strokeStyle = color;
    for (const [wide, alpha] of [[5, .1], [2.6, .22], [1, 1]]) { c.lineWidth = width * wide; c.globalAlpha = alpha; c.stroke(); }
    c.globalAlpha = 1;
  };
  wave(game.target, "#ffab2e", 5, still ? 0 : 20 * (1 - clear));
  if (phase === "tune") wave(game.mine, clear > .9 ? "#6dffa8" : "#5dd6ff", 4.5, 0);
  if (held > 0) { c.fillStyle = "#6dffa8"; c.fillRect(0, h - 12, w * held / hold, 12); }
}

function receiver() {
  const context = new AudioContext(), master = context.createGain();
  master.gain.value = .5;
  master.connect(context.destination);
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const hiss = context.createBufferSource(), band = context.createBiquadFilter(), noise = context.createGain();
  hiss.buffer = buffer; hiss.loop = true; band.type = "bandpass"; band.frequency.value = 1500; band.Q.value = .5; noise.gain.value = 0;
  hiss.connect(band).connect(noise).connect(master);
  const voice = context.createOscillator(), whistle = context.createOscillator(), tone = context.createGain(), squeal = context.createGain(), mouth = context.createBiquadFilter();
  voice.type = "sawtooth"; voice.frequency.value = 130; mouth.type = "bandpass"; mouth.Q.value = 5; tone.gain.value = squeal.gain.value = 0;
  voice.connect(mouth).connect(tone).connect(master);
  whistle.connect(squeal).connect(master);
  hiss.start(); voice.start(); whistle.start();
  // A recording goes through a small speaker that opens up on lock.
  const speaker = context.createBiquadFilter(), speech = context.createGain();
  speaker.type = "bandpass"; speaker.frequency.value = 1500; speaker.Q.value = 1.4; speech.gain.value = 0;
  speaker.connect(speech).connect(master);
  const loaded = new Map<string, Promise<AudioBuffer | null>>();
  let clip: AudioBufferSourceNode | null = null, wanted = "";
  const load = (url: string) => {
    let sound = loaded.get(url);
    if (!sound) loaded.set(url, sound = fetch(url).then(async reply => reply.ok ? context.decodeAudioData(await reply.arrayBuffer()) : null).catch(() => null));
    return sound;
  };
  const silence = () => { clip?.stop(); clip = null; };
  return {
    load,
    // Loops under the static while tuning, then plays once from the top.
    async speak(url: string | undefined, loop: boolean) {
      silence();
      wanted = url ?? "";
      const sound = url ? await load(url) : null;
      if (!sound || wanted !== url || context.state === "closed") return;
      clip = context.createBufferSource();
      clip.buffer = sound;
      clip.loop = loop;
      clip.connect(speaker);
      speaker.Q.value = loop ? 1.4 : .45;
      speech.gain.setTargetAtTime(loop ? 0 : 1.7, context.currentTime, .03);
      clip.start();
    },
    // The squeal falls as the dial closes in, the way a real one does.
    tune(clear: number, off: number, time: number) {
      const at = context.currentTime, syllable = Math.max(0, Math.sin(time * 15) * Math.sin(time * 4.1 + Math.sin(time)));
      noise.gain.setTargetAtTime(.13 * (1 - clear * .93), at, .05);
      squeal.gain.setTargetAtTime(.022 * clamp(1 - off * 1.6) * (1 - clear), at, .05);
      whistle.frequency.setTargetAtTime(260 + off * 2400, at, .04);
      tone.gain.setTargetAtTime(clip ? 0 : .5 * clear * syllable, at, .012);
      if (clip) speech.gain.setTargetAtTime(1.6 * clear ** 2, at, .05);
      voice.frequency.setTargetAtTime(118 + 34 * Math.sin(time * 2.7), at, .04);
      mouth.frequency.setTargetAtTime(620 + 480 * Math.sin(time * 9.3), at, .03);
    },
    quiet() { for (const gain of [noise, tone, squeal]) gain.gain.setTargetAtTime(0, context.currentTime, .06); },
    mute(on: boolean) { master.gain.setTargetAtTime(on ? 0 : .5, context.currentTime, .02); },
    close() { wanted = ""; silence(); void context.close(); },
  };
}
