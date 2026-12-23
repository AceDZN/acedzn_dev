import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, Maximize2, X } from "lucide-react";
import styles from "./fuzzbox.module.css";

const screens = [
  {
    file: "03-now-playing",
    en: ["Now playing", "Seek through a song on its waveform."],
    he: ["מתנגן כעת", "נוגעים בגל הקול כדי לדלג לנקודה בשיר."],
  },
  {
    file: "09-lyrics",
    en: ["Synced lyrics", "Follow the lyrics or tap a line to jump to it."],
    he: ["מילות השיר", "עוקבים אחרי המילים או נוגעים בשורה כדי לדלג אליה."],
  },
  {
    file: "05-sound",
    en: ["Equalizer", "Adjust ten bands or pick a sound preset."],
    he: ["אקולייזר", "מכוונים עשרה תחומי תדרים או בוחרים הגדרה מוכנה."],
  },
  {
    file: "06-presets",
    en: ["Visualizers", "Choose how the screen reacts to the music."],
    he: ["תצוגות", "בוחרים איך המסך יגיב למוזיקה."],
  },
  {
    file: "04-visuals",
    en: ["Full screen", "Watch the scene move with the beat."],
    he: ["מסך מלא", "התצוגה נעה לפי קצב המוזיקה."],
  },
  {
    file: "07-retro-lcd",
    en: ["Retro LCD", "Switch skins while the music plays."],
    he: ["מסך LCD בסגנון רטרו", "מחליפים עיצוב בלי לעצור את המוזיקה."],
  },
  {
    file: "08-downloads",
    en: ["Downloads", "Save a link as MP3 or M4A in a folder."],
    he: ["הורדות", "מורידים מקישור קובץ MP3 או M4A לתיקייה."],
  },
  {
    file: "10-tags",
    en: ["Tag editor", "Fill in missing track details from file names."],
    he: ["עריכת תגיות", "משלימים פרטים חסרים מתוך שמות הקבצים."],
  },
  {
    file: "02-tracks",
    en: ["Tracks", "Play a whole folder in order or on shuffle."],
    he: ["רצועות", "מנגנים תיקייה שלמה לפי הסדר או בערבוב."],
  },
  {
    file: "01-folders",
    en: ["Folders", "Browse music on your phone or SD card."],
    he: ["תיקיות", "מדפדפים בתיקיות בטלפון או בכרטיס הזיכרון."],
  },
];

export function FuzzBox({ he }: { he: boolean }) {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const step = (offset: number) => (index + offset + screens.length) % screens.length;
  const lang = he ? "he" : "en";
  const [title, description] = screens[index][lang];
  const previous = he ? "המסך הקודם" : "Previous screen";
  const next = he ? "המסך הבא" : "Next screen";
  const expand = he ? "הגדלת צילום המסך" : "Expand screenshot";

  function navigate(event: KeyboardEvent) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    setIndex(step((event.key === "ArrowRight") !== he ? 1 : -1));
  }

  function screen(i: number) {
    return <Image src={`/lab/fuzzbox/${screens[i].file}.webp`} width={720} height={1600}
      alt={screens[i][lang][0]} unoptimized draggable={false} />;
  }

  function controls(open: boolean) {
    return (
      <div className={styles.controls}>
        <button aria-label={previous} onClick={() => setIndex(step(-1))}><ArrowLeft /></button>
        <button aria-label={next} onClick={() => setIndex(step(1))}><ArrowRight /></button>
        {open
          ? <button aria-label={he ? "סגירה" : "Close gallery"} onClick={() => dialog.current?.close()}><X /></button>
          : <button aria-label={expand} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><Maximize2 /></button>}
      </div>
    );
  }

  return (
    <section className={styles.gallery} aria-label={he ? "צילומי מסך מאנדרואיד" : "Android screenshots"} onKeyDown={navigate}>
      <div className={styles.phones}>
        {[-1, 1].map(offset => (
          <button key={offset} className={styles.phone} onClick={() => setIndex(step(offset))}
            aria-label={screens[step(offset)][lang][0]}>{screen(step(offset))}</button>
        ))}
        <button className={styles.phone} aria-label={title + " · " + expand} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
          {screen(index)}
        </button>
      </div>
      <div className={styles.caption}>
        <div aria-live="polite" aria-atomic="true">
          <small>{he ? "מסך" : "Screen"} <bdi dir="ltr">{index + 1} / {screens.length}</bdi></small>
          <strong>{title}</strong>
          <span>{description}</span>
        </div>
        {controls(false)}
      </div>
      <dialog ref={dialog} className={styles.viewer} aria-label={he ? "צילומי מסך של FuzzBox" : "FuzzBox screenshots"}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <button className={styles.phone} aria-label={title + " · " + next} onClick={() => setIndex(step(1))}>{screen(index)}</button>
        <div className={styles.footer}>
          <strong aria-live="polite">{title}</strong>
          {controls(true)}
        </div>
      </dialog>
    </section>
  );
}
