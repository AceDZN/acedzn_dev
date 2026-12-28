import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllProjectSlugs } from "@/lib/projects";
import { getCv } from "@/lib/cv";
import { portfolioPaths } from "../../lab/paths";
import { getAllPosts, getPostBySlug } from "@/lib/blog";
import { JsonLd } from "@/lib/schema";
import { pageMetadata } from "@/lib/seo";
import { CvDocument } from "../cv/document";
import { Notebook } from "../../lab/notebook";
import { pageInfo } from "../page-info";

async function paths() {
  return portfolioPaths(await getAllProjectSlugs(), (await getAllPosts()).map(post => post.slug));
}

export async function generateStaticParams() {
  return (await paths()).map(path => ({
    path: path ? path.split("/") : [],
  }));
}

type Props = { params: Promise<{ lang: string; path?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, path = [] } = await params, he = lang === "he";
  if (!path.length) return {};
  const info = await pageInfo(he, path);
  if (!info) notFound();
  if (info.draft) return { title: info.title, robots: { index: false, follow: false } };
  return pageMetadata({ he, route: path.join("/"), ...info });
}

// Only the requested article travels with the route. The shared layout keeps
// the canvas and radio mounted as the server-rendered panel changes.
export default async function PortfolioPage({ params }: Props) {
  const { lang, path = [] } = await params, he = lang === "he";
  const info = path.length ? await pageInfo(he, path) : undefined;
  const schema = info && <JsonLd graph={info.schema} />;
  if (path[0] === "notes" && path.length <= 2) {
    const post = path[1] ? await getPostBySlug(path[1]) : undefined;
    if (path[1] && !post) notFound();
    return <>{schema}<Notebook he={he} post={post} posts={await getAllPosts()} /></>;
  }
  if (!(await paths()).includes(path.join("/"))) notFound();
  if (path[0] === "resume") {
    return <>{schema}<div className="hidden print:block"><CvDocument he={he} cv={await getCv(lang)} /></div></>;
  }
  return schema;
}
