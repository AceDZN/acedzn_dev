import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight, Clock3, Download, Layers, Network, Undo2, Route, NotebookPen } from "lucide-react";
import { BlogContentRenderer } from "@/components/blog-content-renderer";
import type { BlogPost } from "@/lib/blog";
import { chapters, href, notes } from "./paths";
import s from "./notebook.module.css";

const subjects = [
  ["AI leadership", "הובלת AI בארגון"],
  ["AI adoption", "הטמעת AI בארגון"], ["AI-assisted SDLC", "פיתוח תוכנה בעזרת AI"],
  ["Workbook & MCP", "החוברת ו־MCP"], ["GoEddy & ADLC", "מחזור חיי סוכן ב־GoEddy"],
  ["Procedural IK", "קינמטיקה הפוכה"],
];
const icons = [NotebookPen, NotebookPen, Layers, Network, Undo2, Route];

export function Notebook({ posts, he, slug }: { posts: BlogPost[]; he: boolean; slug?: string }) {
  const title = (p: BlogPost) => he && p.titleHe ? p.titleHe : p.title;
  const read = (p: BlogPost) => he ? `${p.readTime} דק׳` : `${p.readTime} min`;
  const url = (p: BlogPost) => href(he, "notes/" + p.slug);
  const topic = (p: BlogPost) => subjects[chapters.indexOf(p.slug)]?.[Number(he)] ?? (he ? "מהסטודיו" : "Studio notes");
  const ordered = [
    ...chapters.map(key => posts.find(p => p.slug === key)).filter(p => p !== undefined),
    ...posts.filter(p => !chapters.includes(p.slug)),
  ];
  const index = ordered.findIndex(p => p.slug === slug);
  if (index !== -1) {
    const post = ordered[index];
    const next = ordered[index + 1];
    return <article key={slug} data-note={slug} className={s.reader} aria-labelledby="room-heading">
      <div className={s.toolbar}>
        <Link scroll={false} href={href(he, "notes")}><ArrowLeft />{he ? "כל הרשימות" : "All notes"}</Link>
        <span><Clock3 />{read(post)}</span>
      </div>
      <div className={s.body}>
        <div className={s.label}>{topic(post)}</div>
        <h1 id="room-heading" tabIndex={-1}>{title(post)}</h1>
        <p className={s.deck}>{he && post.excerptHe ? post.excerptHe : post.excerpt}</p>
        <div className={s.byline}>
          {he ? "אלכס סינדלובסקי" : "Alex Sindalovsky"} · <time dateTime={post.date}>
            {new Intl.DateTimeFormat(he ? "he-IL" : "en-GB", {dateStyle:"medium", timeZone:"UTC"}).format(new Date(post.date))}
          </time>
        </div>
        <BlogContentRenderer blocks={he && post.contentHe ? post.contentHe : post.content} />
        {slug === "ai-at-work" && <a className={s.download} href={he ? "/lab/pilot-he.md" : "/lab/pilot-en.md"} download>
          <Download />{he ? "להשוואת שתי גרסאות של סקיל" : "Compare two versions of a skill"}<small>MD</small>
        </a>}
        {post.sources && post.sources.length > 0 && <>
          <h2>{he ? "מקורות וקריאה נוספת" : "Sources and further reading"}</h2>
          <ul className={s.sources}>
            {post.sources.map(source => <li key={source.url}>
              <a href={source.url} lang="en" dir="ltr" target="_blank" rel="noopener noreferrer">{source.title}</a>
            </li>)}
          </ul>
        </>}
        <Link scroll={false} className={s.next} href={next ? url(next) : href(he, "notes")}>
          <span>{next ? (he ? "הבא" : "Up next") : (he ? "חזרה" : "Back")}</span>
          {next ? title(next) : (he ? "כל הרשימות" : "All notes")}<ArrowRight />
        </Link>
      </div>
    </article>;
  }
  const intro = posts.find(p => p.slug === "ai-lead");
  const pinned = ordered.filter(p => notes.includes(p.slug));
  const studio = ordered.filter(p => p !== intro && !notes.includes(p.slug));
  function entry(post: BlogPost) {
    const Icon = icons[chapters.indexOf(post.slug)] ?? NotebookPen;
    return <Link scroll={false} href={url(post)} className={s.entry} key={post.slug}>
      <Icon /><span><small>{topic(post)}</small>{title(post)}</span>
      <span>{read(post)}</span><ChevronRight />
    </Link>;
  }
  return <section className={s.index} aria-labelledby="room-heading">
    <div className={s.label}>{he ? "רשימות מהשטח" : "Field notes"}</div>
    <h1 id="room-heading" tabIndex={-1}>{he ? "מי מוביל את ה־AI?" : "Leading AI teams"}</h1>
    {intro && <div className={s.feature}>
      <Link scroll={false} href={url(intro)}>{title(intro)}<ArrowRight /></Link>
      <p>{he ? intro.excerptHe : intro.excerpt}</p>
    </div>}
    <div className={s.collection}>
      {pinned.map(entry)}
      <details className={s.archive}>
        <summary>{he ? "מאחורי האתר" : "Behind this site"} <span>({studio.length})</span><ChevronRight /></summary>
        {studio.map(entry)}
      </details>
    </div>
  </section>;
}
