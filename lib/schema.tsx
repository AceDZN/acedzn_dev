import "server-only";
import { href } from "@/app/[lang]/lab/paths";
import type { BlogPost } from "./blog";
import { MAIN_APP_URL } from "./constants";
import type { Cv } from "./cv";
import type { Project } from "./projects";
import { shareImage } from "./seo";

// One identity for each, so that every page points at the same person and site.
const alex = { "@id": MAIN_APP_URL + "/#alex" }, site = { "@id": MAIN_APP_URL + "/#website" };
const absolute = (url: string) => new URL(url, MAIN_APP_URL).href;
const language = (he: boolean) => he ? "he-IL" : "en-US";
const author = (he: boolean) => ({ "@type": "Person", ...alex, name: he ? "אלכס סינדלובסקי" : "Alex Sindalovsky", url: absolute(href(he, "cv")) });

export function JsonLd({ graph }: { graph: object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c"),
  }} />;
}

export const siteSchema = (he: boolean, cv: Cv) => [{
  "@type": "Person", ...alex,
  name: cv.name,
  alternateName: ["AceDZN", he ? "Alex Sindalovsky" : "אלכס סינדלובסקי"],
  url: MAIN_APP_URL,
  image: absolute("/alex-profile.jpeg"),
  jobTitle: cv.jobTitle,
  description: cv.headline,
  worksFor: { "@type": "Organization", name: "TinyTap", url: "https://www.tinytap.com" },
  knowsLanguage: ["he", "en"],
  knowsAbout: ["R&D Leadership", "AI Agents", "LLM Applications", "Model Context Protocol", "React", "Next.js", "TypeScript", "EdTech"],
  sameAs: ["https://github.com/AceDZN", cv.linkedin, "https://x.com/AceDZN"],
}, {
  "@type": "WebSite", ...site,
  name: "AceDZN", alternateName: "Alex Sindalovsky",
  url: MAIN_APP_URL,
  inLanguage: language(he),
  publisher: alex,
}];

export type Crumb = { name: string; route: string };

export const breadcrumbs = (he: boolean, crumbs: Crumb[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [{ name: he ? "אודות" : "About", route: "" }, ...crumbs].map(({ name, route }, i) => ({
    "@type": "ListItem", position: i + 1, name, item: absolute(href(he, route)),
  })),
});

export function noteSchema(he: boolean, post: BlogPost) {
  const route = "notes/" + post.slug, url = absolute(href(he, route));
  return {
    "@type": "BlogPosting", "@id": url + "#article",
    headline: he && post.titleHe ? post.titleHe : post.title,
    description: he && post.excerptHe ? post.excerptHe : post.excerpt,
    image: absolute(shareImage(he, route).url),
    datePublished: post.date,
    inLanguage: language(he),
    keywords: post.tags,
    author: author(he), publisher: alex, isPartOf: site, mainEntityOfPage: url,
    ...(post.sources?.length && { citation: post.sources.map(source => ({ "@type": "CreativeWork", name: source.title, url: source.url })) }),
  };
}

const categories = { education: "EducationalApplication", audio: "MultimediaApplication", ai: "EducationalApplication" };

export function projectSchema(he: boolean, project: Project) {
  const route = "projects/" + project.slug, app = project.kind === "app";
  return {
    "@type": app ? "SoftwareApplication" : "WebSite", "@id": absolute(href(he, route)) + "#project",
    name: project.name,
    description: project.description,
    image: absolute(project.image ?? shareImage(he, route).url),
    ...(project.url && { url: project.url.split("?")[0] }),
    ...(app && {
      applicationCategory: categories[project.category],
      operatingSystem: project.slug === "fuzzbox" ? "Android" : "Web",
      featureList: project.features,
    }),
    // GoEddy is TinyTap's product. The rest are his own.
    ...(project.slug === "goeddy"
      ? { publisher: { "@type": "Organization", name: "TinyTap", url: "https://www.tinytap.com" }, contributor: alex }
      : { creator: alex }),
  };
}

export const gameSchema = (he: boolean, name: string, description: string, route = "lava", genre = he ? "פלטפורמה" : "Platformer") => ({
  "@type": "VideoGame", "@id": absolute(href(he, route)) + "#game",
  name, description,
  url: absolute(href(he, route)),
  image: absolute(shareImage(he, route).url),
  genre,
  gamePlatform: "Web browser", playMode: "SinglePlayer",
  isAccessibleForFree: true,
  inLanguage: language(he),
  author: alex,
});

export const profileSchema = (he: boolean, cv: Cv) => ({
  "@type": "ProfilePage",
  url: absolute(href(he, "cv")),
  inLanguage: language(he),
  isPartOf: site,
  mainEntity: {
    "@type": "Person", ...alex,
    name: cv.name,
    jobTitle: cv.jobTitle,
    description: cv.summary,
    email: "mailto:" + cv.email,
    address: { "@type": "PostalAddress", addressLocality: "Hod HaSharon", addressCountry: "IL" },
    knowsAbout: cv.skills.flatMap(group => group.items),
  },
});
