"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft, AudioLines, CodeXml, Cpu, ExternalLink,
  FileAudio, Folder, Globe, Music2,
} from "lucide-react";
import { ProjectNav, type LabProject } from "./catalogue";
import { GoEddy, offerings } from "./goeddy";
import { FuzzBox } from "./fuzzbox";
import { Tapecut } from "./tapecut";
import styles from "./lab.module.css";
import paper from "./projects.module.css";

type Props = {
  he: boolean;
  project: LabProject;
  projects: LabProject[];
  onProject: (slug: string) => void;
  eject: () => void;
  ejecting: boolean;
};

function summary(slug: string, he: boolean) {
  if (slug === "tapecut") return {
    heading: he ? "דגמו אודיו או וידאו וצרו מיקס" : "Sample audio or video, then mix",
    stats: [
      [FileAudio, "16-bit", he ? "ייצוא WAV" : "WAV export"],
      [AudioLines, "320", he ? "קצב סיביות (kbps)" : "kbps MP3 max"],
      [Folder, he ? "במכשיר" : "Local", he ? "שמירה אוטומטית" : "auto-save"],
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
    heading: he ? "שיעורים פרטיים עם מורה מבוסס AI" : "Interactive lessons with an AI tutor",
    stack: [0, 1, 3],
  } as const;
}

export function ProjectPanel({ he, project, projects, onProject, eject, ejecting }: Props) {
  const lang = he ? "he" : "en";
  const { slug, name, description, url, technologies, status } = project;
  const [mode, setMode] = useState(0);
  const offering = slug === "goeddy" ? offerings(he)[mode] : undefined;
  const info = summary(slug, he);
  const preview = status === "coming-soon";
  return (
    <article data-project={slug} inert={ejecting} className={`${styles.book} ${paper.panel}`} aria-labelledby="project-heading">
      <ProjectNav {...{he, projects, slug, onProject}} />
      <h1 id="project-heading" tabIndex={-1}>
        <Image src={`/lab/marks/${slug}.png`} alt="" width={144} height={144} unoptimized /><bdi>{name}</bdi>
      </h1>
      <h2>{info.heading}</h2>
      {!offering && <p>{info.description ?? description}</p>}
      {info.stats ? (
        <div className={styles.showcase}>
          <div className={styles.laptop} dir="ltr">
            <Tapecut he={he} />
          </div>
          <dl>
            {info.stats.map(([Icon, value, label]) => (
              <div key={label}><dt><Icon /><span>{label}</span></dt><dd dir="auto">{value}</dd></div>
            ))}
          </dl>
        </div>
      ) : offering ? <GoEddy he={he} mode={mode} change={setMode} /> : <FuzzBox he={he} />}
      <Link scroll={false} className={styles.stack} href={`/${lang}/projects/${slug}/details`} title={he ? "פרטי הפרויקט" : "Project details"}>
        <b>{he ? "פרטים מלאים" : "Full details"}</b>
        {info.stack.map((index, i) => {
          const Icon = [CodeXml, Cpu, slug === "goeddy" ? Globe : Music2][i];
          const tech = technologies[index] === "Media3 / ExoPlayer" ? "Media3" : technologies[index];
          const mark = tech === "Next.js" ? <i>N</i> : tech === "TypeScript" ? <i>TS</i> : <Icon />;
          return <span key={index}>{mark}{tech}</span>;
        })}
        <ArrowLeft className={paper.details} />
      </Link>
      <div className={styles.actions}>
        <a className={styles.primary} href={offering?.url ?? url} target="_blank" rel="noopener noreferrer">
          <ExternalLink />{offering?.action ?? <>{he ? (preview ? "הצצה ל־" : "לאתר ") : preview ? "Preview " : "Visit "}{name}</>}
        </a>
        <button onClick={eject}><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M2 15 12 3l10 12zM2 18h20v3H2z" /></svg>{he ? "חזרה למעבדה" : "Eject"}</button>
      </div>
    </article>
  );
}
