import Link from "next/link";
import { href } from "./paths";
import { ArrowRight, ChevronDown, ChevronUp, ExternalLink, Shuffle, SkipBack, SkipForward, X } from "lucide-react";
import Image from "next/image";
import { type CSSProperties, type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { channelFor, projects, reels, stepTape } from "./reels";
import s from "./history.module.css";
import a from "./archive.module.css";

type Deck = {
  he: boolean;
  selection: number;
  play: (index: number) => void;
};

function firstVisible(rack: HTMLDivElement) {
  // Average across the rack so fractional row heights don't drift by
  // a full item near the end of the longer channel.
  const cards = rack.querySelectorAll("a");
  const step = (cards[cards.length - 1].offsetTop - cards[0].offsetTop) / (cards.length - 1);
  return step ? Math.min(cards.length - 3, Math.max(0, Math.round(rack.scrollTop / step))) : 0;
}

export function Archive({ he, selection, play, playing, seek, knobs, posterTurns, turn }: Deck & {
  playing: boolean;
  seek: (index: number) => void;
  knobs?: RefObject<HTMLDivElement | null>;
  posterTurns?: number[];
  turn: (channel: number) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const { second, tapes, sections, offset, url } = channelFor(selection);
  const channel = Number(second);
  const positions = useRef([0, 0]);
  const pending = useRef<number | null>(null);
  const lastChannel = useRef(channel);
  const [page, setPage] = useState({ offset, first: 0 });
  if (page.offset !== offset) setPage({ offset, first: 0 });
  const first = page.offset === offset ? page.first : 0;
  const selected = selection - offset;
  const active = tapes[selected >= first && selected < first + 3 ? selected : first].stop;
  function scrollToTape(start: number, behavior: ScrollBehavior = "auto") {
    const rack = list.current!;
    const cards = rack.querySelectorAll("a");
    rack.scrollTo({ top: cards[start].offsetTop - cards[0].offsetTop, behavior });
  }
  function browse(direction: number, target = channel) {
    const index = target ? projects.length : 0;
    const end = channelFor(index).tapes.length - 3;
    // Count rapid turns from the destination, even mid-scroll.
    const from = positions.current[target];
    const start = direction === 1 && from === end ? 0
      : direction === -1 && from === 0 ? end
      : Math.min(end, Math.max(0, from + direction * 3));
    positions.current[target] = start;
    if (target !== channel) return seek(index);
    pending.current = start;
    scrollToTape(start);
  }
  useLayoutEffect(() => {
    if (lastChannel.current !== channel) {
      lastChannel.current = channel;
      pending.current = null;
      scrollToTape(positions.current[channel], "instant");
      return;
    }
    const rack = list.current;
    const button = rack?.querySelector<HTMLAnchorElement>("[data-selected=true]");
    if (!rack || !button) return;
    const top = button.offsetTop;
    if (top < rack.scrollTop || top + button.offsetHeight > rack.scrollTop + rack.clientHeight) {
      rack.scrollTop = top - rack.querySelector("a")!.offsetTop;
    }
  }, [channel, selection]);
  return <>
    {(knobs || posterTurns) && <div key={knobs ? "live" : "poster"} dir="ltr" ref={knobs} className={knobs ? a.knobs : a.posterKnobs}>
      {[he ? "קלטות פרויקטים נוספות" : "More Projects tapes", he ? "סרטוני ביקורשת נוספים" : "More Bikoreshet videos"].map((label, i) =>
        <button key={label} title={label} aria-label={label} onClick={() => { turn(i); browse(1, i); }}>
          {posterTurns && <span aria-hidden="true" style={{ transform: `rotate(${posterTurns[i] / 16}turn)` }} />}
        </button>
      )}
    </div>}
    <article className={s.archive} data-playing={playing} data-channel={second ? 2 : 1}>
      <h1 id="room-heading" tabIndex={-1}>
        {he ? "קפסולת זמן" : "Time Capsule"}
      </h1>
      <p>{second
        ? he ? "חדשות טכנולוגיה, מדריכים ואירועי פורטנייט." : "Tech news, tutorials and Fortnite events."
        : he ? "יותר מ־20 שנה של יצירה ברשת." : "20+ years of building for the web."}</p>
      <div className={a.dial} role="group"
        aria-label={second ? he ? "נושאים" : "Programmes" : he ? "תקופות הפרויקטים" : "Project timeline"}>
        {sections.map(({ label, he: local, color, tapes: group }, i) => {
          const index = tapes.findIndex(reel => reel.stop === i);
          const title = he && local ? local : label;
          const name = he ? `${title} · ${group.length === 1 ? "קלטת אחת" : group.length + " קלטות"}`
            : `${label} · ${group.length} ${group.length === 1 ? "tape" : "tapes"}`;
          return (
            <button key={label} style={{ "--stripe": color } as CSSProperties}
              title={name} aria-label={name} aria-pressed={active === i}
              onClick={() => { pending.current = null; scrollToTape(index); seek(offset + index); }}>
              <i aria-hidden="true" /><bdi dir={second ? "auto" : "ltr"}>{title.replace("–20", "–")}</bdi>
            </button>
          );
        })}
      </div>
      <div key={offset} ref={list} className={a.rack} onScrollEnd={event => {
        pending.current = null;
        positions.current[channel] = firstVisible(event.currentTarget);
      }} onScroll={event => {
        const first = firstVisible(event.currentTarget);
        if (first === pending.current) pending.current = null;
        if (pending.current === null) positions.current[channel] = first;
        setPage({ offset, first });
      }} role="group" aria-label={second ? he ? "שידורי ביקורשת" : "Bikoreshet videos" : he ? "סרטוני פרויקטים" : "Project tapes"}>
        {tapes.map(({id, title, he: local, time, period, color, youtubeOnly}, i) => (
          <a key={id} href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer"
            style={{ "--stripe": color } as CSSProperties} title={`${he ? local : title} · ${time}`} data-selected={selected === i} aria-current={playing && selected === i ? "true" : undefined}
            onClick={event => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              play(offset + i);
            }}
            onKeyDown={event => {
              if (event.key === " ") {
                event.preventDefault();
                play(offset + i);
                return;
              }
              const target = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: tapes.length - 1 };
              if (!Object.hasOwn(target, event.key)) return;
              event.preventDefault();
              const index = target[event.key as keyof typeof target];
              const buttons = list.current?.querySelectorAll("a");
              buttons?.[(index + tapes.length) % tapes.length].focus();
            }}>
            <span aria-hidden="true" data-cover={i % 3}>
              <Image src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} width={320} height={180} alt="" unoptimized
                onLoad={({ currentTarget }) => {
                  // YouTube can return a 120px placeholder for an unavailable video.
                  if (currentTarget.naturalWidth > 120) currentTarget.dataset.loaded = "true";
                }} />
            </span>
            <strong>{he ? local : title}</strong>
            <small><bdi dir="ltr">{second ? time : period}</bdi></small>
            {youtubeOnly && <ExternalLink className={a.external} aria-label={he ? "לצפייה ביוטיוב" : "Watch on YouTube"} />}
          </a>
        ))}
      </div>
      <div className={a.directory}>
        <div className={a.channels} role="group" aria-label={he ? "בחירת ערוץ" : "Channel selector"}>
          {[he ? "פרויקטים" : "Projects", he ? "ביקורשת" : "Bikoreshet"].map((label, i) =>
            <Link key={label} scroll={false} href={href(he, i ? "archive/bikoreshet" : "archive")}
              aria-current={Number(second) === i ? "page" : undefined}>{label}</Link>
          )}
        </div>
        <div className={a.pager}>
          <button aria-label={he ? "קלטות קודמות" : "Previous tapes"} onClick={() => browse(-1)}><ChevronUp /></button>
          <strong dir="ltr" aria-live="polite">{first + 1}–{first + 3} / {tapes.length}</strong>
          <button aria-label={he ? "קלטות נוספות" : "More tapes"} onClick={() => browse(1)}><ChevronDown /></button>
        </div>
        <button aria-label={he ? "קלטת בהפתעה" : "Surprise me"} title={he ? "קלטת בהפתעה" : "Surprise me"}
          onClick={() => play(stepTape(selection, 1 + Math.floor(Math.random() * (tapes.length - 1))))}>
          <Shuffle />
        </button>
      </div>
      <a className={s.blue} href={url} aria-label={second ? "Bikoreshet · YouTube" : "AceDZN · YouTube"} target="_blank" rel="noreferrer">
        {he ? "לארכיון ביוטיוב" : "View YouTube archive"} <ArrowRight />
      </a>
    </article>
  </>;
}

// The native embed sits inside the glass. Leave the player's controls,
// captions and full-screen mode intact. Unmount on eject or navigation.
export function Receiver({ he, selection, play, stop, live }: Deck & { stop: () => void; live: boolean }) {
  const { id, title, he: local, period, youtubeOnly } = reels[selection];
  const watch = `https://www.youtube.com/watch?v=${id}`;
  const label = he ? local : title;
  const player = useRef<HTMLElement>(null);
  useEffect(() => {
    player.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [selection]);
  return (
    <aside className={a.receiver} ref={player} data-live={live} aria-label={he ? "נגן וידאו" : "CRT player"}>
      <div className={a.glass}>
        {youtubeOnly ? (
          <a className={a.watch} href={watch} target="_blank" rel="noreferrer">
            <bdi>{label}</bdi>
            <span>{he ? "לצפייה ביוטיוב" : "Watch on YouTube"} <ExternalLink /></span>
          </a>
        ) : <iframe key={id} src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`}
          title={label} allowFullScreen allow="autoplay; encrypted-media; picture-in-picture; fullscreen" />}
      </div>
      <div className={a.transport} dir="ltr">
        <button aria-label={he ? "הקלטת הקודמת" : "Previous tape"} onClick={() => play(stepTape(selection, -1))}><SkipBack /></button>
        <a href={watch} target="_blank" rel="noreferrer"
          aria-label={(he ? "פתיחה ביוטיוב · " : "Open on YouTube · ") + label}>
          <small><bdi dir="auto">{he ? reels[selection].periodHe : period}</bdi></small><bdi aria-live="polite">{label}</bdi><ExternalLink />
        </a>
        <button aria-label={he ? "הקלטת הבאה" : "Next tape"} onClick={() => play(stepTape(selection, 1))}><SkipForward /></button>
        <button aria-label={he ? "סגירה" : "Eject tape"} onClick={stop}><X /></button>
      </div>
    </aside>
  );
}
