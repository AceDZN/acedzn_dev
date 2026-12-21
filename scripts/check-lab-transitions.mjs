// Run against a local production server with hardware WebGL 2 available.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const baseURL = process.argv[2] ?? "http://localhost:3000";
const paths = ["/en", "/en/projects", "/en/archive", "/en/notes", "/en/resume", "/en/contact"];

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

    async function visit(path, interrupt = false) {
      if (mobile) await page.locator('[aria-controls="lab-nav"]').tap();
      const link = page.locator('#lab-nav a[href="' + path + '"]');
      if (mobile) await link.tap();
      else await link.click();
      await page.waitForURL(path);
      if (interrupt) return;
      // Observe the entire handoff. Both the previous and the next station
      // can render well after the URL and the main heading have changed.
      await page.waitForTimeout(mobile ? 550 : 1900);
      assert.deepEqual(errors, []);
      await lab.locator("h1:visible").first().waitFor();
      assert.equal(await lab.getAttribute("data-transition"), "false", path);
      assert.equal(await link.getAttribute("aria-current"), "page", path);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, path);
      if (mobile) {
        assert.equal(await lab.locator("canvas").count(), 0, path);
        assert.equal(await lab.evaluate(root => root.getAnimations({ subtree: true })
          .some(animation => animation.id === "lab-phone" && animation.playState === "running")), false, path);
        if (path === "/en" || path === "/en/contact") {
          await lab.getByRole("button", { name: "Red button", exact: true }).waitFor({ timeout: 2000 });
        }
      }
      if (canvas) assert(await canvas.evaluate(el => el.isConnected && !el.closest("[inert]")), path);
    }

    if (mobile) {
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

    // Visit each unordered pair in both directions, including Archive → Notes.
    for (const [i, from] of paths.entries()) {
      if (i > 0) await visit(from);
      for (const to of paths.slice(i + 1)) {
        await visit(to);
        await visit(from);
      }
    }
    for (const path of ["/en/archive", "/en/notes", "/en/projects"]) await visit(path, true);
    await visit("/en");
    if (mobile) {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await visit("/en/contact", true);
      assert.equal(await lab.evaluate(root => root.getAnimations({ subtree: true })
        .some(animation => animation.id === "lab-phone")), false);
      await visit("/en");
    }
    console.log(mobile ? "Mobile WebKit" : "Desktop Chromium", "passed all 30 transitions and interrupted navigation.");
  } finally {
    await browser.close();
  }
}

await tour(false);
await tour(true);
