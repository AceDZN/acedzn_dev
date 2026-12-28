import type { Metadata } from "next";
import { JsonLd, breadcrumbs, gameSchema } from "@/lib/schema";
import { pageMetadata } from "@/lib/seo";
import { LavaDoor } from "./lava-door";

type Props = { params: Promise<{ lang: string }> };

const copy = (he: boolean) => he ? {
  title: "הרצפה היא לבה: משחק תלת־ממד בדפדפן", heading: "הרצפה היא לבה",
  description: "הרצפה במעבדה של אלכס סינדלובסקי נסדקת. קפצו, דאו, התנדנדו וגלשו מעל הלבה בחמישה שלבים, מהשולחן ועד החור השחור. משחקים ישירות בדפדפן.",
} : {
  title: "The Floor Is Lava: 3D Browser Game", heading: "The Floor Is Lava",
  description: "The floor of Alex Sindalovsky’s lab just cracked open. Jump, glide, swing and surf over the lava through five levels, from the desk to a black hole.",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const he = (await params).lang === "he";
  return pageMetadata({ he, route: "lava", ...copy(he) });
}

// Outside the portfolio layout on purpose: the desk scene shuts down before
// this one starts, and nothing here is part of the homepage.
export default async function Page({ params }: Props) {
  const he = (await params).lang === "he", { heading, description } = copy(he);
  return <>
    <JsonLd graph={[breadcrumbs(he, [{ name: he ? "ארקייד" : "Arcade", route: "arcade" }, { name: heading, route: "lava" }]), gameSchema(he, heading, description)]} />
    <LavaDoor he={he} title={heading} about={description} />
  </>;
}
