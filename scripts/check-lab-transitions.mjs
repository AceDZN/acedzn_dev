// Run against a local production server with hardware WebGL 2 available.
import { readdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const baseURL = process.argv[2] ?? "http://localhost:3000";
const blog = new URL("../data/blog/", import.meta.url);
const posts = readdirSync(blog).filter(name => name.endsWith(".json")).map(name => JSON.parse(readFileSync(new URL(name, blog), "utf8")));
const paths = ["/en", "/en/projects", "/en/archive", "/en/resume", "/en/notes", "/en/contact"];

for (const lang of ["en", "he"]) {
  const retired = await fetch(new URL(`/${lang}/notes/hello-world`, baseURL), { redirect: "manual" });
  assert.equal(retired.status, 307);
  assert.equal(retired.headers.get("location"), `/${lang}/notes`);
  for (const suffix of ["", "/hello-world"]) {
    const old = await fetch(new URL(`/${lang}/blog${suffix}`, baseURL), { redirect: "manual" });
    assert.equal(old.status, 308);
    assert.equal(new URL(old.headers.get("location"), baseURL).pathname, `/${lang}/notes${suffix}`);
  }
}

async function tour(mobile) {
  const browser = mobile ? await webkit.launch() : await chromium.launch({ channel: "chromium", args: ["--enable-gpu"] });
  try {
    const page = await browser.newPage({
      baseURL, isMobile: mobile, hasTouch: mobile,
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    });
    const errors = [];
    page.on("pageerror", error => {
      if (!errors.length) errors.push(page.url() + " " + error.message);
    });
    await page.goto("/en", { waitUntil: "domcontentloaded" });
    const lab = page.locator(mobile ? '[data-mode="mobile"]' : '[data-ready="true"]');
    await lab.waitFor();
    const canvas = mobile ? null : await lab.locator("canvas").first().elementHandle();

    async function visit(path, interrupt = false, expectMotion = false) {
      const from = paths.indexOf(new URL(page.url()).pathname);
      if (mobile) await page.locator('[aria-controls="lab-nav"]').tap();
      const link = page.locator((mobile ? '#lab-nav' : 'header') + ' a[href="' + path + '"]').last();
      if (mobile) await link.tap();
      else await link.click();
      await page.waitForURL(path);
      if (interrupt) return;
      // Observe the entire handoff. Both the previous and the next station
      // can render well after the URL and the main heading have changed.
      if (mobile && expectMotion) {
        const to = paths.indexOf(path);
        const pair = [from, to].sort().join("");
        const clip = await page.waitForFunction(() =>
          document.getAnimations().find(a => a.id === "lab-motion"), null, { timeout: 2500 });
        const frame = await clip.evaluate(a => ({
          sheet: a.effect.target.querySelector("img").src,
          poses: new Set(a.effect.getKeyframes().map(k => k.transform)).size,
        }));
        const theme = await lab.getAttribute("data-evening") === "true" ? "night/" : "";
        assert(frame.sheet.includes("/lab/motion/" + theme + pair + ".webp"), frame.sheet);
        assert.equal(frame.poses, 20);
        await clip.evaluate(a => a.finished);
        await page.waitForFunction(() => !document.getAnimations().some(a => a.id === "lab-motion"));
        assert.equal(await lab.locator("[inert][aria-hidden=true] h1").count(), 0, path);
      } else await page.waitForTimeout(mobile ? 1100 : 1900);
      assert.deepEqual(errors, []);
      await lab.locator("h1:visible").first().waitFor();
      assert.equal(await lab.getAttribute("data-transition"), "false", path);
      assert.equal(await link.getAttribute("aria-current"), "page", path);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, path);
      if (mobile) {
        assert.equal(await lab.locator("canvas").count(), 0, path);
        assert.equal(await lab.evaluate(root => root.getAnimations({ subtree: true })
          .some(animation => ["lab-phone", "lab-motion"].includes(animation.id) && animation.playState === "running")), false, path);
        if (path === "/en" || path === "/en/contact") {
          await lab.getByRole("button", { name: "Red button", exact: true }).waitFor({ timeout: 2000 });
        }
      }
      if (canvas) assert(await canvas.evaluate(el => el.isConnected && !el.closest("[inert]")), path);
    }

    if (mobile) {
      // A cold sheet used to cancel the whole move after 650 ms. Delay
      // the sheet and the final still independently on real requests.
      for (const [asset, delay, path] of [
        ["motion/05", 1050, "/en/contact"],
        ["notes", 1300, "/en/notes"],
      ]) {
        let requests = 0;
        const pattern = "**/lab/" + asset + ".webp";
        await page.route(pattern, async route => {
          requests++;
          await new Promise(resolve => setTimeout(resolve, delay));
          await route.continue();
        });
        await visit(path, false, true);
        await page.waitForFunction(() => !document.querySelector('[data-mode=mobile] [class*=previous]').style.opacity);
        if (asset.startsWith("motion/")) assert.equal(requests, 1, asset);
        else assert(requests > 0, asset);
        await page.unroute(pattern);
      }
      await visit("/en", false, true);

      // Delay the portrait decode without blocking the form or navigation.
      // Releasing an obsolete decode must leave the new scene interactive.
      await page.evaluate(() => {
        const original = HTMLImageElement.prototype.decode;
        HTMLImageElement.prototype.decode = function () {
          if (!this.src.endsWith("/lab/contact.webp")) return original.call(this);
          HTMLImageElement.prototype.decode = original;
          return new Promise(resolve => { window.finishPortrait = resolve; });
        };
      });
      await visit("/en/contact", true);
      await page.waitForFunction(() => !!window.finishPortrait);
      await lab.locator("textarea").fill("Test");
      await visit("/en");
      await page.evaluate(() => window.finishPortrait());
      await lab.getByRole("button", { name: "Load Workbook" }).waitFor();
    }

    await visit("/en/notes");
    const count = posts.filter(post => post.published).length;
    if (count) {
      await lab.locator('article a[href^="/en/notes/"], section a[href^="/en/notes/"]').first().waitFor();
      const links = await lab.locator('a[href^="/en/notes/"]').evaluateAll(list => list.map(a => a.getAttribute("href")));
      assert.equal(new Set(links).size, count);
    } else {
      const soon = lab.locator('[data-notes="soon"]');
      await soon.getByRole("heading", { name: "Coming soon" }).waitFor();
      assert.equal(await lab.locator('a[href^="/en/notes/"], button[aria-pressed][class*=touchTarget]').count(), 0);
      assert.equal(await soon.getByRole("link").getAttribute("href"), "/en/projects");
    }
    if (canvas) assert(await canvas.evaluate(node => node === document.querySelector("canvas")));
    await visit("/en");

    // Visit each unordered pair in both directions, including Archive → Notes.
    for (const [i, from] of paths.entries()) {
      if (i > 0) await visit(from);
      for (const to of paths.slice(i + 1)) {
        await visit(to, false, true);
        await visit(from, false, true);
      }
    }
    // The arcade has no motion sheets. It dissolves on phones.
    for (const path of ["/en/arcade", "/en/projects", "/en/arcade", "/en"]) await visit(path);
    for (const path of ["/en/archive", "/en/arcade", "/en/notes", "/en/projects"]) await visit(path, true);
    await visit("/en");
    if (mobile) {
      await page.evaluate(() => localStorage.setItem("lab-theme", "dark"));
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.locator('[data-mode="mobile"][data-evening="true"]').waitFor();
      await visit("/en/notes", false, true);
      // Losing a sheet must leave both the route and the props usable.
      await page.route("**/lab/motion/night/45.webp", route => route.abort());
      await visit("/en/contact");
      await visit("/en");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await visit("/en/contact", true);
      assert.equal(await lab.evaluate(root => root.getAnimations({ subtree: true })
        .some(animation => ["lab-phone", "lab-motion"].includes(animation.id))), false);
      await visit("/en");
    }
    console.log(mobile ? "Mobile WebKit" : "Desktop Chromium", "passed all 30 transitions and interrupted navigation.");
  } finally {
    await browser.close();
  }
}

await tour(false);
await tour(true);
