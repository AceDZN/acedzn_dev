import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllProjectSlugs, getProjectBySlug } from "@/lib/projects";
import { getCv } from "@/lib/cv";
import { employers, href, notes, portfolioPaths } from "../../lab/paths";
import { hebrewTitles, titles } from "../../lab/rooms";

export async function generateStaticParams() {
  return portfolioPaths(await getAllProjectSlugs()).map(path => ({
    path: path ? path.split("/") : [],
  }));
}

type Props = { params: Promise<{ lang: string; path?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, path = [] } = await params;
  if (!path.length) return {};
  const [section, slug, view] = path;
  const he = lang === "he";
  const route = path.join("/");
  const labels: Record<string, [string, string]> = he ? {
    projects: ["פרויקטים", "יישומי למידה, כלי אודיו וניסויים בבינה מלאכותית של אלכס סינדלובסקי."],
    archive: ["קפסולת זמן", slug ? "חדשות טכנולוגיה, מדריכים ואירועי פורטנייט." : "יותר מ־20 שנות פיתוח לרשת."],
    resume: ["קורות חיים", "הניסיון המקצועי והכישורים של אלכס סינדלובסקי."],
    notes: ["רשימות מהשטח", "על תכנון מערכות, בדיקת רעיונות ויישום במעבדה."],
    contact: ["צרו קשר", "יצירת קשר עם אלכס סינדלובסקי לגבי פרויקטים ושיתופי פעולה."],
  } : {
    projects: ["Projects", "Learning apps, audio tools and AI experiments by Alex Sindalovsky."],
    archive: ["Time Capsule", slug ? "Tech news, tutorials and Fortnite events." : "20+ years of building for the web."],
    resume: ["Resume", "Alex Sindalovsky’s career timeline, engineering experience and skills."],
    notes: ["Field notes", "How I design systems, test ideas and put them to work in the lab."],
    contact: ["Contact", "Get in touch with Alex Sindalovsky about a project or collaboration."],
  };
  if (!Object.hasOwn(labels, section)) notFound();
  let [title, description] = labels[section];
  let image = "/lab/" + section + "-wide.webp";
  if (section === "projects" && slug) {
    const project = await getProjectBySlug(slug, lang);
    if (!project) notFound();
    title = project.name;
    if (view === "network") title += he ? " · יישומים" : " · App network";
    if (view === "details") title += he ? " · פרטי הפרויקט" : " · Full details";
    description = project.description;
    if (project.image) image = project.image;
  } else if (section === "notes" && slug) {
    title = (he ? hebrewTitles : titles)[notes.indexOf(slug)];
  } else if (section === "resume" && slug) {
    const cv = await getCv();
    title += " · " + [...cv.experience, ...cv.earlier][employers.indexOf(slug)]?.company;
  } else if (section === "archive" && slug) {
    title += he ? " · ביקורשת" : " · Bikoreshet";
  }
  const canonical = href(he, route);
  return {
    title, description,
    alternates: { canonical, languages: { en: href(false, route), he: href(true, route) } },
    openGraph: { title, description, url: canonical, images: [image] },
    twitter: { title, description, card: "summary_large_image", images: [image] },
  };
}

// The shared layout renders the requested panel from the pathname, including
// during static generation. A page change never replaces the WebGL canvas.
export default async function PortfolioPage({ params }: Props) {
  const { path = [] } = await params;
  if (!portfolioPaths(await getAllProjectSlugs()).includes(path.join("/"))) notFound();
  return null;
}
