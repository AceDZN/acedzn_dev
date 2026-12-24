import Link from "next/link";
import { useSound } from "./studio";
import { href } from "./paths";
import {
  ArrowLeft, ArrowRight, BookOpen, Check, CodeXml, Earth, ExternalLink, FileText, FlaskConical,
  Keyboard, Languages, Layers, LayoutGrid, Maximize2, MessageCircle, Mic, Moon, Puzzle, Sigma, Sun, X,
} from "lucide-react";
import { PUBLIC_WORKBOOK_URL } from "@/lib/constants";
import { ProjectNav, projectRoot, type LabProject } from "./catalogue";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./lab.module.css";
import s from "./network.module.css";

function Mark() {
  return <Image unoptimized src="/lab/marks/workbook.png" width={110} height={110} alt="" className={styles.workbookMark} />;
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
  const { studio: { cue } } = useSound();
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
    cue("paper");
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
                onClick={() => { cue(choice === answer ? "sparkle" : "boing"); setGuess(choice); }}>{choice}</button>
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

const cartridgeArt: Partial<Record<LabProject["icon"], typeof BookOpen>> = {
  keyboard: Keyboard, mic: Mic, layout: Puzzle, book: FileText,
  math: Sigma, globe: Earth, science: FlaskConical, languages: Languages,
};

function Shelf({ he, title, collection, apps }: { he: boolean; title: string; collection?: LabProject; apps: LabProject[] }) {
  return (
    <section className={s.shelf}>
      <h2>{collection ? <Link prefetch={false} scroll={false} href={href(he, "projects/" + collection.slug)}>{title} <ArrowRight /></Link> : title}</h2>
      <div className={s.tray}>
        {apps.map(({ id, slug, name, icon }) => {
          const Icon = cartridgeArt[icon] ?? Layers;
          return <Link prefetch={false} scroll={false} key={id} className={s.cartridge} data-icon={icon} href={href(he, "projects/" + slug)}>
            <Icon aria-hidden="true" />
            <span>{name}</span>
          </Link>;
        })}
      </div>
    </section>
  );
}

export function Workbook({ he, projects, network, onProject, eject, ejecting }: {
  he: boolean;
  projects: LabProject[];
  network: boolean;
  onProject: (slug: string) => void;
  eject: () => void;
  ejecting: boolean;
}) {
  const children = projects.filter(p => p.parentId && projectRoot(projects, p).id === "workbook");
  const parentIds = new Set(children.map(p => p.parentId));
  const apps = children.filter(p => !parentIds.has(p.id));
  if (network) {
    const tools = apps.filter(p => p.parentId === "workbook");
    return (
      <article key="network" inert={ejecting} className={styles.book + " " + s.network} aria-labelledby="project-heading">
        <div className={styles.crumbs}>
          <Link scroll={false} href={href(he, "projects/workbook")}><ArrowLeft /><bdi>{he ? "החוברת" : "Workbook"}</bdi></Link>
          <Link scroll={false} className={styles.picker} href={href(he, "projects")}><LayoutGrid />{he ? "כל הפרויקטים" : "All projects"}</Link>
        </div>
        <h1 id="project-heading" tabIndex={-1}><Mark />{he ? "יישומי החוברת" : "Workbook apps"}</h1>
        <p>{he ? "בחרו מחסנית כדי ליצור תרגילים, לתרגל הקלדה או לחקור עולמות בתלת־ממד." :
          "Pick a cartridge to build a worksheet, practice typing or explore a subject in 3D."}</p>
        {tools.length > 0 && <Shelf he={he} title={he ? "יצירה ותרגול" : "Create & practice"} apps={tools} />}
        {children.filter(p => parentIds.has(p.id)).map(collection =>
          <Shelf he={he} key={collection.id} title={collection.name} collection={collection}
            apps={apps.filter(p => p.parentId === collection.id)} />
        )}
      </article>
    );
  }
  const lang = he ? "he" : "en";
  const details = `/${lang}/projects/workbook/details`;
  const metrics = [
    [BookOpen, "1,100", he ? "יחידות לימוד" : "lesson modules"],
    [FileText, "800+", he ? "דפי תרגול" : "practice pages"],
    [Layers, "23", he ? "כלי MCP" : "MCP tools"],
  ] as const;
  return (
    <article inert={ejecting} className={styles.book} aria-labelledby="workbook-heading">
      <ProjectNav {...{he, projects, onProject}} slug="workbook" />
      <div className={s.title}>
        <h1 id="workbook-heading" tabIndex={-1}><Mark /><bdi>{he ? "החוברת" : "Workbook"}</bdi></h1>
        {apps.length > 0 && (
          <Link scroll={false} className={s.open} href={href(he, "projects/workbook/network")}>
            <LayoutGrid />{he ? `לכל ${apps.length} היישומים` : `All ${apps.length} apps`}<ArrowRight />
          </Link>
        )}
      </div>
      <h2>{he ? "לומדים דרך משחק" : "A playful learning network"}</h2>
      <p>{he ? "בניתי את החוברת לתלמידי חטיבת הביניים. היא משלבת שיעורים בעברית, משחקים ותרגול מותאם בעזרת בינה מלאכותית." :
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
      <Link scroll={false} className={styles.stack} href={details}>
        <b>{he ? "פרטים מלאים" : "Full details"}</b>
        <span><i>N</i>Next.js</span><span><i>TS</i>TypeScript</span>
        <span><i />Convex</span><span><CodeXml />MCP</span>
      </Link>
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
