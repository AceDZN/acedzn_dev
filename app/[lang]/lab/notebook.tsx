import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import { BlogContentRenderer } from "@/components/blog-content-renderer";
import type { BlogPost, WritingBrief } from "@/lib/blog";
import { href } from "./paths";
import s from "./notebook.module.css";

type Props = { posts: BlogPost[]; he: boolean; post?: BlogPost | WritingBrief };

export function Notebook({ posts, he, post }: Props) {
  const title = (p: BlogPost | WritingBrief) => he && p.titleHe ? p.titleHe : p.title;
  const url = (p: BlogPost) => href(he, "notes/" + p.slug);
  const label = he ? "רשימות" : "Notes";
  if (!post) {
    return <section className={s.index} aria-labelledby="room-heading">
      {posts.length === 0 ? <div className={s.soon} data-notes="soon">
        <div className={s.label}>{label}</div>
        <h1 id="room-heading" tabIndex={-1}>{he ? "בקרוב" : "Coming soon"}</h1>
        <Link href={href(he, "projects")} scroll={false}>
          {he ? "לפרויקטים שלי" : "Explore my projects"}<ArrowRight />
        </Link>
      </div> : <>
        <h1 id="room-heading" tabIndex={-1}>{label}</h1>
        {posts.map(p => <Link key={p.slug} className={s.entry} href={url(p)} scroll={false}>
          {title(p)}<ArrowRight />
        </Link>)}
      </>}
    </section>;
  }

  // Posts are hand-written JSON. Leave out a missing or mistyped date or
  // reading time instead of taking the whole page down.
  const day = post.published ? new Date(post.date) : undefined;
  const dated = day && !Number.isNaN(day.getTime()) ? day : undefined;
  const next = post.published ? posts[posts.findIndex(p => p.slug === post.slug) + 1] : undefined;
  return <article key={post.slug} data-note={post.slug} className={s.reader} aria-labelledby="room-heading">
    <div className={s.toolbar}>
      <Link scroll={false} href={href(he, "notes")}><ArrowLeft />{he ? "כל הרשימות" : "All notes"}</Link>
      {post.published ? post.readTime > 0 && <span><Clock3 />{post.readTime} {he ? "דק׳" : "min"}</span>
        : <span>{he ? "טיוטה מקומית" : "Local draft"}</span>}
    </div>
    <div className={s.body}>
      <div className={s.label}>{post.published ? label : he ? "רעיון לרשימה" : "Writing brief"}</div>
      <h1 id="room-heading" tabIndex={-1}>{title(post)}</h1>
      <p className={s.deck}>{he && post.excerptHe ? post.excerptHe : post.excerpt}</p>
      {post.published && <div className={s.byline}>
        <Link rel="author" href={href(he, "cv")}>{he ? "אלכס סינדלובסקי, סמנכ״ל פיתוח" : "Alex Sindalovsky, VP R&D"}</Link>{dated && <> · <time dateTime={post.date}>
          {new Intl.DateTimeFormat(he ? "he-IL" : "en-GB", {dateStyle:"medium", timeZone:"UTC"}).format(dated)}
        </time></>}
      </div>}
      <BlogContentRenderer blocks={he && post.contentHe ? post.contentHe : post.content} />
      {!!post.sources?.length && <>
        <h2>{he ? "חומר רקע" : "Background reading"}</h2>
        <ul className={s.sources}>
          {post.sources.map(source => <li key={source.url}>
            <a href={source.url} dir="auto" target="_blank" rel="noopener noreferrer">{source.title}</a>
          </li>)}
        </ul>
      </>}
      {next && <Link scroll={false} className={s.next} href={url(next)}>
        <span>{he ? "הבא" : "Up next"}</span>{title(next)}<ArrowRight />
      </Link>}
    </div>
  </article>;
}
