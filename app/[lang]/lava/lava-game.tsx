"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { useWardrobe } from "../lab/use-wardrobe";
import { href } from "../lab/paths";
import { secretAlbum, stickers, useStickers } from "../lab/stickers";
import { defaultOutfit } from "@/components/alex-outfits";
import { createGame, type Game, type Hud, type Result } from "./engine/game";
import { Loading } from "./loading-screen";
import s from "./lava.module.css";

const copy = {
  en: { title: "The Floor Is Lava", level: "Level", again: "Play again", exit: "Exit to Lab", back: "Back to Lab", exitArcade: "Exit to Arcade", backArcade: "Back to Arcade", sticker: "New sticker", restart: "Restart", mute: "Mute", unmute: "Unmute", reached: "Level reached", total: "Total distance", time: "Your time", best: "Best run", record: "New best run", over: "You made it out", jump: "Jump. Hold to glide", stick: "Movement stick", fail: "This game needs WebGL 2, and it could not start here." },
  he: { title: "הרצפה היא לבה", level: "שלב", again: "עוד פעם", exit: "חזרה למעבדה", back: "חזרה למעבדה", exitArcade: "חזרה לארקייד", backArcade: "חזרה לארקייד", sticker: "מדבקה חדשה", restart: "מהתחלה", mute: "השתקה", unmute: "הפעלת צליל", reached: "שלב אחרון", total: "מרחק כולל", time: "הזמן שלך", best: "הריצה הטובה ביותר", record: "שיא חדש", over: "יצאת מזה", jump: "קפיצה. החזיקו כדי לדאות", stick: "ג׳ויסטיק תנועה", fail: "המשחק צריך WebGL 2 ולא הצליח לעלות כאן." },
};
const bestKey = "lava-best-run", muteKey = "lava-muted";
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Session only. */ } };
const gameKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight", "Space", "ShiftLeft", "ShiftRight"]);
// 4.7 m, 810 m, 21 km, 41 268 km. Thin spaces keep the thousands apart.
const far = (metres: number) => metres < 100 ? metres.toFixed(1) + " m" : metres < 10000 ? Math.round(metres) + " m" : String(Math.round(metres / 1000)).replace(/\B(?=(\d{3})+$)/g, "\u2009") + " km";
const clock = (seconds: number) => { const tenths = Math.round(seconds * 10); return Math.floor(tenths / 600) + ":" + (tenths % 600 / 10).toFixed(1).padStart(4, "0"); };

declare global { interface Window { __lava?: Game } }

export default function LavaGame({ he }: { he: boolean }) {
  const t = he ? copy.he : copy.en;
  const host = useRef<HTMLDivElement>(null), game = useRef<Game>(null), again = useRef<HTMLButtonElement>(null);
  const meter = useRef<HTMLElement>(null), edge = useRef<HTMLDivElement>(null), wash = useRef<HTMLDivElement>(null), knob = useRef<HTMLElement>(null);
  const [part, setPart] = useState(0), [level, setLevel] = useState(1), [run, setRun] = useState(0), [moved, setMoved] = useState(false), [result, setResult] = useState<Result>(), [failed, setFailed] = useState(false);
  // Whoever came from the arcade goes back to it.
  const [arcade] = useState(() => new URLSearchParams(location.search).get("from") === "arcade");
  const home = href(he, arcade ? "arcade" : ""), exit = arcade ? t.exitArcade : t.exit, back = arcade ? t.backArcade : t.back;
  const { found, fresh, award } = useStickers();
  const [muted, setMuted] = useState(() => read(muteKey) === "1");
  const { wardrobe } = useWardrobe(true), outfit = wardrobe?.custom ?? wardrobe?.daily, dressed = useRef(outfit), clothed = !!outfit;
  useEffect(() => { dressed.current = outfit; });

  useEffect(() => {
    // The wardrobe arrives one render late. He does not leave without it.
    if (!clothed) return;
    const stop = new AbortController();
    let made: Game | undefined, text = "";
    const hud = (now: Hud) => {
      const next = far(now.distance);
      if (meter.current && next !== text) meter.current.textContent = text = next;
      edge.current?.style.setProperty("opacity", now.danger.toFixed(2));
      if (wash.current) { wash.current.style.opacity = now.wash.toFixed(2); wash.current.dataset.gold = String(now.gold); }
    };
    const begin = window.setTimeout(() => {
      createGame(host.current!, {
        progress: value => { if (!stop.signal.aborted) setPart(value); }, hud, level: setLevel, moved: () => { setMoved(true); award("lava"); },
        done: end => { if (stop.signal.aborted) return; setResult(end); if (end) { write(bestKey, String(end.best)); award("escape"); } else setRun(value => value + 1); },
      }, { still: matchMedia("(prefers-reduced-motion: reduce)").matches, muted: read(muteKey) === "1", outfit: dressed.current ?? defaultOutfit, best: Number(read(bestKey)) || 0 }, stop.signal).then(ready => {
        made = game.current = ready;
        if (process.env.NODE_ENV !== "production") window.__lava = ready;
      }, error => { if (!stop.signal.aborted) { console.error(error); setFailed(true); } });
    }, 0);
    const key = (event: KeyboardEvent) => {
      const down = event.type === "keydown", live = game.current;
      if (!live || event.metaKey || event.ctrlKey || event.altKey) return;
      if (gameKeys.has(event.code)) {
        // A focused button still answers to Space.
        if ((event.target as HTMLElement).closest?.("a, button") && event.code === "Space") return;
        event.preventDefault(); live.key(event.code, down); if (down) live.wake();
      }
      if (!down || event.repeat) return;
      if (event.code === "KeyR") live.restart();
      if (event.code === "KeyM") document.getElementById("lava-mute")?.click();
    };
    const away = () => game.current?.release(), hide = () => { away(); game.current?.pause(document.hidden); };
    window.addEventListener("keydown", key); window.addEventListener("keyup", key); window.addEventListener("blur", away); document.addEventListener("visibilitychange", hide);
    return () => {
      stop.abort(); window.clearTimeout(begin); made?.dispose(); game.current = null; delete window.__lava;
      window.removeEventListener("keydown", key); window.removeEventListener("keyup", key); window.removeEventListener("blur", away); document.removeEventListener("visibilitychange", hide);
    };
  }, [award, clothed]);
  useEffect(() => { if (result) again.current?.focus({ preventScroll: true }); }, [result]);

  const mute = useCallback(() => setMuted(value => { write(muteKey, value ? "0" : "1"); game.current?.wake(); game.current?.mute(!value); return !value; }), []);
  const leave = () => (document.activeElement as HTMLElement | null)?.blur();
  const restart = () => { leave(); game.current?.restart(); };
  const look = (event: PointerEvent) => { if (event.buttons) game.current?.look(event.movementX, event.movementY); };
  const steer = (event: PointerEvent<HTMLDivElement>) => {
    const area = event.currentTarget.getBoundingClientRect(), up = event.type === "pointerup" || event.type === "pointercancel";
    if (event.type === "pointerdown") { event.currentTarget.setPointerCapture(event.pointerId); game.current?.wake(); } else if (!up && !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    let x = up ? 0 : (event.clientX - area.left) / area.width * 2 - 1, y = up ? 0 : (event.clientY - area.top) / area.height * 2 - 1;
    const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l;
    knob.current?.style.setProperty("transform", `translate(${x * 34}px, ${y * 34}px)`);
    const push = Math.min(1, Math.hypot(x, y) * 1.4) / (Math.hypot(x, y) || 1), calm = Math.hypot(x, y) < .16;
    game.current?.steer(calm ? 0 : x * push, calm ? 0 : y * push);
  };
  const leap = (event: PointerEvent<HTMLButtonElement>) => {
    const down = event.type === "pointerdown";
    if (down) { event.currentTarget.setPointerCapture(event.pointerId); game.current?.wake(); }
    game.current?.jump(down);
  };

  const ready = part >= 1;
  return <div className={s.root} data-ready={ready}>
    <h1 className={s.hidden}>{t.title}</h1>
    <div ref={host} className={s.stage} onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); game.current?.wake(); }} onPointerMove={look} />
    <div ref={edge} className={s.edge} aria-hidden="true" />
    <div ref={wash} className={s.wash} aria-hidden="true" />
    {!ready && !failed && <Loading part={part} />}
    {ready && <>
      <p key={level + "/" + run} className={s.level} aria-live="polite">{t.level} {level}</p>
      {!result && <p className={s.meter} dir="ltr"><b ref={meter} /></p>}
      {!result && <p className={s.hint} data-gone={moved} dir="ltr" aria-hidden={moved}>WASD · SPACE · SHIFT</p>}
      {!result && <div className={s.touch}>
        <div className={s.stick} role="application" aria-label={t.stick} onPointerDown={steer} onPointerMove={steer} onPointerUp={steer} onPointerCancel={steer}><i ref={knob} /></div>
        <button className={s.leap} aria-label={t.jump} onPointerDown={leap} onPointerUp={leap} onPointerCancel={leap} />
      </div>}
    </>}
    <nav className={s.pills}>
      <button id="lava-mute" onClick={() => { mute(); leave(); }} aria-pressed={muted}>{muted ? t.unmute : t.mute}</button>
      {ready && !result && <button onClick={restart}>{t.restart} <kbd>R</kbd></button>}
      <Link href={home} prefetch={false}>{exit}</Link>
    </nav>
    {result && <section className={s.card} aria-live="polite">
      <h2>{result.record ? t.record : t.over}</h2>
      <dl>
        <div><dt>{t.reached}</dt><dd>{result.level}</dd></div>
        <div><dt>{t.total}</dt><dd dir="ltr">{far(result.distance)}</dd></div>
        <div><dt>{t.time}</dt><dd dir="ltr">{clock(result.time)}</dd></div>
        <div><dt>{t.best}</dt><dd dir="ltr">{clock(result.best)}</dd></div>
      </dl>
      <p><button ref={again} onClick={restart}>{t.again} <kbd>R</kbd></button><Link href={home} prefetch={false}>{back}</Link></p>
    </section>}
    <div role="status">{fresh && <p key={fresh} className={s.sticker}>
      <i aria-hidden="true">{stickers[fresh].icon}</i>
      <span><small>{t.sticker} · <bdi dir="ltr">{secretAlbum.filter(id => found.includes(id)).length}/{secretAlbum.length}</bdi></small><b>{he ? stickers[fresh].he : stickers[fresh].name}</b></span>
    </p>}</div>
    {failed && <section className={s.card} role="alert"><h2>{t.title}</h2><p>{t.fail}</p><p><Link href={home}>{back}</Link></p></section>}
  </div>;
}
