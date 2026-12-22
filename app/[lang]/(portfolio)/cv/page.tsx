import Link from "next/link";
import { Download, ExternalLink, Mail } from "lucide-react";
import type { Metadata } from "next";
import { getDictionary } from "@/lib/dictionary";
import { createTranslator } from "@/lib/i18n";
import { getCv, hasCvPdf } from "@/lib/cv";
import { MAIN_APP_URL } from "@/lib/constants";
import { CvDocument } from "./document";
import styles from "./cv.module.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const cv = await getCv();
  const title = `${cv.name} CV`;

  return {
    title,
    description: cv.summary,
    alternates: {
      canonical: `${MAIN_APP_URL}/${lang}/cv`,
      languages: {
        en: `${MAIN_APP_URL}/en/cv`,
        he: `${MAIN_APP_URL}/he/cv`,
      },
    },
    openGraph: {
      title,
      description: cv.headline,
      type: "profile",
    },
  };
}

export default async function CvPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang as "en" | "he");
  const t = createTranslator(dict);
  const cv = await getCv();
  const showPdf = hasCvPdf(cv);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${MAIN_APP_URL}/${lang}/cv`,
    mainEntity: {
      "@type": "Person",
      name: cv.name,
      jobTitle: cv.jobTitle,
      description: cv.summary,
      email: `mailto:${cv.email}`,
      url: MAIN_APP_URL,
      sameAs: [cv.linkedin],
      worksFor: { "@type": "Organization", name: "TinyTap" },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Hod HaSharon",
        addressCountry: "IL",
      },
      knowsLanguage: ["he", "en"],
      knowsAbout: cv.skills.flatMap((group) => group.items),
    },
  };

  return (
    <div className={styles.document}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {lang !== "en" && (
        <p className="mb-5 text-sm text-ink-soft font-sans print:hidden">
          {t("cv.englishOnly")}
        </p>
      )}

      <CvDocument cv={cv}>
        <div className={styles.actions}>
          {showPdf && (
            <a href={cv.pdf} lang={lang} dir="auto" download>
              <Download />
              {t("cv.downloadPdf")}
            </a>
          )}
          <a href={`mailto:${cv.email}`}>
            <Mail />
            {cv.email}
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
