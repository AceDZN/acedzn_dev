import "server-only";
import fs from "fs";
import path from "path";

export interface BlogContentBlock {
  type: "paragraph" | "heading" | "code" | "image" | "quote" | "list" | "embed";
  content?: string;
  level?: number;
  language?: string;
  src?: string;
  alt?: string;
  caption?: string;
  author?: string;
  items?: string[];
  ordered?: boolean;
  platform?: "twitter" | "linkedin";
  embedUrl?: string;
  embedId?: string;
}

interface Note {
  id: string;
  slug: string;
  title: string;
  titleHe?: string;
  tags: string[];
  excerpt: string;
  excerptHe?: string;
  content: BlogContentBlock[];
  contentHe?: BlogContentBlock[];
  sources?: { title: string; url: string }[];
}

export type BlogPost = Note & {
  published: true;
  date: string;
  readTime: number;
};

export type WritingBrief = Note & { published: false };

const BLOG_DIR = path.join(process.cwd(), "data", "blog");

function readNotes(): (BlogPost | WritingBrief)[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs.readdirSync(BLOG_DIR)
    .filter(file => file.endsWith(".json"))
    .map(file => JSON.parse(fs.readFileSync(path.join(BLOG_DIR, file), "utf8")));
}

export async function getAllPosts(): Promise<BlogPost[]> {
  return readNotes()
    .filter(post => post.published === true)
    // A post without a valid date goes last.
    .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
}

// Only a direct URL on the development server can preview a writing brief.
export async function getPostBySlug(slug: string) {
  return readNotes().find(post => post.slug === slug &&
    (post.published === true || process.env.NODE_ENV === "development"));
}

export async function getPostsByTag(tag: string): Promise<BlogPost[]> {
  const posts = await getAllPosts();
  return posts.filter((p) => p.tags.includes(tag));
}

export async function getAllTags(): Promise<string[]> {
  const posts = await getAllPosts();
  const tagSet = new Set<string>();
  posts.forEach((p) => p.tags.forEach((t) => tagSet.add(t)));
  return Array.from(tagSet).sort();
}
