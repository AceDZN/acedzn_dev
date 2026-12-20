import localFont from "next/font/local";
import { getDictionary } from "@/lib/dictionary";
import { createTranslator } from "@/lib/i18n";
import { getAllProjects } from "@/lib/projects";
import { getCv } from "@/lib/cv";
import { Lab } from "./lab";

const geist = localFont({ src: "../../fonts/GeistVF.woff", weight: "100 900" });

export const metadata = {
  title: "Alex’s Engineering Lab",
  robots: { index: false },
};

export default async function LabPage({ params }: PageProps<"/[lang]/lab">) {
  const { lang } = await params;
  const locale = lang === "he" ? "he" : "en";
  const [dict, projects, cv] = await Promise.all([
    getDictionary(locale), getAllProjects(locale), getCv(),
  ]);
  const t = createTranslator(dict);
  const pillars = ["webDev", "techLead", "edtech", "ai"].map((key) => ({
    title: t(`pillars.${key}.title`),
    description: t(`pillars.${key}.description`),
  }));
  return (
    <Lab
      font={geist.className}
      locale={locale}
      pdf={cv.pdf}
      cvData={cv}
      contact={t("contact.email")}
      title={`${t("hero.headlineLead")} ${t("hero.headlineAccent")}.`}
      bio={t("hero.bio")}
      pillars={pillars}
      network={projects.filter(({ parentId }) => parentId).map(({ slug, name }) => ({ slug, name }))}
      projects={projects.filter(({ parentId }) => !parentId).map(({ slug, name, description, url, technologies, status }) => ({ slug, name, description, url, technologies, status }))}
    />
  );
}
