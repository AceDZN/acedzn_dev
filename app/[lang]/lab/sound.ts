// Offsets and lengths in seconds in the mono effects reel.
const clips = {
  click: [0, 0.08],
  switch: [0.13, 0.3],
  pop: [0.48, 0.26],
  paper: [0.79, 0.51],
  sip: [1.35, 0.83],
  duck: [2.23, 0.19],
  print: [2.47, 0.41],
  motor: [2.93, 0.72],
  tape: [3.7, 0.31],
  thud: [4.06, 0.34],
  boing: [4.45, 0.41],
  clank: [4.91, 0.36],
  lock: [5.32, 0.17],
  rise: [5.54, 1.05],
  error: [6.64, 0.29],
  sparkle: [6.98, 0.73],
  drop: [7.76, 0.71],
  crunch: [8.52, 0.7],
  impact: [9.27, 0.51],
  boot: [9.83, 0.4],
  rattle: [10.28, 0.68],
  roar: [11.01, 0.57],
  boom: [11.63, 0.84],
  snip: [12.52, 0.19],
  sweep: [12.76, 1.07],
  tick: [13.88, 0.19],
  static: [14.12, 1.05],
  alarm: [15.22, 0.89],
  eject: [16.16, 0.27],
  growl: [16.48, 1],
  blast: [17.53, 1.37],
  data: [18.95, 0.76],
  bell: [19.76, 0.97],
} as const;
export type Cue = keyof typeof clips;
export type Mix = "desk" | "game" | "battle" | "quiet";

const tracks = {
  desk: "/lab/sound/studio.mp3",
  battle: "/lab/ash/qzwfu2574587.mp3",
};
type Track = { player: HTMLAudioElement; level: GainNode };

// One mixer per mounted portfolio. Its constructor is also safe during SSR.
export class Studio {
  context?: AudioContext;
  private enabled = true;
  private mix: Mix = "desk";
  private players = new Map<keyof typeof tracks, Track>();
  private effects?: Promise<AudioBuffer | undefined>;
  private voices = new Set<AudioBufferSourceNode>();
  private last = new Map<Cue, number>();
  private lastCue = -Infinity;
  private generation = 0;

  unlock = () => {
    if (!this.enabled || document.hidden) return;
    if (!this.context) {
      try { this.context = new AudioContext({ latencyHint: "interactive" }); }
      catch { return; }
      const context = this.context;
      this.effects = fetch("/lab/sound/effects.mp3")
        .then(async response => response.ok ? context.decodeAudioData(await response.arrayBuffer()) : undefined)
        .catch(() => undefined);
    }
    if (this.context.state !== "running") void this.context.resume().catch(() => {});
    const key = this.mix === "battle" ? "battle" : "desk";
    if (this.mix !== "quiet" && this.players.get(key)?.player.paused !== false) this.syncMusic();
  };

  update(enabled: boolean, mix: Mix) {
    this.enabled = enabled;
    if (this.mix === "battle" && mix !== "battle") {
      const battle = this.players.get("battle");
      if (battle) battle.player.currentTime = 0;
    }
    this.mix = mix;
    this.visibility();
  }

  visibility = () => {
    if (!this.context) return;
    if (document.hidden || !this.enabled) {
      this.generation++;
      this.voices.forEach(source => source.stop());
      this.voices.clear();
      this.players.forEach(({ player }) => player.pause());
      void this.context.suspend().catch(() => {});
    } else {
      if (this.context.state !== "running") void this.context.resume().catch(() => {});
      this.syncMusic();
    }
  };

  private syncMusic() {
    const ctx = this.context;
    if (!ctx) return;
    const key = this.mix === "game" ? "desk" : this.mix;
    for (const [name, track] of this.players) {
      if (name === key || track.player.paused) continue;
      track.player.pause();
      track.level.gain.cancelScheduledValues(ctx.currentTime);
      track.level.gain.value = 0;
    }
    if (key === "quiet") return;
    let track = this.players.get(key);
    if (!track) {
      const player = new Audio();
      player.loop = true;
      const level = ctx.createGain();
      level.gain.value = 0;
      ctx.createMediaElementSource(player).connect(level).connect(ctx.destination);
      player.src = tracks[key];
      track = { player, level };
      this.players.set(key, track);
    }
    if (track.player.paused) void track.player.play().catch(() => {});
    const volume = this.mix === "game" ? .11 : key === "battle" ? .19 : .26;
    track.level.gain.setTargetAtTime(volume, ctx.currentTime, .16);
  }

  // Handlers for physical props run before the general button/link feedback.
  tap() {
    if (performance.now() - this.lastCue > 45) this.cue("click", .65);
  }

  cue = (name: Cue, volume = 1, rate = 1) => {
    const ctx = this.context;
    if (!ctx || !this.enabled || document.hidden || !this.effects) return;
    const now = performance.now();
    if (now - (this.last.get(name) ?? -Infinity) < 55) return;
    this.lastCue = now;
    this.last.set(name, now);
    const generation = this.generation;
    void this.effects.then(buffer => {
      // Discard stale input on a slow first load or after mute/teardown.
      if (!buffer || this.generation !== generation || performance.now() - now > 250 || this.voices.size >= 8) return;
      const [offset, length] = clips[name];
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      gain.gain.value = volume * .55;
      source.connect(gain).connect(ctx.destination);
      this.voices.add(source);
      source.onended = () => this.voices.delete(source);
      source.start(0, offset, length);
    });
  };

  close() {
    this.generation++;
    this.players.forEach(({ player }) => {
      player.pause();
      player.removeAttribute("src");
      player.load();
    });
    this.players.clear();
    this.voices.clear();
    this.effects = undefined;
    void this.context?.close().catch(() => {});
    this.context = undefined;
  }
}

// One-based tuning numbers match the receiver display. Zero is standby.
export const stations = [
  { label: "Ash Catchup", name: "ASH FM", light: "#68ffce" },
  { label: "BassDZN", name: "BassDZN", light: "#ffad52" },
];
