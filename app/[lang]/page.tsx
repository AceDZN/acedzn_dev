import Link from "next/link";
import { getTopLevelProjects } from "@/lib/projects";
import { HomeProjectCard } from "@/components/home-project-card";
import { ScrollReveal } from "@/components/scroll-reveal";
import { createTranslator } from "@/lib/i18n";
import { getDictionary } from "../../lib/dictionary";
import { HeroCard } from "../../components/hero-card";
import { Pillars, PILLAR_ICONS } from "../../components/pillars";

const PILLAR_KEYS = [
  { key: "webDev", Icon: PILLAR_ICONS.Code },
  { key: "techLead", Icon: PILLAR_ICONS.Users },
  { key: "edtech", Icon: PILLAR_ICONS.GraduationCap },
  { key: "ai", Icon: PILLAR_ICONS.Sparkles },
] as const;

export default async function Home({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const [dict, projects] = await Promise.all([
    getDictionary(lang as "en" | "he"),
    getTopLevelProjects(lang),
  ]);
  const featured = projects.filter((project) => project.featured);
  const t = createTranslator(dict);
  const pillars = PILLAR_KEYS.map(({ key, Icon }) => ({
    title: t(`pillars.${key}.title`),
    description: t(`pillars.${key}.description`),
    Icon,
  }));

  return (
    <div id="about" className="relative">
      <HeroCard
        lang={lang}
        headlineLead={t("hero.headlineLead")}
        headlineAccent={t("hero.headlineAccent")}
        bio={t("hero.bio")}
        ctaConnect={t("hero.ctaConnect")}
        ctaWork={t("hero.ctaWork")}
        imageAlt={t("hero.imageAlt")}
      />

      <Pillars items={pillars} />

      <section
        id="work"
        className="px-6 sm:px-10 py-14 md:py-20 border-t border-border/60"
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold text-ink">
              {t("projects.selected")}
            </h2>
            <Link
              href={`/${lang}/projects`}
              className="inline-flex min-h-11 items-center text-sm font-bold text-ink underline underline-offset-4 decoration-ink/25 hover:text-primary transition-colors"
            >
              {t("projects.viewAll")}
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featured.map((project) => (
              <ScrollReveal key={project.id}>
                <HomeProjectCard
                  project={project}
                  lang={lang}
                  ctaLabel={t("projects.exploreProject")}
                />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
