import type { Species } from "./battle";

// Square and noise voices in the spirit of a handheld sound chip.
export function battleSound() {
  let context: AudioContext | null = null;
  let hiss: AudioBuffer | null = null;
  function open() {
    if (!context) {
      try { context = new AudioContext(); } catch { return null; }
      hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = hiss.getChannelData(0);
      // Hold each sample for a few frames to get the crunchy chip noise.
      for (let i = 0; i < data.length; i++) data[i] = i % 6 ? data[i - 1] : Math.random() * 2 - 1;
    }
    return context;
  }
  function tone(from: number, to: number, length: number, volume = .06, delay = 0, type: OscillatorType = "square") {
    const ctx = open();
    if (!ctx) return;
    const at = ctx.currentTime + delay;
    const voice = ctx.createOscillator(), gain = ctx.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(from, at);
    voice.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    voice.connect(gain).connect(ctx.destination);
    voice.start(at);
    voice.stop(at + length);
  }
  function noise(length: number, volume: number, delay = 0, cutoff = 3000) {
    const ctx = open();
    if (!ctx || !hiss) return;
    const at = ctx.currentTime + delay;
    const source = ctx.createBufferSource(), gain = ctx.createGain(), filter = ctx.createBiquadFilter();
    source.buffer = hiss;
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(at);
    source.stop(at + length);
  }
  return {
    blip() { tone(1180, 1180, .035, .03); },
    confirm() { tone(880, 880, .04, .04); tone(1320, 1320, .07, .04, .045); },
    denied() { tone(170, 150, .13, .06); },
    cry(id: Species, faint = false) {
      const voice = { umbreon: [520, 760, 410], charizard: [240, 330, 130], garchomp: [180, 290, 95], rayquaza: [130, 460, 62] }[id];
      const drop = faint ? .62 : 1;
      const [a, b, c] = voice.map(hz => hz * drop);
      const big = id === "rayquaza" ? 1.6 : 1;
      tone(a, b, .16 * big, .07, 0, "sawtooth");
      tone(b, c, .42 * big, .08, .13 * big, "sawtooth");
      tone(b * 1.5, c * 1.4, .4 * big, .03, .14 * big);
      noise(.42 * big, .06, .1 * big, 1800);
    },
    attack() { tone(300, 900, .16, .04); noise(.22, .07, .05, 5200); },
    hit(power: number) {
      noise(power > 1 ? .34 : .2, power > 1 ? .26 : power < 1 ? .1 : .18, 0, power > 1 ? 5200 : 2400);
      tone(power > 1 ? 330 : 230, 60, power > 1 ? .26 : .16, .09);
    },
    stat(up: boolean) { for (let i = 0; i < 5; i++) tone(up ? 420 + i * 110 : 860 - i * 110, up ? 470 + i * 110 : 800 - i * 110, .07, .035, i * .055); },
    heal() { [660, 830, 990, 1320].forEach((hz, i) => tone(hz, hz, .1, .035, i * .07)); },
    faint() { tone(620, 70, .6, .07, .12); },
    ball() { tone(340, 1500, .34, .035); },
    shake() { tone(210, 170, .07, .09); noise(.06, .1, 0, 1600); },
    low() { tone(1040, 1040, .09, .022); tone(780, 780, .09, .022, .13); },
    caught() { [523, 523, 523, 698, 880, 784, 880, 1047].forEach((hz, i) => tone(hz, hz, i === 7 ? .7 : .12, .05, [0, .11, .22, .33, .5, .67, .78, .92][i])); },
    close() { void context?.close(); context = null; },
  };
}
