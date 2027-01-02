// Draws the picture each page shows when somebody shares its link.
//   pnpm build && node scripts/build-share-images.mjs [path filter]
// The words come from the built pages, so a card always says what its page says.
// Chromium draws them because next/og cannot lay out Hebrew.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const output = ".next/server/app", filter = process.argv[2] ?? "";
const sitemap = await readFile(output + "/sitemap.xml.body", "utf8");
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname)
  .filter(path => path.split("/").length > 2 && path.includes(filter));
const plain = text => text.replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
const safe = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

const files = new Map();
const picture = file => {
  if (!files.has(file)) files.set(file, readFile("public" + file).then(data => `data:${{ svg: "image/svg+xml", png: "image/png", webp: "image/webp", jpg: "image/jpeg" }[file.split(".").pop()]};base64,${data.toString("base64")}`));
  return files.get(file);
};
const geist = `data:font/woff;base64,${(await readFile("app/fonts/GeistVF.woff")).toString("base64")}`;

// Where the wall is empty in each scene, and how far to slide the picture for more of it.
const scenes = {
  projects: { slide: 20, left: 650 }, workbook: { slide: 20, left: 650 }, fuzzbox: { slide: 20, left: 650 }, tapecut: { slide: 20, left: 650 }, goeddy: { slide: 20, left: 650 },
  arcade: { slide: 30, left: 640, wall: "#5d3f33", dark: true }, archive: { slide: 130, left: 716, height: 440 }, notes: { slide: 110, left: 650 },
  contact: { slide: 110, left: 706, height: 440 }, resume: { slide: 0, left: 496, right: 272, height: 432, most: 64 },
};

const words = (card, className = "") => `<div class="words ${className}">
  ${card.mark ? `<i class="mark" style="background-image:url(${card.mark})" data-brand="${card.brand}"></i>` : ""}
  ${card.eyebrow ? `<small>${safe(card.eyebrow)}</small>` : ""}<h1>${safe(card.heading)}</h1>${card.text ? `<p>${safe(card.text)}</p>` : ""}</div>`;
const sign = he => `<b class="sign">${he ? "אלכס סינדלובסקי" : "Alex Sindalovsky"}<span dir="ltr">acedzn.dev</span></b>`;

async function scene(card, name, night = false) {
  const { slide, left, right = 44, height = 520, most = 88, wall, dark } = scenes[name];
  const src = await picture(`/lab/${card.he && name !== "notes" ? "he/" : ""}${night ? "night/" : ""}${name}-wide.webp`);
  // The wall and the desk carry on in a mirrored copy.
  return `<div class="card room ${dark || night ? "dark" : ""}" data-most="${most}" style="--left:${left}px;--right:${right}px;--height:${height}px">
    <img class="scene" style="left:${-slide}px" src="${src}"><img class="scene" style="left:${1219 - slide}px;scale:-1 1" src="${src}">
    ${wall ? `<div class="shade" style="background:linear-gradient(to left,${wall} 40%,${wall}00 56%)"></div>` : ""}
    ${words(card)}${sign(card.he)}</div>`;
}

const shots = async (card, list) => `<div class="card dark product" style="--tint:${card.tint}">
  <div class="shots" data-count="${list.length}">${(await Promise.all(list.map(picture))).map(src => `<img src="${src}">`).join("")}</div>${words(card)}${sign(card.he)}</div>`;

const lava = async card => `<div class="card dark lava">
  <div class="heat"></div><img class="crust far" src="${await picture("/lab/lava/crust.webp")}">
  <img class="surf" src="${await picture("/lab/lava/surf.webp")}"><img class="crust" src="${await picture("/lab/lava/crust.webp")}">
  ${words(card)}${sign(card.he)}</div>`;

// The safe room itself, with the words where the door was.
const mamad = async card => `<div class="card dark mamad"><img class="pic" src="${await picture(`/lab/mamad/room${card.he ? "-he" : ""}.jpg`)}"><div class="dusk"></div>${words(card)}${sign(card.he)}</div>`;

const figurine = async card => `<div class="card cv"><img class="hero" src="${await picture("/alex-figurine-hero.png")}">${words(card)}${sign(card.he)}</div>`;

const projects = new Map(await Promise.all([...new Set(paths.filter(path => path.split("/")[2] === "projects" && path.split("/")[3]).map(path => path.split("/")[3]))]
  .map(async slug => [slug, JSON.parse(await readFile(`data/projects/${slug}.json`, "utf8"))])));
const children = async id => (await Promise.all(["math-games", "geography-games", "science-games", "english-games", "practice", "dictation", "typing", "generators"]
  .map(async slug => JSON.parse(await readFile(`data/projects/${slug}.json`, "utf8"))))).filter(one => id === "workbook" || one.parentId === id).map(one => one.image);
const tints = { workbook: "#00897b", fuzzbox: "#7a1550", tapecut: "#9a5a12", goeddy: "#5a34d6", typing: "#a312c4", dictation: "#4a3be0", generators: "#7a2be8", practice: "#c8123f", "subject-games": "#00796d", "math-games": "#b87400", "geography-games": "#0b76bd", "science-games": "#0a8a7c", "english-games": "#b52a7a" };

async function draw(path) {
  const html = await readFile(output + path + ".html", "utf8");
  const meta = name => plain(html.match(new RegExp(`<meta property="${name}" content="([^"]*)"`))?.[1] ?? "");
  const graphs = [...html.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)].flatMap(match => JSON.parse(match[1])["@graph"]);
  const crumbs = graphs.find(item => item["@type"] === "BreadcrumbList").itemListElement.map(item => item.name);
  const [, lang, section, slug, view] = path.split("/"), he = lang === "he";
  const first = meta("og:description").match(/^.+?[.?!](?=\s|$)/)?.[0] ?? "";
  const card = { he, eyebrow: crumbs.length > 2 ? crumbs.at(-2) : "", heading: crumbs.at(-1), text: first.length < 150 ? first.replace(/\.$/, "") : "" };

  if (section === "lava") return lava({ ...card, text: he ? "חמישה שלבים. רצפה אחת נמסה" : "Five levels. One melting floor" });
  if (section === "red-alert") return mamad({ ...card, text: he ? "שום אזעקה לא עוצרת דדליין" : "No siren stops a deadline" });
  if (section === "cv") return figurine({ ...card, eyebrow: crumbs.at(-1), heading: he ? "אלכס סינדלובסקי" : "Alex Sindalovsky", text: graphs.find(item => item["@type"] === "Person").jobTitle + " · TinyTap" });
  if (section === "notes" && slug) return scene({ ...card, text: "" }, "notes");
  if (section === "resume" && slug) return scene({ ...card, text: card.text.replace(/, (?=\d{4} )/, "\n"), brand: slug, mark: await picture(slug === "acedesigns" ? "/AceDZN_Logo.svg" : `/lab/marks/${slug}.png`) }, "resume");
  if (section === "archive" && slug) return scene(card, "archive", true);
  if (section !== "projects" || !slug) return scene(card, section);
  const project = projects.get(slug), tinted = { ...card, tint: tints[slug] ?? "#30405e" };
  if (view === "network" || project.kind === "collection") return shots(view ? { ...tinted, heading: he ? "יישומי החוברת" : "Workbook apps", eyebrow: "", text: "" } : tinted, await children(slug));
  if (view === "details") return shots({ ...tinted, eyebrow: crumbs.at(-1), heading: crumbs.at(-2), text: he ? "תכונות וטכנולוגיות" : "Features and tech stack" }, [project.image]);
  return scenes[slug] ? scene(card, slug) : shots(tinted, [project.image]);
}

const css = `
@font-face { font-family: Geist; src: url(${geist}); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
.card { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #f9f3ec; color: #17110e; font-family: Geist, sans-serif; }
[lang=he] .card { font-family: Alef, sans-serif; }
.scene { position: absolute; top: 0; height: 631px; width: 1220px; object-fit: cover; }
.shade { position: absolute; inset: 0; }
.words { position: absolute; left: var(--left); right: var(--right); top: 0; height: var(--height, 520px); display: flex; flex-direction: column; justify-content: center; gap: 16px; }
.words small { font-size: 25px; font-weight: 650; color: #00675b; }
.words h1 { font-size: var(--size, 84px); font-weight: 800; line-height: 1.02; letter-spacing: -.045em; text-wrap: balance; }
[lang=he] h1 { letter-spacing: 0; line-height: 1.12; font-weight: 700; }
.words p { font-size: 27px; line-height: 1.32; font-weight: 500; text-wrap: pretty; white-space: pre-line; }
.dark { color: #fffaf3; background: #0c1220; } .dark .words small { color: #7ff0da; }
.sign { position: absolute; left: var(--left); right: var(--right); bottom: 34px; display: flex; gap: 14px; font-size: 24px; font-weight: 700; }
.sign span { font-weight: 500; opacity: .72; }
/* Over a desk full of things, or lava, the name needs a label of its own. */
:is(.room,.lava,.mamad) .sign { left: auto; right: auto; inset-inline-start: var(--start); bottom: 26px; padding: 9px 20px; border-radius: 40px; color: #17110e; background: #fffaf3; box-shadow: 0 5px 18px #2a120833; text-shadow: none; }
.card { --start: calc(var(--left) - 6px); } [lang=he] .card { --start: calc(var(--right) - 6px); }
.mark { flex: none; width: 88px; height: 88px; border-radius: 19px; background: #fff center / 76% no-repeat; box-shadow: 0 8px 24px #3a1c0c33; }
.mark:is([data-brand=magisto],[data-brand=wibbitz],[data-brand=modlin],[data-brand=workbook],[data-brand=initial-rewards]) { background-size: cover; }
.product { --left: 690px; --right: 50px; background: radial-gradient(circle at 24% 45%, var(--tint), #0c1220 74%); }
.shots { position: absolute; left: 44px; top: 0; width: 596px; height: 630px; display: grid; align-content: center; gap: 18px; rotate: -3deg; }
.shots img { width: 100%; border-radius: 18px; border: 5px solid #fff; box-shadow: 0 22px 54px #0008; }
.shots:not([data-count="1"]) { grid-template-columns: 1fr 1fr; }
.shots:not([data-count="1"]) img { border-width: 3px; border-radius: 12px; }
.shots[data-count="8"] { gap: 12px; }
.shots[data-count="8"] img { height: 138px; object-fit: cover; }
.cv { --left: 64px; --right: 600px; background: linear-gradient(120deg, #fffaf3, #f3e4d2); }
.hero { position: absolute; right: -20px; top: 14px; height: 610px; }
.lava { --left: 64px; --right: 600px; background: linear-gradient(#05080a 20%, #1c0a08 62%, #4a1408); }
.lava .words { height: 430px; } .lava .words small { color: #ffb765; }
.lava h1 { color: #ff8a1f; background: linear-gradient(#fff3dc 30%, #ffbf5a 58%, #f0501a); background-clip: text; -webkit-text-fill-color: transparent; padding-bottom: .08em; }
.mamad { --left: 64px; --right: 600px; background: #05080a; }
.pic { position: absolute; left: 320px; top: 0; width: 1200px; height: 630px; }
.dusk { position: absolute; inset: 0; background: linear-gradient(to right, #05080a 24%, #05080ae6 40%, #05080a00 64%); }
.mamad .words { height: 430px; } .mamad .words small { color: #ff8d7a; }
.mamad h1 { color: #ff4a3a; background: linear-gradient(#fff3dc 34%, #ff9a86 58%, #e0281a); background-clip: text; -webkit-text-fill-color: transparent; padding-bottom: .08em; }
.heat { position: absolute; inset: 120px 0 0; background: radial-gradient(ellipse 70% 50% at 66% 62%, #ff6a1a8c, #ff4a1000); }
.crust { position: absolute; left: 0; bottom: -290px; width: 1200px; height: 480px; } .far { bottom: -150px; height: 400px; filter: brightness(.6) saturate(1.5); scale: -1.2 1; }
.surf { position: absolute; right: 24px; top: 100px; width: 660px; rotate: -4deg; } [lang=en] .surf { scale: -1 1; rotate: 4deg; }
`;

const browser = await chromium.launch(), queue = [...paths];
let bytes = 0;
await mkdir("public/og/en", { recursive: true }); await mkdir("public/og/he", { recursive: true });
await Promise.all(Array.from({ length: 4 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (let path; (path = queue.shift());) {
    const [, lang, ...route] = path.split("/");
    await page.setContent(`<!doctype html><html lang="${lang}" dir="${lang === "he" ? "rtl" : "ltr"}"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alef:wght@400;700&display=block"><style>${css}</style>${await draw(path)}</html>`, { waitUntil: "networkidle" });
    // The largest heading that fits its space, down to a size that still reads in a chat.
    const fits = await page.evaluate(async () => {
      await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode()));
      if (document.documentElement.lang === "he" && !document.fonts.check("700 40px Alef", "א")) throw Error("The Hebrew font did not load");
      const box = document.querySelector(".words"), head = box.querySelector("h1");
      const room = box.getBoundingClientRect().top + 30;
      for (let size = Number(box.parentElement.dataset.most ?? 88); size >= 36; size -= 2) {
        head.style.setProperty("--size", size + "px");
        if (box.firstElementChild.getBoundingClientRect().top >= room && box.scrollHeight <= box.clientHeight && head.scrollWidth <= head.clientWidth && head.offsetHeight <= size * 1.12 * 6.2) return size;
      }
    });
    if (!fits) throw Error("The words do not fit on " + path);
    const data = await page.screenshot({ type: "jpeg", quality: 84 });
    bytes += data.length;
    await writeFile(`public/og/${lang}/${route.join("-")}.jpg`, data);
  }
}));
await browser.close();
console.log(`Drew ${paths.length} share images, ${Math.round(bytes / 1024)} KB in total.`);
