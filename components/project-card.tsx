import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/projects";
import type { Dictionary } from "@/lib/i18n";
import { createTranslator } from "@/lib/i18n";
import { ProjectIcon } from "./project-icon";

export function ProjectCard({
  project,
  lang,
  dictionary,
  subprojects = [],
  allProjects = [],
  priority = false,
}: {
  project: Project;
  lang: string;
  dictionary: Dictionary;
  subprojects?: Project[];
  allProjects?: Project[];
  priority?: boolean;
}) {
  const t = createTranslator(dictionary);
  const href = `/${lang}/projects/${project.slug}`;

  return (
    <article
      id={project.slug}
      className="group scroll-mt-8 border-t border-ink/15 py-8 sm:py-12"
    >
      <div className="grid gap-7 md:grid-cols-[1.15fr_1fr] md:gap-12 items-center">
        <div className="md:sticky md:top-8 md:self-start">
          <Link
            href={href}
            aria-label={`${t("projects.details")}: ${project.name}`}
            className="relative block aspect-[8/5] overflow-hidden rounded-xl bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            {project.image ? (
              <Image
                src={project.image}
                alt={`${project.name} — ${t("projects.preview")}`}
                fill
                sizes="(min-width: 1152px) 570px, (min-width: 768px) 50vw, 100vw"
                priority={priority}
                className="object-cover object-top transition-transform duration-700 motion-safe:group-hover:scale-[1.025]"
              />
            ) : (
              <div
                className={`flex h-full items-center justify-center bg-gradient-to-br ${project.color}`}
              >
                <ProjectIcon
                  icon={project.icon}
                  className="h-20 w-20 text-white"
                />
              </div>
            )}
          </Link>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft mb-3">
            <span className="font-mono text-primary">
              {t(`projects.categories.${project.category}`)}
            </span>
            <span aria-hidden="true">/</span>
            <span>{t(`projects.kinds.${project.kind}`)}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
            <Link href={href} className="hover:text-primary transition-colors">
              {project.name}
            </Link>
          </h2>
          <p className="text-base sm:text-lg leading-relaxed text-ink-soft max-w-lg">
            {project.description}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mt-6">
            <Link
              href={href}
              className="inline-flex min-h-11 items-center rounded-lg bg-ink px-5 text-sm font-bold text-background hover:bg-primary transition-colors"
            >
              {t(
                project.kind === "app"
                  ? "projects.exploreProject"
                  : "projects.exploreNetwork",
              )}
            </Link>
            {project.url && (
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center text-sm font-bold text-ink underline underline-offset-4 decoration-ink/25 hover:decoration-primary hover:text-primary transition-colors"
              >
                {t("projects.visitSite")}
              </a>
            )}
          </div>
          {subprojects.length > 0 && (
            <div className="mt-8">
              <h3 className="text-sm font-bold text-ink-soft mb-3">
                {t("projects.inThisNetwork")}
              </h3>
              <ul className="divide-y divide-ink/10">
                {subprojects.map((child) => {
                  const descendants = allProjects.filter(
                    (item) => item.parentId === child.id,
                  );
                  return (
                    <li key={child.id} className="py-3">
                      <Link
                        href={`/${lang}/projects/${child.slug}`}
                        className="flex min-h-9 items-center gap-3 font-bold hover:text-primary transition-colors"
                      >
                        <ProjectIcon
                          icon={child.icon}
                          className="h-4 w-4 shrink-0 text-primary"
                        />
                        {child.name}
                        {descendants.length > 0 && (
                          <span className="ms-auto text-sm font-normal text-ink-soft">
                            {descendants.length} {t("projects.apps")}
                          </span>
                        )}
                      </Link>
                      {descendants.length > 0 && (
                        <ul className="ms-7 mt-2 flex flex-wrap gap-x-4 gap-y-1">
                          {descendants.map((descendant) => (
                            <li key={descendant.id}>
                              <Link
                                href={`/${lang}/projects/${descendant.slug}`}
                                className="inline-flex min-h-10 items-center text-sm text-ink-soft hover:text-primary underline decoration-ink/20 underline-offset-4 transition-colors"
                              >
                                {descendant.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
