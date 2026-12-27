import { BufferGeometry, Float32BufferAttribute, TorusGeometry } from "three";
import type { Kit, Paint, V3 } from "./kit";
import { stream } from "./textures";

// Small things that sit on, hang from or stick to the furniture.
const ink = "#23211f";
const hand = "'Comic Sans MS', 'Chalkboard SE', cursive";
const sans = "'Helvetica Neue', Arial, sans-serif";
const mono = "Menlo, Consolas, monospace";
export const dark = "#22252a", graphite = "#3b4047";

const lined: Paint = (c, w, h) => { c.strokeStyle = "#0002"; for (let y = 22; y < h; y += 13) { c.beginPath(); c.moveTo(8, y); c.lineTo(w - 8, y); c.stroke(); } };
const noteLines = ["ship it", "don't touch", "call mom", "TODO: floor", "v2 final", "coffee!", "ask Alex", "it's fine", "rm lava", "hot fix"];
// The same words are painted once, however many things carry them.
const painted = new Map<string, Paint>();
export const once = (key: string, paint: Paint) => { const old = painted.get(key); if (old) return old; painted.set(key, paint); return paint; };
export const note = (text: string, color: string): Paint => once("note" + text + color, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0000"); g.addColorStop(1, "#0003");
  c.fillStyle = color; c.fillRect(0, 0, w, h); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = "#1d2a55"; c.font = `${w * .2}px ${hand}`; c.textAlign = "center"; c.save(); c.translate(w / 2, h * .52); c.rotate(-.06);
  text.split(" ").forEach((word, i, all) => c.fillText(word, 0, (i - (all.length - 1) / 2) * w * .22 + 5)); c.restore();
});
export function stickyNote(k: Kit, at: V3, turn: V3 = [0, 0, 0], size = .085) {
  const text = noteLines[Math.floor(k.random() * noteLines.length)], color = ["#f4d94c", "#f58fa8", "#8fd8e8", "#b6e06a", "#f7a64a"][Math.floor(k.random() * 5)];
  k.print(at, [size, size], [96, 96], note(text, color), { turn: [turn[0], turn[1], turn[2] + (k.random() - .5) * .3], bend: size * .22 });
}
export const sheetOfPaper: Paint = (c, w, h) => {
  c.fillStyle = "#e9e2d2"; c.fillRect(0, 0, w, h); lined(c, w, h);
  c.fillStyle = ink; c.font = `bold 13px ${sans}`; c.fillText("INCIDENT 451", 10, 17);
  c.strokeStyle = "#c2412d"; c.lineWidth = 2; c.strokeRect(w - 52, h - 44, 40, 28);
};
export const label = (title: string, line: string, color = "#e6dfcf", text = ink): Paint => once([title, line, color, text].join(), (c, w, h) => {
  c.fillStyle = color; c.fillRect(0, 0, w, h); c.strokeStyle = text; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10);
  c.fillStyle = text; c.font = `bold ${h * .34}px ${sans}`; c.fillText(title, 16, h * .48, w - 32); c.font = `${h * .17}px ${mono}`; c.fillText(line, 16, h * .76, w - 32);
});
export const hazard: Paint = (c, w, h) => {
  c.fillStyle = "#e3a21c"; c.fillRect(0, 0, w, h); c.fillStyle = "#17150f";
  for (let x = -h; x < w; x += h) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h / 2, h); c.lineTo(x + h * 1.5, 0); c.lineTo(x + h, 0); c.fill(); }
};

const titles = ["SHADERS", "THE LAVA BOOK", "CLEAN CODE", "ON HEAT", "WEBGL", "PATTERNS", "REFACTORING", "VOLCANOES", "MYTHICAL MONTH", "TYPE THEORY", "AGENTS", "GRAPHICS GEMS", "HATS", "GRAVITY", "SOLID STATE", "PHYSICS II"];
const covers = ["#7c2d24", "#26415c", "#c49a4a", "#2f4b3d", "#ddd0b6", "#4a3152", "#1f2226", "#a4562c", "#54707c", "#8c8778"];
// Rounded spines, page blocks set back from the covers, a printed title.
export function books(k: Kit, x0: number, y: number, z: number, length: number, tallest: number, depth = .2) {
  let x = x0;
  while (x < x0 + length - .02) {
    const w = .022 + k.random() * .034, h = tallest * (.7 + .3 * k.random()), d = depth * (.78 + .22 * k.random()), color = covers[Math.floor(k.random() * covers.length)];
    if (x + w > x0 + length) break;
    const lean = k.random() > .9 ? .1 : (k.random() - .5) * .015, front = z + depth / 2 - k.random() * .025;
    k.at([x + w / 2, y, front], [0, 0, lean], () => {
      k.box("print", [0, h / 2, -d / 2 - .004], [w - .006, h - .012, d - .012], { r: 0, color: "#cdbf9f" });
      for (const s of [-1, 1]) k.box("fabric", [s * (w / 2 - .0015), h / 2, -d / 2], [.003, h, d], { r: 0, color });
      k.rod("fabric", [0, 0, -w * .1], [0, h, -w * .1], w / 2, { color, sides: 10 });
      if (k.random() > .35) for (const t of [.12, .86]) k.rod("alloy", [0, h * t, -w * .1], [0, h * t + .004, -w * .1], w / 2 + .0008, { color: "#c9a257", sides: 10 });
      const title = titles[Math.floor(k.random() * titles.length)], light = color === "#ddd0b6" || color === "#c49a4a";
      k.print([0, h * .5, w * .4 + .0012], [h * .56, w * .5], [150, 18], once("spine" + title + color, (c, cw, ch) => {
        c.fillStyle = color; c.fillRect(0, 0, cw, ch); c.fillStyle = light ? "#2c211a" : "#eadfc4"; c.font = `bold 14px ${sans}`; c.textAlign = "center"; c.fillText(title, cw / 2, 14, cw - 6);
      }), { turn: [0, 0, -Math.PI / 2] });
    });
    x += w + .002 + (lean > .05 ? .03 : 0);
  }
}

export function mug(k: Kit, at: V3, color = "#c8503a") {
  k.at(at, [0, .7, 0], () => {
    k.lathe("gloss", [0, 0, 0], [[0, 0], [.036, 0], [.041, .005], [.042, .096], [.04, .1], [.037, .097], [.036, .012], [0, .01]], { color, sides: 28 });
    k.add("gloss", new TorusGeometry(.027, .0062, 8, 18, Math.PI).rotateZ(-Math.PI / 2), [.041, .052, 0], { color });
    k.lathe("gloss", [0, .078, 0], [[0, 0], [.036, 0], [.036, .002]], { color: "#2a140a", sides: 24 });
  });
}

export function keyboard(k: Kit, at: V3, turn: number) {
  k.at(at, [.05, turn, 0], () => {
    k.box("plastic", [0, .011, 0], [.44, .022, .15], { r: .008, color: "#c9c2b2" });
    for (let row = 0; row < 5; row++) {
      const keys = row === 4 ? [.04, .04, .04, .2, .04] : Array.from({ length: 13 }, () => .0275);
      let x = -.205;
      keys.forEach((w, i) => {
        k.box("plastic", [x + w / 2, .028, -.052 + row * .027], [w - .004, .013, .023], { r: .004, color: row === 0 && !i ? "#c2412d" : i % 12 === 0 || row === 4 ? "#7d7a72" : "#e8e1d1" });
        x += w + .003;
      });
    }
    k.cable("rubber", [[.1, .01, -.075], [.12, .008, -.13], [.03, .008, -.17], [.08, .008, -.24]], .003, { color: dark });
  });
}

export function powerStrip(k: Kit, at: V3, turn: V3) {
  k.at(at, turn, () => {
    k.box("plastic", [0, 0, 0], [.42, .05, .065], { r: .012, soft: 2, color: "#d6d0c2" });
    for (let i = 0; i < 5; i++) {
      const x = -.15 + i * .07;
      k.drum("plastic", [x, .026, 0], .023, .005, { color: "#a9a498" });
      for (const s of [-1, 1]) k.drum("rubber", [x + s * .008, .0285, 0], .003, .002, { color: "#0a0a0a", sides: 8 });
      if (i % 2) { k.box("rubber", [x, .046, 0], [.036, .036, .04], { r: .008, color: dark }); k.cable("rubber", [[x, .064, 0], [x + .01, .1, .02], [x + .05, .09, .07], [x + .03, 0, .1], [x + .02, -.2, .08]], .0045, { color: i === 1 ? "#1b1b1e" : "#8a2b20" }); }
    }
    k.box("led", [.185, .028, 0], [.018, .006, .026], { r: .002, color: "#ff3a14" });
    k.coil("rubber", [-.3, -.01, .03], .065, 5, .0055, { color: "#e07a1f", turn: [1.2, .3, 0] });
  });
}

// Broken floor: an uneven outline, a chipped rim and a rough underside.
export function slabGeometry(width: number, depth: number, height: number, seed: number, sharp = 0) {
  const random = stream(seed), n = sharp ? 9 : 19, top: number[][] = [], rim: number[][] = [], mid: number[][] = [], low: number[][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i + (random() - .5) * .55) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    // Between an ellipse and a rectangle, with bites taken out of it.
    const square = 1 / Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, .2), bite = 1 + (random() - .62) * (.24 + sharp * .4);
    const x = c * square * bite * width / 2, z = s * square * bite * depth / 2, chip = .012 + random() * .035;
    top.push([x * (1 - chip * 1.6), sharp ? (random() - .7) * .34 : -random() * .005, z * (1 - chip * 1.6)]);
    rim.push([x, (sharp ? top[i][1] : 0) - .02 - chip * .8, z]);
    const out = 1.02 + random() * .08; mid.push([x * out, -height * (.3 + .2 * random()), z * out]);
    const under = .8 + random() * .3; low.push([x * under, -height, z * under]);
  }
  const at: number[] = [], tri = (...p: number[][]) => p.forEach(v => at.push(...v));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri([0, sharp ? .1 : 0, 0], top[j], top[i]);
    for (const [a, b] of [[top, rim], [rim, mid], [mid, low]]) { tri(a[i], a[j], b[j]); tri(a[i], b[j], b[i]); }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(at, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(new Float32Array(at.length / 3 * 2), 2));
  geometry.computeVertexNormals();
  return geometry;
}
