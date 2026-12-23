"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, X } from "lucide-react";
import { album, stickers, type Sticker } from "./stickers";
import s from "./arcade.module.css";

export type Cabinet = "album" | "bugs" | "signal";
type Cue = (name: "click" | "pop" | "boing" | "lock" | "boot") => void;
type GameProps = { he: boolean; reduced: boolean; cue: Cue; onWin: () => void };

function useBest(key: string) {
  const [best, setBest] = useState(() => {
    try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; }
  });
  return [best, (score: number) => {
    if (score <= best) return;
    setBest(score);
    try { localStorage.setItem(key, String(score)); } catch { /* Session only. */ }
  }] as const;
}

export function Arcade({ he, reduced, start, found, cue, onClose, onAward, onDare, onBattle }: {
  he: boolean; reduced: boolean; start: Cabinet; found: Sticker[]; cue: Cue;
  onClose: () => void; onAward: (id: Sticker) => void; onDare: () => void; onBattle: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [screen, setScreen] = useState<Cabinet>(start);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const games = [
    { icon: "🔴", name: "Do Not Push", he: "לא ללחוץ", info: "Cut 3 wires before the desk blows up", infoHe: "לחתוך 3 חוטים לפני שהשולחן מתפוצץ", go: onDare },
    { icon: "⚡", name: "Dream Battle", he: "קרב בחלום", info: "Beat or catch a legendary Pokémon", infoHe: "להביס או לתפוס פוקימון אגדי", go: onBattle },
    { icon: "🪲", name: "Bug Squash", he: "מעיכת באגים", info: "30 seconds. Don't squash the features", infoHe: "30 שניות. לא למעוך פיצ׳רים", go: () => setScreen("bugs") },
    { icon: "📡", name: "Signal Lock", he: "נעילת תדר", info: "Match five waves before time runs out", infoHe: "להתאים חמישה גלים לפני שנגמר הזמן", go: () => setScreen("signal") },
  ];
  const title = screen === "bugs" ? he ? "מעיכת באגים" : "Bug Squash" : screen === "signal" ? he ? "נעילת תדר" : "Signal Lock" : he ? "הארקייד של אלכס" : "Alex’s arcade";
  return <dialog ref={dialog} className={s.arcade} data-screen={screen} aria-labelledby="arcade-title"
    onCancel={event => { event.preventDefault(); if (screen === "album") onClose(); else setScreen("album"); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className={s.panel}>
      <header>
        {screen !== "album" && <button aria-label={he ? "חזרה לארקייד" : "Back to the arcade"} onClick={() => setScreen("album")}><ArrowLeft /></button>}
        <h2 id="arcade-title">{title}</h2>
        <button aria-label={he ? "סגירה" : "Close"} onClick={onClose}><X /></button>
      </header>
      {screen === "bugs" ? <BugSquash {...{ he, reduced, cue }} onWin={() => onAward("bugs")} />
        : screen === "signal" ? <SignalLock {...{ he, reduced, cue }} onWin={() => onAward("signal")} />
        : <>
          <div className={s.games}>{games.map(game => <button key={game.name} onClick={() => { cue("click"); game.go(); }}>
            <i aria-hidden="true">{game.icon}</i><b>{he ? game.he : game.name}</b><small>{he ? game.infoHe : game.info}</small>
          </button>)}</div>
          <h3>{he ? "מדבקות נסתרות" : "Hidden stickers"} <span dir="ltr">{found.length}/{album.length}</span></h3>
          <ul className={s.album}>{album.map((id, i) => {
            const item = stickers[id], got = found.includes(id);
            return <li key={id} data-found={got} style={{ "--tilt": (i * 37 % 9) - 4 + "deg" } as CSSProperties}>
              <i aria-hidden="true">{got ? item.icon : "?"}</i>
              <div><b>{got ? he ? item.he : item.name : he ? "עוד לא נמצאה" : "Not found yet"}</b><small>{he ? item.hintHe : item.hint}</small></div>
            </li>;
          })}</ul>
        </>}
    </div>
  </dialog>;
}

type Tile = { id: number; kind: "bug" | "feature" | "splat" | "oops"; until: number } | null;
const goal = 150, round = 30;

function BugSquash({ he, reduced, cue, onWin }: GameProps) {
  const [phase, setPhase] = useState<"ready" | "play" | "done">("ready");
  const [tiles, setTiles] = useState<Tile[]>(() => Array(9).fill(null));
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [left, setLeft] = useState(round);
  const [best, record] = useBest("lab-bugs-best");
  const elapsed = useRef(0);
  const board = useRef<HTMLDivElement>(null);
  const finish = useRef<() => void>(() => {});
  useEffect(() => { finish.current = () => { record(score); if (score >= goal) { cue("boot"); onWin(); } }; });

  useEffect(() => {
    if (phase !== "play") return;
    let last = performance.now(), next = 0, serial = 0;
    const timer = window.setInterval(() => {
      const now = performance.now();
      // A hidden tab is throttled. Hold the round instead of losing it.
      elapsed.current += Math.min(.2, (now - last) / 1000);
      last = now;
      const time = elapsed.current;
      setLeft(Math.max(0, Math.ceil(round - time)));
      if (time >= round) {
        window.clearInterval(timer);
        setTiles(Array(9).fill(null));
        setPhase("done");
        finish.current();
        return;
      }
      const spawn = time >= next;
      if (spawn) next = time + .85 - .5 * time / round;
      setTiles(list => {
        // A bug that gets away breaks the streak.
        if (list.some(tile => tile?.kind === "bug" && tile.until < time)) setCombo(0);
        const kept = list.map(tile => tile && tile.until > time ? tile : null);
        const free = kept.flatMap((tile, i) => tile ? [] : [i]);
        if (spawn && free.length) {
          const stay = 1.55 - .7 * time / round;
          kept[free[Math.floor(Math.random() * free.length)]] = { id: ++serial, kind: Math.random() < .24 ? "feature" : "bug", until: time + stay };
        }
        return kept;
      });
    }, 60);
    return () => window.clearInterval(timer);
  }, [phase]);

  function begin() {
    elapsed.current = 0;
    setScore(0);
    setCombo(0);
    setLeft(round);
    setTiles(Array(9).fill(null));
    setPhase("play");
    board.current?.focus({ preventScroll: true });
  }
  function hit(index: number) {
    const tile = tiles[index];
    if (phase !== "play" || !tile || tile.kind === "splat" || tile.kind === "oops") return;
    const bug = tile.kind === "bug";
    cue(bug ? "pop" : "boing");
    setScore(value => Math.max(0, value + (bug ? 10 * Math.min(4, 1 + Math.floor(combo / 4)) : -15)));
    setCombo(bug ? combo + 1 : 0);
    setTiles(tiles.map((item, i) => i === index ? { ...tile, kind: bug ? "splat" : "oops", until: elapsed.current + .32 } : item));
  }
  const multiplier = Math.min(4, 1 + Math.floor(combo / 4));
  return <div className={s.game} ref={board} tabIndex={-1} onKeyDown={event => {
    // Laid out like the number pad: 7 is the top left hole.
    const key = Number(event.key);
    if (event.repeat || !key || key > 9) return;
    hit((2 - Math.floor((key - 1) / 3)) * 3 + (key - 1) % 3);
  }}>
    <div className={s.score}><span>{he ? "ניקוד" : "Score"} <b>{score}</b></span><span data-hot={multiplier > 1}>×{multiplier}</span>
      <span>{he ? "זמן" : "Time"} <b>{left}</b></span><span>{he ? "שיא" : "Best"} <b>{best}</b></span></div>
    <div className={s.holes} dir="ltr" data-still={reduced}>{tiles.map((tile, i) => <button key={i} data-kind={tile?.kind} disabled={phase !== "play"}
      aria-label={(he ? "חור " : "Hole ") + (i + 1) + (tile ? ": " + (tile.kind === "bug" ? he ? "באג" : "bug" : tile.kind === "feature" ? he ? "פיצ׳ר" : "feature" : "") : "")}
      onPointerDown={event => { event.preventDefault(); hit(i); }} onClick={event => { if (event.detail === 0) hit(i); }}>
      {tile && <i key={tile.id + tile.kind} aria-hidden="true">{{ bug: "🪲", feature: "✨", splat: "💥", oops: "😱" }[tile.kind]}</i>}
    </button>)}</div>
    {phase === "play" ? <p>{he ? "באגים בלבד! ✨ זה פיצ׳ר." : "Bugs only! ✨ is a feature."}</p>
      : <div className={s.call} role="status">
        <p>{phase === "ready" ? he ? `צברו ${goal} נקודות ב־${round} שניות. אפשר גם במקלדת הספרות.` : `Score ${goal} in ${round} seconds. The number pad works too.`
          : score >= goal ? he ? `${score}! הבילד ירוק.` : `${score}! The build is green.` : he ? `${score}. הבאגים ניצחו הפעם. צריך ${goal}.` : `${score}. The bugs win this one. You need ${goal}.`}</p>
        <button onClick={begin}>{phase === "ready" ? he ? "מתחילים" : "Start" : he ? "עוד סיבוב" : "Again"}</button>
      </div>}
  </div>;
}

const stationsToLock = 5, tuneTime = 45;
type Wave = { pitch: number; gain: number };
const fresh = (): Wave => ({ pitch: .1 + Math.random() * .8, gain: .15 + Math.random() * .75 });

function SignalLock({ he, reduced, cue, onWin }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"ready" | "play" | "won" | "lost">("ready");
  const [locked, setLocked] = useState(0);
  const [left, setLeft] = useState(tuneTime);
  const [mine, setMine] = useState<Wave>({ pitch: .5, gain: .5 });
  const [best, record] = useBest("lab-signal-best");
  const sim = useRef({ mine: { pitch: .5, gain: .5 }, target: { pitch: .25, gain: .7 }, hold: 0, left: tuneTime, locked: 0 });
  const done = useRef<(won: boolean) => void>(() => {});
  useEffect(() => { done.current = won => {
    if (won) { record(Math.round(sim.current.left * 10)); cue("boot"); onWin(); }
  }; });
  const ding = useRef(cue);
  useEffect(() => { ding.current = cue; });

  function set(next: Partial<Wave>) {
    const value = { ...sim.current.mine, ...next };
    value.pitch = Math.min(1, Math.max(0, value.pitch));
    value.gain = Math.min(1, Math.max(0, value.gain));
    sim.current.mine = value;
    setMine(value);
  }

  useEffect(() => {
    const el = canvas.current!, c = el.getContext("2d")!;
    let frame = 0, last = performance.now();
    function draw(now: number) {
      const state = sim.current;
      const dt = Math.min(.1, (now - last) / 1000);
      last = now;
      const off = Math.hypot((state.mine.pitch - state.target.pitch) * 1.5, state.mine.gain - state.target.gain);
      const tuned = off < .085;
      if (phase === "play") {
        state.left -= dt;
        state.hold = tuned ? state.hold + dt : Math.max(0, state.hold - dt * 2);
        setLeft(Math.max(0, Math.ceil(state.left)));
        if (state.hold >= .8) {
          state.hold = 0;
          state.locked++;
          setLocked(state.locked);
          ding.current("lock");
          if (state.locked < stationsToLock) {
            let next = fresh();
            while (Math.hypot(next.pitch - state.target.pitch, next.gain - state.target.gain) < .3) next = fresh();
            state.target = next;
          }
        }
        if (state.locked >= stationsToLock || state.left <= 0) {
          const won = state.locked >= stationsToLock;
          done.current(won);
          setPhase(won ? "won" : "lost");
          return;
        }
      }
      const { width: w, height: h } = el;
      c.fillStyle = "#12100c";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#6b491d55";
      c.lineWidth = 1;
      c.beginPath();
      for (let x = 0; x <= w; x += w / 12) { c.moveTo(x, 0); c.lineTo(x, h); }
      for (let y = 0; y <= h; y += h / 6) { c.moveTo(0, y); c.lineTo(w, y); }
      c.stroke();
      const wave = ({ pitch, gain }: Wave, color: string, width: number, dash: number[]) => {
        const time = reduced ? 0 : now / 460;
        c.beginPath();
        for (let x = 0; x <= w; x += 3) c.lineTo(x, h / 2 + Math.sin(x / w * Math.PI * 2 * (1.5 + pitch * 6) + time) * h * .43 * (.12 + .88 * gain));
        c.strokeStyle = color;
        c.lineWidth = width;
        c.setLineDash(dash);
        c.stroke();
        c.setLineDash([]);
      };
      wave(state.target, "#ffb64c", 5, [13, 9]);
      c.shadowColor = tuned ? "#6dffa8" : "#5dd6ff";
      c.shadowBlur = 14;
      wave(state.mine, tuned ? "#6dffa8" : "#5dd6ff", 4, []);
      c.shadowBlur = 0;
      if (state.hold > 0) {
        c.fillStyle = "#6dffa8";
        c.fillRect(0, h - 9, w * state.hold / .8, 9);
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [phase, reduced]);

  function begin() {
    sim.current = { mine: { pitch: .5, gain: .5 }, target: { pitch: .15, gain: .8 }, hold: 0, left: tuneTime, locked: 0 };
    setMine(sim.current.mine);
    setLocked(0);
    setLeft(tuneTime);
    setPhase("play");
    canvas.current?.focus({ preventScroll: true });
  }
  function drag(event: React.PointerEvent<HTMLCanvasElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    set({ pitch: (event.clientX - box.left) / box.width, gain: 1 - (event.clientY - box.top) / box.height });
  }
  return <div className={s.game}>
    <div className={s.score}><span>{he ? "תחנות" : "Stations"} <b dir="ltr">{locked}/{stationsToLock}</b></span>
      <span>{he ? "זמן" : "Time"} <b>{left}</b></span><span>{he ? "שיא" : "Best"} <b>{best}</b></span></div>
    <canvas ref={canvas} className={s.scope} width={720} height={300} tabIndex={0} role="application"
      aria-label={he ? "מסך תדר. חצים ימינה ושמאלה לתדר, למעלה ולמטה לעוצמה." : "Signal scope. Left and right change the frequency, up and down the strength."}
      onPointerDown={event => { if (phase !== "play") return; event.currentTarget.setPointerCapture(event.pointerId); drag(event); }}
      onPointerMove={event => { if (phase === "play" && event.currentTarget.hasPointerCapture(event.pointerId)) drag(event); }}
      onKeyDown={event => {
        const step = event.shiftKey ? .01 : .03;
        const move = { ArrowLeft: { pitch: mine.pitch - step }, ArrowRight: { pitch: mine.pitch + step }, ArrowUp: { gain: mine.gain + step }, ArrowDown: { gain: mine.gain - step } }[event.key];
        if (!move) return;
        event.preventDefault();
        set(move);
      }} />
    <div className={s.knobs} dir="ltr">
      <label dir={he ? "rtl" : "ltr"}>{he ? "תדר" : "Frequency"}<input dir="ltr" type="range" min={0} max={1} step={.01} value={mine.pitch} disabled={phase !== "play"} onChange={event => set({ pitch: Number(event.target.value) })} /></label>
      <label dir={he ? "rtl" : "ltr"}>{he ? "עוצמה" : "Strength"}<input dir="ltr" type="range" min={0} max={1} step={.01} value={mine.gain} disabled={phase !== "play"} onChange={event => set({ gain: Number(event.target.value) })} /></label>
    </div>
    {phase === "play" ? <p>{he ? "הלבישו את הגל הכחול על הכתום והחזיקו." : "Lay the blue wave over the orange one and hold it."}</p>
      : <div className={s.call} role="status">
        <p>{phase === "ready" ? he ? "גררו על המסך, או השתמשו בחצים ובמחוונים." : "Drag on the scope, or use the arrow keys and sliders."
          : phase === "won" ? he ? "חמש תחנות, קליטה מושלמת." : "Five stations, crystal clear." : he ? `נעלתם ${locked}. השאר נשארו רעש לבן.` : `You locked ${locked}. The rest is static.`}</p>
        <button onClick={begin}>{phase === "ready" ? he ? "מתחילים" : "Start" : he ? "עוד סיבוב" : "Again"}</button>
      </div>}
  </div>;
}
