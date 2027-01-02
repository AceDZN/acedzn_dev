import { hasCartridge, href } from "../[lang]/lab/paths";
import { getAllPosts } from "../../lib/blog";
import { MAIN_APP_URL } from "../../lib/constants";
import { getCv } from "../../lib/cv";
import { getAllProjects, getProjectAncestors } from "../../lib/projects";

// Everything here comes from files in the repository, so one copy per build will do.
export const dynamic = "force-static";

// The format is described at llmstxt.org.
export async function GET() {
  const [cv, projects, posts] = await Promise.all([getCv(), getAllProjects("en"), getAllPosts()]);
  const link = (name: string, path: string, about: string) => `- [${name}](${MAIN_APP_URL}${href(false, path)}): ${about}`;

  const projectDirectory = projects.map((project) => {
    const name = [...getProjectAncestors(project, projects), project].map((item) => item.name).join(" / ");
    return link(name, "projects/" + project.slug + (hasCartridge(project.slug) ? "/details" : ""), project.description) +
      (project.url ? ` Website: ${project.url.split("?")[0]}` : "");
  }).join("\n");

  const notes = posts.map((post) => link(post.title, "notes/" + post.slug, `${post.excerpt} (${post.date})`)).join("\n");

  const experience = cv.experience
    .map((job) => {
      const roles = job.roles
        .map(
          (role) =>
            `#### ${role.title} (${role.start} to ${role.end})\n\n` +
            role.highlights.map((h) => `- ${h}`).join("\n"),
        )
        .join("\n\n");
      return `### ${[job.company, job.location].filter(Boolean).join(", ")} (${job.start} to ${job.end})\n\n${roles}` +
        (job.tech ? "\n\nTech: " + job.tech.join(", ") : "");
    })
    .join("\n\n");

  const content = `
# Alex Sindalovsky (AceDZN)

> Alex Sindalovsky is VP R&D at TinyTap, where he leads the AI tutor GoEddy, and the founder of Workbook, a Hebrew learning platform. This is his portfolio: projects, notes on leading AI adoption, career history and browser games.

Every page is available in English under /en and in Hebrew under /he.

## About

${cv.headline}
${cv.location} | ${cv.email} | ${cv.linkedin}

${cv.summary}

## Projects

${projectDirectory}

## Notes

${notes}

## Pages

${[
    link("CV", "cv", "The full CV on one page"),
    link("Resume", "resume", "Career timeline with a page for each employer"),
    link("Projects", "projects", "All projects, with demos"),
    link("Time Capsule", "archive", "Videos of web projects from 2005 to 2016"),
    link("Bikoreshet", "archive/bikoreshet", "Tech news, tutorials and Fortnite broadcasts"),
    link("Arcade", "arcade", "Seven small browser games and 16 hidden stickers"),
    link("The Floor Is Lava", "lava", "A 3D platform game with five levels"),
    link("Red Alert", "red-alert", "A typing game set in a safe room during a siren"),
    link("Contact", "contact", "Get in touch"),
  ].join("\n")}

## Skills

${cv.skills.map((group) => `- ${group.label}: ${group.items.join(", ")}`).join("\n")}

## Experience

${experience}

## Education and certifications

${cv.education.map((item) => `- ${item}`).join("\n")}

## Languages

${cv.languages.map((item) => `- ${item}`).join("\n")}
  `.trim();

  return new Response(content + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
