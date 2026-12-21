import Link from "next/link";
import { href, employers } from "./paths";
import { ArrowRight, CalendarDays, CodeXml, Download, Sparkles, Printer, Users, X } from "lucide-react";
import { useRef, useState } from "react";
import type { Cv } from "@/lib/cv";
import s from "./history.module.css";

type Actions = { he: boolean; selection: number; onAction: (index: number) => void };

const recentCount = 5;

function Mark({ index, expanded }: { index: number; expanded?: boolean }) {
  const name = employers[index];
  const src = expanded && name === "modlin" ? "/lab/marks/modlin-logo.webp" : name === "acedesigns" ? "/AceDZN_Logo.svg" : `/lab/marks/${name}.png`;
  return <i aria-hidden="true" data-brand={name} style={{ backgroundImage: `url("${src}")` }} />;
}

export function resumeItems(cv: Cv) {
  const skills = cv.skills.filter(skill => skill.label !== "AI Platforms");
  return { roles: cv.experience, skills };
}

export function Resume({he, onAction, cv, detail, setDetail}: Actions & {
  cv: Cv; detail?: number; setDetail: (next?: number) => void;
}) {
  const { roles, skills } = resumeItems(cv);
  const job = detail === undefined ? undefined : roles[detail];
  const skill = detail === undefined ? undefined : skills[detail - roles.length];
  const platforms = skill?.label === "AI & Agents"
    ? cv.skills.find(group => group.label === "AI Platforms") : undefined;
  const label = he ? "היום" : "Present";
  const timeline = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(detail !== undefined && detail >= recentCount && detail < roles.length);
  const earlier = detail !== undefined && detail < roles.length ? detail >= recentCount : past;
  const first = earlier ? recentCount : 0;
  const other = earlier ? 0 : recentCount;
  const visible = roles.slice(first, earlier ? undefined : recentCount);
  const range = earlier ? (he ? "תפקידים אחרונים" : "Recent roles") : (he ? "תפקידים קודמים" : "Earlier roles");
  return (
    <article className={s.resume}>
      <h1 id="room-heading" tabIndex={-1}>{he ? "אלכס סינדלובסקי" : cv.name}</h1>
      <p dir="ltr">{cv.jobTitle} · Web Developer · Context Engineer</p>
      <div className={s.stats}>
        <span><CalendarDays/><b dir="ltr">20+ {he ? "שנות" : "years"}</b>{he ? "ניסיון בפיתוח" : "engineering experience"}</span>
        <span><Users/><b dir="ltr">10+ {he ? "שנות" : "years"}</b>{he ? "ניהול צוותים" : "leadership experience"}</span>
      </div>
      <div className={s.rangeRow}>
        <div className={s.ribbon}>{he ? "ניסיון מקצועי" : "Career timeline"}</div>
        <button className={s.range} aria-controls="career-timeline" onClick={event => {
          setPast(!earlier);
          if (detail !== undefined) setDetail(undefined);
          if (!event.detail) requestAnimationFrame(() => timeline.current?.querySelector("a")?.focus());
        }}>
          <span>{employers.slice(other, earlier ? recentCount : undefined).map((name, i) =>
            <Mark key={name} index={other + i} />)}</span>
          {range}<ArrowRight/>
        </button>
      </div>
      <div className={s.timeline} ref={timeline} dir="ltr" id="career-timeline">
        {visible.map(({ company, roles, start, end }, index) => {
          const i = first + index;
          return (
            <Link key={company} prefetch={false} scroll={false} onClick={() => setPast(earlier)}
              href={href(he, detail === i ? "resume" : "resume/" + employers[i])} aria-expanded={detail === i}>
              <Mark index={i} />
              <span><b>{company.split(" (החוברת)")[0]}</b>{roles.map(role => role.title).join(" · ")}</span>
              <small>{start.slice(-4)} – {end === "Present" ? label : end.slice(-4)}</small>
            </Link>
          );
        })}
      </div>
      <div className={s.skills}>
        <b>{he ? "מיומנויות" : "Skills"}</b>
        {skills.map(({label},i) => <button key={label} aria-expanded={detail === i + roles.length}
          onClick={()=>setDetail(detail === i + roles.length ? undefined : i + roles.length)}>{i === 0 ? <Users /> : i === 1 ? <Sparkles /> : <CodeXml />}{label}</button>)}
      </div>
      <div className={s.actions}>
        <a className={s.blue} download href={cv.pdf}><Download/>{he ? "הורדת PDF" : "Download PDF"}</a>
        <button onClick={()=>onAction(1)}><Printer/>{he ? "הדפסה" : "Print CV"}</button>
      </div>
      {detail !== undefined && (
        <aside key={detail} className={s.detail} dir="ltr" lang="en" aria-labelledby="detail-title">
          <header>
            {job && <Mark index={detail} expanded />}
            <div>
              <h2 id="detail-title">{job?.company ?? skill?.label}</h2>
              {job?.location && <small>{job.location}</small>}
            </div>
            <button onClick={() => {
              setPast(earlier);
              setDetail(undefined);
            }} aria-label={he ? "סגירה" : "Close"}><X/></button>
          </header>
          <div className={s.content} id="resume-detail" tabIndex={0} aria-labelledby="detail-title" role="region">
            {job && <>
              {job.roles.map(role => (
                <section key={role.title}>
                  <h3>{role.title}</h3>
                  <p>{role.start} – {role.end}{role.note && ` · ${role.note}`}</p>
                  <ul>{role.highlights.map(text => <li key={text}>{text}</li>)}</ul>
                </section>
              ))}
              {job.tech && <p className={s.tech}>{job.tech.join(" · ")}</p>}
            </>}
            {skill && <p>{skill.items.join(" · ")}</p>}
            {platforms && (
              <section><h3>{platforms.label}</h3><p>{platforms.items.join(" · ")}</p></section>
            )}
          </div>
          <a href={href(he, "cv")} lang={he ? "he" : "en"}>{he ? "קורות חיים מלאים" : "Full resume"} <ArrowRight/></a>
        </aside>
      )}
    </article>
  );
}
