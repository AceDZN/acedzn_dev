import { BufferGeometry, Float32BufferAttribute, Group, MathUtils, TorusGeometry, type Matrix4 } from "three";
import { hoops, marks, pivots, spot } from "./course";
import { Kit, placed, repeat, type Fold, type Sheet, type V3 } from "./kit";
import type { Finishes } from "./materials";
import { graphite, hazard, label, slabGeometry } from "./props";

// Everything that throws, carries or drops him, and the places it lives in.
// As elsewhere, the origin of a platform is the middle of its top face.

const chain = (k: Kit, x: number, z: number, from: number, to: number, color = "#6a737a") => {
  k.rod("steel", [x, from, z], [x, to, z], .012, { color, sides: 5 });
  for (let y = from + .07, i = 0; y < to; y += .17, i++) k.box("steel", [x, y, z], i % 2 ? [.062, .12, .022] : [.022, .12, .062], { r: .008, color });
};

// ---- The workshop
export function toaster(k: Kit, w: number, d: number) {
  k.box("chrome", [0, -.52, 0], [w, .98, d - .1], { r: .24, soft: 5, color: "#dfe6e8" });
  k.box("gloss", [0, -.98, 0], [w + .06, .16, d - .04], { r: .06, soft: 3, color: "#b8452c" });
  k.box("chrome", [0, -.045, 0], [w - .34, .05, d - .5], { r: .02, soft: 2, color: "#c9d1d4" });
  // Two glowing slots, each with a slice just peeping out.
  for (const z of [-.32, .32]) {
    k.box("rubber", [0, -.018, z], [w - .56, .02, .34], { r: .006, color: "#0d0a09" }); k.box("led", [0, -.006, z - .12], [w - .7, .008, .03], { r: 0, color: "#ff6a1c" }); k.box("led", [0, -.006, z + .12], [w - .7, .008, .03], { r: 0, color: "#ff6a1c" });
    k.box("fabric", [0, -.05, z], [w - .8, .1, .15], { r: .04, soft: 3, color: "#c98a45" });
  }
  k.box("rubber", [w / 2 + .01, -.5, .1], [.03, .6, .06], { r: .01, color: "#17181a" }); k.box("plastic", [w / 2 + .08, -.3, .1], [.16, .09, .26], { r: .035, soft: 3, color: "#1d1f22" });
  k.print([0, -.5, d / 2 - .045], [.9, .3], [260, 88], label("POP", "MAX 1 PERSON", "#dfe6e8", "#a3271a"));
  return k.build();
}
export function bench(k: Kit, w: number, d: number) {
  for (let i = 0; i < 4; i++) k.box("wood", [(i - 1.5) * w / 4, -.05, 0], [w / 4 - .008, .1, d], { r: .012, grain: 2, color: ["#c19a6d", "#b58d62", "#c7a276", "#b08658"][i] });
  for (const x of [-1, 1]) { k.box("steel", [x * (w / 2 - .06), -.16, 0], [.07, .14, d - .1], { r: .01, color: "#b3402b" }); for (const z of [-1, 1]) k.box("steel", [x * (w / 2 - .1), -.9, z * (d / 2 - .2)], [.1, 1.5, .1], { r: .012, color: "#b3402b" }); }
  k.box("steel", [0, -.62, 0], [w - .5, .72, d - .7], { r: .02, soft: 2, color: "#a83a28" });
  for (const z of [-1, 1]) for (let i = 0; i < 3; i++) { k.box("steel", [0, -.38 - i * .23, z * (d / 2 - .34)], [w - .58, .2, .03], { r: .01, color: "#bd4a34" }); k.box("alloy", [0, -.34 - i * .23, z * (d / 2 - .31)], [.6, .02, .03], { r: .006 }); }
  // A vise on the corner, out of his way, and a yellow edge to jump from.
  k.box("steel", [w / 2 - .12, .07, d / 2 - .24], [.2, .14, .26], { r: .02, soft: 2, color: "#39505e" }); k.rod("alloy", [w / 2 + .04, .06, d / 2 - .36], [w / 2 + .04, .06, d / 2 - .02], .014);
  k.print([0, .003, -d / 2 + .09], [w - .06, .14], [500, 32], hazard, { turn: [-Math.PI / 2, 0, 0] });
  return k.build();
}
export function trolley(k: Kit, w: number, d: number) {
  k.box("steel", [0, -.06, 0], [w, .12, d], { r: .02, soft: 2, color: "#d99a2b" }); k.box("steel", [0, .004, 0], [w - .3, .012, d - .3], { r: .004, color: "#5b666e" });
  for (let i = 0; i < 20; i++) k.box("alloy", [-.72 + i % 5 * .36, .014, -.6 + Math.floor(i / 5) * .4], [.13, .008, .026], { r: .003, turn: [0, i % 2 ? .7 : -.7, 0], color: "#8a949b" });
  for (const z of [-1, 1]) k.print([0, -.06, z * (d / 2 + .004)], [w - .04, .1], [460, 20], hazard, { turn: [0, z < 0 ? Math.PI : 0, 0] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.ring("alloy", [x * (w / 2 - .09), .05, z * (d / 2 - .09)], .05, .014); k.rod("steel", [x * (w / 2 - .09), .08, z * (d / 2 - .09)], [x * .3, 3.9, z * .1], .011, { color: "#8a949b", sides: 5 }); }
  k.box("steel", [0, 3.92, 0], [w, .12, .34], { r: .02, color: "#39444c" }); for (const x of [-.7, .7]) k.drum("steel", [x, 4.04, 0], .1, .14, { turn: [Math.PI / 2, 0, 0], color: "#23292e" });
  return k.build();
}
export function tile(k: Kit, w: number, d: number, seed: number) {
  k.add("stone", slabGeometry(w, d, .34, 900 + seed, .5), [0, 0, 0], { color: "#a59c90" });
  // Hot cracks say it will not hold for long.
  for (let i = 0; i < 5; i++) { const a = i * 1.27 + seed; k.rod("led", [Math.cos(a) * .1, .004, Math.sin(a) * .1], [Math.cos(a + .3) * w * .4, .004, Math.sin(a + .3) * d * .4], .022, { color: "#ff6a1c", sides: 4 }); }
  return k.build();
}

// The room itself. Rows are drawn a stretch at a time, like the other rooms.
export function workshop(finishes: Finishes, sheet: Sheet, X: number) {
  const root = new Group(), k = new Kit(finishes, sheet, 611), rows: Group[] = [], from = marks.shop, to = marks.stacks;
  // Rails the trolleys hang from.
  for (const id of ["trolley-a", "trolley-b"]) { const { at } = spot(id); k.box("steel", [0, 5.17, at[2]], [X * 2, .16, .2], { r: .012, color: "#d99a2b" }); }
  for (const z of [-79.8, -97.3, -121]) for (const s of [-1, 1]) {
    k.at([s * (X - .06), 2.7, z + s * 3.6], [0, -s * Math.PI / 2, 0], () => {
      k.box("wood", [0, 0, 0], [2.2, 1.3, .04], { r: .008, grain: 0, color: "#8d7458" });
      for (let i = 0; i < 6; i++) { const x = -.86 + i * .34; k.rod("alloy", [x, .4, .05], [x, .4 - .3 - i % 3 * .1, .05], .016); k.ring("alloy", [x, .42, .05], .05, .016); }
      k.ring("rubber", [-.5, -.3, .08], .24, .07, { color: "#1b1c1e" }); k.coil("rubber", [.4, -.3, .06], .2, 5, .013, { turn: [Math.PI / 2, 0, 0], color: "#d9742a" });
    });
  }
  root.add(k.build());

  const cabinet = new Kit(finishes, sheet, 612); cabinet.box("steel", [0, .7, 0], [1.3, 1.5, .62], { r: .03, soft: 2, color: "#ffffff" });
  for (let i = 0; i < 5; i++) { cabinet.box("steel", [0, .26 + i * .25, .315], [1.2, .22, .03], { r: .01, color: "#eeeeee" }); cabinet.box("alloy", [0, .32 + i * .25, .345], [.9, .022, .03], { r: .006 }); }
  cabinet.box("wood", [0, 1.48, 0], [1.36, .05, .68], { r: .012, grain: 0 }); cabinet.box("plastic", [-.3, 1.64, 0], [.5, .28, .3], { r: .03, soft: 2, color: "#39505e" }); cabinet.lathe("alloy", [.35, 1.5, 0], [[0, 0], [.1, 0], [.11, .2], [.1, .2], [.09, .02], [0, .02]]);
  const bottle = new Kit(finishes, sheet, 613); bottle.lathe("gloss", [0, 0, 0], [[0, 0], [.17, 0], [.17, 1.2], [.13, 1.36], [.05, 1.44], [.05, 1.5], [0, 1.5]], { color: "#ffffff", sides: 18 }); bottle.drum("alloy", [0, 1.55, 0], .06, .1, { sides: 8 }); bottle.box("steel", [0, .9, .1], [.5, .04, .2], { r: .006, color: graphite });
  const link = new Kit(finishes, sheet, 614); chain(link, 0, 0, 0, 2); link.cable("steel", [[0, 0, 0], [0, -.1, 0], [.1, -.2, 0], [.04, -.3, 0], [-.07, -.24, 0]], .022, { color: "#b3402b" });
  const a: Matrix4[] = [], b: Matrix4[] = [], c: Matrix4[] = [], random = k.random;
  for (let z = from + 2, i = 0; z < to - 2; z += 1.9, i++) for (const s of [-1, 1]) {
    if ((i + (s > 0 ? 1 : 0)) % 3) a.push(placed([s * (X - .4), -.1 - random() * .12, -z], [(random() - .5) * .04, -s * Math.PI / 2 + (random() - .5) * .1, (random() - .5) * .05]));
    else for (const q of [-.24, .24]) b.push(placed([s * (X - .3), -.15, -z + q], [0, random() * 6, s * .05 * random()]));
    if (i % 2) c.push(placed([s * (2.5 + random()), 3.3 + random() * .5, -z], [0, random() * 6, 0]));
  }
  rows.push(repeat(cabinet.build(), a, ["#a83a28", "#39606e", "#c78b2b", "#5f6a70"]), repeat(bottle.build(), b, ["#d99a2b", "#3f7d5b", "#a33424"]), repeat(link.build(false), c));

  // A great extractor fan at each end, lit from behind.
  const fans = ([[1, -90.4], [-1, -110.5]] as const).map(([s, z]) => {
    const frame = new Group(), blades = new Group(); frame.position.set(s * (X - .03), 2.9, z); frame.rotation.y = -s * Math.PI / 2; root.add(frame);
    k.drum("led", [0, 0, .005], 1.04, .01, { turn: [Math.PI / 2, 0, 0], color: "#7a3512", sides: 40 }); k.add("steel", new TorusGeometry(1.12, .11, 10, 48), [0, 0, .1], { color: "#39444c" });
    for (let i = 0; i < 3; i++) k.rod("steel", [Math.cos(i * 2.094) * 1.1, Math.sin(i * 2.094) * 1.1, .24], [0, 0, .24], .022, { color: "#39444c" }); for (const r of [.4, .75]) k.add("steel", new TorusGeometry(r, .014, 6, 40), [0, 0, .24], { color: "#39444c" });
    frame.add(k.build());
    for (let i = 0; i < 5; i++) k.at([0, 0, .1], [0, 0, i * Math.PI * .4], () => k.box("steel", [0, .52, 0], [.42, .86, .03], { r: .012, turn: [0, .5, 0], color: "#59656d" })); k.drum("steel", [0, 0, .12], .16, .16, { turn: [Math.PI / 2, 0, 0], color: "#23292e" });
    blades.add(k.build()); frame.add(blades);
    return { frame, blades };
  });
  return { root, rows, update(s: number, dt: number) { root.visible = s > from - 62 && s < to + 9; for (const { blades } of fans) blades.rotation.z += dt * 2.6; } };
}

// ---- The street
export function mattress(k: Kit, w: number, d: number, seed: number) {
  const color = seed % 2 ? "#e4dccb" : "#cfdbe0", stripe = seed % 2 ? "#a83a2c" : "#2d6470";
  // On the bed of a sunken pickup.
  k.box("steel", [0, -.72, 0], [w - .1, .5, d + .5], { r: .06, soft: 2, color: "#4a565d" }); k.box("steel", [0, -1.2, 0], [w - .3, .7, d + .3], { r: .06, soft: 2, color: "#39444c" });
  k.box("fabric", [0, -.24, 0], [w, .46, d], { r: .17, soft: 5, color });
  for (const y of [-.06, -.42]) for (const s of [-1, 1]) { k.rod("fabric", [s * (w / 2 - .03), y, -d / 2 + .16], [s * (w / 2 - .03), y, d / 2 - .16], .026, { color: stripe }); k.rod("fabric", [-w / 2 + .16, y, s * (d / 2 - .03)], [w / 2 - .16, y, s * (d / 2 - .03)], .026, { color: stripe }); }
  for (let i = -2; i <= 2; i++) k.box("fabric", [i * w * .19, -.008, 0], [.1, .022, d - .3], { r: .008, color: stripe });
  for (let i = 0; i < 12; i++) k.drum("rubber", [(i % 4 - 1.5) * w * .19, .004, (Math.floor(i / 4) - 1) * d * .3], .035, .02, { color: "#f4efe2", sides: 10 });
  return k.build();
}
export function container(k: Kit, w: number, d: number, seed: number) {
  const color = seed % 2 ? "#d0603c" : "#4fa3ab", h = 1.5;
  k.box("steel", [0, -h / 2 - .02, 0], [w - .08, h, d - .08], { r: .02, color });
  for (const s of [-1, 1]) { for (let z = -d / 2 + .22; z < d / 2 - .1; z += .24) k.box("steel", [s * (w / 2 - .025), -h / 2, z], [.05, h - .2, .11], { r: .014, color }); for (let x = -w / 2 + .24; x < w / 2 - .1; x += .24) k.box("steel", [x, -h / 2, s * (d / 2 - .025)], [.11, h - .2, .05], { r: .014, color }); }
  for (const x of [-1, 1]) { for (const y of [-.05, -h + .03]) k.box("steel", [x * (w / 2 - .05), y, 0], [.12, .12, d], { r: .014, color }); for (const z of [-1, 1]) k.box("steel", [x * (w / 2 - .05), -h / 2, z * (d / 2 - .05)], [.12, h, .12], { r: .014, color }); }
  for (const y of [-.05, -h + .03]) for (const z of [-1, 1]) k.box("steel", [0, y, z * (d / 2 - .05)], [w, .12, .12], { r: .014, color });
  for (let z = -d / 2 + .3; z < d / 2 - .2; z += .3) k.box("steel", [0, .001, z], [w - .3, .02, .12], { r: .006, color });
  for (const s of [-1, 1]) k.print([s * (w / 2 + .004), -.72, 0], [1.9, .5], [340, 90], label("ACE LINES", "THIS WAY UP", seed % 2 ? "#d0603c" : "#4fa3ab", "#fff4dc"), { turn: [0, s * Math.PI / 2, 0] });
  // Slings up to the travelling block on the gantry.
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.rod("steel", [x * (w / 2 - .1), 0, z * (d / 2 - .1)], [x * .3, 7.4, 0], .022, { color: "#23272b", sides: 5 });
  k.box("steel", [0, 7.6, 0], [1.1, .5, .5], { r: .05, soft: 2, color: "#d99a2b" }); for (const x of [-.3, .3]) k.rod("steel", [x, 7.8, 0], [x, 9.4, 0], .02, { color: "#23272b", sides: 5 });
  return k.build();
}
export function board(k: Kit, w: number, d: number) {
  const outline = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2, y = Math.sin(a), wide = y > 0 ? (1 - y ** 2.6) ** .62 : (1 - (-y) ** 5) ** .5; return [Math.sign(Math.cos(a)) * Math.max(.02, wide) * (Math.abs(Math.cos(a)) < 1e-6 ? 0 : 1) * w / 2, y * d / 2] as const; });
  k.at([0, -.05, 0], [-Math.PI / 2, 0, 0], () => k.hull("gloss", outline, .1, [0, 0, 0], { r: .12, bevel: .035, color: "#f1e6cc" }));
  k.box("wood", [0, .003, .05], [.05, .012, d * .86], { r: 0, grain: 2, color: "#7a4a28" });
  for (const [z, color, wide] of [[.62, "#c2412d", .2], [.36, "#d99a2b", .14], [.16, "#0f766e", .1]] as const) k.box("gloss", [0, .001, z], [w * .93, .014, wide], { r: 0, color });
  k.box("rubber", [0, .004, d * .36], [w * .5, .016, .34], { r: .005, color: "#1c1e21" });
  for (const x of [-.3, 0, .3]) k.box("plastic", [x, -.2, d * .4], [.02, .22, .2], { r: .008, color: "#c2412d" });
  return k.build();
}
// The crane he swings from and the gantries over the hanging boxes.
const trim: Fold = { alloy: "steel", rubber: "steel" };
export function yard(finishes: Finishes, sheet: Sheet) {
  const k = new Kit(finishes, sheet, 640, 2.4, trim), [, , pz] = pivots.find(({ id }) => id === "crane")!.at, yellow = "#d9962a";
  const lattice = (from: V3, to: V3, wide: number, steps: number) => {
    const up = Math.abs(to[1] - from[1]) > Math.abs(to[0] - from[0]), at = (t: number, a: number, b: number): V3 => { const p = [0, 1, 2].map(i => from[i] + (to[i] - from[i]) * t); return up ? [p[0] + a * wide, p[1], p[2] + b * wide] : [p[0], p[1] + a * wide, p[2] + b * wide]; };
    for (const a of [-.5, .5]) for (const b of [-.5, .5]) k.rod("steel", at(0, a, b), at(1, a, b), .07, { color: yellow, sides: 6 });
    for (let i = 0; i < steps; i++) { const t = i / steps, u = (i + 1) / steps, flip = i % 2 ? 1 : -1; for (const e of [-.5, .5]) { k.rod("steel", at(t, e, -.5 * flip), at(u, e, .5 * flip), .035, { color: yellow, sides: 5 }); k.rod("steel", at(t, -.5 * flip, e), at(u, .5 * flip, e), .035, { color: yellow, sides: 5 }); } }
  };
  lattice([-9, -1, pz], [-9, 17, pz], 1.3, 12); lattice([-13, 16.4, pz], [6, 16.4, pz], 1, 15);
  k.box("gloss", [-9, 14.6, pz + 1.3], [1.6, 1.8, 1.5], { r: .1, soft: 2, color: "#e4e0d6" }); k.box("gloss", [-8.17, 14.8, pz + 1.3], [.05, 1, 1.2], { r: .02, color: "#1b2530" }); k.box("stone", [-12.6, 15.2, pz], [1.4, 1.8, 1.3], { r: .06, soft: 2, color: "#8d8a84" });
  for (const x of [-12.8, 5.6]) k.rod("steel", [-9, 20.2, pz], [x, 16.9, pz], .04, { color: graphite }); k.rod("steel", [-9, 17, pz], [-9, 20.3, pz], .12, { color: yellow });
  k.box("steel", [0, 15.7, pz], [1, .4, .9], { r: .04, color: graphite });
  for (const id of ["box-a", "box-b"]) { const { at } = spot(id); for (const s of [-1, 1]) { for (const z of [-1.1, 1.1]) k.rod("steel", [s * 7, -1, at[2] + z * 1.4], [s * 6.6, 11.4, at[2] + z * .4], .13, { color: "#a8452c" }); for (const y of [3, 7]) k.rod("steel", [s * 6.85, y, at[2] - 1.2], [s * 6.85, y, at[2] + 1.2], .07, { color: "#a8452c" }); } k.box("steel", [0, 11.5, at[2]], [14.4, .5, .7], { r: .04, soft: 2, color: "#a8452c" }); for (let x = -6; x <= 6; x += 1.5) k.box("steel", [x, 11.5, at[2]], [.08, .44, .78], { r: .01, color: "#8b3822" }); }
  return k.build();
}

// ---- Space
export function drum(k: Kit, w: number, seed: number) {
  const r = w / 2, color = ["#a3161c", "#0f766e", "#4a2350"][seed % 3];
  k.lathe("gloss", [0, -1.05, 0], [[0, -.95], [r - .12, -.95], [r - .12, .92], [0, .92]], { color, sides: 64 });
  k.lathe("fabric", [0, 0, 0], [[0, 0], [r - .16, 0], [r - .06, -.04], [r - .06, -.12]], { color: "#f3ecd9", sides: 64 });
  for (const y of [-.1, -1.98]) k.add("chrome", new TorusGeometry(r - .04, .085, 10, 64), [0, y, 0], { turn: [Math.PI / 2, 0, 0], color: "#d5dadd" });
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, x = Math.cos(a) * (r - .03), z = Math.sin(a) * (r - .03); k.rod("alloy", [x, -.1, z], [x, -1.95, z], .03, { sides: 6 }); k.box("alloy", [x, -1.05, z], [.16, .42, .16], { r: .05, soft: 2, turn: [0, -a, 0] }); }
  // Rings in the skin show him where the middle is.
  for (const [q, tone] of [[.62, "#d2a24a"], [1.2, "#e2d5b4"]] as const) k.add("gloss", new TorusGeometry(q, .02, 6, 48), [0, .003, 0], { turn: [Math.PI / 2, 0, 0], color: tone });
  return k.build();
}
export function keyboard(k: Kit, w: number, d: number) {
  k.box("plastic", [0, -.62, 0], [w, .6, d], { r: .16, soft: 4, color: "#1c1a26" }); k.box("led", [0, -.31, 0], [w - .5, .02, d - .5], { r: 0, color: "#5a34c8" });
  const size = (w - .5) / 12, high = (d - .5) / 5;
  for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) {
    if (j === 4 && i > 3 && i < 9) { if (i === 4) k.box("plastic", [size * .5, -.14, d / 2 - .25 - high / 2], [size * 5 - .07, .28, high - .07], { r: .07, soft: 2, color: "#d6ff1f" }); continue; }
    const hot = j === 1 && i === 2 || j === 2 && i > 0 && i < 4;
    k.box("plastic", [-w / 2 + .25 + size * (i + .5), -.14, -d / 2 + .25 + high * (j + .5)], [size - .07, .28, high - .07], { r: .07, soft: 2, color: hot ? "#ffb84d" : i === 0 || i === 11 ? "#6d5a9c" : "#d9d5e2" });
  }
  k.cable("rubber", [[0, -.6, -d / 2], [.6, -.8, -d / 2 - 1.4], [-1.6, -1.6, -d / 2 - 2.4], [-3.6, -1.1, -d / 2 - 1.8], [-5.4, -2.2, -d / 2 - 2.6]], .07, { color: "#2a2540", steps: 40 });
  return k.build();
}
export function paperPlane(k: Kit, w: number, d: number) {
  // Two wings, two folds and a keel. Every sheet has a front and a back.
  const nose: V3 = [0, 0, -d * .78], wide = w * .92, tail = d * .56, points: number[] = [], sheet = (a: V3, b: V3, c: V3) => points.push(...a, ...b, ...c, ...a, ...c, ...b);
  for (const s of [-1, 1]) { sheet(nose, [s * .24, 0, tail], [s * wide, .22, tail]); sheet(nose, [0, -.62, tail - .1], [s * .24, 0, tail]); sheet([s * .24, .012, tail], nose, [s * wide * .5, .13, tail - .5]); }
  const paper = new BufferGeometry(); paper.setAttribute("position", new Float32BufferAttribute(points, 3)); paper.setAttribute("uv", new Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2)); paper.computeVertexNormals();
  k.add("fabric", paper, [0, 0, 0], { color: "#fbf6e8" });
  for (const s of [-1, 1]) for (let i = 1; i < 6; i++) { const t = i / 6; k.rod("fabric", [s * (.24 + (wide - .24) * t) * .3, .02 + .066 * t, MathUtils.lerp(nose[2], tail, .3)], [s * (.24 + (wide - .24) * t), .02 + .22 * t, tail - .02], .008, { color: "#7fb0c4", sides: 4 }); }
  k.rod("fabric", [-.02, .012, nose[2] + .4], [-.02, .012, tail], .01, { color: "#c2412d", sides: 4 });
  return k.build();
}
export function hat(k: Kit, w: number) {
  const r = w / 2, dark = "#241d33";
  k.lathe("fabric", [0, 0, 0], [[0, 0], [r - .25, 0], [r, -.2], [r + .18, -1.9], [r + 1.7, -2.75], [r + 1.75, -2.85], [r + .1, -2.1], [r - .3, -1.9], [0, -1.9]], { color: dark, sides: 72 });
  for (const [q, y] of [[r - .22, -.02], [r + .2, -1.88], [r + 1.5, -2.66], [r + 1.15, -2.46]]) k.add("fabric", new TorusGeometry(q, .03, 6, 72), [0, y, 0], { turn: [Math.PI / 2, 0, 0], color: "#56477a" });
  // The same loud flowers as the one on his head.
  const colors = ["#e0567a", "#f2a33c", "#2fa7a0", "#8fb83a", "#7a55c8", "#e9dcc0"];
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4, top = i < 14, q = top ? Math.sqrt((i + .6) / 14) * (r - .5) : r + .1, y = top ? .006 : -.55 - i % 3 * .45, lean = top ? 0 : .1;
    k.at([Math.cos(a) * (q + (top ? 0 : lean)), y, Math.sin(a) * (q + (top ? 0 : lean))], top ? [0, a, 0] : [0, -a, -Math.PI / 2 + .1], () => { for (let p = 0; p < 5; p++) k.drum("fabric", [Math.cos(p * 1.257) * .15, 0, Math.sin(p * 1.257) * .15], .13, .014, { color: colors[i % 6], sides: 10 }); k.drum("fabric", [0, .006, 0], .08, .018, { color: colors[(i + 2) % 6], sides: 10 }); });
  }
  return k.build();
}
export function record(k: Kit, w: number) {
  const r = w / 2; k.lathe("gloss", [0, 0, 0], [[0, 0], [r - .06, 0], [r, -.05], [r - .06, -.12], [0, -.12]], { color: "#131217", sides: 96 });
  for (let i = 0; i < 9; i++) k.add("gloss", new TorusGeometry(1.25 + i * .21, .012, 5, 80), [0, 0, 0], { turn: [Math.PI / 2, 0, 0], color: i % 3 ? "#26242d" : "#3c3848" });
  k.lathe("fabric", [0, .008, 0], [[0, 0], [1.05, 0], [1.06, -.01]], { color: "#d6ff1f", sides: 48 }); k.lathe("fabric", [0, .013, 0], [[0, 0], [.7, 0], [.71, -.01]], { color: "#3a1437", sides: 48 }); k.drum("alloy", [0, .03, 0], .09, .06, { sides: 16 });
  k.print([0, .024, .42], [1, .26], [240, 62], label("SIDE A", "", "#3a1437", "#d6ff1f"), { turn: [-Math.PI / 2, 0, 0] });
  return k.build();
}

// ---- What moves by itself
export function hooks(finishes: Finishes, sheet: Sheet) {
  const root = new Group(), all = pivots.filter(({ id }) => id.startsWith("hook") || id === "crane").map(({ id, at: [x, y, z], reach }, i) => {
    const k = new Kit(finishes, sheet, 660 + i), group = new Group(), big = id === "crane"; group.position.set(x, y + reach, z);
    chain(k, 0, 0, -reach + .42, big ? .2 : .55, big ? "#3a4046" : undefined);
    k.box("steel", [0, -reach + .36, 0], [.2, .26, .16], { r: .04, soft: 2, color: "#d99a2b" }); k.cable("steel", [[0, -reach + .26, 0], [0, -reach + .16, 0], [.13, -reach + .04, 0], [.08, -reach - .12, 0], [-.07, -reach - .13, 0], [-.13, -reach - .02, 0]], .032, { color: "#b3402b", sides: 10, steps: 30 });
    // A bar through the hook, so there is something to hold with two hands.
    k.rod("alloy", [-.34, -reach, 0], [.34, -reach, 0], .024, { sides: 10 }); for (const s of [-1, 1]) k.rod("rubber", [s * .16, -reach, 0], [s * .34, -reach, 0], .034, { color: "#c2412d", sides: 10 });
    if (big) for (const s of [-1, 1]) k.rod("steel", [s * .1, .1, 0], [s * .1, 7.6, 0], .02, { color: "#1d2023", sides: 5 });
    group.add(k.build()); root.add(group);
    return { id, group, z, angle: 0 };
  });
  return {
    root,
    update(t: number, dt: number, held: string | undefined, angle: number, eye: number) {
      // Gone just before the camera would fly through the cable.
      all.forEach((one, i) => { const away = eye - one.z; one.group.visible = away > 1.5 && away < 70; one.angle = held === one.id ? angle : MathUtils.damp(one.angle, .09 * Math.sin(t * 1.25 + i * 2), 1.3, dt); one.group.rotation.x = one.angle; });
    },
  };
}
export function hoopLights(finishes: Finishes, sheet: Sheet) {
  const k = new Kit(finishes, sheet, 690), root = new Group();
  k.add("led", new TorusGeometry(1.7, .035, 8, 64), [0, 0, 0], { color: "#ffb547" }); k.add("alloy", new TorusGeometry(1.8, .06, 8, 64), [0, 0, 0], { color: "#d2a24a" });
  for (let i = 0; i < 12; i++) k.at([0, 0, 0], [0, 0, i * Math.PI / 6], () => k.box("alloy", [0, 1.92, 0], [.09, .16, .09], { r: .02, color: "#f0c56a" }));
  const model = k.build(false), rings = hoops.map(([x, y, s]) => { const one = model.clone(); one.position.set(x, y, -s); root.add(one); return one; });
  return {
    root,
    // hit: when he went through each of them.
    update(t: number, s: number, hit: readonly number[], now: number) {
      rings.forEach((ring, i) => { const at = hoops[i][2] - s, since = now - hit[i]; ring.visible = at > -8 && at < 90; ring.rotation.z = t * .35 + i; ring.scale.setScalar(1 + (since > 0 && since < .8 ? .35 * Math.sin(since / .8 * Math.PI) : 0)); });
    },
  };
}
