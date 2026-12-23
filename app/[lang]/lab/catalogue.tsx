import Link from "next/link";
import { href, hasCartridge } from "./paths";
import Image from "next/image";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight, ChevronDown, ChevronRight, Layers, Search, X } from "lucide-react";
import type { Project } from "@/lib/projects";
import styles from "./lab.module.css";
import s from "./catalogue.module.css";

export type LabProject = Project & { posts: { slug: string; title: string }[] };

// Resolve the whole path, including subject games nested two levels deep.
export function projectRoot(projects: LabProject[], project: LabProject) {
  let root = project;
  const seen = new Set<string>();
  while (root.parentId && !seen.has(root.id)) {
    seen.add(root.id);
    const parent = projects.find(p => p.id === root.parentId);
    if (!parent) break;
    root = parent;
  }
  return root;
}

type Props = { he: boolean; projects: LabProject[]; ejecting: boolean };

export function ProjectNav({ he, projects, slug, onProject }: Omit<Props, "ejecting"> & {
  slug: string;
  onProject: (slug: string) => void;
}) {
  const entry = projects.find(p => p.slug === slug);
  const root = entry && projectRoot(projects, entry);
  const parent = root && root !== entry ? root : null;
  const back = parent?.slug === "workbook" ? "projects/workbook/network" : parent ? "projects/" + parent.slug : "projects";
  return <div className={styles.crumbs}>
    <Link scroll={false} href={href(he, back)}><ArrowLeft />{parent?.name ?? (he ? "כל הפרויקטים" : "All projects")}</Link>
    <label className={styles.picker}>
      {he ? "מעבר לפרויקט" : "Switch project"}<ChevronDown />
      <select aria-label={he ? "בחירת פרויקט" : "Select a project"} value={root?.slug ?? slug}
        onChange={event => onProject(event.target.value)}>
        {projects.filter(p => !p.parentId).map(p => <option value={p.slug} key={p.slug}>{p.name}</option>)}
      </select>
    </label>
  </div>;
}

export function Catalogue({ he, projects: records, ejecting }: Props) {
  const projects = records.filter(p => !p.parentId);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const filters = { all: he ? "הכול" : "All", education: he ? "חינוך" : "Education", audio: he ? "אודיו" : "Audio", ai: "AI" };
  const query = search.trim().toLowerCase();
  const found = projects.filter(p => (category === "all" || p.category === category)
    && [p.name, p.slug, p.description, ...p.technologies, p.slug === "goeddy" ? "TinyTap" : ""].join(" ").toLowerCase().includes(query));
  return <article className={styles.book + " " + s.index} inert={ejecting} aria-labelledby="project-heading">
    <div className={s.top}>
      <h1 id="project-heading" tabIndex={-1}>{he ? "פרויקטים" : "Projects"}</h1>
      <label className={s.search}><Search /><input type="search" value={search} onChange={e => setSearch(e.target.value)}
        placeholder={he ? "חיפוש" : "Search"} aria-label={he ? "חיפוש פרויקטים" : "Search projects"} /></label>
      <Link scroll={false} href={href(he)} aria-label={he ? "סגירה" : "Close projects"}><X /></Link>
    </div>
    <div className={s.filters}>
      {Object.entries(filters).map(([id, text]) => (id === "all" || projects.some(p => p.category === id)) &&
        <button key={id} aria-pressed={category === id} onClick={() => setCategory(id)}>{text}</button>)}
      <span aria-live="polite">{found.length} / {projects.length}</span>
    </div>
    <div className={s.list} key={category + query}>
      {found.map(p => <Link scroll={false} href={href(he, "projects/" + p.slug)} key={p.id}>
        <div className={s.art}>
          {p.image ? <Image src={p.image} width={260} height={150} sizes="(max-width: 680px) 26vw, 170px" alt="" loading="eager" /> : <Layers />}
        </div>
        <div><strong>{p.name}</strong>
          {p.slug === "goeddy" && <bdi>TinyTap</bdi>}
          {p.slug === "workbook" && <bdi>{he ? "רשת אפליקציות" : "App network"}</bdi>}
          <p>{p.description}</p>
        </div>
        <ChevronRight />
      </Link>)}
      {!found.length && <div className={s.empty}>
        <p>{he ? "אין פרויקטים מתאימים." : "No matching projects."}</p>
        <button onClick={() => { setSearch(""); setCategory("all"); }}>{he ? "איפוס" : "Show all projects"}</button>
      </div>}
    </div>
  </article>;
}

export function ProjectStory({ project, he, projects, ejecting, onProject }: Props & {
  project: LabProject;
  onProject: (slug: string) => void;
}) {
  const related = projects.filter(p => p.parentId === project.id);
  const demo = hasCartridge(project.slug);
  const path = "projects/" + project.slug;
  const parent = projects.find(p => p.id === project.parentId);
  const siblings = parent ? projects.filter(p => p.parentId === parent.id && p !== project) : [];
  const status = {
    live: he ? "פעיל" : "Live",
    beta: he ? "בטא" : "Beta",
    "coming-soon": he ? "בקרוב" : "Coming soon",
  };
  return <article inert={ejecting} className={styles.book + " " + s.story} aria-labelledby="project-heading">
    <ProjectNav {...{ he, projects, onProject }} slug={project.slug} />
    <div className={s.status}>
      <span>{status[project.status]}</span>
      {demo && <Link scroll={false} href={href(he, path)}><ArrowLeft />{he ? "חזרה להדגמה" : "Back to demo"}</Link>}
      {parent && <Link scroll={false} href={href(he, "projects/" + parent.slug)}>{parent.name}</Link>}
    </div>
    <h1 id="project-heading" tabIndex={-1}>{project.name}</h1>
    <p>{project.description}</p>
    {project.image && <Image className={s.cover} src={project.image} alt={project.name} width={900} height={480} unoptimized />}
    <div className={styles.actions + " " + s.links}>
      {project.url && <a className={styles.primary} href={project.url} target="_blank" rel="noreferrer">
        {he ? "לאתר" : "Visit site"} <ArrowUpRight /></a>}
      {project.docsUrl && <a href={project.docsUrl} target="_blank" rel="noreferrer">{he ? "תיעוד" : "Docs"}<ArrowUpRight /></a>}
      {project.slug === "workbook" && <Link scroll={false} href={href(he, path + "/network")}>{he ? "ליישומים" : "All apps"}</Link>}
    </div>
    {project.longDescription.split("\n\n").filter(Boolean).map((paragraph, i) => <p key={i}>{paragraph}</p>)}
    {!!project.features.length && <>
      <h2>{he ? "תכונות" : "Features"}</h2>
      <ul>{project.features.map(text => <li key={text}>{text}</li>)}</ul>
    </>}
    {!!project.technologies.length && <>
      <h2>{he ? "טכנולוגיות" : "Tech stack"}</h2>
      <div className={s.tech}>{project.technologies.map(tech => <span dir="ltr" key={tech}>{tech}</span>)}</div>
    </>}
    {!!(related.length || siblings.length) && <>
      <h2>{he ? "יישומים נוספים" : "Related apps"}</h2>
      <div className={s.children}>{[...related, ...siblings].map(p =>
        <Link key={p.slug} scroll={false} href={href(he, "projects/" + p.slug)}>{p.name}<ChevronRight /></Link>)}</div>
    </>}
    {project.posts.map(post => <Link key={post.slug} href={href(he, "notes/" + post.slug)}>{post.title}</Link>)}
  </article>;
}
