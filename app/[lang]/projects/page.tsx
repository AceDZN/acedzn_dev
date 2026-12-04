import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/dictionary";
import { createTranslator } from "@/lib/i18n";
import { getAllProjects } from "@/lib/projects";
import { MAIN_APP_URL } from "@/lib/constants";
import { ProjectCard } from "@/components/project-card";
import { ScrollReveal } from "@/components/scroll-reveal";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const t = createTranslator(await getDictionary(lang as "en" | "he"));
  const url = `${MAIN_APP_URL}/${lang}/projects`;
  return {
    title: t("projects.title"),
    description: t("projects.subtitle"),
    alternates: {
      canonical: url,
      languages: {
        en: `${MAIN_APP_URL}/en/projects`,
        he: `${MAIN_APP_URL}/he/projects`,
      },
    },
    openGraph: {
      title: t("projects.title"),
      description: t("projects.subtitle"),
      url,
      images: [{ url: "/projects/workbook.webp", width: 1440, height: 1000 }],
    },
    twitter: {
      card: "summary_large_image",
      title: t("projects.title"),
      description: t("projects.subtitle"),
      images: ["/projects/workbook.webp"],
    },
  };
}

export default async function ProjectsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const [dict, projects] = await Promise.all([
    getDictionary(lang as "en" | "he"),
    getAllProjects(lang),
  ]);
  const t = createTranslator(dict);
  const roots = projects.filter((project) => !project.parentId);

  return (
    <div className="px-6 sm:px-10 pt-12 sm:pt-20 pb-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-12 sm:mb-16 max-w-3xl">
          <p className="project-entrance text-sm font-mono text-primary mb-4">
            {t("projects.label")}
          </p>
          <h1 className="project-entrance text-5xl sm:text-7xl font-bold tracking-tight text-ink mb-6">
            {t("projects.title")}
            <span className="text-primary">.</span>
          </h1>
          <p className="project-entrance text-lg sm:text-xl text-ink-soft leading-relaxed max-w-2xl">
            {t("projects.subtitle")}
          </p>
        </header>
        <nav
          aria-label={t("projects.jumpToProject")}
          className="flex flex-wrap gap-x-7 gap-y-2 mb-5"
        >
          {roots.map((project) => (
            <Link
              key={project.id}
              href={`#${project.slug}`}
              className="inline-flex min-h-11 items-center text-sm font-bold text-ink-soft hover:text-primary transition-colors"
            >
              {project.name}
            </Link>
          ))}
        </nav>
        {roots.map((project, index) => (
          <ScrollReveal key={project.id}>
            <ProjectCard
              project={project}
              lang={lang}
              dictionary={dict}
              subprojects={projects.filter(
                (item) => item.parentId === project.id,
              )}
              allProjects={projects}
              priority={index === 0}
            />
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
}
