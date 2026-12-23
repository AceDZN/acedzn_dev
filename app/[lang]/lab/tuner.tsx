"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import recorded from "./tuner-messages.json";
import voices from "./tuner-voices.json";
import s from "./tuner.module.css";

type Cue = (name: "click" | "pop" | "boing" | "lock" | "boot") => void;
type Wave = { pitch: number; gain: number };
const storage = "lab-signal-time";
const hold = 1.1;

// Five voices in the static. The last two are worth writing down.
type Message = { at: Wave; drift: number; sender: string[]; text: string[] };
const messages: Message[] = recorded;
// Written by scripts/record-signals.mjs. Without a clip the voice is a synth.
const clips: Record<"en" | "he", string[]> = voices;
const clock = (time: number) => Math.floor(time / 60) + ":" + String(Math.floor(time % 60)).padStart(2, "0");
const clamp = (v: number) => Math.min(1, Math.max(0, v));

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
    // The squeal falls as the dial closes in, the way a real one does.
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

function Knob({ label, value, disabled, onChange }: { label: string; value: number; disabled: boolean; onChange: (value: number) => void }) {
  const grab = useRef<{ x: number; y: number; from: number } | null>(null);
  return <div className={s.dial}>
    <div className={s.knob} role="slider" tabIndex={disabled ? -1 : 0} aria-label={label} aria-disabled={disabled} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}
      style={{ "--turn": -140 + value * 280 + "deg" } as CSSProperties}
      onPointerDown={event => { if (disabled) return; event.currentTarget.setPointerCapture(event.pointerId); grab.current = { x: event.clientX, y: event.clientY, from: value }; }}
      onPointerMove={event => { const g = grab.current; if (g) onChange(g.from + (event.clientX - g.x - (event.clientY - g.y)) / 300); }}
      onPointerUp={() => { grab.current = null; }} onPointerCancel={() => { grab.current = null; }}
      onKeyDown={event => {
        const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
        if (disabled || !step) return;
        event.preventDefault();
        onChange(value + step * (event.shiftKey ? .005 : .015));
      }}><i /></div>
    <b>{label}</b>
  </div>;
}

export function SignalLock({ he, reduced, cue, onWin }: { he: boolean; reduced: boolean; cue: Cue; onWin: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), words = useRef<HTMLParagraphElement>(null), timer = useRef<HTMLElement>(null);
  const radio = useRef<ReturnType<typeof receiver> | null>(null);
  const [phase, setPhase] = useState<"ready" | "tune" | "heard" | "done">("ready");
  const [station, setStation] = useState(0);
  const [mine, setMine] = useState<Wave>({ pitch: .5, gain: .5 });
  const [muted, setMuted] = useState(false);
  const [finished, setFinished] = useState(0);
  const [best, setBest] = useState(() => { try { return Number(localStorage.getItem(storage)) || 0; } catch { return 0; } });
  const sim = useRef({ mine, time: 0, held: 0 });
  const lock = useRef<() => void>(() => {});
  useEffect(() => () => { radio.current?.close(); radio.current = null; }, []);
  useEffect(() => { lock.current = () => { cue("lock"); setPhase("heard"); }; });

  function set(next: Partial<Wave>) {
    const { pitch, gain } = { ...sim.current.mine, ...next };
    sim.current.mine = { pitch: clamp(pitch), gain: clamp(gain) };
    setMine(sim.current.mine);
  }

  const language = he ? 1 : 0, line = messages[station].text[language];
  useEffect(() => {
    const el = canvas.current!, c = el.getContext("2d")!, { at, drift } = messages[station], w = el.width, h = el.height;
    let frame = 0, last = performance.now(), wrote = 0;
    function draw(now: number) {
      const state = sim.current, dt = Math.min(.1, (now - last) / 1000), t = now / 1000;
      last = now;
      // The later stations wander off frequency. Follow them.
      const sway = reduced || phase !== "tune" ? 0 : drift;
      const target = { pitch: at.pitch + sway * Math.sin(state.time * .8), gain: at.gain + sway * Math.sin(state.time * .57 + 1) };
      const off = Math.hypot((state.mine.pitch - target.pitch) * 1.5, state.mine.gain - target.gain);
      const live = phase === "tune", clear = phase === "heard" || phase === "done" ? 1 : live ? clamp(1.22 - off * 4) : 0, tuned = off < .085;
      if (live) {
        state.time += dt;
        state.held = tuned ? state.held + dt : Math.max(0, state.held - dt * 1.5);
        if (timer.current) timer.current.textContent = clock(state.time);
        radio.current?.tune(clear, off, t);
        if (now - wrote > 70 && words.current) {
          wrote = now;
          // Letters settle one by one as the signal clears up.
          words.current.textContent = [...line].map((letter, i) => /[\s.,:]/.test(letter) || (i * .618) % 1 < clear * 1.02 - .06 ? letter : "▒░▓#%/"[(i * 7 + Math.floor(t * 9)) % 6]).join("");
        }
        if (state.held >= hold) { state.held = 0; lock.current(); return; }
      }
      c.fillStyle = "#0c0f0b";
      c.fillRect(0, 0, w, h);
      c.lineWidth = 1;
      c.strokeStyle = "#ffb64c22";
      c.beginPath();
      for (let x = 0; x <= w; x += w / 12) { c.moveTo(x, 0); c.lineTo(x, h); }
      for (let y = 0; y <= h; y += h / 6) { c.moveTo(0, y); c.lineTo(w, y); }
      c.stroke();
      const wave = ({ pitch, gain }: Wave, color: string, width: number, rough: number) => {
        c.beginPath();
        for (let x = 0; x <= w; x += 3) {
          const fuzz = rough ? (Math.sin(x * 12.9 + Math.floor(t * 22) * 7) + Math.sin(x * 4.7 + t * 31)) * rough : 0;
          c.lineTo(x, h / 2 + Math.sin(x / w * Math.PI * 2 * (1.5 + pitch * 6) + (reduced ? 0 : t * 2.2)) * h * .43 * (.12 + .88 * gain) + fuzz);
        }
        c.lineWidth = width * 3.4; c.globalAlpha = .18; c.strokeStyle = color; c.stroke();
        c.lineWidth = width; c.globalAlpha = 1; c.stroke();
      };
      wave(target, "#ffab2e", 5, reduced ? 0 : 13 * (1 - clear));
      wave(state.mine, clear > .9 ? "#6dffa8" : "#5dd6ff", 4, 0);
      if (state.held > 0) { c.fillStyle = "#6dffa8"; c.fillRect(0, h - 10, w * state.held / hold, 10); }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [phase, station, reduced, line]);

  useEffect(() => {
    const set = radio.current, own = clips[he ? "he" : "en"];
    if (phase !== "tune") set?.quiet();
    if (phase === "tune" || phase === "heard") {
      void set?.speak(own[station], phase === "tune");
      if (own[station + 1]) void set?.load(own[station + 1]);
    } else void set?.speak(undefined, false);
    if (phase === "heard" && words.current) words.current.textContent = line;
  }, [phase, line, station, he]);

  function begin() {
    if (!radio.current) try { radio.current = receiver(); radio.current.mute(muted); } catch { /* No audio device. */ }
    sim.current = { mine: { pitch: .5, gain: .5 }, time: 0, held: 0 };
    setMine(sim.current.mine);
    setStation(0);
    setPhase("tune");
  }
  function next() {
    if (station + 1 < messages.length) { setStation(station + 1); setPhase("tune"); return; }
    const time = sim.current.time;
    setFinished(time);
    if (!best || time < best) {
      setBest(time);
      try { localStorage.setItem(storage, String(time)); } catch { /* Session only. */ }
    }
    cue("boot");
    onWin();
    setPhase("done");
  }
  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    set({ pitch: (event.clientX - box.left) / box.width, gain: 1 - (event.clientY - box.top) / box.height });
  }
  const tuning = phase === "tune", locked = phase === "done" ? messages.length : station + Number(phase === "heard");
  return <div className={s.signal} data-phase={phase}>
    <div className={s.top}>
      <ol aria-label={he ? "תחנות" : "Stations"}>{messages.map((_, i) => <li key={i} data-on={i < locked} data-now={i === station && tuning}>{i + 1}</li>)}</ol>
      <span>{he ? "זמן" : "Time"} <b ref={timer} dir="ltr">0:00</b></span>
      {best > 0 && <span>{he ? "שיא" : "Best"} <b dir="ltr">{clock(best)}</b></span>}
      <button aria-pressed={!muted} aria-label={he ? "צליל" : "Sound"} onClick={() => { radio.current?.mute(!muted); setMuted(!muted); }}>{muted ? <VolumeX /> : <Volume2 />}</button>
    </div>
    <div className={s.case}>
      <canvas ref={canvas} width={760} height={270} className={s.scope} aria-hidden="true"
        onPointerDown={event => { if (tuning) { event.currentTarget.setPointerCapture(event.pointerId); point(event); } }}
        onPointerMove={event => { if (tuning && event.currentTarget.hasPointerCapture(event.pointerId)) point(event); }} />
      <div className={s.paper} data-paper dir={he ? "rtl" : "ltr"}>
        <small>{phase === "heard" ? messages[station].sender[language] : tuning ? he ? `שידור ${station + 1}` : `Transmission ${station + 1}` : he ? "מקלט" : "Receiver"}</small>
        {tuning || phase === "heard" ? <p ref={words} aria-hidden={tuning} aria-live="polite" />
          : <p>{phase === "ready" ? he ? "מישהו משדר על הגלים האלה. חמישה שידורים, הרבה רעש." : "Somebody is out there. Five messages, a lot of static."
            : he ? `כל חמשת השידורים, ב־${clock(finished)}. עכשיו אתם יודעים יותר מדי.` : `All five messages in ${clock(finished)}. Now you know too much.`}</p>}
      </div>
      <div className={s.deck} dir="ltr">
        <Knob label={he ? "תדר" : "Frequency"} value={mine.pitch} disabled={!tuning} onChange={pitch => set({ pitch })} />
        <div className={s.middle} dir={he ? "rtl" : "ltr"}>
          {tuning ? <p>{he ? "סובבו עד שהגל הכחול יושב על הכתום. האזינו לרעש." : "Turn until the blue wave sits on the orange one. Listen to the static."}</p>
            : <button autoFocus onClick={phase === "heard" ? next : begin}>{phase === "heard" ? station + 1 < messages.length ? he ? "לשידור הבא" : "Next signal" : he ? "סיום" : "Finish" : phase === "done" ? he ? "להקשיב שוב" : "Listen again" : he ? "להדליק" : "Switch on"}</button>}
        </div>
        <Knob label={he ? "עוצמה" : "Strength"} value={mine.gain} disabled={!tuning} onChange={gain => set({ gain })} />
      </div>
    </div>
  </div>;
}
