import { ArrowUpRight, AudioLines, ChevronRight, Disc3, Minus, Play, Radio, Square, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { AshPlayer } from "./ash-player";
import songs from "./ash-tracks.json";
import s from "./music-radio.module.css";

const ash = "2FqKI6EOYXXFMhZVZPaJUJ";
const urbanation = "6HZUIV3muULDq19HfLJsRb";
const playlist = "https://suno.com/playlist/1d22dff0-398e-4ce5-a8e1-f1594ed8edb6";
// Suno embeds individual songs. Only include public tracks from BassDesign.
const tracks = [
  ["עננים אפורים", "d4063f9c-b661-4f22-8fdf-e5b6f0bd6500"],
  ["בא מלמטה", "7f5be29f-8906-4497-9349-a5884af0e8c8"],
  ["כלב חבר", "f732ce79-2b5e-404e-866b-b33ef01b33d1"],
  ["יותר מדי סטלן", "efbdac1a-6d13-4f54-9321-8cbd8e6456a2"],
];

type Props = {
  open: boolean;
  onMinimize: () => void;
  he: boolean;
  title: string;
  tuning: number;
  tune: (value: number) => void;
};

export function stationName(tuning: number, he: boolean) {
  return tuning === 3 ? (he ? "אורבניישן" : "Urbanation") : tuning === 2 ? "BassDesign" : "Ash Catchup";
}

export function MusicRadio({ open, onMinimize, he, title, tuning, tune }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true });
  }, [open]);
  const [track, setTrack] = useState(0);
  const [video, setVideo] = useState(false);
  const bass = tuning === 2;
  const archive = tuning === 3;
  const artist = archive ? urbanation : ash;
  const name = stationName(tuning, he);
  const source = bass ? "Suno" : archive && video ? "YouTube" : "Spotify";
  const src = bass ? "https://suno.com/embed/" + tracks[track][1]
    : archive && video ? "https://www.youtube-nocookie.com/embed/bltEn1A2zL4?playsinline=1&rel=0"
    : "https://open.spotify.com/embed/artist/" + urbanation;
  const href = bass ? playlist : archive && video ? "https://www.youtube.com/watch?v=bltEn1A2zL4"
    : "https://open.spotify.com/artist/" + artist + (archive ? "" : "/discography/all");

  function select(next: number) {
    tune(next);
    setVideo(false);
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
          <p>{he ? "בחרו תחנה. המוזיקה תמשיך להתנגן גם כשתעברו בין החדרים."
            : "Pick a station. The music stays on as you explore the lab."}</p>
          <button className={s.station} onClick={() => select(1)}>
            <Disc3 /><span><strong>Ash Catchup</strong>
              {he ? "אמן ה־AI שלי שר בעיקר על פוקימון" : "My AI artist sings mostly about Pokémon"}</span>
            <b>{songs.length} {he ? "שירים מלאים" : "full songs"}</b><Play fill="currentColor" />
          </button>
          <button className={s.station} onClick={() => select(2)}>
            <AudioLines /><span><strong>BassDesign</strong>
              {he ? "דאבסטפ ודראם אנד בייס" : "Dubstep and drum & bass"}</span>
            <b>Suno</b><ChevronRight className={s.chevron} />
          </button>
          <button className={s.station} onClick={() => select(3)}>
            <Disc3 /><span><strong>{stationName(3, he)}</strong>
              {he ? "להקת הראפ שלי לשעבר · לקהל בוגר" : "My former rap group · Mature audiences"}</span>
            <b>Spotify<br />YouTube</b><ChevronRight className={s.chevron} />
          </button>
        </> : <>
          <label className={s.selector}>
            {he ? "תחנה" : "Station"}
            <select value={tuning} onChange={event => select(Number(event.target.value))}>
              {[1, 2, 3].map(id => <option key={id} value={id}>
                {stationName(id, he)}{id === 3 ? he ? " · לקהל בוגר" : " · Mature" : ""}
              </option>)}
            </select>
          </label>
          {bass && <select dir="rtl" aria-label={he ? "בחירת שיר" : "Choose track"} value={track}
            onChange={event => setTrack(Number(event.target.value))}>
            {tracks.map(([title, id], index) => <option key={id} value={index}>{title}</option>)}
          </select>}
          {archive && <div className={s.sources}>
            <button onClick={() => setVideo(false)} aria-pressed={!video}>Spotify</button>
            <button onClick={() => setVideo(true)} aria-pressed={video}>YouTube · יחד</button>
          </div>}
          {tuning === 1 ? <AshPlayer he={he} open={open} /> :
          <iframe key={src} src={src} title={name + " · " + (bass ? tracks[track][0] : source)}
            height={bass ? 240 : archive && video ? 270 : 352}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture" />}
          <footer>
            <button onClick={() => select(0)}><Square fill="currentColor" />{he ? "עצירה" : "Stop"}</button>
            <a href={href} target="_blank" rel="noopener noreferrer">
              {bass ? he ? "לפלייליסט המלא ב־Suno" : "Full playlist on Suno"
                : he ? "פתיחה ב־" + source : "Open on " + source}<ArrowUpRight />
            </a>
          </footer>
        </>}
      </div>
    </section>
  );
}
