// Run with a local production server. Observe the browser's real audio graph.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const baseURL = process.argv[2] ?? "http://localhost:3000";

async function check(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ baseURL, reducedMotion: "reduce", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const errors = [], requests = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", r => { if (r.url().includes("/lab/sound/")) requests.push(r.url()); });
    // Keep the transport test independent of the station's catalogue.
    await page.route("**/lab/ash/*.mp3", route => route.fulfill({ path: "public/lab/sound/studio.mp3", contentType: "audio/mpeg" }));
    await page.addInitScript(() => {
      window.players = [];
      window.effects = [];
      window.contexts = [];
      const create = AudioContext.prototype.createMediaElementSource;
      AudioContext.prototype.createMediaElementSource = function(player) {
        window.players.push(player);
        if (!window.contexts.includes(this)) window.contexts.push(this);
        return create.call(this, player);
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        if (args.length === 3) window.effects.push(args[1]);
        return start.apply(this, args);
      };
    });

    const button = name => page.getByRole("button", { name, exact: true });
    const music = paused => page.waitForFunction(p => window.players[0]?.paused === p && (p || window.players[0]?.currentTime > 0), paused);
    const toggle = page.locator("header [data-sound]");
    await page.goto("/en");
    await page.locator('[data-mode="mobile"]').waitFor();
    assert.equal(await page.locator("[data-sound]").first().getAttribute("aria-pressed"), "true");
    assert.deepEqual(requests, []);
    await toggle.tap();
    assert.deepEqual(requests, []);
    await toggle.tap();
    await music(false);
    await button("Coffee mug").tap();
    await page.waitForFunction(() => window.effects.includes(1.35));
    await toggle.tap();
    await music(true);
    assert.equal(await page.evaluate(() => localStorage.getItem("lab-sound")), "off");
    requests.length = 0;
    await page.reload();
    await page.locator('[data-sound][aria-pressed="false"]').first().waitFor({ state: "attached" });
    await button("Coffee mug").tap();
    assert.deepEqual(requests, []);
    await toggle.tap();
    await music(false);

    await page.locator('[aria-controls="lab-radio"]:visible').tap();
    await page.getByRole("button", { name: /Ash Catchup/ }).tap();
    await music(true);
    await button("Pause").tap();
    await music(false);
    await button("Play").tap();
    await music(true);
    await button("Stop radio").tap();
    await music(false);
    assert.equal(requests.filter(url => url.endsWith("effects.mp3")).length, 1);
    assert.equal(await page.evaluate(() => window.contexts.length), 1);
    assert.deepEqual(errors, []);
    console.log(engine.name(), "passed lazy loading, default sound, persisted mute and radio handoff");
  } finally {
    await browser.close();
  }
}

await check(chromium);
await check(webkit);
