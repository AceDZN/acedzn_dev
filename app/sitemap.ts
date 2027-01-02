import type { MetadataRoute } from "next";
import { MAIN_APP_URL } from "@/lib/constants";
import { getAllProjectSlugs } from "@/lib/projects";
import { getAllPosts } from "@/lib/blog";
import { languages } from "@/lib/seo";
import { href, portfolioPaths } from "./[lang]/lab/paths";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getAllPosts();
  const paths = [...portfolioPaths(await getAllProjectSlugs(), posts.map(post => post.slug)), "cv", "lava", "red-alert"];
  // Only the notes carry a date that somebody keeps up to date.
  const dates = new Map(posts.map(post => ["notes/" + post.slug, post.date]));
  return [false, true].flatMap(he => paths.map(path => ({
    url: MAIN_APP_URL + href(he, path),
    lastModified: dates.get(path),
    alternates: { languages: languages(path) },
  })));
}
