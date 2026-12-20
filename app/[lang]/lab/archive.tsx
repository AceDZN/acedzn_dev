import { ArrowRight, CassetteTape, ExternalLink, Play, Shuffle, SkipBack, SkipForward, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { reels } from "./reels";
import s from "./history.module.css";
import a from "./archive.module.css";

type Deck = {
  he: boolean;
  selection: number;
  play: (index: number) => void;
};

export function Archive({ he, selection, play, playing }: Deck & { playing: boolean }) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rack = list.current;
    const button = rack?.querySelector<HTMLButtonElement>("[data-selected=true]");
    if (!rack || !button) return;
    const top = button.offsetTop;
    if (top < rack.scrollTop || top + button.offsetHeight > rack.scrollTop + rack.clientHeight) {
      rack.scrollTop = top - (rack.clientHeight - button.offsetHeight) / 2;
    }
  }, [selection]);
  return (
    <article className={s.archive} data-playing={playing}>
      <div className={s.ribbon}><CassetteTape />{he ? "ארכיון" : "Archive"}</div>
      <h1 id="room-heading" tabIndex={-1}>{he ? "קפסולת זמן." : <>Time<br/> capsule.</>}</h1>
      <p>{he ? "יותר מ־20 שנות יצירה ברשת." : "20+ years of building for the web."}</p>
      <div className={a.directory}>
        <strong><CassetteTape />{reels.length} {he ? "קלטות" : "tapes"}</strong>
        <button onClick={() => play((selection + 1 + Math.floor(Math.random() * (reels.length - 1))) % reels.length)}>
          <Shuffle />{he ? "קלטת בהפתעה" : "Surprise me"}
        </button>
      </div>
      <div ref={list} className={s.tapes + " " + a.rack} role="group" aria-label={he ? "סרטוני פרויקטים" : "Project tapes"}>
        {reels.map(({id, title, he: local, time, mark}, i) => (
          <button key={id} data-selected={selection === i} aria-pressed={playing && selection === i} onClick={() => play(i)}
            onKeyDown={event => {
              const target = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: reels.length - 1 };
              if (!Object.hasOwn(target, event.key)) return;
              event.preventDefault();
              const index = target[event.key as keyof typeof target];
              const buttons = list.current?.querySelectorAll("button");
              buttons?.[(index + reels.length) % reels.length].focus();
            }}>
            <span>{mark ? <i style={{ backgroundImage: `url(/lab/marks/${mark}.png)` }} /> :
              i === 0 ? <Play fill="currentColor" /> : <b dir="ltr">{String(i+1).padStart(2, "0")}</b>}</span>
            <strong>{he ? local : title}</strong>
            <small dir="ltr">{time}</small><Play className={s.play} fill="currentColor" />
          </button>
        ))}
      </div>
      <a className={s.blue} href="https://www.youtube.com/@AceDZN/videos" target="_blank" rel="noreferrer">
        {he ? "לארכיון ביוטיוב" : "YouTube archive"} <ArrowRight />
      </a>
    </article>
  );
}

// The native embed sits inside the glass. Leave the player's controls,
// captions and full-screen mode intact. Unmount on eject or navigation.
export function Receiver({ he, selection, play, stop, live }: Deck & { stop: () => void; live: boolean }) {
  const { id, title, he: local } = reels[selection];
  const label = he ? local : title;
  const player = useRef<HTMLElement>(null);
  useEffect(() => {
    player.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [selection]);
  return (
    <aside className={a.receiver} ref={player} data-live={live} aria-label={he ? "נגן וידאו" : "CRT player"}>
      <div className={a.glass}>
        <iframe key={id} src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`}
          title={label} allowFullScreen allow="autoplay; encrypted-media; picture-in-picture; fullscreen" />
      </div>
      <div className={a.transport} dir="ltr">
        <button aria-label={he ? "הקלטת הקודמת" : "Previous tape"} onClick={() => play((selection + reels.length - 1) % reels.length)}><SkipBack /></button>
        <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer"
          aria-label={(he ? "פתיחה ביוטיוב · " : "Open on YouTube · ") + label}>
          <bdi aria-live="polite">{label}</bdi><ExternalLink />
        </a>
        <button aria-label={he ? "הקלטת הבאה" : "Next tape"} onClick={() => play((selection + 1) % reels.length)}><SkipForward /></button>
        <button aria-label={he ? "סגירה" : "Eject tape"} onClick={stop}><X /></button>
      </div>
    </aside>
  );
}
