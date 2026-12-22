import { rooms } from "./rooms";

// Order matches the employer controls on the physical cartridge rack.
export const employers = [
  "tinytap", "workbook", "wibbitz", "magisto", "initial-rewards",
  "modlin", "acedesigns", "hlc", "creoscitex",
];
// Reading order also determines the pin positions on the physical board.
export const notes = ["ai-at-work", "context-engineering", "federated-mcp", "agent-pipelines"];
export const series = [
  {
    title: "Leading the rollout", titleHe: "הטמעת AI בצוות",
    slugs: ["second-demo", "department-of-one", "morning-brief", "missing-tickets", "next-model"],
  },
  {
    title: "Inside a software factory", titleHe: "איך עובד מפעל תוכנה",
    slugs: ["three-green-branches", "merge-button", "third-retry", "unseen-exam", "delete-a-rule"],
  },
  {
    title: "Running agents in production", titleHe: "סוכנים בסביבת ייצור",
    slugs: ["manager-model", "save-a-seat", "closed-without-merge", "approval-card", "one-more-time"],
  },
];
export const essays = series.flatMap(group => group.slugs);
export const chapters = ["ai-lead", ...notes, ...essays, "procedural-ik", "hello-world"];
export const cartridges = ["workbook", "fuzzbox", "tapecut", "goeddy"];
export const hasCartridge = (slug: string) => cartridges.includes(slug);

// Keep prerendering, the sitemap and legacy bookmark validation in sync.
export function portfolioPaths(slugs: string[], articles: string[] = chapters) {
  return [
    "", ...rooms, "projects", "archive/bikoreshet",
    ...employers.map(name => "resume/" + name),
    ...articles.map(name => "notes/" + name),
    ...slugs.map(slug => "projects/" + slug),
    ...slugs.filter(hasCartridge).map(slug => "projects/" + slug + "/details"),
    ...(slugs.includes("workbook") ? ["projects/workbook/network"] : []),
  ];
}

export function href(he: boolean, path = "") {
  return (he ? "/he" : "/en") + (path ? "/" + path : "");
}
