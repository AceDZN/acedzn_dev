import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight, Clock3, Download, Layers, Network, Workflow, Route, NotebookPen } from "lucide-react";
import { BlogContentRenderer } from "@/components/blog-content-renderer";
import type { BlogPost } from "@/lib/blog";
import { href, notes } from "./paths";
import s from "./notebook.module.css";

const chapters = ["ai-at-work", ...notes];
const subjects = [
  ["AI adoption", "הטמעת AI"], ["Context engineering", "הנדסת הקשר"],
  ["Tools, skills & MCP", "כלים, מיומנויות ו־MCP"], ["ADLC & automation", "מחזור חיי סוכן ואוטומציה"],
  ["Procedural IK", "קינמטיקה הפוכה"],
];
const icons = [NotebookPen, Layers, Network, Workflow, Route];

function Experiment({ he }: { he: boolean }) {
  const labels = he ? ["עם טיפ", "בלי טיפ"] : ["With tip", "No tip"];
  return <fieldset className={s.example}>
    <legend>{he ? "סיכום ה־AI טוען שפי שלושה מורים הדפיסו. האומנם?" : "The AI summary says 3× as many teachers printed. Did they?"}</legend>
    <p className={s.sample}>{he ? "דוגמה · 100 מורים בכל קבוצה" : "Example · 100 teachers per group"}</p>
    <div className={s.toggle}>
      <label><input defaultChecked type="radio" name="measure" />{he ? "הדפסות" : "Print jobs"}</label>
      <label><input type="radio" name="measure" />{he ? "מורים" : "Teachers"}</label>
    </div>
    {[[30, 10], [1, 10]].map((counts, i) =>
      <div key={i} className={s.plot}>
        {counts.map((n, j) => <div key={j}>
          {labels[j]}<span><i style={{width: n / Math.max(...counts) * 100 + "%"}} /></span><b>{n}</b>
        </div>)}
        <p>{i === 0
          ? (he ? "פי שלושה הדפסות. כמה מורים הדפיסו?" : "Three times the prints. How many people?")
          : (he ? "מורה אחת הדפיסה את כל 30 העותקים." : "One teacher made all 30 prints.")}</p>
      </div>)}
  </fieldset>;
}

export function Notebook({ posts, he, slug }: { posts: BlogPost[]; he: boolean; slug?: string }) {
  const title = (p: BlogPost) => he && p.titleHe ? p.titleHe : p.title;
  const read = (p: BlogPost) => he ? `${p.readTime} דק׳` : `${p.readTime} min`;
  const url = (p: BlogPost) => href(he, "notes/" + p.slug);
  const topic = (p: BlogPost) => subjects[chapters.indexOf(p.slug)]?.[Number(he)] ?? (he ? "מהסטודיו" : "Studio notes");
  const guide = chapters.map(key => posts.find(p => p.slug === key)).filter(p => p !== undefined);
  const studio = [...guide.slice(4), ...posts.filter(p => !chapters.includes(p.slug))];
  const ordered = [...guide.slice(0, 4), ...studio];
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
        {slug === "ai-at-work" && <a className={s.download} href={he ? "/lab/pilot-he.md" : "/lab/pilot-en.md"} download>
          <Download />{he ? "הורדת תבנית לפיילוט" : "Download the pilot worksheet"}<small>MD</small>
        </a>}
        <BlogContentRenderer blocks={he && post.contentHe ? post.contentHe : post.content} />
        <Link scroll={false} className={s.next} href={next ? url(next) : href(he, "notes")}>
          <span>{next ? (he ? "הבא" : "Up next") : (he ? "חזרה" : "Back")}</span>
          {next ? title(next) : (he ? "כל הרשימות" : "All notes")}<ArrowRight />
        </Link>
      </div>
    </article>;
  }
  const [first, ...more] = guide.slice(0, 4);
  function entry(post: BlogPost) {
    const Icon = icons[chapters.indexOf(post.slug)] ?? NotebookPen;
    return <Link scroll={false} href={url(post)} className={s.entry} key={post.slug}>
      <Icon /><span><small>{topic(post)}</small>{title(post)}</span>
      <span>{read(post)}</span><ChevronRight />
    </Link>;
  }
  return <section className={s.index} aria-labelledby="room-heading">
    <div className={s.label}>{he ? "רשימות מהשטח" : "Field notes"}</div>
    <h1 id="room-heading" tabIndex={-1}>{he ? "AI בעבודה." : "AI at work."}</h1>
    <p>{he ? "ב־TinyTap הטמעתי בינה מלאכותית יוצרת בכל הצוותים, מפיתוח ועד שיווק והנהלה. כך הייתי מתחיל היום."
      : "At TinyTap I brought generative AI into every team, from engineering to marketing and management. Here’s where I’d start today."}</p>
    {first && <div className={s.feature}>
      <Experiment he={he} />
      <Link scroll={false} href={url(first)}>{title(first)}<ArrowRight /></Link>
    </div>}
    <div className={s.collection}>
      {more.map(entry)}
      <details className={s.archive}>
        <summary>{he ? "מאחורי האתר" : "Behind this site"} <span>({studio.length})</span><ChevronRight /></summary>
        {studio.map(entry)}
      </details>
    </div>
  </section>;
}
