import type { MetadataRoute } from "next";
import { MAIN_APP_URL } from "@/lib/constants";
import { getAllProjectSlugs } from "@/lib/projects";
import { getAllPosts } from "@/lib/blog";
import { href, portfolioPaths } from "./[lang]/lab/paths";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = [
    ...portfolioPaths(await getAllProjectSlugs()), "cv", "blog",
    ...(await getAllPosts()).map(post => "blog/" + post.slug),
  ];
  return [false, true].flatMap(he => paths.map(path => ({
    url: MAIN_APP_URL + href(he, path),
    alternates: { languages: {
      en: MAIN_APP_URL + href(false, path),
      he: MAIN_APP_URL + href(true, path),
    } },
  })));
}
