import Link from "next/link";
import { Download, ExternalLink, Mail } from "lucide-react";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/dictionary";
import { createTranslator } from "@/lib/i18n";
import { getCv, hasCvPdf } from "@/lib/cv";
import { JsonLd, breadcrumbs, profileSchema } from "@/lib/schema";
import { pageMetadata } from "@/lib/seo";
import { CvDocument } from "./document";
import styles from "./cv.module.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const cv = await getCv(lang);
  const he = lang === "he";
  return pageMetadata({
    he, route: "cv", type: "profile",
    title: he ? `${cv.name}: קורות חיים, ${cv.jobTitle}` : `${cv.name} CV: ${cv.jobTitle}`,
    heading: he ? `${cv.name}: קורות חיים` : `${cv.name} CV`,
    description: he
      ? "קורות החיים של אלכס סינדלובסקי, סמנכ״ל הפיתוח של TinyTap. יותר מ־20 שנות פיתוח תוכנה, יותר מעשור של ניהול צוותים, סוכני AI, React ו־Next.js."
      : "The CV of Alex Sindalovsky, VP R&D at TinyTap. 20+ years of building software, 10+ years of leading teams, AI agents, LLM systems, React and Next.js.",
  });
}

export default async function CvPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang as "en" | "he");
  const t = createTranslator(dict);
  const cv = await getCv(lang);
  const showPdf = hasCvPdf(cv), he = lang === "he";

  return (
    <div className={styles.document}>
      <JsonLd graph={[breadcrumbs(he, [{ name: he ? "קורות חיים" : "CV", route: "cv" }]), profileSchema(he, cv)]} />

      <CvDocument cv={cv} he={he}>
        <div className={styles.actions}>
          {showPdf && (
            <a href={cv.pdf} lang={lang} dir="auto" download>
              <Download />
              {t("cv.downloadPdf")}
            </a>
          )}
          <a href={`mailto:${cv.email}`}>
            <Mail />
            <bdi>{cv.email}</bdi>
          </a>
          <Link
            href={cv.linkedin}
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
            <ExternalLink />
          </Link>
        </div>
      </CvDocument>
    </div>
  );
}
