import localFont from "next/font/local";
import { getDictionary } from "@/lib/dictionary";
import { createTranslator } from "@/lib/i18n";
import { getAllProjects } from "@/lib/projects";
import { getCv } from "@/lib/cv";
import { getAllPosts } from "@/lib/blog";
import { notes } from "../lab/paths";
import { Lab } from "../lab/lab";

const geist = localFont({ src: "../../fonts/GeistVF.woff", weight: "100 900" });

// Keep the scene and audio mounted while the route-specific panel changes.
export default async function PortfolioLayout({ params, children }: {
  params: Promise<{ lang: string }>;
  children: React.ReactNode;
}) {
  const { lang } = await params;
  const locale = lang === "he" ? "he" : "en";
  const [dict, projects, cv, posts] = await Promise.all([
    getDictionary(locale), getAllProjects(locale), getCv(), getAllPosts(),
  ]);
  const t = createTranslator(dict);
  const pillars = ["webDev", "techLead", "edtech", "ai"].map((key) => ({
    title: t(`pillars.${key}.title`),
    description: t(`pillars.${key}.description`),
  }));
  return (
    <main>
      <Lab
        font={geist.className}
        locale={locale}
        pdf={cv.pdf}
        cvData={cv}
        contact={t("contact.email")}
        title={`${t("hero.headlineLead")} ${t("hero.headlineAccent")}.`}
        bio={t("hero.bio")}
        pillars={pillars}
        pinTitles={notes.map(slug => {
          const post = posts.find(p => p.slug === slug);
          if (!post) throw new Error(`Missing pinned article ${slug}`);
          return locale === "he" && post.titleHe ? post.titleHe : post.title;
        })}
        projects={projects.map(project => ({
          ...project,
          posts: posts.filter(post => post.tags.includes(project.id)).map(post => ({
            slug: post.slug,
            title: locale === "he" && post.titleHe ? post.titleHe : post.title,
          })),
        }))}
      >{children}</Lab>
    </main>
  );
}
