import type { Cv } from "@/lib/cv";
import { DateRange } from "../../lab/date-range";
import styles from "./cv.module.css";

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-sm font-bold text-primary uppercase tracking-wider mb-3">
      {children}
    </h2>
  );
}

// The timeline prints this same document without the on-screen contact buttons.
export function CvDocument({ cv, he, children }: { cv: Cv; he: boolean; children?: React.ReactNode }) {
  // The timeline has its own heading, and one page needs only one.
  const Name = children ? "h1" : "div";
  return (
    <article dir={he ? "rtl" : "ltr"} lang={he ? "he" : "en"} className={styles.sheet}>
      <header className="mb-10 pb-8 border-b border-border/60">
        <Name id={children ? "room-heading" : undefined} tabIndex={-1} className={styles.name + " font-bold tracking-tight outline-none"}>
          {cv.name}
        </Name>
        <p className="mt-3 text-lg sm:text-xl font-semibold text-balance">
          {cv.headline}
        </p>
        <p className="mt-2 text-sm text-ink-soft print:hidden">{cv.location}</p>

        {children}
        <p className={styles.contact}>
          {cv.location} · <a href={`mailto:${cv.email}`}>{cv.email}</a> · <a href={cv.linkedin}>{cv.linkedin.replace(/^https:\/\/|\/$/g, "")}</a> · <a href="https://www.acedzn.dev">acedzn.dev</a>
        </p>
      </header>

      <section className="mb-10">
        <SectionTitle>{he ? "תקציר מקצועי" : "Professional Summary"}</SectionTitle>
        <p className="text-ink-soft leading-relaxed">{cv.summary}</p>
      </section>

      <section className="mb-10">
        <SectionTitle>{he ? "מיומנויות" : "Skills"}</SectionTitle>
        <dl className="space-y-3">
          {cv.skills.map((group) => (
            <div key={group.label} className="grid sm:grid-cols-[8rem_1fr] gap-1 text-sm leading-relaxed">
              <dt className="font-semibold">{group.label}</dt>
              <dd className="text-ink-soft"><bdi>{group.items.join(" · ")}</bdi></dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mb-10">
        <SectionTitle>{he ? "ניסיון מקצועי" : "Professional Experience"}</SectionTitle>
        <div className="space-y-10">
          {cv.experience.map((job) => (
            <div key={job.company} className={styles.job}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h3 className="text-lg font-bold text-ink">
                  {job.url ? (
                    <a
                      href={job.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-primary transition-colors"
                    >
                      <bdi>{job.company}</bdi>
                    </a>
                  ) : (
                    job.company
                  )}
                </h3>
                <span className="text-sm text-ink-soft tabular-nums">
                  {job.location && `${job.location} · `}<DateRange he={he} start={job.start} end={job.end} />
                </span>
              </div>
              {job.description && (
                <p className="mt-1 text-sm italic text-muted-foreground">
                  {job.description}
                </p>
              )}

              {job.roles.map((role) => (
                <div key={role.title} className={styles.role}>
                  <p className="text-ink">
                    <span className="font-semibold">{role.title}</span>
                    {role.note && (
                      <span className="text-ink-soft"> ({role.note})</span>
                    )}
                    {job.roles.length > 1 && (
                      <span className="text-sm text-ink-soft tabular-nums">
                        {" "}
                        · <DateRange he={he} start={role.start} end={role.end} />
                      </span>
                    )}
                  </p>
                  <ul className="mt-2 space-y-1.5 list-disc ps-5 marker:text-primary/60">
                    {role.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="text-sm text-ink-soft leading-relaxed"
                      >
                        {highlight}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {job.tech && (
                <p className="mt-3 text-xs text-muted-foreground">
                  <bdi dir="ltr">{job.tech.join(" · ")}</bdi>
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="grid sm:grid-cols-2 gap-10 pt-8 border-t border-border/60">
        <section>
          <SectionTitle>{he ? "השכלה והכשרה" : "Education & Certifications"}</SectionTitle>
          <ul className="space-y-1.5 text-sm text-ink-soft">
            {cv.education.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section>
          <SectionTitle>{he ? "שפות" : "Languages"}</SectionTitle>
          <ul className="space-y-1.5 text-sm text-ink-soft">
            {cv.languages.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}
