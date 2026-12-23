"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowLeft, ChevronRight, X } from "lucide-react";
import type { Pick } from "./corner-cabinet";
import { href } from "./paths";
import { secretAlbum, stickers, type Sticker } from "./stickers";
import { SignalLock } from "./tuner";
import lab from "./lab.module.css";
import s from "./arcade.module.css";

type Cue = (name: "click" | "pop" | "boing" | "lock" | "boot") => void;
export const gameList: { id: Pick; icon: string; name: string; he: string; info: string; infoHe: string }[] = [
  { id: "dare", icon: "🔴", name: "Do Not Push", he: "לא ללחוץ", info: "Cut 3 wires before the desk blows up", infoHe: "לחתוך 3 חוטים לפני שהשולחן מתפוצץ" },
  { id: "battle", icon: "⚡", name: "Dream Battle", he: "קרב בחלום", info: "Beat or catch a legendary Pokémon", infoHe: "להביס או לתפוס פוקימון אגדי" },
  { id: "prod", icon: "🖥️", name: "Don’t Touch Prod", he: "לא לגעת בפרודקשן", info: "One strange machine, 24 endings", infoHe: "מכונה מוזרה אחת, 24 סופים" },
  { id: "squash", icon: "🔨", name: "Bug Squash", he: "מחץ באגים", info: "Defend the board with a brass mallet", infoHe: "להגן על הלוח עם פטיש פליז" },
  { id: "signal", icon: "📡", name: "Signal Lock", he: "נעילת תדר", info: "Pull five hidden messages out of the static", infoHe: "לחלץ חמישה מסרים מתוך הרעש" },
];

// The panel beside the cabinet. Every row is one of its shelves.
export function Arcade({ he, reduced, signal, away, found, hot, cue, onHot, onPick, onAward }: {
  he: boolean; reduced: boolean; signal: boolean; away: boolean; found: Sticker[]; hot?: Pick; cue: Cue;
  onHot: (pick?: Pick) => void; onPick: (pick: Pick) => void; onAward: (id: Sticker) => void;
}) {
  const got = secretAlbum.filter(id => found.includes(id)).length;
  return <article className={lab.book + " " + s.arcade} data-screen={signal ? "signal" : "games"} inert={away} aria-labelledby="room-heading">
    <header className={s.top}>
      {signal && <Link scroll={false} href={href(he, "arcade")} aria-label={he ? "חזרה לארקייד" : "Back to the arcade"} onClick={() => cue("click")}><ArrowLeft /></Link>}
      <h1 id="room-heading" tabIndex={-1}>{signal ? he ? "נעילת תדר" : "Signal Lock" : he ? "ארקייד" : "Arcade"}</h1>
      <Link scroll={false} href={href(he)} aria-label={he ? "סגירה" : "Close arcade"}><X /></Link>
    </header>
    {signal ? <SignalLock {...{ he, reduced, cue }} onWin={() => onAward("signal")} /> : <>
      <ul className={s.games} onPointerLeave={() => onHot()}>{gameList.map(game => <li key={game.id}>
        <button data-hot={hot === game.id} onClick={() => onPick(game.id)}
          onPointerEnter={() => onHot(game.id)} onFocus={() => onHot(game.id)} onBlur={() => onHot()}>
          <i aria-hidden="true">{game.icon}</i>
          <span><b>{he ? game.he : game.name}</b><small>{he ? game.infoHe : game.info}</small></span>
          <ChevronRight />
        </button>
      </li>)}</ul>
      <section>
        <h2>{he ? "מדבקות נסתרות" : "Hidden stickers"} <span dir="ltr">{got}/{secretAlbum.length}</span></h2>
        <ul className={s.album}>{secretAlbum.map((id, i) => {
          const item = stickers[id], has = found.includes(id);
          return <li key={id} data-found={has} style={{ "--tilt": (i * 37 % 9) - 4 + "deg" } as CSSProperties}>
            <i aria-hidden="true">{has ? item.icon : "?"}</i>
            <div>{has && <b>{he ? item.he : item.name}</b>}<small>{he ? item.hintHe : item.hint}</small></div>
          </li>;
        })}</ul>
      </section>
    </>}
  </article>;
}
