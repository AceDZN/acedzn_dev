// Run against a production build with no browser or client-side JavaScript.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const output = ".next/server/app";
const sitemap = await readFile(output + "/sitemap.xml.body", "utf8");
const paths = new Set(Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), match => new URL(match[1]).pathname));
const rooms = ["", "/projects", "/archive", "/resume", "/notes", "/contact"];
let checked = 0;

for (const lang of ["en", "he"]) {
  for (const room of rooms) assert(paths.has("/" + lang + room), "Missing room " + lang + room);
  const prefix = "/" + lang;
  for (const path of paths) {
    if (!path.startsWith(prefix) || path.includes("/blog") || path.endsWith("/cv")) continue;
    const html = (await readFile(output + path + ".html", "utf8")).replace(/<script\b[^>]*>[^]*?<\/script>/g, "");
    assert(html.includes(`<html lang="${lang}" dir="${lang === "he" ? "rtl" : "ltr"}"`), path);
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
    assert.equal(new URL(canonical).pathname, path);
    assert.match(html, /<h1\b[^>]*>[^]+?<\/h1>/, path);
    const section = path.split("/")[2];
    if (section === "projects") {
      assert(html.includes('data-book="true"'), path);
      if (path.endsWith("/details")) assert(html.includes("<li>"), "Missing project features at " + path);
    } else if (section) {
      assert(html.includes(`data-room="${section}"`), path);
    } else {
      assert(html.includes("data-explore"), path);
    }
    const nav = html.match(/<nav\b[^>]*id="lab-nav"[^>]*>([^]*?)<\/nav>/)?.[1];
    for (const room of rooms) assert(nav?.includes(`href="${prefix + room}"`), path + " → " + room);
    for (const [, link] of html.matchAll(/<a\b[^>]* href="([^"]+)"/g)) {
      assert(!link.startsWith("#"), path + " → " + link);
      if (/^\/(en|he)(\/|$)/.test(link)) assert(paths.has(link), path + " → " + link);
    }
    checked++;
  }
}
console.log(`Verified static content, navigation and canonical URLs for ${checked} portfolio pages.`);
