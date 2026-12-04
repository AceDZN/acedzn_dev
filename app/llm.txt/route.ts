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
      return `- ${hierarchy}: ${project.description}\n  Details: https://www.acedzn.dev/en/projects/${project.slug}${project.url ? `\n  Website: ${project.url}` : ""}`;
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
      return `### ${job.company}, ${job.location} (${job.start} - ${job.end})\n\n${roles}`;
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

### Earlier

${cv.earlier.map((job) => `- ${job.company}, ${job.title} (${job.period})`).join("\n")}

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
