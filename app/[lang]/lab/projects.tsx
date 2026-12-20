"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft, ArrowRight, AudioLines, Bot, ChevronDown, CodeXml, Cpu, ExternalLink,
  FileAudio, Folder, Globe, Languages, Maximize2, Mic, Music2, X,
} from "lucide-react";
import type { Project } from "@/lib/projects";
import { FuzzBox } from "./fuzzbox";
import { Tapecut } from "./tapecut";
import styles from "./lab.module.css";
import paper from "./projects.module.css";

export type LabProject = Pick<Project, "slug" | "name" | "description" | "technologies" | "url" | "status">;

type Props = {
  he: boolean;
  project: LabProject;
  projects: { slug: string; name: string }[];
  onProject: (slug: string) => void;
  eject: () => void;
  ejecting: boolean;
};

function summary(slug: string, he: boolean) {
  if (slug === "tapecut") return {
    heading: he ? "דגמו אודיו או וידאו וצרו מיקס" : "Sample audio or video, then mix",
    stats: [
      [FileAudio, "16-bit", he ? "ייצוא WAV" : "WAV export"],
      [AudioLines, "320", he ? "קצב MP3 מרבי" : "kbps MP3 max"],
      [Folder, "Local", he ? "שמירה אוטומטית" : "auto-save"],
    ],
    stack: [0, 1, 3],
  } as const;
  if (slug === "fuzzbox") return {
    heading: he ? "נגן מוזיקה לאנדרואיד" : "A music player for Android",
    description: he
      ? "מנגנים מוזיקה ישירות מהתיקיות בטלפון או בכרטיס הזיכרון, גם בלי חיבור לרשת. בלי חשבון ובלי פרסומות."
      : "Listen offline from folders on your phone or SD card, without an account or ads.",
    stack: [0, 1, 2],
  } as const;
  return {
    heading: he ? "מורה פרטי לשיחה באנגלית" : "A tutor for spoken English",
    stats: [
      [Mic, "Voice", he ? "שיחה בזמן אמת" : "live dialogue"],
      [Languages, "CEFR", he ? "תוכנית לימודים" : "curriculum"],
      [Bot, "AI", he ? "תרגול מותאם" : "adaptive practice"],
    ],
    stack: [0, 1, 3],
  } as const;
}

function Demo({ he, children }: { he: boolean; children: (resize: ReactNode) => ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      {children(
        <button className={paper.resize} aria-label={he ? "הגדלת הדגמה" : "Expand demo"} aria-haspopup="dialog"
          onClick={() => { setExpanded(true); dialog.current?.showModal(); }}>
          <Maximize2 />
        </button>
      )}
      <dialog className={styles.reader} ref={dialog} onClose={() => setExpanded(false)}
        aria-label={he ? "הדגמה מוגדלת" : "Expanded demo"}>
        {expanded && children(
          <button className={paper.resize} aria-label={he ? "סגירה" : "Close demo"} onClick={() => dialog.current?.close()}>
            <X />
          </button>
        )}
      </dialog>
    </>
  );
}

const practice = [
  { question: "Would you like a drink?", yes: "Water, please.", no: "I’m seven." },
  { question: "Where are you going?", yes: "To the park.", no: "At noon." },
  { question: "When is your birthday?", yes: "In June.", no: "In London." },
];

function Conversation({ he }: { he: boolean }) {
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState("");
  const focusAnswers = useRef<HTMLElement | null>(null);
  useEffect(() => {
    focusAnswers.current?.querySelector("button")?.focus({ preventScroll: true });
    focusAnswers.current = null;
  }, [index, result]);
  const { question, yes, no } = practice[index];
  return (
    <Demo he={he}>{resize => (
      <div className={paper.chat}>
        <div><Image alt="" width={44} height={44} src="/lab/marks/goeddy.png" unoptimized />
          <strong>GoEddy</strong><span>{index + 1} / {practice.length}</span>{resize}</div>
        <strong lang="en">{question}</strong>
        <span aria-live="polite">
          {result === yes ? he ? "כל הכבוד!" : "Well done!" : result ? he ? "נסו שוב" : "Try again" :
            he ? "בחרו את התשובה המתאימה" : "Choose a reply"}
        </span>
        <div>{result === yes ? (
          <button onClick={event => {
            focusAnswers.current = event.currentTarget.parentElement;
            setIndex((index + 1) % practice.length);
            setResult("");
          }}>
            {index === practice.length - 1 ? he ? "שוב" : "Replay" : he ? "הבא" : "Next"}<ArrowRight />
          </button>
        ) : (index % 2 ? [yes, no] : [no, yes]).map(reply => (
          <button key={reply} lang="en" aria-pressed={result === reply} onClick={event => {
            if (reply === yes) focusAnswers.current = event.currentTarget.parentElement;
            setResult(reply);
          }}>{reply}</button>
        ))}</div>
      </div>
    )}</Demo>
  );
}

export function ProjectPanel({ he, project, projects, onProject, eject, ejecting }: Props) {
  const lang = he ? "he" : "en";
  const { slug, name, description, url, technologies, status } = project;
  const info = summary(slug, he);
  const preview = status === "coming-soon";
  return (
    <article data-project={slug} inert={ejecting} className={`${styles.book} ${paper.panel}`} aria-labelledby="project-heading">
      <div className={styles.crumbs}>
        <a href={`/${lang}/projects`}><ArrowLeft />{he ? "פרויקטים" : "Projects"}</a>
        <span>/</span><b>{name}</b>
        <label className={styles.picker}>
          <span /><span>{he ? "פרויקטים פעילים" : "Active Projects"}</span><ChevronDown />
          <select aria-label={he ? "בחירת פרויקט" : "Select a project"} value={slug}
            onChange={e => onProject(e.target.value)}>
            {projects.map(p => <option value={p.slug} key={p.slug}>{p.name}</option>)}
          </select>
        </label>
      </div>
      <h1 id="project-heading" dir="ltr" tabIndex={-1}>
        <Image src={`/lab/marks/${slug}.png`} alt="" width={144} height={144} unoptimized />{name}
      </h1>
      <h2>{info.heading}</h2>
      <p>{info.description ?? description}</p>
      {info.stats ? (
        <div className={styles.showcase}>
          <div className={styles.laptop} dir="ltr">
            {slug === "goeddy" ? <Conversation he={he} /> : <Tapecut he={he} />}
          </div>
          <dl>
            {info.stats.map(([Icon, value, label]) => (
              <div key={label}><dt><Icon /><span>{label}</span></dt><dd dir="ltr">{value}</dd></div>
            ))}
          </dl>
        </div>
      ) : <FuzzBox he={he} />}
      <a className={styles.stack} href={`/${lang}/projects/${slug}`} title={he ? "פרטי הפרויקט" : "Project details"}>
        <b><span className={paper.hidden}>{he ? "פרטי הפרויקט " : "Project details "}</span>{he ? "טכנולוגיות" : "Tech Stack"}</b>
        {info.stack.map((index, i) => {
          const Icon = [CodeXml, Cpu, slug === "goeddy" ? Globe : Music2][i];
          const tech = technologies[index] === "Media3 / ExoPlayer" ? "Media3" : technologies[index];
          const mark = tech === "Next.js" ? <i>N</i> : tech === "TypeScript" ? <i>TS</i> : <Icon />;
          return <span key={index}>{mark}{tech}</span>;
        })}
        <ArrowLeft className={paper.details} />
      </a>
      <div className={styles.actions}>
        <a className={styles.primary} href={url} target="_blank" rel="noopener noreferrer">
          <ExternalLink />{he ? (preview ? "הצצה ל־" : "לאתר ") : preview ? "Preview " : "Visit "}{name}
        </a>
        <button onClick={eject}><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M2 15 12 3l10 12zM2 18h20v3H2z" /></svg>{he ? "חזרה למעבדה" : "Eject"}</button>
      </div>
    </article>
  );
}
