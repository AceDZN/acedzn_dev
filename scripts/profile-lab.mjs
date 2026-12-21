// node scripts/profile-lab.mjs http://127.0.0.1:3018 > profile.json
// Run sequentially against a production build. rAF measures callback cadence,
// not GPU presentation. Resource Timing counts completed same-origin requests.
import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium, webkit } from "playwright";

const baseURL = new URL(process.argv[2] ?? "http://localhost:3000").origin;
const round = n => Math.round(n * 100) / 100;

function intervals(values) {
  const sorted = values.slice().sort((a, b) => a - b);
  assert(sorted.length);
  const percentile = p => round(sorted[Math.ceil(sorted.length * p / 100) - 1]);
  return { count: sorted.length, p50: percentile(50), p95: percentile(95),
    p99: percentile(99), max: percentile(100), over50: sorted.filter(n => n > 50).length };
}

async function sampleCpu(page) {
  const session = await page.context().newCDPSession(page);
  let paint = 0;
  session.on("Tracing.dataCollected", ({ value }) => {
    for (const e of value) if (e.name === "Paint" && e.ph === "X") paint += e.dur;
  });
  const metrics = async () => Object.fromEntries((await session.send("Performance.getMetrics"))
    .metrics.map(m => [m.name, m.value]));
  await session.send("Performance.enable");
  await session.send("Profiler.enable");
  await session.send("Profiler.setSamplingInterval", { interval: 1000 });
  await session.send("Tracing.start", { categories: "devtools.timeline" });
  const start = await metrics();
  await session.send("Profiler.start");
  return async () => {
    const { profile } = await session.send("Profiler.stop");
    const end = await metrics();
    const complete = once(session, "Tracing.tracingComplete");
    await session.send("Tracing.end");
    await complete;
    const delta = name => round((end[name] - start[name]) * 1000);
    // Combine self samples for functions reached through multiple call paths.
    const hits = new Map();
    for (const { callFrame: f, hitCount } of profile.nodes) {
      if (!hitCount || !f.url.startsWith(baseURL + "/_next/static/chunks/")) continue;
      const file = new URL(f.url).pathname.split("/").at(-1);
      const key = `${f.functionName || "(anonymous)"} ${file}:${f.lineNumber + 1}:${f.columnNumber + 1}`;
      hits.set(key, (hits.get(key) ?? 0) + hitCount);
    }
    return { elapsedMs: delta("Timestamp"), scriptMs: delta("ScriptDuration"),
      layoutMs: delta("LayoutDuration"), styleMs: delta("RecalcStyleDuration"), paintMs: round(paint / 1000),
      samples: profile.samples.length, topChunkSelfSamples: Object.fromEntries(
        [...hits].sort((a, b) => b[1] - a[1]).slice(0, 15)) };
  };
}

async function tour(mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const browser = mobile ? await webkit.launch() : await chromium.launch({ channel: "chromium", args: ["--enable-gpu"] });
  try {
    const page = await browser.newPage({ baseURL, viewport, isMobile: mobile, hasTouch: mobile });
    let errors = 0;
    page.on("pageerror", () => errors++);
    await page.addInitScript(() => {
      performance.setResourceTimingBufferSize(2000);
      const tasks = PerformanceObserver.supportedEntryTypes.includes("longtask") ? [] : null;
      if (tasks) new PerformanceObserver(list => {
        for (const entry of list.getEntries()) tasks.push(entry.duration);
      }).observe({ type: "longtask" });
      let frames = [], last;
      function tick() {
        const now = performance.now();
        if (last) frames.push(now - last);
        last = now;
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      window.snapshot = () => {
        const resources = performance.getEntriesByType("navigation").concat(performance.getEntriesByType("resource"));
        const bytes = resources.reduce((sum, r) => new URL(r.name).origin === location.origin ? sum + r.transferSize : sum, 0);
        const result = { time: performance.now(), frames, bytes, tasks: tasks?.splice(0) ?? null };
        frames = [];
        return result;
      };
    });
    await page.goto("/en", { waitUntil: "domcontentloaded" });
    const lab = page.locator(mobile ? '[data-mode="mobile"]' : '[data-mode="webgl"][data-ready="true"]');
    await lab.waitFor({ timeout: 15000 });
    const readyMs = await page.evaluate(() => Math.round(performance.now()));
    await page.waitForTimeout(500);
    const snapshot = () => page.evaluate(() => window.snapshot());
    const stop = mobile ? null : await sampleCpu(page);
    // Exclude the profiler setup pause from the first movement.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
    const load = await snapshot();
    let prev = load;
    const frames = [], moves = [];
    for (const slug of ["projects", "archive", "resume", "notes", "contact", ""]) {
      const path = slug ? "/en/" + slug : "/en";
      const link = page.locator(`#lab-nav a[href="${path}"]`);
      let clip;
      if (mobile) {
        await page.locator('[aria-controls="lab-nav"]').tap();
        await link.tap();
        const animation = await page.waitForFunction(() =>
          document.getAnimations().find(a => a.id === "lab-motion"), null, { timeout: 1800 }).catch(() => null);
        clip = animation ? await animation.evaluate(a => a.finished.then(() => true, () => false)) : false;
      } else {
        await link.click();
      }
      await page.waitForURL(path);
      await page.waitForTimeout(mobile ? 100 : 1900);
      assert.equal(await lab.getAttribute("data-transition"), "false");
      const now = await snapshot();
      frames.push(...now.frames);
      moves.push({ to: slug || "about", clip, durationMs: round(now.time - prev.time),
        rafMs: intervals(now.frames), transferBytes: now.bytes - prev.bytes, longTasksMs: now.tasks });
      prev = now;
    }
    const cpu = await stop?.();
    assert.equal(errors, 0, "Uncaught page errors during profile");
    return { viewport, browser: browser.version(), errors, readyMs, loadBytes: load.bytes, loadLongTasksMs: load.tasks,
      rafMs: intervals(frames), totalBytes: prev.bytes, cpu, moves };
  } finally {
    await browser.close();
  }
}

console.log(JSON.stringify({ desktop: await tour(false), mobile: await tour(true) }, null, 2));
