import type { Metadata } from "next";
import { PostHogProvider } from "@/lib/analytics/posthog-provider";

import { notFound } from "next/navigation";
import { MAIN_APP_URL } from "@/lib/constants";
import { getLangDir } from "@/lib/i18n";
import { Alef } from "next/font/google";
import "../globals.css";

const alef = Alef({
  weight: ["400", "700"],
  subsets: ["latin", "hebrew"],
  display: "swap",
  variable: "--font-alef",
});

const getSeo = async (locale: "en" | "he") => {
  const dictionary = await import(`../../dictionaries/seo-${locale}.json`);
  return dictionary.default;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== "en" && lang !== "he") notFound();
  const seo = await getSeo(lang);
  const baseUrl = MAIN_APP_URL;

  return {
    title: {
      default: seo.title,
      template: seo.titleTemplate,
    },
    description: seo.description,
    keywords: seo.keywords
      ? seo.keywords.split(",").map((k: string) => k.trim())
      : [],
    authors: [{ name: seo.author || "Alex Sindalovsky" }],
    creator: seo.creator || "AceDZN",
    publisher: seo.publisher || "AceDZN",
    metadataBase: new URL(baseUrl),
    alternates: {
      canonical: `${baseUrl}/${lang}`,
      languages: {
        en: `${baseUrl}/en`,
        he: `${baseUrl}/he`,
      },
    },
    openGraph: {
      siteName: seo.og?.siteName || seo.title,
      title: seo.og?.title || seo.title,
      description: seo.og?.description || seo.description,
      type: "website",
      locale: seo.og?.locale || (lang === "he" ? "he_IL" : "en_US"),
      url: `${baseUrl}/${lang}`,
      images: [
        {
          url: `${baseUrl}/lab/about-wide.webp`,
          width: 1890,
          height: 995,
          alt: seo.title,
        },
      ],
    },
    twitter: {
      card: seo.twitter?.card || "summary_large_image",
      title: seo.twitter?.title || seo.title,
      description: seo.twitter?.description || seo.description,
      site: seo.twitter?.site || "@AceDZN",
      images: [`${baseUrl}/lab/about-wide.webp`],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export async function generateStaticParams() {
  return [{ lang: "en" }, { lang: "he" }];
}

function generateStructuredData(lang: string) {
  const baseUrl = MAIN_APP_URL;

  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Alex Sindalovsky",
    alternateName: "AceDZN",
    url: baseUrl,
    sameAs: [
      "https://github.com/AceDZN",
      "https://www.linkedin.com/in/alexsindalovsky/",
      "https://x.com/AceDZN",
    ],
    jobTitle: "VP R&D",
    knowsAbout: [
      "R&D Leadership",
      "AI Agents",
      "LLM Applications",
      "Model Context Protocol",
      "React",
      "Next.js",
      "TypeScript",
      "EdTech",
    ],
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "AceDZN - Alex Sindalovsky",
    url: baseUrl,
    description: "Personal portfolio and tool directory of Alex Sindalovsky",
    inLanguage: lang === "he" ? "he-IL" : "en-US",
  };

  return [personSchema, websiteSchema];
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (lang !== "en" && lang !== "he") notFound();
  const structuredData = generateStructuredData(lang);

  return (
    <html lang={lang} dir={getLangDir(lang)} className={alef.variable} data-scroll-behavior="smooth">
      <body className="font-sans flex flex-col min-h-screen">
        {structuredData.map((schema, index) => (
          <script
            key={index}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
          />
        ))}
        <PostHogProvider>{children}</PostHogProvider>
      </body>
    </html>
  );
}
