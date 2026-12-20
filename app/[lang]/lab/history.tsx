import { ArrowRight, CalendarDays, CodeXml, Download, FileText, Sparkles, Printer, Users, X } from "lucide-react";
import { useRef, useState } from "react";
import type { Cv } from "@/lib/cv";
import s from "./history.module.css";

type Actions = { he: boolean; selection: number; onAction: (index: number) => void };

// The slug order matches the indexed controls on the cartridge rack.
export const employers = [
  "tinytap", "workbook", "wibbitz", "magisto", "initial-rewards",
  "modlin", "acedesigns", "hlc", "creoscitex",
];
const recentCount = 5;

function Mark({ index, expanded }: { index: number; expanded?: boolean }) {
  const name = employers[index];
  const src = expanded && name === "modlin" ? "/lab/marks/modlin-logo.webp" : name === "acedesigns" ? "/AceDZN_Logo.svg" : `/lab/marks/${name}.png`;
  return <i aria-hidden="true" data-brand={name} style={{ backgroundImage: `url("${src}")` }} />;
}

export function resumeItems(cv: Cv) {
  const roles = [
    ...cv.experience.map(({ company, roles: [current] }) => ({
      company, title: current.title, start: current.start.slice(-4), end: current.end === "Present" ? current.end : current.end.slice(-4),
      description: current.highlights[0],
    })),
    ...cv.earlier.map(({ company, title, period }) => {
      const [start, end] = period.split("-");
      return { company, title, start, end, description: `${title} · ${start}–${end}` };
    }),
  ];
  const skills = cv.skills.filter(skill => skill.label !== "AI Platforms");
  return { roles, skills };
}

export function Resume({he, onAction, cv, detail, setDetail}: Actions & {
  cv: Cv; detail?: number; setDetail: (next?: number) => void;
}) {
  const { roles, skills } = resumeItems(cv);
  const label = he ? "היום" : "Present";
  const timeline = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(detail !== undefined && detail >= recentCount && detail < roles.length);
  const earlier = detail !== undefined && detail < roles.length ? detail >= recentCount : past;
  const first = earlier ? recentCount : 0;
  const other = earlier ? 0 : recentCount;
  const visible = roles.slice(first, earlier ? undefined : recentCount);
  const range = earlier ? (he ? "תפקידים אחרונים" : "Recent roles") : (he ? "תפקידים קודמים" : "Earlier roles");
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
        <div className={s.timeline} ref={timeline} dir="ltr" id="career-timeline">
          {visible.map(({ company, title, start, end }, index) => {
            const i = first + index;
            return (
              <button key={company} onClick={() => {
                setPast(earlier);
                setDetail(detail === i ? undefined : i);
              }} aria-expanded={detail === i}>
                <Mark index={i} />
                <span><b>{company.split(" (החוברת)")[0]}</b>{title}</span>
                <small>{start} – {end === "Present" ? label : end}</small>
              </button>
            );
          })}
        </div>
        <div className={s.rangeRow}>
          <div className={s.ribbon}>{he ? "מיומנויות" : "Skills"}</div>
          <button className={s.range} aria-controls="career-timeline" onClick={event => {
            setPast(!earlier);
            if (detail !== undefined) setDetail(undefined);
            if (!event.detail) requestAnimationFrame(() => timeline.current?.querySelector("button")?.focus());
          }}>
            <span>{employers.slice(other, earlier ? recentCount : undefined).map((name, i) =>
              <Mark key={name} index={other + i} />)}</span>
            {range}<ArrowRight/>
          </button>
        </div>
        <div className={s.skills}>
          <b>{he ? "מיומנויות" : "Skills"}</b>
          {skills.map(({label},i) => <button key={label} aria-expanded={detail === i + roles.length}
            onClick={()=>setDetail(detail === i + roles.length ? undefined : i + roles.length)}>{i === 0 ? <Users /> : i === 1 ? <Sparkles /> : <CodeXml />}{label}</button>)}
        </div>
        <div className={s.actions}>
          <button className={s.blue} onClick={()=>onAction(0)}><Download/>{he ? "הורדת PDF" : "Download PDF"}</button>
          <button onClick={()=>onAction(1)}><Printer/>{he ? "הדפסה" : "Print CV"}</button>
        </div>
        {detail !== undefined && (
          <aside key={detail} className={s.detail} dir="ltr" aria-live="polite">
            <button onClick={() => {
              setPast(earlier);
              setDetail(undefined);
            }} aria-label={he ? "סגירה" : "Close"}><X/></button>
            <b>{roles[detail] && <Mark index={detail} expanded />}{roles[detail]?.company ?? skills[detail - roles.length].label}</b>
            <p>{roles[detail]?.description ?? skills[detail - roles.length].items.join(" · ")}</p>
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
