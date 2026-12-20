"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft, ArrowRight, AudioLines, Bot, ChevronDown, CodeXml, Cpu, Disc3, ExternalLink,
  FileAudio, Folder, Globe, Languages, Maximize2, Mic, Music2, Pause, Play, Repeat2, SlidersHorizontal, Volume2, VolumeX, Waves, X,
} from "lucide-react";
import type { Project } from "@/lib/projects";
import styles from "./lab.module.css";
import paper from "./projects.module.css";

export type LabProject = Pick<Project, "slug" | "name" | "description" | "technologies" | "url" | "status">;

type Props = {
  he: boolean;
  project: LabProject;
  projects: { slug: string; name: string }[];
  onProject: (slug: string) => void;
  eject: () => void;
  ejecting: boolean;
};

function summary(slug: string, he: boolean) {
  if (slug === "tapecut") return {
    heading: he ? "עריכה ומיקס של דגימות קול" : "Cut samples and mix tracks",
    stats: [
      [FileAudio, "16-bit", he ? "ייצוא WAV" : "WAV export"],
      [AudioLines, "320", he ? "קצב MP3 מרבי" : "kbps MP3 max"],
      [Folder, "Local", he ? "שמירה אוטומטית" : "auto-save"],
    ],
    stack: [0, 1, 3],
  } as const;
  if (slug === "fuzzbox") return {
    heading: he ? "נגן מוזיקה עם תצוגות קצב" : "Visuals that follow the beat",
    stats: [
      [SlidersHorizontal, "10", he ? "ערוצי אקולייזר" : "EQ bands"],
      [Disc3, "13", he ? "הגדרות צליל" : "sound presets"],
      [Waves, "3", he ? "עיצובים" : "player skins"],
    ],
    stack: [0, 1, 7],
  } as const;
  return {
    heading: he ? "מורה פרטי לשיחה באנגלית" : "A tutor for spoken English",
    stats: [
      [Mic, "Voice", he ? "שיחה בזמן אמת" : "live dialogue"],
      [Languages, "CEFR", he ? "תוכנית לימודים" : "curriculum"],
      [Bot, "AI", he ? "תרגול מותאם" : "adaptive practice"],
    ],
    stack: [0, 1, 3],
  } as const;
}

const instruments = ["Keys", "Bass", "Drums"];
const treatments = ["Flat", "Bass", "Bright"];
const loopSeconds = 4;
const melody = [60, 64, 67, 69, 74, 72, 67, 64, 60, 63, 67, 70, 74, 70, 67, 63];
const roots = [41, 38, 44, 39];

// Three locally synthesized stems. They share a sample clock, so muting
// or filtering a channel never changes its position in the arrangement.
function beat(t: number) {
  const tick = Math.floor(t * 4);
  const key = melody[tick];
  const root = roots[Math.floor(t)];
  const note = t % .25, pulse = t % .5;
  const phase = 2 * Math.PI * 440;
  const keys = phase * note * 2 ** ((key - 69) / 12);
  const bass = phase * pulse * 2 ** ((root - 69) / 12);
  const tap = (Math.sin(keys) + .26 * Math.sin(2 * keys)) * Math.exp(-16 * note) * Math.min(1, note * 190);
  const low = (Math.sin(bass) + .36 * Math.sin(2 * bass)) * Math.exp(-8 * pulse) * Math.min(1, pulse * 72);
  const kick = Math.sin(346 * pulse + 9 * (1 - Math.exp(-83 * pulse))) * Math.exp(-20 * pulse);
  const hat = Math.sin(16044 * note) * Math.sin(27503 * note) * Math.exp(-79 * note);
  return [.073 * tap, .145 * low, .15 * kick + .044 * hat];
}

function audioPreview() {
  const context = new AudioContext();
  const filter = context.createBiquadFilter();
  filter.type = "lowshelf";
  filter.frequency.value = 285;
  filter.connect(context.destination);
  const rate = 24000;
  const buffers = instruments.map(() => context.createBuffer(1, rate * loopSeconds, rate));
  const samples = buffers.map(buffer => buffer.getChannelData(0));
  for (let i = 0; i < samples[0].length; i++) {
    const frame = beat(i / rate);
    for (let j = 0; j < samples.length; j++) samples[j][i] = frame[j];
  }
  const start = context.currentTime + .03;
  const channels = buffers.map(buffer => {
    const gain = context.createGain();
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain).connect(filter);
    source.start(start);
    return gain;
  });
  return {
    context, start,
    mix(active: boolean[], preset: number) {
      channels.forEach((channel, i) => channel.gain.setTargetAtTime(active[i] ? 1 : 0, context.currentTime, .012));
      filter.gain.setTargetAtTime([0, 6, -7][preset], context.currentTime, .03);
    },
  };
}

// Sample the same score for the small, static timeline. Only the playhead
// needs a frame callback while playback is running.
function waveform(track: number) {
  let d = "";
  for (let x = 0; x < 144; x++) {
    let peak = 0;
    for (let k = 0; k < 24; k++) {
      const sample = beat((x + k / 24) / 144 * loopSeconds);
      const level = track === -1 ? sample[0] + sample[1] + sample[2] : sample[track];
      peak = Math.max(peak, Math.abs(level));
    }
    const height = 1 + Math.min(17, peak * (track === -1 ? 58 : 110));
    d += `M${x} ${(18 - height).toFixed(1)}v${(2 * height).toFixed(1)}`;
  }
  return d;
}

// The compact and enlarged views share the same controls, score and audio clock.
function Demo({ he, children }: { he: boolean; children: (resize: ReactNode) => ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      {children(
        <button className={paper.resize} aria-label={he ? "הגדלת הדגמה" : "Expand demo"} aria-haspopup="dialog"
          onClick={() => { setExpanded(true); dialog.current?.showModal(); }}>
          <Maximize2 />
        </button>
      )}
      <dialog className={styles.reader} ref={dialog} onClose={() => setExpanded(false)}
        aria-label={he ? "הדגמה מוגדלת" : "Expanded demo"}>
        {expanded && children(
          <button className={paper.resize} aria-label={he ? "סגירה" : "Close demo"} onClick={() => dialog.current?.close()}>
            <X />
          </button>
        )}
      </dialog>
    </>
  );
}

function AudioDesk({ mixer, he }: { mixer: boolean; he: boolean }) {
  const engine = useRef<ReturnType<typeof audioPreview> | null>(null);
  const screen = useRef<HTMLDivElement>(null);
  const traces = useMemo(() => (mixer ? [0, 1, 2] : [-1]).map(waveform), [mixer]);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState([true, true, true]);
  const [preset, setPreset] = useState(0);

  useEffect(() => () => {
    void engine.current?.context.close();
    engine.current = null;
  }, []);
  useEffect(() => {
    if (!playing || !engine.current) return;
    const { context, start } = engine.current;
    let frame = 0;
    function tick() {
      const elapsed = Math.max(0, context.currentTime - start) % loopSeconds;
      screen.current?.style.setProperty("--position", `${100 * elapsed / loopSeconds}%`);
      frame = requestAnimationFrame(tick);
    }
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) tick();
    function pauseWhenHidden() {
      if (document.hidden && context.state === "running") void context.suspend().then(() => setPlaying(false));
    }
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", pauseWhenHidden);
    };
  }, [playing]);

  async function toggle() {
    try {
      const deck = engine.current ??= audioPreview();
      deck.mix(active, preset);
      if (playing) await deck.context.suspend();
      else await deck.context.resume();
      setPlaying(deck.context.state === "running");
    } catch {
      void engine.current?.context.close();
      engine.current = null;
      setPlaying(false);
      setFailed(true);
    }
  }

  const options = mixer ? instruments : treatments;
  return (
    <div ref={screen}>
      <Demo he={he}>{resize => (
        <div className={mixer ? paper.mixer : paper.player}>
          <div className={paper.transport}>
            <button onClick={toggle} disabled={failed} aria-label={playing ? he ? "השהיה" : "Pause demo" : he ? "נגינת הדגמה" : "Play demo"}>
              {playing ? <Pause /> : <Play />}
            </button>
            <b>{failed ? he ? "אודיו לא זמין" : "Audio unavailable" : mixer ? "studio-loop.wav" : "Velvet Hours"}</b>
            <Repeat2 /> 0:04 {resize}
          </div>
          <div className={paper.tracks}>
            {traces.map((d, i) => (
              <svg viewBox="0 0 144 36" preserveAspectRatio="none" aria-hidden="true" key={i} data-muted={!active[i]}>
                <path d={d} />
              </svg>
            ))}
            <span />
          </div>
          <div className={paper.switches}>
            {options.map((label, i) => (
              <button key={label} aria-pressed={mixer ? active[i] : preset === i}
                onClick={() => {
                  const next = active.map((on, index) => mixer && index === i ? !on : on);
                  setActive(next);
                  if (!mixer) setPreset(i);
                  engine.current?.mix(next, mixer ? 0 : i);
                }}>
                {mixer && (active[i] ? <Volume2 /> : <VolumeX />)}
                {he ? (mixer ? ["קלידים", "בס", "תופים"] : ["רגיל", "בס", "בהיר"])[i] : label}
              </button>
            ))}
          </div>
        </div>
      )}</Demo>
    </div>
  );
}

const practice = [
  { question: "Would you like a drink?", yes: "Water, please.", no: "I’m seven." },
  { question: "Where are you going?", yes: "To the park.", no: "At noon." },
  { question: "When is your birthday?", yes: "In June.", no: "In London." },
];

function Conversation({ he }: { he: boolean }) {
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState("");
  const focusAnswers = useRef<HTMLElement | null>(null);
  useEffect(() => {
    focusAnswers.current?.querySelector("button")?.focus({ preventScroll: true });
    focusAnswers.current = null;
  }, [index, result]);
  const { question, yes, no } = practice[index];
  return (
    <Demo he={he}>{resize => (
      <div className={paper.chat}>
        <div><Image alt="" width={44} height={44} src="/lab/marks/goeddy.png" unoptimized />
          <strong>GoEddy</strong><span>{index + 1} / {practice.length}</span>{resize}</div>
        <strong lang="en">{question}</strong>
        <span aria-live="polite">
          {result === yes ? he ? "כל הכבוד!" : "Well done!" : result ? he ? "נסו שוב" : "Try again" :
            he ? "בחרו את התשובה המתאימה" : "Choose a reply"}
        </span>
        <div>{result === yes ? (
          <button onClick={event => {
            focusAnswers.current = event.currentTarget.parentElement;
            setIndex((index + 1) % practice.length);
            setResult("");
          }}>
            {index === practice.length - 1 ? he ? "שוב" : "Replay" : he ? "הבא" : "Next"}<ArrowRight />
          </button>
        ) : (index % 2 ? [yes, no] : [no, yes]).map(reply => (
          <button key={reply} lang="en" aria-pressed={result === reply} onClick={event => {
            if (reply === yes) focusAnswers.current = event.currentTarget.parentElement;
            setResult(reply);
          }}>{reply}</button>
        ))}</div>
      </div>
    )}</Demo>
  );
}

export function ProjectPanel({ he, project, projects, onProject, eject, ejecting }: Props) {
  const lang = he ? "he" : "en";
  const { slug, name, description, url, technologies, status } = project;
  const info = summary(slug, he);
  const preview = status === "coming-soon";
  return (
    <article data-project={slug} inert={ejecting} className={`${styles.book} ${paper.panel}`} aria-labelledby="project-heading">
      <div className={styles.crumbs}>
        <a href={`/${lang}/projects`}><ArrowLeft />{he ? "פרויקטים" : "Projects"}</a>
        <span>/</span><b>{name}</b>
        <label className={styles.picker}>
          <span /><span>{he ? "פרויקטים פעילים" : "Active Projects"}</span><ChevronDown />
          <select aria-label={he ? "בחירת פרויקט" : "Select a project"} value={slug}
            onChange={e => onProject(e.target.value)}>
            {projects.map(p => <option value={p.slug} key={p.slug}>{p.name}</option>)}
          </select>
        </label>
      </div>
      <h1 id="project-heading" dir="ltr" tabIndex={-1}>
        <Image src={`/lab/marks/${slug}.png`} alt="" width={144} height={144} unoptimized />{name}
      </h1>
      <h2>{info.heading}</h2>
      <p>{description}</p>
      <div className={styles.showcase}>
        <div className={styles.laptop} dir="ltr">
          {slug === "goeddy" ? <Conversation he={he} /> : <AudioDesk key={slug} he={he} mixer={slug === "tapecut"} />}
        </div>
        <dl>
          {info.stats.map(([Icon, value, label]) => (
            <div key={label}><dt><Icon /><span>{label}</span></dt><dd dir="ltr">{value}</dd></div>
          ))}
        </dl>
      </div>
      <a className={styles.stack} href={`/${lang}/projects/${slug}`} title={he ? "פרטי הפרויקט" : "Project details"}>
        <b><span className={paper.hidden}>{he ? "פרטי הפרויקט " : "Project details "}</span>{he ? "טכנולוגיות" : "Tech Stack"}</b>
        {info.stack.map((index, i) => {
          const Icon = [CodeXml, Cpu, slug === "tapecut" ? Music2 : Globe][i];
          const tech = technologies[index];
          const mark = tech === "Next.js" ? <i>N</i> : tech === "TypeScript" ? <i>TS</i> : <Icon />;
          return <span key={index}>{mark}{tech}</span>;
        })}
        <ArrowLeft className={paper.details} />
      </a>
      <div className={styles.actions}>
        <a className={styles.primary} href={url} target="_blank" rel="noopener noreferrer">
          <ExternalLink />{he ? (preview ? "הצצה ל־" : "לאתר ") : preview ? "Preview " : "Visit "}{name}
        </a>
        <button onClick={eject}><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M2 15 12 3l10 12zM2 18h20v3H2z" /></svg>{he ? "חזרה למעבדה" : "Eject"}</button>
      </div>
    </article>
  );
}
