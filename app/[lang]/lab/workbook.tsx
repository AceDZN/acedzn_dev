import { ArrowLeft, BookOpen, Check, ChevronDown, CodeXml, ExternalLink, FileText, Layers } from "lucide-react";
import { PUBLIC_WORKBOOK_URL } from "@/lib/constants";
import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "./lab.module.css";

export type ProjectLink = { slug: string; name: string };

function Mark() {
  return (
    <svg viewBox="0 0 72 64" aria-hidden="true">
      <path fill="#ec167d" d="M2 8 9 4 36 17 63 4 70 8 36 25Z" />
      <path fill="#2079df" d="M2 13 36 30 70 13V25L36 42 2 25Z" />
      <path fill="#4b228f" d="M2 31 36 48 70 31V44L36 61 2 44Z" />
    </svg>
  );
}

const exercises = [
  { question: "מה ההפך מחם?", choices: ["קר", "גדול", "גבוה", "חזק"], answer: "קר" },
  { question: "מה ההפך מאור?", choices: ["יום", "חושך", "שמש", "אוויר"], answer: "חושך" },
  { question: "מה ההפך מגבוה?", choices: ["רחוק", "קרוב", "נמוך", "צר"], answer: "נמוך" },
];

function Lesson({ he }: { he: boolean }) {
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState("");
  const { question, choices, answer } = exercises[index];
  const correct = guess === answer;
  return (
    <div className={styles.laptop} dir="ltr">
      <div className={styles.screen}>
        <div className={styles.lessonBrand}><Mark /> Workbook</div>
        <div className={styles.progress}>
          <b>{he ? "מילים הפוכות" : "Everyday Hebrew"}</b>
          <span>{index + 1} / {exercises.length}</span>
          <progress value={index + 1} max={exercises.length} aria-label={he ? "התקדמות" : "Lesson progress"} />
        </div>
        <div className={styles.lessons}>
          {exercises.map((item, i) => (
            <button key={item.answer} aria-pressed={index === i}
              onClick={() => { setIndex(i); setGuess(""); }}>
              <BookOpen />{he ? "שיעור" : "Lesson"} {i + 1}
            </button>
          ))}
        </div>
        <div className={styles.exercise} dir={he ? "rtl" : "ltr"}>
          <div aria-live="polite">
            {guess ? correct ? he ? "כל הכבוד!" : "That’s right!" : he ? "נסו שוב" : "Try again" :
              he ? "בחרו בתשובה הנכונה" : "Choose the opposite"}
          </div>
          <strong lang="he" dir="rtl">{question}</strong>
          <div dir="rtl" lang="he" className={styles.answers}>
            {choices.map((choice) => (
              <button key={choice} aria-pressed={guess === choice} data-correct={choice === answer}
                onClick={() => setGuess(choice)}>{choice}</button>
            ))}
          </div>
          {correct && <button className={styles.next} onClick={() => {
            setIndex((index + 1) % exercises.length);
            setGuess("");
          }}>
            <Check />{index === exercises.length - 1 ? he ? "התחלה מחדש" : "Play again" : he ? "הבא" : "Next"}
          </button>}
        </div>
      </div>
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
        <button onClick={eject}><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M2 16 12 3l10 13zM2 18h20v3H2z"/></svg>{he ? "חזרה למעבדה" : "Eject"}</button>
      </div>
    </article>
  );
}
