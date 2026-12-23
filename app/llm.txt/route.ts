import { hasCartridge } from "../[lang]/lab/paths";
import { NextResponse } from "next/server";
import { getCv } from "../../lib/cv";
import { getAllProjects, getProjectAncestors } from "../../lib/projects";

export async function GET() {
  const [cv, projects] = await Promise.all([getCv(), getAllProjects("en")]);
  const projectDirectory = projects
    .map((project) => {
      const hierarchy = [
        ...getProjectAncestors(project, projects).map((parent) => parent.name),
        project.name,
      ].join(" / ");
      return `- ${hierarchy}: ${project.description}\n  Details: https://www.acedzn.dev/en/projects/${project.slug}${hasCartridge(project.slug) ? "/details" : ""}${project.url ? `\n  Website: ${project.url}` : ""}`;
    })
    .join("\n\n");

  const experience = cv.experience
    .map((job) => {
      const roles = job.roles
        .map(
          (role) =>
            `#### ${role.title} (${role.start} - ${role.end})\n\n` +
            role.highlights.map((h) => `- ${h}`).join("\n"),
        )
        .join("\n\n");
      return `### ${[job.company, job.location].filter(Boolean).join(", ")} (${job.start} - ${job.end})\n\n${roles}` +
        (job.tech ? "\n\n" + job.tech.join(", ") : "");
    })
    .join("\n\n");

  const content = `
# AceDZN — Alex Sindalovsky

Personal portfolio of Alex Sindalovsky, featuring music apps, educational platforms, and AI projects.

## Projects

${projectDirectory}

## Structure

- /: Home page
- /en: English version
- /he: Hebrew version
- /en/archive and /en/archive/bikoreshet: Project videos and tech broadcasts
- /en/resume: Career timeline
- /en/notes: Engineering notes (coming soon)
- /en/contact: Get in touch
- /en/arcade: Browser games and hidden stickers
- /en/cv: Alex Sindalovsky's CV
- /en/projects and /he/projects: Project directory
- /en/projects/{slug} and /he/projects/{slug}: Individual projects, networks, and subprojects

## About ${cv.name}

${cv.headline}
${cv.location} | ${cv.email} | ${cv.linkedin}

${cv.summary}

### Skills

${cv.skills.map((group) => `- ${group.label}: ${group.items.join(", ")}`).join("\n")}

## Experience

${experience}

## Education & Certifications

${cv.education.map((item) => `- ${item}`).join("\n")}

## Languages

${cv.languages.map((item) => `- ${item}`).join("\n")}

## Contact

For more information, visit https://www.acedzn.dev
  `.trim();

  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
