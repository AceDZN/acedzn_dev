"use client";

import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Hammer, Heart, LogOut, RotateCcw, Sticker as StickerIcon, Zap } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { Game, Outing } from "./outing";
import { copy, endings, freshRig, glyphNames, labels, notes, patience, reachable, touch, type Ending, type Part, type Rig } from "./prod";
import type { Cue } from "./sound";
import { SoundButton, useSound } from "./studio";
import { Signal } from "./signal-hud";
import { fullCore, hotfixAt, multiplier, waves, type SquashEvent } from "./squash";
import { endingSticker, type Sticker } from "./stickers";
import s from "./game-hud.module.css";

const GameCanvas = dynamic(() => import("./game-stage"), { ssr: false });
export type Shared = { he: boolean; reduced: boolean; out: Outing; found: Sticker[]; onAward: (id: Sticker) => void; onLeave: () => void; home: string };

const titles: Record<Game, [string, string]> = { prod: ["Don’t Touch Prod", "לא לגעת בפרודקשן"], squash: ["Bug Squash", "מחץ באגים"], signal: ["Signal Lock", "נעילת תדר"] };

// Everything here floats over the real scene. The page below is inert while
// the dialog is open, and the dialog itself has no background.
export function GameHud({ game, live, playing, evening, onArrive, ...shared }: Shared & { game: Game; live: boolean; playing: boolean; evening: boolean; onArrive: (end: "there" | "home") => void }) {
  const { he, out, reduced, onLeave } = shared;
  const dialog = useRef<HTMLDialogElement>(null);
  const [flat, setFlat] = useState(false);
  const onFail = useCallback(() => { setFlat(true); onArrive("there"); }, [onArrive]);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  // Decide once: a phone or a still page brings its own canvas.
  const [own] = useState(!live);
  useEffect(() => {
    if (!own) return;
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    if (!context) queueMicrotask(onFail);
  }, [own, onFail]);
  return <dialog ref={dialog} className={s.hud} data-game={game} data-own={own} data-playing={playing} data-flat={flat} aria-label={titles[game][he ? 1 : 0]}
    onCancel={event => { event.preventDefault(); onLeave(); }}>
    {own && !flat && <div className={s.canvas}><GameCanvas {...{ game, he, out, reduced, evening, onFail }} onEnd={onArrive} /></div>}
    {playing && (game === "prod" ? <Prod {...shared} flat={flat} /> : game === "squash" ? <Squash {...shared} flat={flat} /> : <Signal {...shared} flat={flat} />)}
    {own && !playing && <p className={s.wait} role="status">{he ? "מדליקים את המנורה..." : "Switching on the lamp..."}</p>}
  </dialog>;
}

export function Bar({ home, title, onLeave, children }: { home: string; title: string; onLeave: () => void; children?: ReactNode }) {
  return <header className={s.bar}>
    <button onClick={onLeave} aria-label={home}><LogOut /><span>{home}</span></button>
    <h2>{title}</h2>
    <div className={s.dash}>{children}<SoundButton /></div>
  </header>;
}

// Let the ending play before the card covers the machine.
const reveal: Partial<Record<Ending, number>> = { plug: 1.9, lost: 1.8, coffee: 3.6, moth: 2.6, dns: 3.6, sudo: 3.8 };
const finale: Record<Ending, Cue> = {
  friday: "alarm", nothing: "sparkle", plug: "drop", coffee: "sip", duck: "boing", flaky: "rattle",
  deadline: "alarm", rollback: "sweep", shipped: "boot", force: "impact", y2k: "static", moth: "motor",
  leet: "data", lost: "drop", teapot: "rise", semicolon: "error", alive: "growl", dns: "static",
  cache: "data", dark: "boom", sudo: "blast", memory: "sparkle", legacy: "boot", back: "bell",
};
const partsAudio: Partial<Record<Part, Cue>> = {
  deploy: "thud", lever: "tape", duck: "duck", plug: "eject", tests: "switch", light: "switch",
  note: "paper", sheet: "paper", calendar: "paper", drawer: "clank", fuse: "switch", cache: "switch",
  coffeeUp: "bubble", coffeeDown: "pop", play: "boot", bug: "pop",
};

function Prod({ he, reduced, out, found, onAward, onLeave, home, flat }: Shared & { flat: boolean }) {
  const { studio: { cue } } = useSound();
  const host = useRef<HTMLDivElement>(null), tip = useRef<HTMLSpanElement>(null), again = useRef<HTMLButtonElement>(null);
  const [rig, setRig] = useState<Rig>(freshRig);
  const [ending, setEnding] = useState<Ending>();
  const [card, setCard] = useState(false);
  const [shelf, setShelf] = useState(false);
  const [hint, setHint] = useState<Ending>();
  const [touched, setTouched] = useState(false);
  const got = endings.filter(id => found.includes(endingSticker(id)));
  useEffect(() => {
    out.show(out.view.ending === ending ? { rig } : { rig, ending, since: 0 });
  }, [out, rig, ending]);
  useEffect(() => {
    host.current?.focus({ preventScroll: true });
  }, []);

  function finish(id: Ending) {
    setEnding(id);
    setShelf(false);
    cue(finale[id]);
    onAward(endingSticker(id));
    if (new Set([...got, id]).size >= 12) onAward("bugs");
  }
  function act(part: Part) {
    if (ending) return;
    setShelf(false);
    out.machine?.press(part);
    if (part === "vent") { cue("clank"); return; }
    if (!reachable(rig, part)) return;
    setTouched(true);
    const next = touch(rig, part, got.length);
    const opened = next.rig.drawer !== rig.drawer || next.rig.hatch !== rig.hatch;
    if (opened) cue("drawer");
    else if (next.rig.note === "wrong" || next.rig.note === "forget") cue("error");
    else if (part.startsWith("glyph")) cue("glass", .8, .8 + Number(part.at(-1)) * .16);
    else if (part === "keyOK") cue("chirp");
    else if (part === "keyC") cue("brush");
    else if (part.startsWith("key")) cue("click", .9, .82 + Number(part.at(-1)) * .04);
    else if (part.startsWith("screw")) cue("snip");
    else cue(partsAudio[part] ?? "click");
    setRig(next.rig);
    if (next.ending) finish(next.ending);
  }
  const latest = useRef({ finish });
  useEffect(() => { latest.current = { finish }; });
  function reset() {
    cue("motor");
    setRig(last => freshRig(last));
    setEnding(undefined);
    setCard(false);
    setTouched(false);
    out.show({ idle: 0 });
    out.face({ yaw: 0, pitch: .2 });
    host.current?.focus({ preventScroll: true });
  }

  // Looking around is fine. Touching is not.
  useEffect(() => {
    if (touched || ending) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      if (out.wait(.5) >= patience) latest.current.finish("nothing");
    }, 500);
    return () => window.clearInterval(timer);
  }, [out, touched, ending]);
  useEffect(() => {
    if (!ending) return;
    const timer = window.setTimeout(() => setCard(true), reduced ? 600 : (reveal[ending] ?? 2.9) * 1000);
    return () => window.clearTimeout(timer);
  }, [ending, reduced]);
  useEffect(() => { if (card) again.current?.focus({ preventScroll: true }); }, [card]);

  const drag = useRef<{ x: number; y: number; far: boolean; yaw: number; pitch: number } | null>(null);
  function turn(by: number) {
    cue("rattle", .55, 1.55);
    const stops = [-1.15, 0, 1.15], now = out.turn.yaw;
    out.face({ ...out.turn, yaw: by > 0 ? stops.find(v => v > now + .1) ?? 1.15 : [...stops].reverse().find(v => v < now - .1) ?? -1.15 });
  }
  function hover(x: number, y: number) {
    const el = tip.current!, part = ending ? undefined : out.find(x, y), name = part && labels[part]?.[he ? 1 : 0];
    host.current!.style.cursor = part ? "pointer" : "grab";
    el.hidden = !name;
    if (!name) return;
    el.textContent = name;
    el.style.left = x + "px";
    el.style.top = y + "px";
  }
  const move = (event: PointerEvent) => {
    const d = drag.current;
    if (!d) { if (event.pointerType === "mouse") hover(event.clientX, event.clientY); return; }
    const x = event.clientX - d.x, y = event.clientY - d.y;
    if (Math.hypot(x, y) > 9) d.far = true;
    if (d.far) out.face({ yaw: Math.max(-1.3, Math.min(1.3, d.yaw - x * .005)), pitch: Math.max(.02, Math.min(.8, d.pitch + y * .0035)) });
  };
  const tale = ending && copy[ending], word = (pair: readonly [string, string]) => pair[he ? 1 : 0];
  const order = rig.memory && !rig.memory.at ? rig.memory.order.map(id => word(glyphNames[id])).join(", ") : "";
  const parts = (Object.keys(labels) as Part[]).filter(part => reachable(rig, part));
  return <>
    <div ref={host} className={s.field} tabIndex={-1}
      onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, y: event.clientY, far: false, ...out.turn }; tip.current!.hidden = true; }}
      onPointerMove={move}
      onPointerUp={event => { const d = drag.current; drag.current = null; if (!d || d.far) return; const part = out.find(event.clientX, event.clientY); if (part) act(part); else setShelf(false); }}
      onPointerCancel={() => { drag.current = null; }}
      onPointerLeave={() => { tip.current!.hidden = true; }} />
    <span ref={tip} className={s.tip} hidden aria-hidden="true" />
    <Bar home={home} title={he ? "לא לגעת בפרודקשן" : "Don’t Touch Prod"} onLeave={onLeave}>
      <button aria-expanded={shelf} onClick={() => setShelf(!shelf)}><StickerIcon />{he ? "סופים" : "Endings"} <b dir="ltr">{got.length}/{endings.length}</b></button>
    </Bar>
    {flat && !card && <p className={s.wait}>{he ? "אין כאן תלת־ממד, אבל אפשר לשחק עם הכפתורים למטה." : "This browser has 3D switched off. You can still play with the buttons below."}</p>}
    {!card && !flat && <div className={s.turn} dir="ltr">
      <button aria-label={he ? "להסתכל משמאל" : "Look from the left"} onClick={() => turn(-1)}><ChevronLeft /></button>
      <button aria-label={he ? "להסתכל מימין" : "Look from the right"} onClick={() => turn(1)}><ChevronRight /></button>
    </div>}
    {!touched && !ending && <p className={s.foot}>{he ? "גררו כדי להסתכל מסביב. רמזים מחכים מתחת לסופים." : "Drag to look around. Hints are under Endings."}</p>}
    {/* The same controls for keyboards, screen readers and browsers without 3D. */}
    <div className={s.controls} role="group" aria-label={he ? "חלקי המכונה" : "Machine controls"}>
      {parts.map(part => <button key={part} disabled={!!ending} onClick={() => act(part)}>{word(labels[part]!)}</button>)}
      {Array.from({ length: 10 }, (_, i) => <button key={"k" + i} disabled={!!ending} onClick={() => act(`key${i}` as Part)}>{i}</button>)}
      <p role="status">{[rig.note && rig.note !== "glyph" ? word(notes[rig.note]) : rig.code, order, !rig.light && "1337", rig.peeled && "☾ ⚡ ⚡ ☀ 💧",
        rig.flipped && (he ? "מגירה: כמה ברגים בפתח, טבעות בלוח השנה וברגים סביב הדיפלוי? 4, 2, 6" : "Drawer: how many vent screws, calendar rings and bolts around Deploy? 4, 2, 6"),
        rig.tests && (he ? "הנורה מהבהבת 3, 1, 4, 2" : "The lamp blinks 3, 1, 4, 2"), rig.screws.every(held => !held) && (he ? "קפה: 7, 2, 9" : "Coffee: 7, 2, 9")].filter(Boolean).join(" · ")}</p>
    </div>
    {shelf && <section className={s.shelf} aria-label={he ? "סופים" : "Endings"}>
      <ul>{endings.map((id, i) => {
        const has = got.includes(id);
        return <li key={id}><button data-found={has} aria-pressed={hint === id} style={{ "--tilt": (i * 37 % 13) - 6 + "deg" } as CSSProperties} onClick={() => setHint(id)}
          aria-label={has ? he ? copy[id].he : copy[id].name : (he ? "סוף נסתר " : "Hidden ending ") + (i + 1)}>{has ? copy[id].icon : i + 1}</button></li>;
      })}</ul>
      <p aria-live="polite">{hint ? <>{got.includes(hint) && <b>{he ? copy[hint].he : copy[hint].name}. </b>}{he ? copy[hint].hintHe : copy[hint].hint}</>
        : he ? "כל סוף הוא מדבקה. לחצו על מספר לרמז." : "Every ending is a sticker. Tap a number for a hint."}</p>
    </section>}
    {card && tale && <section className={s.card}>
      <i aria-hidden="true">{tale.icon}</i>
      <small>{he ? "סוף" : "Ending"} <bdi dir="ltr">{endings.indexOf(ending!) + 1}/{endings.length}</bdi></small>
      <h3>{he ? tale.he : tale.name}</h3>
      <p>{he ? tale.textHe : tale.text}</p>
      <div><button ref={again} data-main onClick={reset}><RotateCcw />{he ? "להחזיר הכול למקום" : "Put it all back"}</button></div>
    </section>}
  </>;
}

const squashSounds: Record<SquashEvent, Cue> = {
  slam: "thud", squash: "crunch", clank: "clank", bite: "error", oops: "boing", spare: "sparkle",
  hotfix: "blast", won: "sparkle", lost: "drop", blink: "pop", wave: "rise",
};
const record = "lab-squash-best";
const calls: Partial<Record<SquashEvent, [string, string]>> = {
  hotfix: ["HOTFIX!", "הוטפיקס!"], blink: ["Heisenbug! It moved when you looked", "הייזנבאג! הוא זז כשהסתכלתם"], oops: ["That was a feature", "זה היה פיצ'ר"],
  spare: ["A feature shipped. +1 core", "פיצ'ר עלה לאוויר. +1 לליבה"], bite: ["They got to the core", "הם הגיעו לליבה"],
};
function Squash({ he, out, onAward, onLeave, home, flat }: Shared & { flat: boolean }) {
  const { squash } = out;
  const { studio: { cue } } = useSound();
  const host = useRef<HTMLDivElement>(null), main = useRef<HTMLButtonElement>(null), keys = useRef(new Set<string>());
  const snap = useCallback(() => ({ phase: squash.phase, wave: squash.wave, score: squash.score, combo: squash.combo, health: squash.health, charge: squash.charge, squashed: squash.squashed, best: squash.best }), [squash]);
  const [state, setState] = useState(snap);
  const [call, setCall] = useState<{ text: string; id: number }>();
  const [best, setBest] = useState(() => { try { return Number(localStorage.getItem(record)) || 0; } catch { return 0; } });
  const latest = useRef({ cue, onAward });
  useEffect(() => { latest.current = { cue, onAward }; });
  useEffect(() => {
    let id = 0;
    out.listen(event => {
      const { cue, onAward } = latest.current;
      // The mallet stays heavy while successful chains get snappier.
      cue(squashSounds[event], event === "slam" ? .7 : 1, event === "squash" ? 1 + Math.min(squash.combo, 10) * .055 : 1);
      if (event === "won") onAward("exterminator");
      if (event === "won" || event === "lost") setBest(old => { const top = Math.max(old, squash.score); try { localStorage.setItem(record, String(top)); } catch { /* Session only. */ } return top; });
      const text = event === "wave" ? he ? `גל ${squash.wave} מתוך ${waves}` : `Wave ${squash.wave} of ${waves}` : calls[event]?.[he ? 1 : 0];
      if (text) setCall({ text, id: ++id });
      queueMicrotask(() => setState(snap()));
    });
    // A combo also runs out by itself.
    const timer = window.setInterval(() => setState(old => old.combo === squash.combo && old.phase === squash.phase ? old : snap()), 300);
    return () => { out.listen(); window.clearInterval(timer); squash.clear(); };
  }, [out, squash, he, snap]);
  useEffect(() => {
    if (!call) return;
    const timer = window.setTimeout(() => setCall(undefined), 1700);
    return () => window.clearTimeout(timer);
  }, [call]);
  const running = state.phase === "wave" || state.phase === "break";
  useEffect(() => { if (!running) { const timer = window.setTimeout(() => main.current?.focus({ preventScroll: true }), 350); return () => window.clearTimeout(timer); } }, [running]);
  // Arrow keys carry the mallet, space brings it down.
  useEffect(() => {
    if (!running) return;
    let frame = 0, last = performance.now();
    const held = keys.current;
    const glide = (now: number) => {
      const go = Math.min(.05, (now - last) / 1000) * .62;
      last = now;
      squash.nudge(go * (Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"))), go * (Number(held.has("ArrowDown")) - Number(held.has("ArrowUp"))));
      frame = requestAnimationFrame(glide);
    };
    frame = requestAnimationFrame(glide);
    return () => { cancelAnimationFrame(frame); held.clear(); };
  }, [running, squash]);
  function start() {
    squash.start();
    setState(snap());
    host.current?.focus({ preventScroll: true });
  }
  const press = (event: KeyboardEvent) => {
    if (event.key.startsWith("Arrow")) { event.preventDefault(); keys.current.add(event.key); }
    if ((event.key === " " || event.key === "Enter") && !event.repeat) { event.preventDefault(); out.board?.swing(); }
  };
  const over = state.phase === "won" || state.phase === "lost";
  return <>
    <div ref={host} className={s.field} data-aim={running} tabIndex={0} aria-label={he ? "לוח המשחק. חצים להזזה, רווח למכה." : "Game board. Arrow keys move, space hits."}
      onKeyDown={press} onKeyUp={event => keys.current.delete(event.key)}
      onPointerMove={event => out.point(event.clientX, event.clientY)}
      onPointerDown={event => { out.point(event.clientX, event.clientY); if (running) out.board?.swing(); }} />
    <Bar home={home} title={he ? "מחץ באגים" : "Bug Squash"} onLeave={onLeave}>
      {running && <dl className={s.stats}>
        <div><dt>{he ? "גל" : "Wave"}</dt><dd dir="ltr">{state.wave}/{waves}</dd></div>
        <div><dt>{he ? "ניקוד" : "Score"}</dt><dd>{state.score}</dd></div>
        <div><dt>{he ? "ליבה" : "Core"}</dt><dd className={s.hearts} aria-label={state.health + "/" + fullCore}>{Array.from({ length: fullCore }, (_, i) => <Heart key={i} data-on={i < state.health} />)}</dd></div>
      </dl>}
    </Bar>
    {running && <div className={s.charge} data-full={state.charge >= hotfixAt}>
      <Zap /><i><b style={{ width: state.charge / hotfixAt * 100 + "%" }} /></i>
      <span>{state.charge >= hotfixAt ? he ? "הוטפיקס מוכן: המכה הבאה ענקית" : "Hotfix ready: next hit is huge" : he ? "הוטפיקס" : "Hotfix"}</span>
      {multiplier(state.combo) > 1 && <strong dir="ltr">×{multiplier(state.combo)}</strong>}
    </div>}
    <p className={s.call} role="status">{call && <span key={call.id}>{call.text}</span>}</p>
    {!running && <section className={s.card}>
      {over ? <>
        <small>{he ? "ניקוד" : "Score"}</small>
        <h3>{state.score}</h3>
        <p>{state.phase === "won" ? he ? "אפס באגים ידועים. הגרסה יציבה, בינתיים." : "Zero known bugs. The build is stable, for now." : he ? "הם אכלו את הליבה. זה לא באג, זה חרק." : "They ate the core. Ship a patch and try again."}</p>
        <p>{he ? `נמחצו ${state.squashed}. רצף הכי ארוך ${state.best}. שיא ${best}.` : `${state.squashed} squashed. Longest combo ${state.best}. Record ${best}.`}</p>
      </> : <>
        <h3>{he ? "תגנו על הליבה" : "Protect the core"}</h3>
        <p>{flat ? he ? "המשחק הזה צריך תלת־ממד, והדפדפן הזה לא תומך בו." : "This one needs 3D graphics, and this browser has them switched off."
          : he ? "הזיזו את הפטיש ולחצו כדי למחוץ. המשוריינים צריכים שלוש מכות. הכחולים נעלמים אם מרחפים מעליהם. את הזהובים לא מוחצים: זה לא באג, זה פיצ'ר." : "Move the mallet and click to smash. Armoured ones take three hits. Pale blue ones vanish if you hover. Leave the golden ones alone: not a bug, a feature."}</p>
      </>}
      <div>
        {!flat && <button ref={main} data-main onClick={start}><Hammer />{over ? he ? "עוד סיבוב" : "Play again" : he ? "מתחילים" : "Start"}</button>}
        {(over || flat) && <button onClick={onLeave}>{he ? <ArrowRight /> : <ArrowLeft />}{home}</button>}
      </div>
    </section>}
  </>;
}
