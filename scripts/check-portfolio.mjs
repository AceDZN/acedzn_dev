// Run against a production build with no browser or client-side JavaScript.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const output = ".next/server/app";
const source = JSON.parse(await readFile("data/cv.json", "utf8"));
const hebrew = JSON.parse(await readFile("data/cv.he.json", "utf8"));
const escapeText = text => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("'", "&#x27;")
  .replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function checkExperience(html, job, path) {
  for (const role of job.roles) {
    for (const text of [role.title, ...role.highlights]) {
      assert(html.includes(escapeText(text)), `${path} is missing "${text}"`);
    }
  }
}

const sitemap = await readFile(output + "/sitemap.xml.body", "utf8");
const paths = new Set(Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), match => new URL(match[1]).pathname));
const rooms = ["", "/projects", "/archive", "/resume", "/notes", "/contact", "/arcade"];
let checked = 0;

for (const lang of ["en", "he"]) {
  const he = lang === "he";
  const cv = he ? { ...hebrew, experience: source.experience.map(job => {
    const local = hebrew.experience[job.company];
    assert.equal(local.roles.length, job.roles.length);
    job.roles.forEach((role, i) => assert.equal(local.roles[i].highlights.length, role.highlights.length));
    return { company: job.company, ...local };
  }) } : source;
  assert(paths.has(`/${lang}/cv`), "Missing CV for " + lang);
  for (const room of rooms) assert(paths.has("/" + lang + room), "Missing room " + lang + room);
  const prefix = "/" + lang;
  const seenEmployers = new Set();
  for (const path of paths) {
    if (!path.startsWith(prefix)) continue;
    const html = (await readFile(output + path + ".html", "utf8")).replace(/<script\b[^>]*>[^]*?<\/script>/g, "");
    assert(html.includes(`<html lang="${lang}" dir="${lang === "he" ? "rtl" : "ltr"}"`), path);
    assert(html.includes(escapeText(cv.name)), "Missing localized name at " + path);
    assert(!html.includes("קורות החיים זמינים באנגלית"), path);
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
    assert.equal(new URL(canonical).pathname, path);
    assert.match(html, /<h1\b[^>]*>[^]+?<\/h1>/, path);
    const section = path.split("/")[2];
    if (section === "cv") {
      assert(html.includes('data-cv="true"'), path);
      assert(html.includes(`<article dir="${he ? "rtl" : "ltr"}" lang="${lang}"`), path);
      assert(html.includes(he ? "ניסיון מקצועי" : "Professional Experience"), path);
      assert(html.includes(`href="${cv.pdf}"`), path);
      assert(!html.includes("data-explore"), path);
      for (const job of cv.experience) checkExperience(html, job, path);
    } else if (section === "resume" && path.startsWith(prefix + "/resume/")) {
      assert(html.includes('data-room="resume"'), path);
      // Check the open panel separately. The full print document is also in the HTML.
      const panel = html.match(/<aside\b[^>]*aria-labelledby="detail-title"[^>]*>([^]*?)<\/aside>/)?.[1];
      const job = cv.experience.find(entry => panel?.includes(escapeText(entry.company)));
      assert(job, "Missing employer panel at " + path);
      checkExperience(panel, job, path);
      seenEmployers.add(job.company);
    } else if (section === "notes") {
      assert(html.includes('data-room="notes"'), path);
      if (path === prefix + "/notes") {
        const articles = [...paths].filter(article => article.startsWith(path + "/"));
        if (!articles.length) {
          assert(html.includes('data-notes="soon"'), path);
          assert(!html.includes('href="' + path + '/'), path);
        }
        for (const article of articles) assert(html.includes('href="' + article + '"'), article);
      } else {
        const slug = path.split("/")[3];
        const post = JSON.parse(await readFile("data/blog/" + slug + ".json", "utf8"));
        assert.equal(post.published, true, "Unpublished note in sitemap at " + path);
        const content = lang === "he" ? post.contentHe : post.content;
        const last = content.filter(block => block.type === "paragraph").at(-1);
        assert(html.includes(`data-note="${slug}"`), path);
        assert(html.includes(last.content.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("'", "&#x27;")), path);
      }
    } else if (section === "projects") {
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
  assert.equal(seenEmployers.size, cv.experience.length, "Incomplete career timeline for " + lang);
}
console.log(`Verified static content, navigation and canonical URLs for ${checked} portfolio pages.`);
