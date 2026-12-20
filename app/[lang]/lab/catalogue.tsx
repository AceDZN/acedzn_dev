import Image from "next/image";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight, ChevronDown, ChevronRight, Layers, Search, X } from "lucide-react";
import type { Project } from "@/lib/projects";
import styles from "./lab.module.css";
import s from "./catalogue.module.css";

export type LabProject = Pick<Project, "id" | "icon" | "slug" | "name" | "description" | "technologies" | "url" |
  "status" | "category" | "image" | "parentId" | "features">;

// These four shortcuts have physical shells and bespoke presentations.
// The rest of the catalogue needs only a published project record.
export const hasCartridge = (slug: string) => ["workbook", "fuzzbox", "tapecut", "goeddy"].includes(slug);
export const projectPath = (slug: string) => hasCartridge(slug) ? slug : "projects/" + slug;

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
  const back = parent?.slug === "workbook" ? "workbook/network" : parent ? projectPath(parent.slug) : "projects";
  return <div className={styles.crumbs}>
    <a href={"#" + back}><ArrowLeft />{parent?.name ?? (he ? "כל הפרויקטים" : "All projects")}</a>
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
      <a href="#about" aria-label={he ? "סגירה" : "Close projects"}><X /></a>
    </div>
    <div className={s.filters}>
      {Object.entries(filters).map(([id, text]) => (id === "all" || projects.some(p => p.category === id)) &&
        <button key={id} aria-pressed={category === id} onClick={() => setCategory(id)}>{text}</button>)}
      <span aria-live="polite">{found.length} / {projects.length}</span>
    </div>
    <div className={s.list} key={category + query}>
      {found.map(p => <a href={"#" + projectPath(p.slug)} key={p.id}>
        <div className={s.art}>
          {p.image ? <Image src={p.image} width={260} height={150} alt="" unoptimized /> : <Layers />}
        </div>
        <div><strong>{p.name}</strong>
          {p.slug === "goeddy" && <bdi>TinyTap</bdi>}
          {p.slug === "workbook" && <bdi>{he ? "רשת אפליקציות" : "App network"}</bdi>}
          <p>{p.description}</p>
        </div>
        <ChevronRight />
      </a>)}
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
  const details = "/" + (he ? "he" : "en") + "/projects/" + project.slug;
  return <article inert={ejecting} className={styles.book + " " + s.story} aria-labelledby="project-heading">
    <ProjectNav {...{ he, projects, onProject }} slug={project.slug} />
    <h1 id="project-heading" tabIndex={-1}>{project.name}</h1>
    <p>{project.description}</p>
    {project.image && <Image className={s.cover} src={project.image} alt={project.name} width={900} height={480} unoptimized />}
    {related.length > 0 ? <div className={s.children}>{related.map(p =>
      <a key={p.slug} href={"#" + projectPath(p.slug)}>{p.name}<ChevronRight /></a>)}</div>
      : <ul>{project.features.slice(0, 3).map(text => <li key={text}>{text}</li>)}</ul>}
    <div className={styles.actions}>
      {project.url && <a className={styles.primary} href={project.url} target="_blank" rel="noreferrer">
        {he ? "לאתר" : "Visit site"} <ArrowUpRight /></a>}
      <a href={details}>{he ? "מידע נוסף" : "Full details"}</a>
    </div>
  </article>;
}
