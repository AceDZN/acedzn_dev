// The red button on the About desk. One shared clock drives the film
// overlay, the lights, the camera and Alex, so every beat lands together.
export type MeltdownPhase = "idle" | "armed" | "defuse" | "boom" | "saved" | "rewind";

export const fuse = 25;
export const penalty = 8;
export const armedFor = 3.1;
export const rewindFor = 1.5;

export class Meltdown {
  phase: MeltdownPhase = "idle";
  left = fuse;
  jolt = 0;
  // Set by a successful defusal. Alex keeps the sunglasses on.
  hero = false;
  private since = 0;
  go(phase: MeltdownPhase) {
    this.phase = phase;
    this.since = performance.now();
    if (phase === "armed" || phase === "rewind") this.left = fuse;
    if (phase === "saved") this.hero = true;
  }
  burn(seconds: number) { this.left = Math.max(0, this.left - seconds); }
  slip() {
    this.burn(penalty);
    this.jolt = performance.now();
  }
  get t() { return (performance.now() - this.since) / 1000; }
}

export const colors = {
  red: { hex: "#f23b32", he: "האדום" },
  blue: { hex: "#3b84ff", he: "הכחול" },
  yellow: { hex: "#ffd02e", he: "הצהוב" },
  green: { hex: "#2fce72", he: "הירוק" },
  white: { hex: "#f3efe6", he: "הלבן" },
  violet: { hex: "#a964ff", he: "הסגול" },
} as const;
export type WireColor = keyof typeof colors;

const labels = {
  PROD: ["Cut whatever the users are screaming about!", "תחתכו את זה שהמשתמשים צורחים עליו!"],
  DNS: ["It is ALWAYS the same three letters!", "זה תמיד אותן שלוש אותיות!"],
  FRIDAY: ["Who deploys on THAT day?! Cut it!", "מי מעלה גרסה ביום הזה?! תחתכו!"],
  CACHE: ["Did anyone clear the... YES. That one!", "מישהו ניקה את ה... כן! את זה!"],
  STAGING: ["Nobody checks that environment anyway!", "ממילא אף אחד לא בודק את הסביבה הזאת!"],
  MAIN: ["The branch nobody may push to!", "הענף שאסור לדחוף אליו!"],
} as const;
type Label = keyof typeof labels;
export type Wire = { color: WireColor; label: Label };
export type Clue = { target: number; en: string; he: string; bait?: { en: string; he: string } };

function shuffled<T>(items: readonly T[], random: () => number) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Three cuts on a five-wire loom. Each clue has exactly one answer among
// the wires, and the last one always arrives with a change of heart.
export function rig(random = Math.random) {
  const tags = shuffled(Object.keys(labels) as Label[], random);
  const wires: Wire[] = shuffled(Object.keys(colors) as WireColor[], random).slice(0, 5)
    .map((color, i) => ({ color, label: tags[i] }));
  const [first, second, third, spare] = shuffled([0, 1, 2, 3, 4], random);
  const right = first < 4;
  const neighbour = wires[right ? first + 1 : first - 1].color;
  const clues: Clue[] = [
    right
      ? { target: first, en: `Just LEFT of the ${neighbour} one!`, he: `זה שמשמאל לחוט ${colors[neighbour].he}!` }
      : { target: first, en: `Just RIGHT of the ${neighbour} one!`, he: `זה שמימין לחוט ${colors[neighbour].he}!` },
    { target: second, en: labels[wires[second].label][0], he: labels[wires[second].label][1] },
    {
      target: third, en: `NO WAIT! The ${wires[third].color} one!`, he: `לא, רגע! את ${colors[wires[third].color].he}!`,
      bait: { en: `The ${wires[spare].color} one! Cut the ${wires[spare].color} one!`, he: `את ${colors[wires[spare].color].he}! תחתכו את ${colors[wires[spare].color].he}!` },
    },
  ];
  return { wires, clues };
}

// Everything is synthesised, so the button costs nothing until it is pushed.
export function meltdownAudio() {
  const context = new AudioContext();
  const master = context.createGain();
  const limiter = context.createDynamicsCompressor();
  master.gain.value = .5;
  master.connect(limiter).connect(context.destination);
  const noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  function tone(type: OscillatorType, from: number, to: number, length: number, volume: number, delay = 0, cutoff = 0) {
    const at = context.currentTime + delay;
    const oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + Math.min(.03, length / 4));
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    if (cutoff) {
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cutoff, at);
      filter.frequency.exponentialRampToValueAtTime(90, at + length);
      oscillator.connect(filter).connect(gain);
    } else oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(at);
    oscillator.stop(at + length);
  }
  function burst(from: number, to: number, length: number, volume: number, delay = 0, kind: BiquadFilterType = "lowpass") {
    const at = context.currentTime + delay;
    const source = context.createBufferSource(), gain = context.createGain(), filter = context.createBiquadFilter();
    source.buffer = noise;
    filter.type = kind;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    source.connect(filter).connect(gain).connect(master);
    source.start(at);
    source.stop(at + length);
  }
  return {
    mute(value: boolean) { master.gain.value = value ? 0 : .5; },
    // Trailer brass: stacked, detuned saws falling through a low filter.
    braam(delay = 0) {
      for (const hz of [36.7, 55, 55.4, 73.4, 110.6]) tone("sawtooth", hz, hz * .985, 2.4, .26, delay, 1500);
      burst(300, 40, 1.4, .5, delay);
    },
    siren() { tone("sawtooth", 390, 780, .55, .07, 0, 2400); tone("sawtooth", 780, 390, .5, .07, .55, 2400); },
    tick(urgent: boolean) { tone("square", urgent ? 1760 : 1240, urgent ? 1700 : 1200, .05, .1); },
    snip() { burst(5200, 1800, .07, .5, 0, "highpass"); tone("sine", 660, 1320, .16, .2, .05); },
    wrong() { tone("sawtooth", 130, 70, .45, .4); burst(6000, 900, .3, .35, 0, "bandpass"); },
    boom(volume = 1) {
      tone("sine", 120, 24, 2.4, 1 * volume);
      burst(3800, 45, 2.8, 1.1 * volume);
      burst(900, 60, 1.1, .8 * volume, .12);
    },
    hero() {
      [261.6, 329.6, 392, 523.3].forEach((hz, i) => tone("sawtooth", hz, hz, 1.6 - i * .1, .11, i * .09, 3200));
      tone("triangle", 65.4, 65.4, 2, .4);
    },
    rewind() { tone("sawtooth", 180, 1900, 1.2, .08); burst(700, 6400, 1.3, .22, 0, "bandpass"); },
    close() { void context.close(); },
  };
}
