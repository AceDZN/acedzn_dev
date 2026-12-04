import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/projects";
import { ProjectIcon } from "./project-icon";

export function HomeProjectCard({
  project,
  lang,
  ctaLabel,
  previewProjects = [],
  sizes = "(min-width: 1152px) 350px, (min-width: 768px) 33vw, 100vw",
  showPreview = true,
}: {
  project: Project;
  lang: string;
  ctaLabel: string;
  previewProjects?: Project[];
  sizes?: string;
  showPreview?: boolean;
}) {
  return (
    <article className="group">
      <Link
        href={`/${lang}/projects/${project.slug}`}
        className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
      >
        {showPreview && (
          <div
            className={`relative aspect-[8/5] overflow-hidden rounded-xl bg-gradient-to-br ${project.color} mb-5 flex items-center justify-center`}
          >
            {project.image ? (
              <Image
                src={project.image}
                alt=""
                fill
                sizes={sizes}
                className="object-cover object-top transition-transform duration-700 motion-safe:group-hover:scale-[1.03]"
              />
            ) : previewProjects.length > 0 ? (
              <div
                className="grid h-full w-full grid-cols-2 gap-1 bg-ink/5"
                aria-hidden="true"
              >
                {previewProjects.slice(0, 4).map(
                  (preview) =>
                    preview.image && (
                      <div key={preview.id} className="relative min-h-0">
                        <Image
                          src={preview.image}
                          alt=""
                          fill
                          sizes="(min-width: 1152px) 280px, (min-width: 768px) 25vw, 50vw"
                          className="object-cover"
                        />
                      </div>
                    ),
                )}
              </div>
            ) : (
              <ProjectIcon
                icon={project.icon}
                className="h-12 w-12 text-white"
              />
            )}
          </div>
        )}
        <h3 className="text-2xl font-bold text-ink mb-2 group-hover:text-primary transition-colors">
          {project.name}
        </h3>
        <p className="text-base text-ink-soft leading-relaxed mb-4">
          {project.description}
        </p>
        <span className="text-sm font-bold text-primary underline underline-offset-4 decoration-primary/30">
          {ctaLabel}
        </span>
      </Link>
    </article>
  );
}
