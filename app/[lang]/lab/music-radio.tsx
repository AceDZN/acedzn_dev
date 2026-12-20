import { ArrowLeft, ArrowUpRight, AudioLines, ChevronDown, Disc3, Radio, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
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
  onClose: () => void;
  he: boolean;
  title: string;
  tuning: number;
  tune: (value: number) => void;
};

export function MusicRadio({ onClose, he, title, tuning, tune }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { dialog.current?.showModal(); }, []);
  const [track, setTrack] = useState(0);
  const [video, setVideo] = useState(false);
  const bass = tuning === 2;
  const archive = tuning === 3;
  const artist = archive ? urbanation : ash;
  const name = archive ? (he ? "אורבניישן" : "Urbanation") : bass ? "BassDesign" : "Ash Catchup";
  const source = bass ? "Suno" : archive && video ? "YouTube" : "Spotify";
  const src = bass ? "https://suno.com/embed/" + tracks[track][1]
    : archive && video ? "https://www.youtube-nocookie.com/embed/bltEn1A2zL4?playsinline=1&rel=0"
    : "https://open.spotify.com/embed/artist/" + artist;
  const href = bass ? playlist : archive && video ? "https://www.youtube.com/watch?v=bltEn1A2zL4"
    : "https://open.spotify.com/artist/" + artist + (archive ? "" : "/discography/all");

  function select(next: number) {
    tune(next);
    setVideo(false);
    dialog.current?.querySelector("h2")?.focus();
  }

  return (
    <dialog className={s.radio} ref={dialog} aria-labelledby="radio-title"
      onClose={onClose}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={s.case}>
        <header>
          {tuning ? <button onClick={() => select(0)} aria-label={he ? "חזרה לתחנות" : "Back to stations"}><ArrowLeft /></button>
            : <Radio />}
          <h2 tabIndex={-1} id="radio-title">{tuning ? name : title}</h2>
          <button onClick={() => dialog.current?.close()} aria-label={he ? "סגירת הרדיו" : "Close radio"}><X /></button>
        </header>
        <div className={s.dial} aria-hidden="true" data-station={tuning} dir="ltr" />
        {!tuning ? <>
          <button className={s.station} onClick={() => select(1)}>
            <Disc3 /><span><strong>Ash Catchup</strong>
              {he ? "אמן ה־AI שלי שר בעיקר על פוקימון" : "My AI artist sings mostly about Pokémon"}</span>
            <b>Spotify</b>
          </button>
          <button className={s.station} onClick={() => select(2)}>
            <AudioLines /><span><strong>BassDesign</strong>
              {he ? "דאבסטפ ודראם אנד בייס" : "Dubstep and drum & bass"}</span>
            <b>Suno</b>
          </button>
          <details>
            <summary>{he ? "הקלטות מהעבר" : "Earlier recordings"}<ChevronDown /></summary>
            <button className={s.station} onClick={() => select(3)}>
              <Disc3 /><span><strong>{he ? "אורבניישן" : "Urbanation"}</strong>
                {he ? "להקת הראפ שלי לשעבר · לקהל בוגר" : "My former rap group · Mature audiences"}</span>
              <b>Spotify</b>
            </button>
          </details>
        </> : <>
          {bass && <select dir="rtl" aria-label={he ? "בחירת שיר" : "Choose track"} value={track}
            onChange={event => setTrack(Number(event.target.value))}>
            {tracks.map(([title, id], index) => <option key={id} value={index}>{title}</option>)}
          </select>}
          {archive && <div className={s.sources}>
            <button onClick={() => setVideo(false)} aria-pressed={!video}>Spotify</button>
            <button onClick={() => setVideo(true)} aria-pressed={video}>YouTube · יחד</button>
          </div>}
          <iframe key={src} src={src} title={name + " · " + (bass ? tracks[track][0] : source)}
            height={bass ? 240 : archive && video ? 270 : 352}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture" />
          <a href={href} target="_blank" rel="noopener noreferrer">
            {bass ? he ? "לפלייליסט המלא ב־Suno" : "Full playlist on Suno"
              : he ? "פתיחה ב־" + source : "Open on " + source}<ArrowUpRight />
          </a>
        </>}
      </div>
    </dialog>
  );
}
