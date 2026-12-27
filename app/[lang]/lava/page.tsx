import type { Metadata } from "next";
import { href } from "../lab/paths";
import { LavaDoor } from "./lava-door";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const he = (await params).lang === "he";
  const title = he ? "הרצפה היא לבה" : "The Floor Is Lava";
  const description = he ? "הרצפה במעבדה של אלכס סינדלובסקי נסדקת. קפצו, דאו, התנדנדו וגלשו מעל הלבה, מהשולחן ועד החור השחור." : "The floor of Alex Sindalovsky’s lab just cracked open. Jump, glide, swing and surf over the lava, from the desk to a black hole.";
  return {
    title, description,
    alternates: { canonical: href(he, "lava"), languages: { en: href(false, "lava"), he: href(true, "lava") } },
    openGraph: { title, description, url: href(he, "lava") },
    twitter: { title, description },
  };
}

// Outside the portfolio layout on purpose: the desk scene shuts down before
// this one starts, and nothing here is part of the homepage.
export default async function Page({ params }: Props) {
  return <LavaDoor he={(await params).lang === "he"} />;
}
