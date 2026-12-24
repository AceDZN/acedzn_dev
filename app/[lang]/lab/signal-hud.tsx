"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, Power, RotateCcw } from "lucide-react";
import { useSound } from "./studio";
import { Bar, type Shared } from "./game-hud";
import { messages, paintScope } from "./signal-lock";
import type { Control } from "./signal-stage";
import s from "./game-hud.module.css";

const storage = "lab-signal-time";
const clock = (time: number) => Math.floor(time / 60) + ":" + String(Math.floor(time % 60)).padStart(2, "0");
const names: Record<Control, [string, string]> = { pitch: ["Frequency", "תדר"], gain: ["Strength", "עוצמה"], scope: ["Drag the wave", "גררו את הגל"], power: ["Power", "הפעלה"] };

export function Signal({ he, reduced, out, onAward, onLeave, home, flat }: Shared & { flat: boolean }) {
  const { signal } = out;
  const host = useRef<HTMLDivElement>(null), tip = useRef<HTMLSpanElement>(null), main = useRef<HTMLButtonElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const snap = useCallback(() => ({ phase: signal.phase, station: signal.station, locked: signal.locked, seconds: Math.floor(signal.time), pitch: signal.mine.pitch, gain: signal.mine.gain }), [signal]);
  const [state, setState] = useState(snap);
  const { enabled, studio } = useSound();
  const { cue } = studio;
  const [best, setBest] = useState(() => { try { return Number(localStorage.getItem(storage)) || 0; } catch { return 0; } });
  const latest = useRef({ cue, onAward });
  useEffect(() => { latest.current = { cue, onAward }; });
  const { phase } = state, tuning = phase === "tune", language = he ? 1 : 0;

  const active = phase === "tune" || phase === "heard";
  useEffect(() => {
    if (!enabled || !active || !studio.context) return;
    signal.connect(studio.context, he);
    return () => signal.disconnect();
  }, [enabled, active, studio, signal, he]);

  useEffect(() => {
    signal.listen(() => {
      const { cue, onAward } = latest.current;
      if (signal.phase === "heard") cue("lock");
      if (signal.phase === "done") {
        cue("data");
        onAward("signal");
        setBest(old => {
          if (old && old <= signal.time) return old;
          try { localStorage.setItem(storage, String(signal.time)); } catch { /* Session only. */ }
          return signal.time;
        });
      }
      queueMicrotask(() => setState(snap()));
    });
    const timer = window.setInterval(() => setState(old => old.phase === signal.phase && old.seconds === Math.floor(signal.time) ? old : snap()), 250);
    return () => { signal.listen(); window.clearInterval(timer); signal.clearUp(); };
  }, [signal, snap]);
  // Without 3D there is no receiver to drive the clock, only its screen.
  useEffect(() => {
    if (!flat) return;
    let frame = 0, last = performance.now();
    const c = canvas.current!.getContext("2d")!;
    const draw = (now: number) => {
      signal.step(Math.min(.1, (now - last) / 1000), now / 1000, reduced);
      last = now;
      paintScope(c, 1024, 512, signal, now / 1000, reduced);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [flat, signal, reduced]);
  useEffect(() => {
    if (tuning) { host.current?.focus({ preventScroll: true }); return; }
    // Let the voice start before the card comes up.
    const timer = window.setTimeout(() => main.current?.focus({ preventScroll: true }), 400);
    return () => window.clearTimeout(timer);
  }, [tuning]);

  function turn(next: { pitch?: number; gain?: number }) {
    const before = signal.mine;
    signal.set(next);
    if (Math.floor(before.pitch * 24) !== Math.floor(signal.mine.pitch * 24) ||
        Math.floor(before.gain * 24) !== Math.floor(signal.mine.gain * 24)) cue("tick", .38, 1.25);
    setState(snap());
  }
  function advance() {
    if (phase === "heard") { cue("ratchet"); return signal.next(); }
    cue("switch");
    signal.begin();
  }
  const grip = useRef<{ part: Control; x: number; y: number; from: number } | null>(null);
  function grab(event: PointerEvent) {
    const hit = out.grab(event.clientX, event.clientY);
    if (!hit) return;
    if (hit.part === "power") { if (phase === "ready" || phase === "done") advance(); return; }
    if (!tuning) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    tip.current!.hidden = true;
    grip.current = { part: hit.part, x: event.clientX, y: event.clientY, from: hit.part === "scope" ? 0 : signal.mine[hit.part] };
    if (hit.part === "scope") turn({ pitch: hit.u, gain: hit.v });
  }
  function move(event: PointerEvent) {
    const held = grip.current;
    if (held && held.part !== "scope") return turn({ [held.part]: held.from + (event.clientX - held.x - (event.clientY - held.y)) / 420 });
    const hit = out.grab(event.clientX, event.clientY);
    if (held) { if (hit?.part === "scope") turn({ pitch: hit.u, gain: hit.v }); return; }
    if (event.pointerType !== "mouse") return;
    const useful = hit && (hit.part === "power" ? phase === "ready" || phase === "done" : tuning), el = tip.current!;
    host.current!.style.cursor = useful ? hit.part === "power" ? "pointer" : "grab" : "default";
    el.hidden = !useful;
    if (!useful) return;
    el.textContent = names[hit.part][language];
    el.style.left = event.clientX + "px";
    el.style.top = event.clientY + "px";
  }
  const drop = () => { grip.current = null; };
  function press(event: KeyboardEvent) {
    const [part, by] = ({ ArrowRight: ["pitch", 1], ArrowLeft: ["pitch", -1], ArrowUp: ["gain", 1], ArrowDown: ["gain", -1] } as Record<string, ["pitch" | "gain", number]>)[event.key] ?? [];
    if (!part || !tuning) return;
    event.preventDefault();
    turn({ [part]: signal.mine[part] + by! * (event.shiftKey ? .005 : .015) });
  }
  const message = messages[state.station];
  return <>
    <div ref={host} className={s.field} style={{ cursor: "default" }} tabIndex={-1} role="group"
      aria-label={he ? "מקלט. חצים ימינה ושמאלה לתדר, למעלה ולמטה לעוצמה." : "Receiver. Left and right arrows change the frequency, up and down the strength."}
      onKeyDown={press} onPointerDown={grab} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} onPointerLeave={() => { tip.current!.hidden = true; }}
      onWheel={event => { const hit = out.grab(event.clientX, event.clientY); if (hit && (hit.part === "pitch" || hit.part === "gain")) turn({ [hit.part]: signal.mine[hit.part] - event.deltaY / 6000 }); }} />
    <span ref={tip} className={s.tip} hidden aria-hidden="true" />
    <Bar home={home} title={he ? "נעילת תדר" : "Signal Lock"} onLeave={onLeave}>
      {phase !== "ready" && <dl className={s.stats}>
        <div><dt>{he ? "שידורים" : "Signals"}</dt><dd dir="ltr">{state.locked}/{messages.length}</dd></div>
        <div><dt>{he ? "זמן" : "Time"}</dt><dd dir="ltr">{clock(state.seconds)}</dd></div>
        {best > 0 && <div><dt>{he ? "שיא" : "Best"}</dt><dd dir="ltr">{clock(best)}</dd></div>}
      </dl>}
    </Bar>
    {flat && <canvas ref={canvas} className={s.scope} width={1024} height={512} aria-hidden="true" />}
    {tuning && !flat && <p className={s.foot}>{he ? "סובבו את שני הכפתורים עד שהגל הכחול יושב על הכתום, והחזיקו." : "Turn both knobs until the blue wave sits on the orange one, then hold it."}</p>}
    {/* The same knobs for keyboards, screen readers and browsers without 3D. */}
    {tuning && <div className={s.controls} role="group" aria-label={he ? "כפתורי המקלט" : "Receiver knobs"} dir="ltr">
      {(["pitch", "gain"] as const).map(part => <label key={part}>{names[part][language]}
        <input type="range" min="0" max="1" step=".005" value={state[part]} onChange={event => turn({ [part]: Number(event.target.value) })} /></label>)}
    </div>}
    <p className={s.quiet} role="status">{phase === "heard" ? message.sender[language] + ": " + message.text[language] : ""}</p>
    {!tuning && <section key={phase + state.station} className={s.card} data-low={!flat}>
      {phase === "heard" ? <>
        <small>{message.sender[language]}</small>
        <p className={s.words}>{message.text[language]}</p>
      </> : <>
        <h3>{phase === "ready" ? he ? "מישהו משדר" : "Somebody is out there" : he ? "קלטתם את כולם" : "You heard them all"}</h3>
        <p>{phase === "ready" ? he ? "חמישה מסרים קבורים ברעש. כוונו את המקלט וחלצו אותם." : "Five messages are buried in the static. Tune the receiver and pull them out."
          : he ? `חמישה שידורים ב־${clock(state.seconds)}. עכשיו אתם יודעים יותר מדי.` : `Five messages in ${clock(state.seconds)}. Now you know too much.`}</p>
      </>}
      <div><button ref={main} data-main onClick={advance}>{phase === "heard"
        ? <>{he ? <ArrowLeft /> : <ArrowRight />}{state.station + 1 < messages.length ? he ? "לשידור הבא" : "Next signal" : he ? "סיום" : "Finish"}</>
        : phase === "done" ? <><RotateCcw />{he ? "להקשיב שוב" : "Listen again"}</> : <><Power />{he ? "להדליק" : "Switch on"}</>}</button></div>
    </section>}
  </>;
}
