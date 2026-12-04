import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import { getDictionary } from "@/lib/dictionary";
import { createTranslator } from "@/lib/i18n";
import {
  getAllProjects,
  getProjectBySlug,
  getAllProjectSlugs,
  getProjectAncestors,
} from "@/lib/projects";
import { MAIN_APP_URL } from "@/lib/constants";
import { getPostsByTag } from "@/lib/blog";
import { ScrollReveal } from "@/components/scroll-reveal";
import { HomeProjectCard } from "@/components/home-project-card";
import { ProjectIcon } from "@/components/project-icon";

export async function generateStaticParams() {
  return (await getAllProjectSlugs()).flatMap((slug) => [
    { lang: "en", slug },
    { lang: "he", slug },
  ]);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const project = await getProjectBySlug(slug, lang);
  if (!project) notFound();
  const url = `${MAIN_APP_URL}/${lang}/projects/${slug}`;
  const image = project.image ?? "/projects/math-games.webp";
  return {
    title: project.name,
    description: project.description,
    alternates: {
      canonical: url,
      languages: {
        en: `${MAIN_APP_URL}/en/projects/${slug}`,
        he: `${MAIN_APP_URL}/he/projects/${slug}`,
      },
    },
    openGraph: {
      title: project.name,
      description: project.description,
      type: "website",
      url,
      images: [{ url: image, alt: project.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: project.name,
      description: project.description,
      images: [image],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const [dict, projects] = await Promise.all([
    getDictionary(lang as "en" | "he"),
    getAllProjects(lang),
  ]);
  const project = projects.find((item) => item.slug === slug);
  if (!project) notFound();
  const t = createTranslator(dict);
  const ancestors = getProjectAncestors(project, projects);
  const parent = ancestors.at(-1);
  const children = projects.filter((item) => item.parentId === project.id);
  const siblings = project.parentId
    ? projects.filter(
        (item) => item.parentId === project.parentId && item.id !== project.id,
      )
    : [];
  const relatedPosts = await getPostsByTag(project.id);

  return (
    <div className="px-6 sm:px-10 pt-8 sm:pt-14 pb-8">
      <div className="mx-auto max-w-6xl">
        <nav aria-label={t("projects.breadcrumb")} className="mb-10 sm:mb-14">
          <ol className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-soft">
            <li>
              <Link
                href={`/${lang}/projects`}
                className="inline-flex min-h-9 items-center hover:text-primary transition-colors"
              >
                {t("projects.title")}
              </Link>
            </li>
            {ancestors.map((ancestor) => (
              <li key={ancestor.id} className="flex items-center gap-3">
                <span aria-hidden="true" className="text-ink/30">
                  /
                </span>
                <Link
                  href={`/${lang}/projects/${ancestor.slug}`}
                  className="inline-flex min-h-9 items-center hover:text-primary transition-colors"
                >
                  {ancestor.name}
                </Link>
              </li>
            ))}
            <li className="flex items-center gap-3">
              <span aria-hidden="true" className="text-ink/30">
                /
              </span>
              <span aria-current="page" className="text-ink">
                {project.name}
              </span>
            </li>
          </ol>
        </nav>

        <header className="max-w-3xl mb-10 sm:mb-14">
          <div className="project-entrance flex flex-wrap items-center gap-3 text-sm mb-5">
            <ProjectIcon icon={project.icon} className="h-5 w-5 text-primary" />
            <span className="text-primary">
              {t(`projects.categories.${project.category}`)}
            </span>
            <span aria-hidden="true" className="text-ink/30">
              /
            </span>
            <span className="text-ink-soft">
              {t(`projects.kinds.${project.kind}`)}
            </span>
            <span className="ms-auto text-ink-soft">
              {t(`projects.statuses.${project.status}`)}
            </span>
          </div>
          <h1 className="project-entrance text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-5 text-ink">
            {project.name}
            <span className="text-primary">.</span>
          </h1>
          <p className="project-entrance text-xl sm:text-2xl leading-relaxed text-ink-soft">
            {project.description}
          </p>
          <div className="project-entrance flex flex-wrap items-center gap-x-6 gap-y-3 mt-7">
            {project.url ? (
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center px-6 py-3 bg-ink text-background font-bold rounded-lg hover:bg-primary transition-colors"
              >
                {t("projects.visitProject")}
              </a>
            ) : children.length > 0 ? (
              <a
                href="#apps"
                className="inline-flex min-h-12 items-center px-6 py-3 bg-ink text-background font-bold rounded-lg hover:bg-primary transition-colors"
              >
                {t("projects.subprojects")}
              </a>
            ) : null}
            {parent && (
              <Link
                href={`/${lang}/projects/${parent.slug}`}
                className="inline-flex min-h-12 items-center gap-2 text-sm text-ink-soft hover:text-primary transition-colors"
              >
                {t("projects.partOf")}{" "}
                <span className="font-bold underline underline-offset-4 decoration-ink/25">
                  {parent.name}
                </span>
              </Link>
            )}
          </div>
        </header>

        {project.image ? (
          <div className="relative aspect-[8/5] sm:aspect-video overflow-hidden rounded-xl bg-ink/5 mb-12 sm:mb-20">
            <Image
              src={project.image}
              alt={`${project.name} — ${t("projects.preview")}`}
              fill
              priority
              sizes="(min-width: 1280px) 1152px, 100vw"
              className="object-cover object-top"
            />
          </div>
        ) : children.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12 sm:mb-20">
            {children.map(
              (child, index) =>
                child.image && (
                  <Link
                    key={child.id}
                    href={`/${lang}/projects/${child.slug}`}
                    aria-label={child.name}
                    className="group relative aspect-[1200/630] overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                  >
                    <Image
                      src={child.image}
                      alt={child.name}
                      fill
                      priority={index < 2}
                      sizes="(min-width: 1280px) 568px, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-700 motion-safe:group-hover:scale-[1.03]"
                    />
                  </Link>
                ),
            )}
          </div>
        ) : null}

        <ScrollReveal>
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-20 mb-16 sm:mb-24">
            <div>
              <div className="space-y-5 text-lg leading-relaxed text-ink-soft">
                {project.longDescription.split("\n\n").map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              {project.technologies.length > 0 && (
                <section className="mt-8">
                  <h2 className="text-sm font-bold text-ink mb-3">
                    {t("projects.technologies")}
                  </h2>
                  <p className="text-sm leading-loose text-ink-soft">
                    {project.technologies.join(" · ")}
                  </p>
                </section>
              )}
            </div>
            <section>
              <h2 className="text-2xl font-bold text-ink mb-5">
                {t("projects.features")}
              </h2>
              <ul className="space-y-4">
                {project.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-3 text-base leading-relaxed text-ink-soft"
                  >
                    <Check
                      aria-hidden="true"
                      className="h-5 w-5 text-primary mt-1 shrink-0"
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </ScrollReveal>

        {children.length > 0 && (
          <section
            id="apps"
            className="scroll-mt-8 border-t border-ink/15 pt-10 sm:pt-14 mb-16"
          >
            <ScrollReveal>
              <h2 className="text-3xl sm:text-4xl font-bold text-ink mb-4">
                {t("projects.subprojects")}
              </h2>
              <p className="text-lg text-ink-soft mb-10 max-w-xl">
                {t("projects.subprojectsDescription")}
              </p>
            </ScrollReveal>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12">
              {children.map((child) => {
                const descendants = projects.filter(
                  (item) => item.parentId === child.id,
                );
                return (
                  <ScrollReveal key={child.id}>
                    <HomeProjectCard
                      project={child}
                      lang={lang}
                      ctaLabel={t("projects.exploreProject")}
                      previewProjects={descendants}
                      showPreview={project.kind !== "collection"}
                      sizes="(min-width: 1280px) 560px, (min-width: 768px) 50vw, 100vw"
                    />
                    {descendants.length > 0 && (
                      <ul className="flex flex-wrap gap-x-5 gap-y-2 mt-5 pt-4 border-t border-ink/10">
                        {descendants.map((item) => (
                          <li key={item.id}>
                            <Link
                              href={`/${lang}/projects/${item.slug}`}
                              className="inline-flex min-h-10 items-center text-sm text-ink-soft hover:text-primary underline decoration-ink/20 underline-offset-4 transition-colors"
                            >
                              {item.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </ScrollReveal>
                );
              })}
            </div>
          </section>
        )}

        {siblings.length > 0 && (
          <section className="mb-12 border-t border-ink/15 pt-8">
            <h2 className="text-xl font-bold mb-4">
              {t("projects.siblingProjects")}
            </h2>
            <ul className="flex flex-wrap gap-x-7 gap-y-2">
              {siblings.map((sibling) => (
                <li key={sibling.id}>
                  <Link
                    href={`/${lang}/projects/${sibling.slug}`}
                    className="inline-flex min-h-11 items-center gap-2 text-base text-ink-soft hover:text-primary transition-colors"
                  >
                    <ProjectIcon icon={sibling.icon} className="h-4 w-4" />
                    {sibling.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {relatedPosts.length > 0 && (
          <section className="mb-12 border-t border-ink/15 pt-8">
            <h2 className="text-xl font-bold mb-4">
              {t("projects.relatedPosts")}
            </h2>
            <ul className="space-y-3">
              {relatedPosts.map((post) => (
                <li key={post.slug}>
                  <Link
                    href={`/${lang}/blog/${post.slug}`}
                    className="inline-flex min-h-11 items-center text-primary underline underline-offset-4"
                  >
                    {lang === "he" && post.titleHe ? post.titleHe : post.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <Link
          href={`/${lang}/projects`}
          className="inline-flex min-h-11 items-center text-sm font-bold text-ink underline underline-offset-4 decoration-ink/25 hover:text-primary transition-colors"
        >
          {t("projects.backToProjects")}
        </Link>
      </div>
    </div>
  );
}
