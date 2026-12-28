import { BufferGeometry, Float32BufferAttribute, Group, type Matrix4, Shape, ShapeGeometry } from "three";
import { marks, spot } from "./course";
import { Kit, nearby, placed, repeat, type Sheet } from "./kit";
import type { Finishes } from "./materials";
import { curtain } from "./obstacles";
import { graphite, hazard as stripes, label } from "./props";
import { shell } from "./street";
import { stream } from "./textures";

// Level 3: the metro, flooded to the platform edge. As elsewhere, the origin of
// a platform is the middle of its top face.
const teal = "#1f7a74", cream = "#dcd6c6";

export function quay(k: Kit, w: number, d: number, y: number, seed: number) {
  const deep = y > 3 ? .8 : y + .7;
  k.box("stone", [0, -.11, 0], [w, .22, d], { r: .03, soft: 2, color: "#bdb6a8" }); k.box("wall", [0, -.2 - deep / 2, 0], [w - .18, deep, d - .18], { r: .02, color: "#c3cac3" });
  for (const s of [-1, 1]) {
    k.box("gloss", [s * (w / 2 - .085), -.5, 0], [.03, .26, d - .24], { r: .01, color: teal }); k.box("gloss", [0, -.5, s * (d / 2 - .085)], [w - .24, .26, .03], { r: .01, color: teal });
    k.box("steel", [0, .004, s * (d / 2 - .26)], [w - .12, .016, .34], { r: .004, color: "#e0a81e" }); for (let x = -w / 2 + .2; x < w / 2 - .1; x += .17) for (const z of [-.08, .08]) k.drum("steel", [x, .016, s * (d / 2 - .26) + z], .035, .014, { sides: 8, color: "#f0bd3a" });
  }
  // Paving joints.
  for (let z = -d / 2 + 1; z < d / 2 - .6; z += .8) k.box("stone", [0, .001, z], [w - .1, .006, .02], { r: 0, color: "#6d675e" });
  if (y > 3) for (const s of [-1, 1]) for (const z of [-d / 2 + .7, d / 2 - .7]) k.drum("stone", [s * (w / 2 - .5), -(y + 1.4) / 2 - .5, z], .2, y + 1, { color: "#a7a498", sides: 14 });
  else k.print([0, -.86, d / 2 - .078], [1.7, .42], [340, 84], label(["LAVA SQUARE", "MOLTEN ST", "LAST STOP"][seed % 3], "mind the gap", "#e9e4d4", "#174f4b"));
  return k.build();
}
export function escalator(k: Kit, w: number, d: number, slope: number) {
  const root = new Group(), steps = new Group(), rise = Math.atan(slope), deep = .4;
  for (let z = -d / 2; z <= d / 2 + .01; z += deep) { k.box("steel", [0, slope * z - .14, z], [w - .3, .28, deep - .012], { r: .012, color: "#8d979b" }); k.box("steel", [0, slope * z + .003, z + deep / 2 - .04], [w - .34, .012, .05], { r: 0, color: "#e0a81e" }); }
  steps.add(k.build()); root.add(steps);
  k.at([0, 0, 0], [-rise, 0, 0], () => { const l = d / Math.cos(rise);
    for (const s of [-1, 1]) { k.box("steel", [s * (w / 2 - .07), -.1, 0], [.14, 1.1, l], { r: .04, soft: 2, color: "#b9c1c2" }); k.box("rubber", [s * (w / 2 - .07), .48, 0], [.16, .09, l + .2], { r: .04, soft: 2, color: "#17181a" }); for (let z = -l / 2 + .4; z < l / 2; z += 1.3) k.box("led", [s * (w / 2 - .145), .18, z], [.012, .05, .5], { r: 0, color: "#ffd9a0" }); }
    k.box("steel", [0, -.7, 0], [w, .5, l], { r: .06, soft: 2, color: "#5b666b" });
  });
  root.add(k.build());
  // The steps run down, against him.
  return { root, update(t: number) { const part = t * spot("stairs-up").belt! % deep; steps.position.set(0, slope * part, part); } };
}
export function pipe(k: Kit, w: number, d: number) {
  const r = w / 2 + .05, turn = [Math.PI / 2, 0, 0] as const;
  k.drum("steel", [0, -r, 0], r, d, { turn, color: "#4f7f78", sides: 26 }); for (let z = -d / 2 + .1; z <= d / 2; z += (d - .2) / 5) { k.drum("steel", [0, -r, z], r + .07, .12, { turn, color: "#39605b", sides: 26 }); for (let i = 0; i < 8; i++) k.drum("steel", [Math.cos(i * .785) * (r + .01), -r + Math.sin(i * .785) * (r + .01), z + .07], .025, .04, { turn, sides: 6, color: "#c0c7c8" }); }
  k.box("steel", [0, -.005, 0], [w * .7, .02, d - .3], { r: .006, color: "#9aa4a6" }); for (const z of [-3.2, 3.2]) for (const s of [-1, 1]) k.rod("steel", [s * .52, -r, z], [s * .52, 5, z], .03, { color: graphite });
  k.print([r + .01, -r, 1.4], [1.5, .3], [300, 60], label("HOT STEAM", "timing matters", "#e0a81e", "#17181a"), { turn: [0, Math.PI / 2, 0] });
  return k.build();
}
export function wagon(k: Kit, w: number, d: number, high: number, seed: number) {
  const h = d / 2, body = seed === 7 ? "#b9362a" : cream, line = seed === 7 ? cream : "#b9362a", panes = Math.floor((d - 1.6) / 1.5);
  shell(k, [[-h + .2, 0], [h - .2, 0], [h, -high], [-h, -high]], w, body, { r: .3, bevel: .14, finish: "steel" });
  for (const s of [-1, 1]) {
    for (let i = 0; i < panes; i++) { const z = -h + 1.5 + i * 1.5, door = i % 4 === 2; k.box("steel", [s * (w / 2 + .002), door ? -1.35 : -.98, z], [.03, door ? 1.9 : .86, 1.2], { r: .08, soft: 2, color: "#23282c" }); if ((i * 5 + seed) % 4) k.box("led", [s * (w / 2 + .014), -.98, z], [.012, .66, 1.02], { r: 0, color: "#6b5638" }); }
    k.box("steel", [s * (w / 2 + .006), -1.72, 0], [.03, .24, d - .5], { r: .01, color: line }); k.rod("steel", [s * (w / 2 - .16), .04, -h + .6], [s * (w / 2 - .16), .04, h - .6], .03, { color: "#7c868a" });
    // Cab ends: a windscreen, lamps, and a number.
    k.box("steel", [0, -.9, s * (h - .02)], [w - .5, .86, .06], { r: .12, soft: 3, color: "#14181b" }); for (const x of [-1, 1]) k.ball("led", [x * (w / 2 - .4), -1.75, s * (h + .01)], .14, { color: s < 0 ? "#fff0c8" : "#ff3a1c" });
    k.print([0, -.3, s * (h + .02)], [1.2, .2], [320, 50], label(seed === 7 ? "EXPRESS" : "LAST TRAIN", "", "#17181a", "#ffb02e"), { turn: [0, s < 0 ? Math.PI : 0, 0] });
  }
  for (let z = -h + .5; z < h - .3; z += .75) k.box("steel", [0, .003, z], [w - .5, .014, .05], { r: 0, color: seed === 7 ? "#8e2a20" : "#b4ae9f" });
  for (const z of [-h * .6, h * .1]) k.box("steel", [-w * .22, .012, z], [.7, .03, .9], { r: .03, soft: 2, color: "#7c868a" });
  k.box("steel", [0, -high - .2, 0], [w - .3, .5, d - .6], { r: .05, soft: 2, color: "#24282b" });
  return k.build();
}
export function fan(k: Kit, w: number) {
  const r = w / 2, turn = [Math.PI / 2, 0, 0] as const;
  k.lathe("steel", [0, 0, 0], [[r - .3, .0], [r - .02, 0], [r, -.04], [r, -.7], [r - .3, -.8], [r - .3, 0]], { color: "#d99a2b", sides: 56 }); k.drum("steel", [0, -.1, 0], r - .28, .06, { color: "#33393e", sides: 48 });
  for (const a of [.5, 1, 1.5, 2, 2.5]) k.ring("steel", [0, -.03, 0], a, .03, { turn, color: "#828d92" }); for (let i = 0; i < 12; i++) k.rod("steel", [0, -.03, 0], [Math.cos(i * Math.PI / 6) * (r - .2), -.03, Math.sin(i * Math.PI / 6) * (r - .2)], .028, { color: "#828d92", sides: 6 });
  k.drum("steel", [0, -2.4, 0], .7, 4.4, { color: "#454d54" }); return k.build();
}

// The arched lining: walls up to the spring line, then half an ellipse.
const half = 6, spring = 3.4, crown = 5;
const outline = (i: number, n: number) => { if (i === 0) return [-half, -1.6, 1, 0]; if (i === n) return [half, -1.6, -1, 0]; const a = Math.PI * (1 - (i - 1) / (n - 2)), c = Math.cos(a), s = Math.sin(a); return [c * half, spring + s * crown, -c, -s]; };
function lining(length: number) {
  const n = 26, points: number[] = [], normals: number[] = [], index: number[] = [];
  for (let i = 0; i <= n; i++) for (const z of [0, -length]) { const [x, y, nx, ny] = outline(i, n); points.push(x, y, z); normals.push(nx, ny, 0); }
  for (let i = 0; i < n; i++) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geometry = new BufferGeometry(); geometry.setAttribute("position", new Float32BufferAttribute(points, 3)); geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3)); geometry.setAttribute("uv", new Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2)); geometry.setIndex(index);
  return geometry;
}
const rib = (k: Kit, z: number, thick: number, color: string, finish: "stone" | "gloss") => k.cable(finish, Array.from({ length: 27 }, (_, i) => { const [x, y, nx, ny] = outline(i, 26); return [x + nx * .02, y + ny * .02, z] as const; }), thick, { color, steps: 60, sides: 6 });

export function metroZone(finishes: Finishes, sheet: Sheet) {
  const root = new Group(), random = stream(303), L = 8, from = marks.metro - 11, to = marks.blast + 9;
  const fold = { alloy: "steel", rubber: "steel", plastic: "steel" } as const;
  const station = new Kit(finishes, sheet, 311, 1.6, fold), tunnel = new Kit(finishes, sheet, 312, 2.2, fold);
  station.add("wall", lining(L), [0, 0, 0], { color: "#c9d0c8" }); rib(station, 0, .1, teal, "gloss");
  tunnel.add("stone", lining(L), [0, 0, 0], { color: "#77706a" }); for (const z of [0, -L / 2]) rib(tunnel, z, .22, "#8d857c", "stone");
  for (const s of [-1, 1]) {
    // Courses of tile, posters in frames, tubes of cold light.
    for (const y of [.9, 1.16, 3.25]) station.box("gloss", [s * (half - .02), y, -L / 2], [.05, y === 1.16 ? .34 : .06, L], { r: .012, color: teal }); for (let y = .3; y < 3.2; y += .42) station.box("wall", [s * (half - .008), y, -L / 2], [.02, .018, L], { r: 0, color: "#7d857e" });
    station.box("steel", [s * (half - .05), 2.2, -L / 2], [.08, 1.5, 2.3], { r: .03, soft: 2, color: "#3b4448" });
    station.box("steel", [s * 2.2, 7.86, -L / 2], [.34, .12, 3.2], { r: .04, soft: 2, color: "#59626a" }); station.box("led", [s * 2.2, 7.78, -L / 2], [.18, .05, 3], { r: 0, color: "#d8f4ea" });
    for (let i = 0; i < 5; i++) tunnel.rod("steel", [s * (half - .16), 1.5 + i * .3, 0], [s * (half - .16), 1.5 + i * .3, -L], .05 + i % 2 * .03, { color: ["#17181a", "#b3402b", "#26292c", "#3b5e6a", "#17181a"][i], sides: 7 });
    for (const z of [-1, -5]) tunnel.box("steel", [s * (half - .1), 2.1, z], [.1, 1.7, .12], { r: .02, color: "#59626a" });
    tunnel.box("steel", [s * (half - .12), 3.7, -3], [.2, .3, .5], { r: .04, soft: 2, color: "#3b4448" }); tunnel.box("led", [s * (half - .24), 3.7, -3], [.05, .18, .36], { r: .02, color: s > 0 ? "#ffb35a" : "#bfe8dc" });
  }
  const tiled: Matrix4[] = [], bare: Matrix4[] = [];
  for (let s = from; s < to; s += L) (s < 972 || s > 1141 ? tiled : bare).push(placed([0, 0, -s]));
  const rows = [repeat(station.build(false), tiled), repeat(tunnel.build(false), bare)]; root.add(...rows);

  const k = new Kit(finishes, sheet, 313, 1.4, fold);
  const ads: [string, string, string, string][] = [["ACE CREAM", "melts in seconds", "#f0c9b0", "#7a1f3a"], ["HIGHER", "ground, now renting", "#2d6470", "#f0ead8"], ["STAIRS", "were free all along", "#e0a81e", "#17181a"], ["TRY", "the other platform", "#54305c", "#f3d9a0"]];
  tiled.forEach((_, i) => { for (const side of [-1, 1]) { const at = tiled[i].elements[14] - L / 2, [title, line, tone, ink] = ads[(i * 2 + (side > 0 ? 1 : 0)) % 4]; k.print([side * (half - .095), 2.2, at], [2.1, 1.3], [420, 260], label(title, line, tone, ink), { turn: [0, -side * Math.PI / 2, 0] }); } });
  // The gauges the trolleys hang from.
  for (const id of ["cart-a", "cart-b"]) { const { at } = spot(id); k.box("steel", [0, at[1] + 4.17, at[2]], [10, .16, .2], { r: .012, color: "#d99a2b" }); }
  // Hanging clock and directions.
  for (const [s, text, line] of [[930, "LAVA SQUARE", "change for higher ground"], [1158, "LAST STOP", "all change, quickly"]] as const) { k.box("steel", [0, 6.7, -s], [4.6, .8, .16], { r: .05, soft: 2, color: "#17181a" }); k.print([0, 6.7, -s + .09], [4.4, .68], [600, 92], label(text, line, "#17181a", "#ffb02e")); for (const x of [-1.8, 1.8]) k.rod("steel", [x, 7, -s], [x, 8.4, -s], .03, { color: graphite }); }
  // The low tunnel the express comes out of, roofed over so that it is never
  // seen waiting.
  const mouth = 941, long = 17; for (const x of [-1, 1]) { k.box("stone", [x * 1.62, 1.1, -mouth - long / 2], [.44, 5, long], { r: .03, color: "#7d766e" }); k.box("led", [x * 1.62, 2.9, -mouth + .02], [.22, .22, .05], { r: .04, color: "#ff3a1c" }); }
  k.box("stone", [0, 3.62, -mouth - long / 2], [3.7, .3, long + .1], { r: .04, soft: 2, color: "#8d857c" }); k.box("steel", [0, 1.2, -mouth - long], [3.2, 5, .3], { r: 0, color: "#0b0c0d" }); k.print([0, 3.62, -mouth + .07], [3.5, .2], [600, 34], stripes);
  // And where it leaves, through the wall by the stairwell.
  for (const x of [-1, 1]) k.box("stone", [x * 1.62, 1.1, -from - .1], [.44, 5, .5], { r: .03, color: "#8d857c" }); k.box("stone", [0, 3.6, -from - .1], [3.7, .4, .5], { r: .04, soft: 2, color: "#8d857c" }); k.box("steel", [0, 1.1, -from - .06], [2.9, 4.8, .04], { r: 0, color: "#0b0c0d" });
  // Walls at both ends: the stairwell he was washed down, and the way out.
  k.box("stone", [0, 3, -from + .2], [13, 11, .5], { r: .02, color: "#7d766e" }); for (const s of [-1, 1]) k.box("stone", [s * 4.6, 3.4, -to + .4], [4.4, 12, .7], { r: .04, soft: 2, color: "#5d5552" }); k.box("stone", [0, 8, -to + .4], [6, 3.4, .7], { r: .04, soft: 2, color: "#5d5552" });
  // Broken edges round the hole, and what fell out of it.
  for (let i = 0; i < 22; i++) { const a = -.35 + i / 21 * (Math.PI + .7), r = .8 + random() * .5; k.box("stone", [Math.cos(a) * 2.85, 3.6 + Math.sin(a) * 2.95, -to + .7 + random() * .4], [r, r * .8, r], { r: .1, soft: 2, turn: [random() * 3, random() * 3, a], color: ["#6b625e", "#575050"][i % 2] }); }
  for (let i = 0; i < 18; i++) { const side = i % 2 ? 1 : -1, r = .5 + random() * .9; k.box("stone", [side * (2.9 + random() * 2.4), random() * .9, -to + 1.4 + random() * 3], [r, r, r], { r: .1, soft: 2, turn: [random() * 3, random() * 3, random() * 3], color: "#6b625e" }); }
  root.add(k.build());
  const spill = curtain(7, 8.4); spill.mesh.position.set(0, 3.4, -from - .15); root.add(spill.mesh);
  const hole = new Shape(); for (let i = 0; i <= 22; i++) { const a = i / 22 * Math.PI * 2, r = i % 22 ? 2.7 + Math.sin(i * 2.7) * .35 : 2.9; if (i) hole.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.15); else hole.moveTo(r, 0); }
  const glow = new Kit(finishes, sheet, 314); glow.add("led", new ShapeGeometry(hole), [0, 4.2, -to - .2], { color: "#a8340c" }); root.add(glow.build(false));
  return { root, update(s: number) { root.visible = true; for (const row of rows) nearby(row, 12 - s, -s - 120); spill.mesh.visible = s < 950; } };
}
export type MetroZone = ReturnType<typeof metroZone>;
