import { ArrowRight, CalendarDays, CassetteTape, CodeXml, Download, FileText, Sparkles, ExternalLink, Play, Printer, Users, X } from "lucide-react";
import { useRef, useState } from "react";
import type { Cv } from "@/lib/cv";
import s from "./history.module.css";

const videos = [
  ["0GPpTL6USac", "Brand & Web Promotion Reel", "קידום ומיתוג עסקים ברשת", "2013–2014"],
  ["uSia0JrfraI", "HLC Video Intro", "פתיח וידאו לחברת HLC", "2014"],
  ["_y8X4fxyNC8", "Initial Rewards", "אתר הגרלות לחברת Initial Rewards", "2015–2016"],
];

type Actions = { he: boolean; selection: number; onAction: (index: number) => void };

export function Archive({he, selection, onAction}: Actions) {
  const modal = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(false);
  const [id, title, hebrew] = videos[selection];
  return (
    <article className={s.archive}>
      <div className={s.ribbon}><CassetteTape />{he ? "ארכיון" : "Archive"}</div>
      <h1 id="room-heading" tabIndex={-1}>{he ? "קפסולת זמן." : <>Time<br/> capsule.</>}</h1>
      <p>{he ? "יותר מ־20 שנות יצירה ברשת." : "20+ years of building for the web."}</p>
      <div className={s.inscription}>{he ? "פרויקטים נבחרים בעיצוב אתרים, מיתוג ווידאו מתקופת AceDesigns." :
        "A selection of my early websites, branding and video work from the AceDesigns years."}</div>
      <div className={s.tapes}>
        {videos.map(([key, en, local, period], i) => (
          <button key={key} onClick={() => {
            onAction(i);
            setPlaying(true);
            modal.current?.showModal();
          }} data-selected={i === selection} aria-haspopup="dialog">
            <span><Play fill="currentColor" /></span>
            <strong>{he ? local : en}</strong>
            <small dir="ltr">{period}</small><Play className={s.play} fill="currentColor" />
          </button>
        ))}
      </div>
      <a className={s.blue} href="https://www.youtube.com/@AceDZN/videos" target="_blank" rel="noreferrer">
        {he ? "לארכיון ביוטיוב" : "View YouTube archive"} <ArrowRight />
      </a>
      <dialog ref={modal} className={s.dialog} onClose={() => setPlaying(false)} aria-label={he ? hebrew : title}>
        <header><b>{he ? hebrew : title}</b>
          <button aria-label={he ? "סגירה" : "Close"} onClick={() => modal.current?.close()}><X /></button>
        </header>
        {playing && <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`} title={title}
          allowFullScreen allow="autoplay; encrypted-media; picture-in-picture" />}
        <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer">
          {he ? "פתיחה ביוטיוב" : "Open on YouTube"} <ExternalLink />
        </a>
      </dialog>
    </article>
  );
}

const marks = ["tinytap","workbook","wibbitz","magisto"];

export function resumeItems(cv: Cv) {
  const roles = cv.experience.slice(0, 5);
  const skills = cv.skills.filter(skill => skill.label !== "AI Platforms");
  return { roles, skills };
}

export function Resume({he, onAction, cv, detail, setDetail}: Actions & {
  cv: Cv; detail?: number; setDetail: (next?: number) => void;
}) {
  const { roles, skills } = resumeItems(cv);
  const label = he ? "היום" : "Present";
  return (
    <>
      <article className={s.resume}>
        <div className={s.ribbon}><FileText />{he ? "קורות חיים" : "Resume"}</div>
        <h1 id="room-heading" tabIndex={-1}>{he ? "אלכס סינדלובסקי" : cv.name}</h1>
        <p dir="ltr">{cv.jobTitle} · Web Developer · Context Engineer</p>
        <div className={s.stats}>
          <span><CalendarDays/><b dir="ltr">20+ {he ? "שנות" : "years"}</b>{he ? "ניסיון בפיתוח" : "engineering experience"}</span>
          <span><Users/><b dir="ltr">10+ {he ? "שנות" : "years"}</b>{he ? "ניהול צוותים" : "leadership experience"}</span>
        </div>
        <div className={s.ribbon}>{he ? "ניסיון מקצועי" : "Career timeline"}</div>
        <div className={s.timeline} dir="ltr">
          {roles.map(({company,roles:[role]}, i) => (
            <button key={company} onClick={()=>setDetail(detail === i ? undefined : i)} aria-expanded={detail === i}>
              {marks[i] && <i style={{ backgroundImage: `url("/lab/marks/${marks[i]}.png")` }} />}
              <span><b>{company.split(" (החוברת)")[0]}</b>{role.title}</span>
              <small>{role.start.slice(-4)} – {role.end === "Present" ? label : role.end.slice(-4)}</small>
            </button>
          ))}
        </div>
        <div className={s.ribbon}>{he ? "מיומנויות" : "Skills"}</div>
        <div className={s.skills}>
          <b>{he ? "מיומנויות" : "Skills"}</b>
          {skills.map(({label},i) => <button key={label} aria-expanded={detail === i+5}
            onClick={()=>setDetail(detail === i+5 ? undefined : i+5)}>{i === 0 ? <Users /> : i === 1 ? <Sparkles /> : <CodeXml />}{label}</button>)}
        </div>
        <div className={s.actions}>
          <button className={s.blue} onClick={()=>onAction(0)}><Download/>{he ? "הורדת PDF" : "Download PDF"}</button>
          <button onClick={()=>onAction(1)}><Printer/>{he ? "הדפסה" : "Print CV"}</button>
        </div>
        {detail !== undefined && (
          <aside key={detail} className={s.detail} dir="ltr" aria-live="polite">
            <button onClick={()=>setDetail(undefined)} aria-label={he ? "סגירה" : "Close"}><X/></button>
            <b>{roles[detail]?.company ?? skills[detail-5].label}</b>
            <p>{roles[detail]?.roles[0].highlights[0] ?? skills[detail-5].items.join(" · ")}</p>
            <a href={he ? "/he/cv" : "/en/cv"}>{he ? "קורות חיים מלאים" : "Full resume"} <ArrowRight/></a>
          </aside>
        )}
      </article>
      <div className={s.print} dir="ltr">
        <h1>{cv.name}</h1><p>{cv.email} · {cv.linkedin}</p><p>{cv.summary}</p>
        {cv.experience.map(job => <section key={job.company}>
          <h2>{job.company} · {job.start} – {job.end}</h2>
          {job.roles.map(role=><div key={role.title}><b>{role.title}</b><ul>{role.highlights.map(h=><li key={h}>{h}</li>)}</ul></div>)}
        </section>)}
        {cv.earlier.map(job=><p key={job.company}>{job.company} · {job.title} · {job.period}</p>)}
        {cv.skills.map(skill=><p key={skill.label}><b>{skill.label}</b> · {skill.items.join(", ")}</p>)}
        <p>{cv.education.join(" · ")}</p><p>{cv.languages.join(" · ")}</p>
      </div>
    </>
  );
}
