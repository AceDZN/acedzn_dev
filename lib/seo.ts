import "server-only";
import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import { href } from "@/app/[lang]/lab/paths";
import { MAIN_APP_URL } from "./constants";

const size = { width: 1200, height: 630 };

/** Every page has its own card. scripts/build-share-images.mjs draws them. */
export function shareImage(he: boolean, route: string) {
  const url = `/og/${he ? "he" : "en"}/${route.replaceAll("/", "-")}.jpg`;
  // A page that was published before its card was drawn still gets a picture.
  return fs.existsSync(path.join(process.cwd(), "public", url))
    ? { url, ...size } : { url: "/lab/about-wide.webp", width: 1890, height: 995 };
}

/** The two languages of a page, with English for everybody else. */
export const languages = (route: string) => ({
  en: MAIN_APP_URL + href(false, route),
  he: MAIN_APP_URL + href(true, route),
  "x-default": MAIN_APP_URL + href(false, route),
});

/** Cuts at the end of a sentence if it can, and at a word if it cannot. */
export function summary(text: string, max = 160) {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max), stop = Math.max(...[". ", "? ", "! "].map(end => cut.lastIndexOf(end)));
  return stop > max * .45 ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(" ", max - 1)).replace(/[,;:]$/, "") + "…";
}

type Page = {
  he: boolean;
  route: string;
  /** For the browser tab and search results. */
  title: string;
  /** For shared links. */
  heading: string;
  description: string;
  type?: "website" | "profile";
  article?: { date: string; tags: string[] };
};

// Next.js replaces the layout's openGraph and twitter objects instead of merging
// them, so each page has to state the whole set.
export function pageMetadata({ he, route, title, heading, description, type = "website", article }: Page): Metadata {
  const url = MAIN_APP_URL + href(he, route), image = { ...shareImage(he, route), alt: heading };
  const shared = {
    title: heading, description, url, images: [image],
    siteName: he ? "AceDZN - אלכס סינדלובסקי" : "AceDZN - Alex Sindalovsky",
    locale: he ? "he_IL" : "en_US", alternateLocale: he ? "en_US" : "he_IL",
  };
  return {
    // The site name goes when there is no room for it in a search result.
    title: title.length > 52 ? { absolute: title } : title,
    description,
    alternates: { canonical: url, languages: languages(route) },
    openGraph: article
      ? { ...shared, type: "article", publishedTime: article.date, authors: [MAIN_APP_URL + href(he, "cv")], tags: article.tags }
      : { ...shared, type },
    twitter: { card: "summary_large_image", site: "@AceDZN", creator: "@AceDZN", title: heading, description, images: [image] },
  };
}
