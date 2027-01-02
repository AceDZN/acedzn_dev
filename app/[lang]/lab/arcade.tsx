"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { ChevronRight, X } from "lucide-react";
import { blurbs, games, type Pick } from "./corner-cabinet";
import { gamePages, href } from "./paths";
import { secretAlbum, stickers, type Sticker } from "./stickers";
import lab from "./lab.module.css";
import s from "./arcade.module.css";

const icons: Record<Pick, string> = { dare: "🔴", battle: "⚡", prod: "🖥️", squash: "🔨", signal: "📡", lava: "🌋", mamad: "🚨" };
const titles: Record<Pick, [string, string]> = {
  dare: ["Do Not Push", "לא ללחוץ"], battle: ["Dream Battle", "קרב בחלום"], prod: ["Don’t Touch Prod", "לא לגעת בפרודקשן"], squash: ["Bug Squash", "מחץ באגים"], signal: ["Signal Lock", "נעילת תדר"], lava: ["The Floor Is Lava", "הרצפה היא לבה"], mamad: ["Red Alert", "צבע אדום"],
};
export const gameList = games.map(id => ({ id, icon: icons[id], title: titles[id], info: blurbs[id] }));
// The sticker book beside the cabinet. The games are on its shelves.
// Browsers without 3D get them as a list too.
export function Arcade({ he, away, found, onPick }: { he: boolean; away: boolean; found: Sticker[]; onPick: (pick: Pick) => void }) {
  const got = secretAlbum.filter(id => found.includes(id)).length;
  return <article className={lab.book + " " + s.arcade} inert={away} aria-labelledby="room-heading">
    <header className={s.top}>
      <h1 id="room-heading" tabIndex={-1}>{he ? "מדבקות נסתרות" : "Hidden stickers"} <span dir="ltr">{got}/{secretAlbum.length}</span></h1>
      <Link scroll={false} href={href(he)} aria-label={he ? "סגירה" : "Close arcade"}><X /></Link>
    </header>
    <ul className={s.games}>{gameList.map(game => {
      const face = <>
        <i aria-hidden="true">{game.icon}</i>
        <span><b>{game.title[he ? 1 : 0]}</b><small>{game.info[he ? 1 : 0]}</small></span>
        <ChevronRight />
      </>;
      // This one has a page of its own, so it can be opened in a tab, and found.
      return <li key={game.id}>{game.id === "lava" || game.id === "mamad"
        ? <a href={href(he, gamePages[game.id]) + (game.id === "mamad" ? "?from=arcade" : "")} onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onPick(game.id);
        }}>{face}</a>
        : <button onClick={() => onPick(game.id)}>{face}</button>}</li>;
    })}
    </ul>
    <ul className={s.album}>{secretAlbum.map((id, i) => {
      const item = stickers[id], has = found.includes(id);
      return <li key={id} data-found={has} style={{ "--tilt": (i * 37 % 9) - 4 + "deg" } as CSSProperties}>
        <i aria-hidden="true">{has ? item.icon : "?"}</i>
        {has ? <b>{he ? item.he : item.name}</b> : <small>{he ? item.hintHe : item.hint}</small>}
      </li>;
    })}</ul>
  </article>;
}
