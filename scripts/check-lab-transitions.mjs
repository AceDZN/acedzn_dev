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
      if (canvas) assert(await canvas.evaluate(el => el.isConnected && !el.closest("[inert]")), path);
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
    console.log(mobile ? "Mobile WebKit" : "Desktop Chromium", "passed all 30 transitions and interrupted navigation.");
  } finally {
    await browser.close();
  }
}

await tour(false);
await tour(true);
