"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, X } from "lucide-react";
import { SignalLock } from "./tuner";
import { endingAlbum, secretAlbum, stickers, type Sticker } from "./stickers";
import type { Game } from "./outing";
import s from "./arcade.module.css";

export type Cabinet = "album" | "signal";
type Cue = (name: "click" | "pop" | "boing" | "lock" | "boot") => void;

export function Arcade({ he, reduced, start, found, cue, onClose, onAward, onDare, onBattle, onGame }: {
  he: boolean; reduced: boolean; start: Cabinet; found: Sticker[]; cue: Cue;
  onClose: () => void; onAward: (id: Sticker) => void; onDare: () => void; onBattle: () => void; onGame: (game: Game) => void;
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
    { icon: "🖥️", name: "Don’t Touch Prod", he: "לא לגעת בפרודקשן", info: "One strange machine, 24 endings", infoHe: "מכונה מוזרה אחת, 24 סופים", go: () => onGame("prod") },
    { icon: "🔨", name: "Bug Squash", he: "מחץ באגים", info: "Defend the board with a brass mallet", infoHe: "להגן על הלוח עם פטיש פליז", go: () => onGame("squash") },
    { icon: "📡", name: "Signal Lock", he: "נעילת תדר", info: "Pull five hidden messages out of the static", infoHe: "לחלץ חמישה מסרים מתוך הרעש", go: () => setScreen("signal") },
  ];
  const title = screen === "signal" ? he ? "נעילת תדר" : "Signal Lock" : he ? "הארקייד של אלכס" : "Alex’s arcade";
  return <dialog ref={dialog} className={s.arcade} data-screen={screen} aria-labelledby="arcade-title"
    onCancel={event => { event.preventDefault(); if (screen === "album") onClose(); else setScreen("album"); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className={s.panel}>
      <header>
        {screen !== "album" && <button aria-label={he ? "חזרה לארקייד" : "Back to the arcade"} onClick={() => setScreen("album")}><ArrowLeft /></button>}
        <h2 id="arcade-title">{title}</h2>
        <button aria-label={he ? "סגירה" : "Close"} onClick={onClose}><X /></button>
      </header>
      {screen === "signal" ? <SignalLock {...{ he, reduced, cue }} onWin={() => onAward("signal")} />
        : <>
          <div className={s.games}>{games.map(game => <button key={game.name} onClick={() => { cue("click"); game.go(); }}>
            <i aria-hidden="true">{game.icon}</i><b>{he ? game.he : game.name}</b><small>{he ? game.infoHe : game.info}</small>
          </button>)}</div>
          {([[he ? "מדבקות נסתרות" : "Hidden stickers", secretAlbum], [he ? "הסופים של לא לגעת בפרודקשן" : "Don’t Touch Prod endings", endingAlbum]] as [string, Sticker[]][]).map(([name, list]) => <section key={name}>
            <h3>{name} <span dir="ltr">{list.filter(id => found.includes(id)).length}/{list.length}</span></h3>
            <ul className={s.album}>{list.map((id, i) => {
              const item = stickers[id], got = found.includes(id);
              return <li key={id} data-found={got} style={{ "--tilt": (i * 37 % 9) - 4 + "deg" } as CSSProperties}>
                <i aria-hidden="true">{got ? item.icon : "?"}</i>
                <div><b>{got ? he ? item.he : item.name : he ? "עוד לא נמצאה" : "Not found yet"}</b><small>{he ? item.hintHe : item.hint}</small></div>
              </li>;
            })}</ul>
          </section>)}
        </>}
    </div>
  </dialog>;
}
