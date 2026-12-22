// Run against the local production server with hardware WebGL 2 available.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.argv[2] ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: "chromium", args: ["--enable-gpu"] });
try {
  const page = await browser.newPage({
    baseURL, timezoneId: "America/Los_Angeles", reducedMotion: "reduce",
    viewport: { width: 1280, height: 800 },
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const trigger = page.getByRole("button", { name: "Alex’s wardrobe" });
  const dialog = page.getByRole("dialog", { name: "Alex’s wardrobe" });
  const daily = dialog.getByRole("switch", { name: "Daily outfit" });
  const outfit = () => dialog.locator("button[aria-pressed=true]").evaluateAll(items => items.map(item => item.title));
  async function visit(path) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await trigger.click();
    await dialog.waitFor();
  }

  // Start before local midnight on the night the clocks spring forward.
  await page.clock.install({ time: new Date("2026-03-07T23:58:00-08:00") });
  await visit("/en");
  const first = await outfit();
  assert.equal(first.length, 4);
  assert(await daily.isChecked());
  await visit("/en/projects");
  assert.deepEqual(await outfit(), first);
  await page.clock.fastForward(2 * 60 * 1000);
  await page.waitForFunction(previous =>
    [...document.querySelectorAll("dialog button[aria-pressed=true]")].every((button, i) => button.title !== previous[i]), first);
  const today = await outfit();
  assert.equal(today.length, 4);
  await dialog.getByRole("button", { name: "Shuffle" }).click();
  assert.equal(await daily.isChecked(), false);
  const shuffled = await outfit();
  assert(shuffled.every((name, i) => name !== today[i]));
  await daily.click();
  assert.deepEqual(await outfit(), today);

  for (const title of ["Tide", "Varsity", "Track", "Cherry"]) await dialog.getByTitle(title, { exact: true }).click();
  const custom = ["Tide", "Varsity", "Track", "Cherry"];
  assert.deepEqual(await outfit(), custom);
  await visit("/en");
  assert.deepEqual(await outfit(), custom);
  await page.clock.fastForward(23 * 60 * 60 * 1000);
  assert.deepEqual(await outfit(), custom);
  await daily.click();
  assert((await outfit()).every((name, i) => name !== today[i]));
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert(await trigger.evaluate(button => document.activeElement === button));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-mode="mobile"]').waitFor();
  assert.equal(await trigger.count(), 0);
  assert.deepEqual(errors, []);
  console.log("Verified daily rotation, custom outfits, local midnight across DST, and mobile fallback.");
} finally {
  await browser.close();
}
