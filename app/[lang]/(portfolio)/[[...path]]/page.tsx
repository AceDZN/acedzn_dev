import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllProjectSlugs, getProjectBySlug } from "@/lib/projects";
import { getCv } from "@/lib/cv";
import { employers, href, portfolioPaths } from "../../lab/paths";
import { getAllPosts, getPostBySlug } from "@/lib/blog";
import { CvDocument } from "../cv/document";
import { Notebook } from "../../lab/notebook";

async function paths() {
  return portfolioPaths(await getAllProjectSlugs(), (await getAllPosts()).map(post => post.slug));
}

export async function generateStaticParams() {
  return (await paths()).map(path => ({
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
    arcade: ["ארקייד", "חמישה משחקים ו־13 מדבקות נסתרות במעבדה של אלכס סינדלובסקי."],
    projects: ["פרויקטים", "יישומי למידה, כלי אודיו וניסויים בבינה מלאכותית של אלכס סינדלובסקי."],
    archive: ["קפסולת זמן", slug ? "חדשות טכנולוגיה, מדריכים ואירועי פורטנייט." : "יותר מ־20 שנות פיתוח לרשת."],
    resume: ["קורות חיים", "הניסיון המקצועי והכישורים של אלכס סינדלובסקי."],
    notes: ["רשימות", "בקרוב יעלו כאן רשימות של אלכס סינדלובסקי על הובלת צוותי פיתוח ועבודה עם AI."],
    contact: ["צרו קשר", "יצירת קשר עם אלכס סינדלובסקי לגבי פרויקטים ושיתופי פעולה."],
  } : {
    arcade: ["Arcade", "Five small games and 13 hidden stickers in Alex Sindalovsky’s lab."],
    projects: ["Projects", "Learning apps, audio tools and AI experiments by Alex Sindalovsky."],
    archive: ["Time Capsule", slug ? "Tech news, tutorials and Fortnite events." : "20+ years of building for the web."],
    resume: ["Resume", "Alex Sindalovsky’s career timeline, engineering experience and skills."],
    notes: ["Notes", "Coming soon. Alex Sindalovsky on leading engineering teams and working with AI."],
    contact: ["Contact", "Get in touch with Alex Sindalovsky about a project or collaboration."],
  };
  if (!Object.hasOwn(labels, section)) notFound();
  let [title, description] = labels[section];
  let image = (he && section !== "notes" ? "/lab/he/" : "/lab/") + section + "-wide.webp";
  if (section === "notes" && !slug && (await getAllPosts()).length) {
    description = he ? "רשימות של אלכס סינדלובסקי על פיתוח והובלת צוותים." : "Engineering and leadership notes by Alex Sindalovsky.";
  } else if (section === "projects" && slug) {
    const project = await getProjectBySlug(slug, lang);
    if (!project) notFound();
    title = project.name;
    if (view === "network") title += he ? " · יישומים" : " · App network";
    if (view === "details") title += he ? " · פרטי הפרויקט" : " · Full details";
    description = project.description;
    if (project.image) image = project.image;
  } else if (section === "notes" && slug) {
    const post = await getPostBySlug(slug);
    if (!post) notFound();
    if (!post.published) return { title: he ? post.titleHe : post.title, robots: { index: false, follow: false } };
    title = he && post.titleHe ? post.titleHe : post.title;
    description = he && post.excerptHe ? post.excerptHe : post.excerpt;
  } else if (section === "resume" && slug) {
    const cv = await getCv(lang);
    title += " · " + cv.experience[employers.indexOf(slug)]?.company;
  } else if (section === "arcade" && slug) {
    title += he ? " · נעילת תדר" : " · Signal Lock";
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

// Only the requested article travels with the route. The shared layout keeps
// the canvas and radio mounted as the server-rendered panel changes.
export default async function PortfolioPage({ params }: Props) {
  const { lang, path = [] } = await params;
  if (path[0] === "notes" && path.length <= 2) {
    const he = lang === "he";
    const post = path[1] ? await getPostBySlug(path[1]) : undefined;
    if (path[1] && !post) notFound();
    return <Notebook he={he} post={post} posts={await getAllPosts()} />;
  }
  if (!(await paths()).includes(path.join("/"))) notFound();
  if (path[0] === "resume") {
    return <div className="hidden print:block"><CvDocument he={lang === "he"} cv={await getCv(lang)} /></div>;
  }
  return null;
}
