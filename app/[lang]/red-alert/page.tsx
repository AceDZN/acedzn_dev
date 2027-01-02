import type { Metadata } from "next";
import { JsonLd, breadcrumbs, gameSchema } from "@/lib/schema";
import { pageMetadata } from "@/lib/seo";
import { MamadDoor } from "./mamad-door";

type Props = { params: Promise<{ lang: string }> };

const copy = (he: boolean) => he ? {
  title: "צבע אדום: משחק הקלדה מהממ״ד", heading: "צבע אדום",
  description: "שתיים וחצי בלילה, אזעקה, ולפטופ טעון. אלכס סינדלובסקי רץ לממ״ד וממשיך לפתח. כמה קוד תספיקו לדחוף בין הבומים עד שמותר לצאת? משחקים ישירות בדפדפן.",
} : {
  title: "Red Alert: A Typing Game From the Safe Room", heading: "Red Alert",
  description: "It is 2:30 AM, the sirens are on, and the laptop is charged. Alex Sindalovsky runs to the safe room and keeps building. How much can you ship between booms before the all-clear?",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const he = (await params).lang === "he";
  return pageMetadata({ he, route: "red-alert", ...copy(he) });
}

// Outside the portfolio layout, like the other game with a page of its own.
export default async function Page({ params }: Props) {
  const he = (await params).lang === "he", { heading, description } = copy(he);
  return <>
    <JsonLd graph={[breadcrumbs(he, [{ name: he ? "ארקייד" : "Arcade", route: "arcade" }, { name: heading, route: "red-alert" }]), gameSchema(he, heading, description, "red-alert", he ? "הקלדה" : "Typing")]} />
    <MamadDoor he={he} title={heading} about={description} />
  </>;
}
