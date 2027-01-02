import { rooms } from "./rooms";

// Order matches the employer controls on the physical cartridge rack.
export const employers = [
  "tinytap", "workbook", "wibbitz", "magisto", "initial-rewards",
  "modlin", "acedesigns", "hlc", "creoscitex",
];
export const cartridges = ["workbook", "fuzzbox", "tapecut", "goeddy"];
export const hasCartridge = (slug: string) => cartridges.includes(slug);

// Keep prerendering, the sitemap and legacy bookmark validation in sync.
export function portfolioPaths(slugs: string[], articles: string[] = []) {
  return [
    "", ...rooms, "projects", "arcade", "archive/bikoreshet",
    ...employers.map(name => "resume/" + name),
    ...articles.map(name => "notes/" + name),
    ...slugs.map(slug => "projects/" + slug),
    ...slugs.filter(hasCartridge).map(slug => "projects/" + slug + "/details"),
    ...(slugs.includes("workbook") ? ["projects/workbook/network"] : []),
  ];
}

// Games with a page of their own. The safe room is "mamad" everywhere but in its
// address: saved stickers carry that name.
export const gamePages = { lava: "lava", mamad: "red-alert" };

export function href(he: boolean, path = "") {
  return (he ? "/he" : "/en") + (path ? "/" + path : "");
}
