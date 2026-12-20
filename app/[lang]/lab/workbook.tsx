import { ArrowLeft, BookOpen, Check, ChevronDown, CodeXml, ExternalLink, FileText, Languages, Layers, Maximize2, MessageCircle, Sun, Moon, X } from "lucide-react";
import { PUBLIC_WORKBOOK_URL } from "@/lib/constants";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import styles from "./lab.module.css";

export type ProjectLink = { slug: string; name: string };

function Mark() {
  const id = useId();
  const colors = [["#fe0b92", "#c822af"], ["#20c4f9", "#0362ec"], ["#6e27bc", "#372287"]];
  return (
    <svg viewBox="0 0 72 64" aria-hidden="true">
      <defs>
        {colors.map(([from, to], i) => (
          <linearGradient key={from} id={id + i} x2="1" y2=".35">
            <stop stopColor={from} /><stop offset="1" stopColor={to} />
          </linearGradient>
        ))}
      </defs>
      <path fill={`url(#${id}0)`} d="M3 7 8 5Q10 4 12 5L36 17 60 5Q62 4 64 5L69 7Q71 8 69 9L36 25 3 9Q1 8 3 7Z" />
      <path fill={`url(#${id}1)`} d="M2 11 36 28 70 11V22L36 39 2 22Z" />
      <path fill={`url(#${id}2)`} d="M2 28 36 45 70 28V43Q70 44 69 45L38 60Q36 61 34 60L3 45Q2 44 2 43Z" />
    </svg>
  );
}

const translations = [
  { question: "מה שלומך?", choices: ["How are you?", "What time is it?", "Where are you?", "What’s new?"], answer: "How are you?", hint: "Ma shlomcha?" },
  { question: "אור", choices: ["Sun", "Light", "Star", "Day"], answer: "Light", hint: "Or" },
  { question: "ערב טוב", choices: ["Good luck", "Good night", "Good evening", "Good morning"], answer: "Good evening", hint: "Erev tov" },
];

const opposites = [
  { question: "מה ההפך מחם?", choices: ["קר", "גדול", "גבוה", "חזק"], answer: "קר", hint: "קַיִץ אוֹ חֹרֶף?" },
  { question: "מה ההפך מאור?", choices: ["יום", "חושך", "שמש", "אוויר"], answer: "חושך", hint: "כְּשֶׁמְּכַבִּים אֶת הָאוֹר" },
  { question: "מה ההפך מגבוה?", choices: ["רחוק", "קרוב", "נמוך", "צר"], answer: "נמוך", hint: "קָרוֹב לָרִצְפָּה" },
];

const icons = [MessageCircle, Sun, Moon];

function Lesson({ he }: { he: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState("");
  const [showHint, setShowHint] = useState(false);
  const exercises = he ? opposites : translations;
  const { question, choices, answer, hint } = exercises[index];
  const correct = guess === answer;
  // Let the native dialog handle Escape before the document's eject shortcut.
  useEffect(() => {
    if (!expanded) return;
    const reader = dialog.current!;
    function keepEscape(event: KeyboardEvent) {
      if (event.key === "Escape") event.stopPropagation();
    }
    reader.addEventListener("keydown", keepEscape);
    return () => reader.removeEventListener("keydown", keepEscape);
  }, [expanded]);
  function chooseLesson(target: number) {
    setIndex(target);
    setGuess("");
    setShowHint(false);
  }
  function screen(large: boolean) {
    return (
      <div className={styles.screen}>
        <div className={styles.lessonBrand}><Mark /> Workbook</div>
        <div className={styles.lessons}>
          {icons.map((Icon, i) => (
            <button key={i} aria-pressed={index === i} onClick={() => chooseLesson(i)}>
              <Icon />{he ? "שיעור" : "Lesson"} {i + 1}
            </button>
          ))}
          {large ? (
            <button onClick={() => dialog.current?.close()}><X />{he ? "סגירה" : "Close"}</button>
          ) : (
            <button aria-haspopup="dialog" onClick={() => {
              setExpanded(true);
              dialog.current?.showModal();
            }}><Maximize2 />{he ? "הגדלה" : "Expand"}</button>
          )}
        </div>
        <div className={styles.exercise} dir={he ? "rtl" : "ltr"}>
          <div className={styles.progress}>
            <b>{he ? "מילים הפוכות" : "Everyday Hebrew"}</b>
            <span dir="ltr">{index + 1} / {exercises.length}</span>
            <progress value={index + 1} max={exercises.length} aria-label={he ? "התקדמות" : "Lesson progress"} />
          </div>
          <div className={styles.prompt} aria-live="polite">
            {guess ? correct ? he ? "כל הכבוד!" : "That’s right!" : he ? "נסו שוב" : "Try again" :
              showHint ? hint : he ? "בחרו במילה ההפוכה" : "Choose the translation"}
          </div>
          <div className={styles.question}>
            {correct ? (
              <button className={styles.next} onClick={() => chooseLesson((index + 1) % exercises.length)}>
                <Check />{index === exercises.length - 1 ? he ? "התחלה מחדש" : "Replay" : he ? "הבא" : "Next"}
              </button>
            ) : (
              <button aria-pressed={showHint} aria-label={he ? "רמז" : "Show pronunciation"}
                onClick={() => { setShowHint(!showHint); setGuess(""); }}>
                <Languages />
              </button>
            )}
            <strong lang="he" dir="rtl">{question}</strong>
          </div>
          <div lang={he ? "he" : "en"} className={styles.answers}>
            {choices.map((choice) => (
              <button key={choice} lang={he ? "he" : "en"} aria-pressed={guess === choice} data-correct={choice === answer}
                onClick={() => setGuess(choice)}>{choice}</button>
            ))}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className={styles.laptop} dir="ltr">
      {screen(false)}
      <dialog ref={dialog} className={styles.reader} aria-label={he ? "תרגול עברית" : "Practice Hebrew"}
        onClose={() => setExpanded(false)}>
        {expanded && screen(true)}
      </dialog>
    </div>
  );
}

export function Workbook({ he, projects, eject, ejecting }: {
  he: boolean;
  projects: ProjectLink[];
  eject: () => void;
  ejecting: boolean;
}) {
  const router = useRouter();
  const lang = he ? "he" : "en";
  const details = `/${lang}/projects/workbook`;
  const metrics = [
    [BookOpen, "1,100", he ? "יחידות לימוד" : "lesson modules"],
    [FileText, "800+", he ? "דפי תרגול" : "practice pages"],
    [Layers, "23", he ? "כלי MCP" : "MCP tools"],
  ] as const;
  return (
    <article inert={ejecting} className={styles.book} aria-labelledby="workbook-heading">
      <div className={styles.crumbs}>
        <a href={`/${lang}/projects`}><ArrowLeft />{he ? "פרויקטים" : "Projects"}</a>
        <span>/</span><b>Workbook</b>
        <label className={styles.picker}>
          <span /><span>{he ? "פרויקטים פעילים" : "Active Projects"}</span><ChevronDown />
          <select aria-label={he ? "בחירת פרויקט" : "Select a project"} value="workbook"
            onChange={(e) => { router.push(`/${lang}/projects/${e.target.value}`); }}>
            {projects.map((p) => <option value={p.slug} key={p.slug}>{p.name}</option>)}
          </select>
        </label>
      </div>
      <h1 id="workbook-heading" dir="ltr" tabIndex={-1}><Mark />Workbook</h1>
      <h2>{he ? "רשת למידה דרך משחק" : "A playful learning network"}</h2>
      <p>{he ? "בניתי את החוברת כדי לחבר בין שיעורים בעברית, משחקים ותרגול בעזרת בינה מלאכותית." :
        "I built Workbook for Israeli middle schoolers to learn through interactive lessons, games and AI-generated practice."}</p>
      <div className={styles.showcase}>
        <Lesson he={he} />
        <dl>
          {metrics.map(([Icon, value, label]) => (
            <div key={label}>
              <dt><Icon /><span>{label}</span></dt>
              <dd dir="ltr">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <a className={styles.stack} href={details}>
        <b>{he ? "טכנולוגיות" : "Tech Stack"}</b>
        <span><i>N</i>Next.js</span><span><i>TS</i>TypeScript</span>
        <span><i />Convex</span><span><CodeXml />MCP</span>
      </a>
      <div className={styles.actions}>
        <a className={styles.primary} href={PUBLIC_WORKBOOK_URL}
          target="_blank" rel="noopener noreferrer">
          <ExternalLink />{he ? "לאתר החוברת" : "Visit Workbook"}
        </a>
        <button onClick={eject}><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M2 15 12 3l10 12zM2 18h20v3H2z"/></svg>{he ? "חזרה למעבדה" : "Eject"}</button>
      </div>
    </article>
  );
}
