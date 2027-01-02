import "server-only";
import { getPostBySlug } from "@/lib/blog";
import { getCv } from "@/lib/cv";
import { getAllProjects, getProjectAncestors, getProjectBySlug } from "@/lib/projects";
import { breadcrumbs, noteSchema, projectSchema, type Crumb } from "@/lib/schema";
import { summary } from "@/lib/seo";
import { companyName } from "../lab/company-name";
import { employers } from "../lab/paths";

type Info = {
  title: string;
  heading: string;
  description: string;
  article?: { date: string; tags: string[] };
  draft?: boolean;
  schema: object[];
};

type Copy = { name: string; title: string; description: string };
const copy: Record<string, { en: Copy; he: Copy }> = {
  projects: {
    en: { name: "Projects", title: "Projects: AI, EdTech and Audio Apps", description: "Learning apps, audio tools and AI experiments by Alex Sindalovsky, including GoEddy, Workbook, Tapecut and FuzzBox. Try the demos and see how each was built." },
    he: { name: "פרויקטים", title: "פרויקטים: אפליקציות AI, חינוך ואודיו", description: "יישומי למידה, כלי אודיו וניסויים בבינה מלאכותית של אלכס סינדלובסקי, ובהם GoEddy, החוברת, Tapecut ו־FuzzBox. אפשר לנסות את ההדגמות ולראות איך כל אחד נבנה." },
  },
  arcade: {
    en: { name: "Arcade", title: "Arcade: Seven Browser Games and Hidden Stickers", description: "Seven small browser games and 16 hidden stickers in Alex Sindalovsky’s lab. Squash bugs, tune a radio, battle a legendary Pokémon or run from the lava." },
    he: { name: "ארקייד", title: "ארקייד: שבעה משחקי דפדפן ומדבקות נסתרות", description: "שבעה משחקים קטנים ו־16 מדבקות נסתרות במעבדה של אלכס סינדלובסקי. מוחצים באגים, מכוונים רדיו, נלחמים בפוקימון אגדי או בורחים מהלבה." },
  },
  archive: {
    en: { name: "Time Capsule", title: "Time Capsule: 20+ Years of Web Projects", description: "20+ years of building for the web. Videos of 22 projects by Alex Sindalovsky from 2005 to 2016, playing on an old CRT television." },
    he: { name: "קפסולת זמן", title: "קפסולת זמן: יותר מ־20 שנות פיתוח לרשת", description: "יותר מ־20 שנות פיתוח לרשת. סרטונים של 22 פרויקטים של אלכס סינדלובסקי מהשנים 2005 עד 2016, על מסך טלוויזיה ישנה." },
  },
  resume: {
    en: { name: "Resume", title: "Alex Sindalovsky’s Resume and Career Timeline", description: "Alex Sindalovsky’s career timeline, from UI designer in 2002 to VP R&D at TinyTap. 20+ years of engineering and 10+ years of leading teams." },
    he: { name: "קורות חיים", title: "אלכס סינדלובסקי: קורות חיים וציר זמן", description: "ציר הזמן המקצועי של אלכס סינדלובסקי, ממעצב ממשקים ב־2002 ועד סמנכ״ל פיתוח ב־TinyTap. יותר מ־20 שנות פיתוח ויותר מעשור של ניהול צוותים." },
  },
  notes: {
    en: { name: "Notes", title: "Notes on AI Leadership and Engineering", description: "Alex Sindalovsky on leading AI adoption: who should build the agents, when they can act without approval, and what happens to the team around them." },
    he: { name: "רשימות", title: "רשימות על הובלת AI וצוותי פיתוח", description: "אלכס סינדלובסקי על הובלת AI בחברה: מי צריך לבנות את הסוכנים, מתי הם יכולים לפעול בלי אישור ומה קורה לצוות שסביבם." },
  },
  contact: {
    en: { name: "Contact", title: "Contact Alex Sindalovsky", description: "Get in touch with Alex Sindalovsky about a project, a role or a collaboration. Send a message from the site or write directly by email." },
    he: { name: "צרו קשר", title: "יצירת קשר עם אלכס סינדלובסקי", description: "יצירת קשר עם אלכס סינדלובסקי לגבי פרויקט, תפקיד או שיתוף פעולה. אפשר לשלוח הודעה מהאתר או לכתוב ישירות במייל." },
  },
};

/** What a page is called and about. Its metadata, structured data and share image all follow this. */
export async function pageInfo(he: boolean, [section, slug, view]: string[]): Promise<Info | undefined> {
  const lang = he ? "he" : "en";
  const room = Object.hasOwn(copy, section) ? copy[section][lang] : undefined;
  if (!room) return;
  const crumbs: Crumb[] = [{ name: room.name, route: section }];
  const page = (info: Omit<Info, "schema">, ...schema: object[]): Info => ({ ...info, schema: [breadcrumbs(he, crumbs), ...schema] });
  if (!slug) return page({ ...room, heading: room.title });

  if (section === "projects") {
    const project = await getProjectBySlug(slug, lang);
    if (!project) return;
    const { name } = project, route = "projects/" + slug;
    for (const one of [...getProjectAncestors(project, await getAllProjects(lang)), project]) crumbs.push({ name: one.name, route: "projects/" + one.slug });
    if (view === "network") {
      crumbs.push({ name: he ? "יישומים" : "Apps", route: route + "/network" });
      const title = he ? "יישומי החוברת: תרגול, הכתבות ומשחקים" : "Workbook Apps: Practice, Dictation and Games";
      return page({ title, heading: title, description: he
        ? "כל היישומים של החוברת במקום אחד: דפי תרגול, הכתבות, הקלדה עיוורת, מחוללי משחקים ומשחקי תלת־ממד במתמטיקה, במדעים, בגאוגרפיה ובאנגלית."
        : "Every app in the Workbook learning network: practice pages, dictation, touch typing, game generators and 3D games for math, science, geography and English." });
    }
    if (view === "details") {
      crumbs.push({ name: he ? "פרטי הפרויקט" : "Full details", route: route + "/details" });
      const title = name + (he ? ": תכונות וטכנולוגיות" : ": Features and Tech Stack");
      return page({ title, heading: title, description: summary(project.longDescription) }, projectSchema(he, project));
    }
    return page({ title: project.seoTitle, heading: project.seoTitle, description: summary(project.description) }, projectSchema(he, project));
  }

  if (section === "notes") {
    const post = await getPostBySlug(slug);
    if (!post) return;
    const title = he && post.titleHe ? post.titleHe : post.title;
    const info = { title, heading: title, description: summary(he && post.excerptHe ? post.excerptHe : post.excerpt, 175) };
    crumbs.push({ name: title, route: "notes/" + slug });
    return post.published
      ? page({ ...info, article: { date: post.date, tags: post.tags } }, noteSchema(he, post))
      : page({ ...info, draft: true });
  }

  if (section === "resume") {
    const job = (await getCv(lang)).experience[employers.indexOf(slug)];
    if (!job) return;
    const company = companyName(job.company, he), role = job.roles[0];
    crumbs.push({ name: company, route: "resume/" + slug });
    const title = he ? `אלכס סינדלובסקי · ${company}` : `Alex Sindalovsky at ${company}`;
    const years = `${role.start.slice(-4)} ${he ? "עד" : "to"} ${role.end !== "Present" ? role.end.slice(-4) : he ? "היום" : "present"}`;
    return page({ title, heading: title, description: summary(`${role.title}, ${years}. ${role.highlights[0]}`) });
  }

  if (section === "archive") {
    const name = he ? "ביקורשת" : "Bikoreshet";
    crumbs.push({ name, route: "archive/" + slug });
    const title = name + (he ? ": חדשות טכנולוגיה, מדריכים ופורטנייט" : ": Tech News, Tutorials and Fortnite");
    return page({ title, heading: title, description: he
      ? "33 שידורים מערוץ ביקורשת של אלכס סינדלובסקי: חדשות טכנולוגיה, מדריכים ואירועי פורטנייט, מסודרים לפי נושא."
      : "33 broadcasts from Alex Sindalovsky’s Bikoreshet channel: tech news, tutorials and Fortnite events, grouped by topic." });
  }
}
