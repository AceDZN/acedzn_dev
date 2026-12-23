"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Volume2, VolumeX, X } from "lucide-react";
import { armedFor, colors, meltdownAudio, penalty, rewindFor, rig, type Meltdown, type MeltdownPhase } from "./meltdown";
import s from "./meltdown.module.css";

const recordKey = "lab-defuse-best";
const clockText = (seconds: number) => {
  const cents = Math.max(0, Math.ceil(seconds * 100));
  return String(Math.floor(cents / 100)).padStart(2, "0") + ":" + String(cents % 100).padStart(2, "0");
};

export function MeltdownFilm({ he, live, reduced, control, phase, setPhase, onClose }: {
  he: boolean;
  live: boolean;
  reduced: boolean;
  control: Meltdown;
  phase: MeltdownPhase;
  setPhase: (phase: MeltdownPhase) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const clock = useRef<HTMLTimeElement>(null);
  const audio = useRef<ReturnType<typeof meltdownAudio> | null>(null);
  const [muted, setMuted] = useState(false);
  const [bomb, setBomb] = useState(() => rig());
  const [cut, setCut] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number>();
  const [doubt, setDoubt] = useState(false);
  const [result, setResult] = useState<{ left: number; best: boolean }>();
  // The last clue is a lie for its first second and a half.
  const step = cut.length;
  const clue = bomb.clues[Math.min(step, 2)];

  function go(next: MeltdownPhase) {
    control.go(next);
    setPhase(next);
  }

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.focus();
    return () => el.close();
  }, []);

  useEffect(() => {
    let sounds: ReturnType<typeof meltdownAudio> | null = null;
    try { sounds = audio.current = meltdownAudio(); } catch { /* No audio device. */ }
    return () => { sounds?.close(); audio.current = null; };
  }, []);

  useEffect(() => {
    const sounds = audio.current;
    const timers: number[] = [];
    const later = (seconds: number, action: () => void) => timers.push(window.setTimeout(action, seconds * 1000));
    if (phase === "armed") {
      sounds?.braam();
      later(.7, () => audio.current?.siren());
      later(1.75, () => audio.current?.braam());
      later(reduced ? 1.2 : armedFor, () => { control.go("defuse"); setPhase("defuse"); });
    } else if (phase === "boom") {
      sounds?.boom();
    } else if (phase === "saved") {
      sounds?.hero();
      later(1.55, () => audio.current?.boom(.55));
    } else if (phase === "rewind") {
      sounds?.rewind();
      later(reduced ? .1 : rewindFor, () => {
        setBomb(rig());
        setCut([]);
        setWrong(undefined);
        setDoubt(false);
        control.go("defuse");
        setPhase("defuse");
      });
    }
    return () => timers.forEach(window.clearTimeout);
  }, [phase, reduced, control, setPhase]);

  // Accumulate frame time, so a background tab holds the fuse.
  useEffect(() => {
    if (phase !== "defuse") return;
    let frame = 0, last = performance.now(), beat = Math.ceil(control.left);
    function run(now: number) {
      control.burn(Math.min(.1, (now - last) / 1000));
      last = now;
      if (clock.current) clock.current.textContent = clockText(control.left);
      if (dialog.current) dialog.current.dataset.urgent = String(control.left < 8);
      const next = Math.ceil(control.left * (control.left < 8 ? 2 : 1));
      if (next !== beat) {
        beat = next;
        audio.current?.tick(control.left < 8);
        if (control.left >= 8 && next % 4 === 0) audio.current?.siren();
      }
      if (control.left <= 0) {
        control.go("boom");
        setPhase("boom");
        return;
      }
      frame = requestAnimationFrame(run);
    }
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [phase, control, setPhase]);

  useEffect(() => {
    if (phase !== "defuse" || step !== 2 || doubt) return;
    const timer = window.setTimeout(() => setDoubt(true), 1500);
    return () => window.clearTimeout(timer);
  }, [phase, step, doubt]);

  useEffect(() => {
    if (wrong === undefined) return;
    const timer = window.setTimeout(() => setWrong(undefined), 520);
    return () => window.clearTimeout(timer);
  }, [wrong]);

  useEffect(() => {
    if (phase === "boom" || phase === "saved") dialog.current?.querySelector<HTMLButtonElement>("[data-next]")?.focus();
  }, [phase]);

  function snip(index: number) {
    if (phase !== "defuse" || cut.includes(index)) return;
    if (index !== clue.target) {
      control.slip();
      setWrong(index);
      audio.current?.wrong();
      return;
    }
    audio.current?.snip();
    setCut([...cut, index]);
    if (step < 2) return;
    let previous = 0;
    try { previous = Number(localStorage.getItem(recordKey)) || 0; } catch { /* Private browsing. */ }
    const best = control.left > previous;
    if (best) try { localStorage.setItem(recordKey, String(control.left)); } catch { /* Session only. */ }
    setResult({ left: control.left, best });
    go("saved");
  }

  const shout = step === 2 && !doubt ? clue.bait! : clue;
  return <dialog ref={dialog} tabIndex={-1} className={s.film} data-phase={phase} data-live={live} dir={he ? "rtl" : "ltr"}
    aria-label={he ? "הכפתור האדום" : "The red button"}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onKeyDown={event => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const index = Number(event.key) - 1;
      if (bomb.wires[index]) snip(index);
    }}>
    <div className={s.tint} aria-hidden="true" />
    <div className={s.bar} aria-hidden="true" />
    <div className={s.bar} aria-hidden="true" data-lower />
    <div className={s.corner}>
      <button aria-pressed={!muted} aria-label={he ? "צליל" : "Sound"}
        onClick={() => { audio.current?.mute(!muted); setMuted(!muted); }}>{muted ? <VolumeX /> : <Volume2 />}</button>
      <button aria-label={he ? "לברוח" : "Run away"} onClick={onClose}><X /></button>
    </div>

    {phase === "armed" && <div className={s.titles}>
      <p>{he ? "היה שלט אחד." : "There was one sign."}</p>
      <h2>{he ? "לחצתם על הכפתור." : "You pushed it."}</h2>
    </div>}

    {phase === "defuse" && <section className={s.device} data-wrong={wrong !== undefined}>
      <div className={s.head}>
        <time ref={clock} role="timer" dir="ltr">{clockText(control.left)}</time>
        <div className={s.lamps} role="img" aria-label={step + "/3"}>{[0, 1, 2].map(i => <i key={i} data-on={i < step} />)}</div>
        <p aria-live="assertive" key={step + String(doubt)}><b>{he ? "אלכס" : "Alex"}</b>{he ? shout.he : shout.en}</p>
      </div>
      <div className={s.loom} dir="ltr">
        {bomb.wires.map((wire, i) => {
          const name = he ? "החוט " + colors[wire.color].he : wire.color + " wire";
          return <button key={wire.color} data-cut={cut.includes(i)} data-wrong={wrong === i} disabled={cut.includes(i)}
            aria-label={`${i + 1}: ${name}, ${wire.label}`} onClick={() => snip(i)}
            style={{ "--wire": colors[wire.color].hex, "--sag": (i - 2) * 5 + "px" } as CSSProperties}>
            <kbd>{i + 1}</kbd>
            <svg viewBox="0 0 60 120" preserveAspectRatio="none" aria-hidden="true">
              {cut.includes(i)
                ? <><path d="M30 0C24 26 40 32 27 49" /><path d="M30 120C36 96 20 88 35 73" /></>
                : <path d={`M30 0C${12 + i * 5} 40 ${50 - i * 5} 78 30 120`} />}
            </svg>
            <span>{wire.label}</span>
            <small dir="auto">{he ? colors[wire.color].he.slice(1) : wire.color}</small>
          </button>;
        })}
      </div>
      <p className={s.help}>{he ? `3 חיתוכים נכונים. טעות עולה ${penalty} שניות.` : `Make 3 correct cuts. A mistake costs ${penalty} seconds.`}</p>
    </section>}

    {phase === "boom" && <>
      <div className={s.flash} aria-hidden="true" />
      <section className={s.card}>
        <p>{he ? "הפרודקשן נפל." : "Production is down."}</p>
        <h2>{he ? "זה היה החוט השני." : "It was the other wire."}</h2>
        <div>
          <button data-next onClick={() => go("rewind")}>{he ? "להריץ אחורה" : "Rewind the tape"}</button>
          <button onClick={onClose}>{he ? "להתרחק לאט" : "Back away slowly"}</button>
        </div>
      </section>
    </>}

    {phase === "rewind" && <div className={s.rewind} dir="ltr"><b>◀◀ REW</b><span>{he ? "25 שניות קודם" : "25 seconds earlier"}</span></div>}

    {phase === "saved" && <section className={s.card} data-win>
      <p>{he ? "אלכס סינדלובסקי, בסרט" : "Alex Sindalovsky in"}</p>
      <h2>{he ? "לא ללחוץ" : "Do Not Push"}</h2>
      <p role="status">{he ? "הפרודקשן ניצל. נשארו " : "Production saved with "}<bdi dir="ltr">{clockText(result?.left ?? 0)}</bdi>{he ? " על השעון." : " on the clock."}
        {result?.best && <strong>{he ? " שיא חדש!" : " New record!"}</strong>}</p>
      <div>
        <button data-next onClick={onClose}>{he ? "כותרות סיום" : "Roll credits"}</button>
        <button onClick={() => go("rewind")}>{he ? "סרט המשך" : "Make a sequel"}</button>
      </div>
    </section>}
  </dialog>;
}
