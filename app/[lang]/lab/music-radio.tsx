import { ArrowLeft, ArrowUpRight, AudioLines, ChevronRight, Disc3, Minus, Play, Radio, RadioTower, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { AshPlayer } from "./ash-player";
import { stations } from "./sound";
import songs from "./ash-tracks.json";
import s from "./music-radio.module.css";

const ash = "2FqKI6EOYXXFMhZVZPaJUJ";
const playlist = "https://suno.com/playlist/1d22dff0-398e-4ce5-a8e1-f1594ed8edb6";
// Suno embeds individual songs. Only include public tracks from BassDZN.
const tracks = [
  ["עננים אפורים", "d4063f9c-b661-4f22-8fdf-e5b6f0bd6500"],
  ["בא מלמטה", "7f5be29f-8906-4497-9349-a5884af0e8c8"],
  ["כלב חבר", "f732ce79-2b5e-404e-866b-b33ef01b33d1"],
  ["יותר מדי סטלן", "efbdac1a-6d13-4f54-9321-8cbd8e6456a2"],
];

type Props = {
  open: boolean;
  onMinimize: () => void;
  onSignal: () => void;
  he: boolean;
  title: string;
  tuning: number;
  onPlayback: (playing: boolean) => void;
  tune: (value: number) => void;
};

export function MusicRadio({ open, onMinimize, onSignal, he, title, tuning, tune, onPlayback }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true });
  }, [open]);
  const [track, setTrack] = useState(0);
  const bass = tuning === 2;
  const href = bass ? playlist : "https://open.spotify.com/artist/" + ash + "/discography/all";

  function select(next: number) {
    tune(next);
    if (!tuning || !next) heading.current?.focus({ preventScroll: true });
  }

  // Keep the player mounted while the listener browses the lab.
  return (
    <section className={s.radio} role="dialog" aria-labelledby="radio-title" data-radio
      id="lab-radio" inert={!open} hidden={!open}>
      <div className={s.case}>
        <header>
          <Radio />
          <h2 ref={heading} tabIndex={-1} id="radio-title">{title}</h2>
          {tuning ? <button onClick={onMinimize}><Minus />{he ? "מזעור" : "Minimize"}</button>
            : <button onClick={onMinimize} aria-label={he ? "סגירת הרדיו" : "Close radio"}><X /></button>}
        </header>
        {!tuning ? <>
          <button className={s.station} onClick={() => select(1)}>
            <Disc3 /><span><strong>{stations[0].label}</strong>
              {he ? "אמן ה־AI שלי שר בעיקר על פוקימון" : "My AI artist sings mostly about Pokémon"}</span>
            <b>{songs.length} {he ? "שירים מלאים" : "full songs"}</b><Play fill="currentColor" />
          </button>
          <button className={s.station} onClick={() => select(2)}>
            <AudioLines /><span><strong>{stations[1].label}</strong>
              {he ? "דאבסטפ ודראם אנד בייס" : "Dubstep and drum & bass"}</span>
            <b>Suno</b><ChevronRight className={s.chevron} />
          </button>
          <button className={s.station} onClick={onSignal}>
            <RadioTower /><span><strong>{he ? "אות לא מזוהה" : "Unknown signal"}</strong>
              {he ? "מישהו מסתתר בתוך הרעש. נסו לקלוט אותו" : "Somebody is hiding in the static. Tune them in"}</span>
            <b>{he ? "משחק" : "Game"}</b><ChevronRight className={s.chevron} />
          </button>
        </> : <>
          <label className={s.selector}>
            {he ? "תחנה" : "Station"}
            <select value={tuning} onChange={event => select(Number(event.target.value))}>
              {stations.map(({ label }, index) => <option key={label} value={index + 1}>{label}</option>)}
            </select>
          </label>
          {bass && <select dir="rtl" aria-label={he ? "בחירת שיר" : "Choose track"} value={track}
            onChange={event => setTrack(Number(event.target.value))}>
            {tracks.map(([title, id], index) => <option key={id} value={index}>{title}</option>)}
          </select>}
          {bass ? <iframe key={track} src={"https://suno.com/embed/" + tracks[track][1]}
            title={stations[1].label + " · " + tracks[track][0]} height={240}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture" />
            : <AshPlayer he={he} open={open} onPlayback={onPlayback} />}
          <footer>
            <button onClick={() => select(0)}><ArrowLeft className={s.chevron} />{he ? "תחנות" : "Stations"}</button>
            <a href={href} target="_blank" rel="noopener noreferrer">
              {bass ? he ? "לפלייליסט המלא ב־Suno" : "Full playlist on Suno"
                : he ? "פתיחה ב־Spotify" : "Open on Spotify"}<ArrowUpRight />
            </a>
          </footer>
        </>}
      </div>
    </section>
  );
}
