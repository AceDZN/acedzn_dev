"use client";

import { type PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { GripVertical, Maximize2, Play, Square, Undo2, Volume2, VolumeX, X } from "lucide-react";
import { useSamplerPlayback } from "./studio";
import Image from "next/image";
import styles from "./lab.module.css";
import s from "./tapecut.module.css";

type Clip = { track: number; source: number; start: number; length: number; at: number };
const duration = 8;
const step = .125;
const initial: Clip[] = [
  { track: 0, source: 1, start: 0, length: 3.5, at: 0 },
  { track: 0, source: 1, start: 4, length: 4, at: 4 },
  { track: 1, source: 0, start: 2, length: 1.5, at: 4 },
  { track: 1, source: 0, start: 6, length: 1, at: 6.5 },
  { track: 2, source: 2, start: 1, length: 5, at: 1 },
  { track: 2, source: 2, start: 6.5, length: 1.5, at: 6.5 },
];
const notes = [60, 67, 72, 64, 69, 76, 72, 67, 62, 69, 74, 77, 72, 67, 64, 62];
const percent = (seconds: number) => seconds / duration * 100 + "%";
const time = (seconds: number) => "00:0" + seconds.toFixed(3);

function sample(source: number, t: number) {
  const beat = t % .5;
  const note = t % .25;
  if (source === 1) {
    const key = [41, 45, 38, 43][Math.floor(t / 2)];
    const phase = 2 * Math.PI * 440 * beat * 2 ** ((key - 69) / 12);
    return (.14 * Math.sin(phase) + .04 * Math.sin(phase * 2)) * Math.exp(-6 * beat) * Math.min(1, beat * 100);
  }
  if (source === 2) {
    return .17 * Math.sin(340 * beat + 8 * (1 - Math.exp(-90 * beat))) * Math.exp(-22 * beat)
      + .052 * Math.sin(19087 * note) * Math.sin(29031 * note) * Math.exp(-65 * note);
  }
  const key = notes[Math.floor(t * 4) % notes.length] + (t >= 4 ? 12 : 0);
  const phase = 2 * Math.PI * 440 * note * 2 ** ((key - 69) / 12);
  return (.13 * Math.sin(phase) + .038 * Math.sin(phase * 3)) * Math.exp(-note * 10)
    * Math.min(1, note * 220) * (.72 + .28 * Math.cos(7 * t));
}

// Each clip crops the same trace that was used in the sampler.
const resolution = 64;
function trace(source: number) {
  return Array.from({ length: duration * resolution }, (_, x) => {
    let peak = 0;
    for (let j = 0; j < 24; j++) peak = Math.max(peak, Math.abs(sample(source, (x + j / 24) / resolution)));
    const y = Math.ceil(peak * 96);
    return `M${x} -${y}v${2 * y}`;
  }).join("");
}

function createPlayer() {
  const context = new AudioContext();
  const rate = 24000;
  const buffers = [0, 1, 2].map(source => {
    const buffer = context.createBuffer(1, duration * rate, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = sample(source, i / rate);
    return buffer;
  });
  const gains = buffers.map(() => {
    const gain = context.createGain();
    gain.connect(context.destination);
    return gain;
  });
  let sources: AudioBufferSourceNode[] = [];
  return {
    context, gains,
    stop() {
      sources.forEach(node => node.stop());
      sources = [];
    },
    play(clips: Clip[], preview: boolean) {
      const when = context.currentTime + .025;
      sources = clips.map(clip => {
        const node = context.createBufferSource();
        node.buffer = buffers[clip.source];
        const fade = context.createGain();
        node.connect(fade).connect(preview ? context.destination : gains[clip.track]);
        const from = when + clip.at;
        fade.gain.setValueAtTime(0, from).linearRampToValueAtTime(1, from + .004)
          .setValueAtTime(1, from + clip.length - .01).linearRampToValueAtTime(0, from + clip.length);
        node.start(from, clip.start, clip.length);
        return node;
      });
      return when;
    },
  };
}

export function Tapecut({ he }: { he: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const player = useRef<ReturnType<typeof createPlayer> | null>(null);
  const frame = useRef(0);
  const drag = useRef<number | null>(null);
  const [range, setRange] = useState([1, 3]);
  const [start, end] = range;
  const [clips, setClips] = useState(initial);
  const [muted, setMuted] = useState([false, false, false]);
  const [playing, setPlaying] = useState<"mix" | "preview" | null>(null);
  useSamplerPlayback(!!playing);
  const [failed, setFailed] = useState(false);
  const waves = useMemo(() => [0, 1, 2].map(trace), []);
  const selection = { track: 1, source: 0, start, length: end - start, at: 0 };

  useEffect(() => () => {
    cancelAnimationFrame(frame.current);
    void player.current?.context.close();
  }, []);

  function stop() {
    cancelAnimationFrame(frame.current);
    player.current?.stop();
    setPlaying(null);
  }

  function play(mode: "mix" | "preview") {
    stop();
    if (playing === mode) return;
    try {
      const audio = player.current ??= createPlayer();
      void audio.context.resume().catch(() => { stop(); setFailed(true); });
      const preview = mode === "preview";
      audio.gains.forEach((gain, i) => { gain.gain.value = muted[i] ? 0 : 1; });
      const when = audio.play(preview ? [selection] : clips, preview);
      setFailed(false);
      setPlaying(mode);
      function tick() {
        const t = Math.max(0, audio.context.currentTime - when);
        if (t >= (preview ? selection.length : duration)) return stop();
        root.current?.style.setProperty("--head", percent(t + (preview ? start : 0)));
        frame.current = requestAnimationFrame(tick);
      }
      tick();
    } catch {
      stop();
      setFailed(true);
    }
  }

  function add(track = 1, at = (clips.length - initial.length) * 1.25) {
    if (clips.length >= initial.length + 6) return;
    stop();
    setClips([...clips, { ...selection, track, at: Math.max(0, Math.min(duration - selection.length, at)) }]);
  }

  function select(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const time = (event.clientX - bounds.left) / bounds.width * duration;
    const point = Math.max(0, Math.min(duration, Math.round(time / step) * step));
    if (event.type === "pointerdown") {
      if (!event.isPrimary || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      stop();
      const hit = 12 * duration / bounds.width;
      if (Math.min(Math.abs(time - start), Math.abs(time - end)) < hit) {
        drag.current = Math.abs(start - time) < Math.abs(end - time) ? end : start;
      } else {
        drag.current = Math.min(duration - step, point);
        setRange([drag.current, drag.current + step]);
      }
      return;
    }
    if (drag.current === null || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const anchor = drag.current;
    if (point !== anchor) setRange([Math.min(point, anchor), Math.max(point, anchor)]);
  }

  function wave(source = 0, offset = 0, length = duration) {
    return <svg aria-hidden="true" className={s.wave} viewBox={`${offset * resolution} -20 ${length * resolution} 40`} preserveAspectRatio="none">
      <path d={waves[source]} stroke="currentColor" strokeWidth=".92" />
    </svg>;
  }

  function transport(mode: "mix" | "preview") {
    const active = playing === mode;
    const label = mode === "mix" ? he ? "ניגון המיקס" : "Play mix" : he ? "השמעת הבחירה" : "Preview selection";
    const title = active ? he ? "עצירה" : "Stop" : label;
    const Icon = active ? Square : Play;
    return <button className={s.play} title={title} aria-label={title} onClick={() => play(mode)}><Icon fill="currentColor" /></button>;
  }

  function editor(large: boolean) {
    const resize = large ? he ? "סגירה" : "Close demo" : he ? "הגדלת הדגמה" : "Expand demo";
    const full = clips.length >= initial.length + 6;
    return <div className={s.editor}>
      <div className={s.header}>
        <Image src="/lab/marks/tapecut.png" width={36} height={36} alt="" unoptimized />
        <b>tapecut</b><span>{he ? "דגימת שמע" : "Sampler"}</span>
        {large && <small>Keys.wav</small>}
        <button aria-label={resize} title={resize} aria-haspopup={large ? undefined : "dialog"}
          onClick={() => large ? dialog.current?.close() : dialog.current?.showModal()}>
          {large ? <X /> : <Maximize2 />}
        </button>
      </div>
      <div className={s.source} onPointerDown={select} onPointerMove={select} onLostPointerCapture={() => { drag.current = null; }}>
        {wave()}
        <div className={s.selection} style={{ left: percent(start), width: percent(end - start) }}>
          {wave(0, start, end - start)}
        </div>
        {range.map((value, i) => (
          <input key={i} type="range" aria-label={i ? he ? "סוף הבחירה" : "Selection end" : he ? "תחילת הבחירה" : "Selection start"}
            min={i ? start + step : 0} max={i ? duration : end - step} step={step} value={value}
            aria-valuetext={time(value)} style={{ left: percent(value) }}
            onChange={e => { stop(); setRange(i ? [start, +e.target.value] : [+e.target.value, end]); }} />
        ))}
        {playing === "preview" && <i className={s.head} />}
      </div>
      <div className={s.actions}>
        {transport("preview")}
        <span>{time(start)} – {time(end)}</span>
        <button aria-label={he ? "ביטול ההוספה" : "Undo last sample"} disabled={clips.length === initial.length}
          onClick={() => { stop(); setClips(clips.slice(0, -1)); }}><Undo2 /></button>
      </div>
      <div className={s.bridge}>
        <button disabled={full} draggable={!full} aria-label={he ? "הוספה לציר הזמן" : "Add to timeline"}
          onDragStart={e => e.dataTransfer.setData("application/x-tapecut", "clip")} onClick={() => add()}>
          <GripVertical />{full ? he ? "הציר מלא" : "Timeline full" : he ? "הוספה לציר הזמן" : "Add to timeline"}
        </button>
      </div>
      <div className={s.ruler}>{transport("mix")}<span>{[0,2,4,6,8].map(t => <small key={t}>00:0{t}</small>)}</span></div>
      <div className={s.tracks}>
        {["A", "B", "C"].map((name, i) => (
          <div key={name} className={s.track}>
            <button aria-pressed={muted[i]} aria-label={(he ? "השתקת ערוץ " : "Mute track ") + name}
              onClick={() => {
                const audio = player.current;
                if (audio) audio.gains[i].gain.setTargetAtTime(muted[i] ? 1 : 0, audio.context.currentTime, .01);
                setMuted(muted.map((value, j) => i === j ? !value : value));
              }}>{name}{muted[i] ? <VolumeX /> : <Volume2 />}</button>
            <div className={s.lane} onDragOver={e => { if (e.dataTransfer.types.includes("application/x-tapecut")) e.preventDefault(); }}
              onDrop={e => {
                if (!e.dataTransfer.types.includes("application/x-tapecut")) return;
                e.preventDefault();
                const bounds = e.currentTarget.getBoundingClientRect();
                add(i, Math.round((e.clientX - bounds.left) / bounds.width * duration / step) * step);
              }}>
              {clips.map((clip, j) => clip.track === i && <div key={j} data-added={j >= initial.length}
                style={{ left: percent(clip.at), width: percent(clip.length) }}>
                {wave(clip.source, clip.start, clip.length)}
              </div>)}
            </div>
          </div>
        ))}
        {playing === "mix" && <div className={s.cursor}><i className={s.head} /></div>}
      </div>
      <span role="status" dir="auto" className={s.status}>
        {failed ? he ? "השמע אינו זמין" : "Audio unavailable" : clips.length > initial.length
          ? he ? `דגימות שנוספו: ${clips.length - initial.length}` : `Samples added: ${clips.length - initial.length}`
          : he ? "גררו לבחירת דגימה והוסיפו אותה לציר הזמן" : "Drag to select a sample, then add it to the timeline."}
      </span>
    </div>;
  }

  return <div ref={root} className={s.root}>
    {editor(false)}
    <dialog ref={dialog} className={`${styles.reader} ${s.dialog}`} aria-label="Tapecut">{editor(true)}</dialog>
  </div>;
}
