import { AdditiveBlending, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, FrontSide, Group, LatheGeometry, MathUtils, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from "three";
import { bumps, geyserBeat, geysers, marks } from "./course";
import { yard } from "./extras";
import { Kit, nearby, placed, repeat, type Sheet } from "./kit";
import { heat, type Finishes } from "./materials";
import { graphite, label, once } from "./props";
import { cloudNoise } from "./sky";
import { stream } from "./textures";

// Level 2: dusk over a drowned street. Vehicles are modelled around the
// middle of their roof, nose towards -z.
type Point = readonly [number, number];
const glass = "#141b22";

// A body is a side profile pulled across its width. Profiles run from the
// nose (left) to the tail (right), y down from the roof.
export function shell(k: Kit, profile: readonly Point[], w: number, color: string, look: { r?: number; bevel?: number; finish?: "gloss" | "steel" } = {}) {
  k.at([0, 0, 0], [0, -Math.PI / 2, 0], () => k.hull(look.finish ?? "gloss", profile, w, [0, 0, 0], { color, r: look.r ?? .16, bevel: look.bevel ?? .07 }));
}
function wheels(k: Kit, w: number, y: number, at: readonly number[], r = .36) {
  for (const z of at) for (const s of [-1, 1]) {
    k.lathe("rubber", [s * (w / 2 - .1), y, z], [[r * .55, -.11], [r * .92, -.12], [r, -.07], [r, .07], [r * .92, .12], [r * .55, .11]], { turn: [0, 0, Math.PI / 2], color: "#17171a", sides: 28 });
    k.lathe("alloy", [s * (w / 2 - .04), y, z], [[0, .02], [r * .2, .03], [r * .5, .0], [r * .58, .03], [r * .58, -.05], [0, -.05]], { turn: [0, 0, -s * Math.PI / 2], sides: 24 });
  }
}
const lamps = (k: Kit, w: number, y: number, z: number, front: boolean) => { for (const s of [-1, 1]) { k.box("gloss", [s * (w / 2 - .22), y, z], [.3, .16, .06], { r: .03, soft: 2, color: "#22262b" }); k.box("led", [s * (w / 2 - .22), y, z + (front ? -.032 : .032)], [.22, .09, .02], { r: .008, color: front ? "#ffe6b8" : "#c01a0c" }); } };

export function van(k: Kit, w: number, l: number, seed: number) {
  const h = l / 2, white = ["#e4e0d6", "#d9dcdc", "#ece4d2"][seed % 3];
  shell(k, [[-h + 1.15, 0], [h - .02, 0], [h, -1.75], [-h, -1.75], [-h, -1.08], [-h + .62, -.86]], w, white);
  k.box("rubber", [0, -1.72, 0], [w - .06, .2, l - .1], { r: .04, color: "#1a1b1e" });
  // Windscreen, cab doors, sliding door seams, back doors.
  k.at([0, -.45, -h + .89], [.548, 0, 0], () => { k.box("gloss", [0, 0, 0], [w - .3, .92, .05], { r: .05, soft: 2, color: glass }); k.rod("rubber", [-.5, -.42, -.035], [.1, -.3, -.035], .012); });
  for (const s of [-1, 1]) {
    k.box("gloss", [s * w / 2, -.42, -h + 1.62], [.03, .5, .72], { r: .05, soft: 2, color: glass });
    for (const z of [-h + 1.16, -h + 2.1, -h + 3.4]) k.box("rubber", [s * (w / 2 + .002), -.85, z], [.012, 1.4, .016], { r: 0, color: "#5e5c57" });
    k.box("rubber", [s * (w / 2 + .012), -.98, .4], [.03, .1, l - 1.6], { r: .012, color: "#303338" });
    for (const z of [-h + 1.95, -h + 2.25]) k.box("alloy", [s * (w / 2 + .02), -.78, z], [.03, .035, .16], { r: .012 });
    k.box("gloss", [s * (w / 2 + .14), -.55, -h + 1.02], [.2, .26, .09], { r: .04, soft: 2, color: "#22262b" });
    k.print([s * (w / 2 + .012), -.5, .75], [1.7, .62], [340, 124], once("van" + seed % 3, (c, cw, ch) => { c.fillStyle = white; c.fillRect(0, 0, cw, ch); c.fillStyle = ["#0f766e", "#b56828", "#4a2350"][seed % 3]; c.font = "italic bold 58px 'Helvetica Neue', Arial, sans-serif"; c.fillText(["SAME DAY", "HOT FIX", "SHIP IT"][seed % 3], 8, 66, cw - 16); c.font = "20px Menlo, monospace"; c.fillText("deliveries, mostly", 12, 100); }), { turn: [0, s * Math.PI / 2, 0] });
  }
  for (const s of [-1, 1]) { k.box("gloss", [s * .42, -.5, h + .005], [.6, .5, .03], { r: .05, soft: 2, color: glass }); k.box("alloy", [s * .1, -1.05, h + .03], [.035, .3, .04], { r: .012 }); }
  k.box("rubber", [0, -.85, h + .008], [.016, 1.5, .012], { r: 0, color: "#5e5c57" });
  lamps(k, w, -1.2, h + .01, false); lamps(k, w, -1.2, -h - .01, true);
  // Roof ribs, a rack rail and a vent he can read as footing.
  for (let z = -h + 1.6; z < h - .2; z += .52) k.box("gloss", [0, .004, z], [w - .3, .022, .09], { r: .008, color: white });
  for (const s of [-1, 1]) k.box("steel", [s * (w / 2 - .1), .03, .55], [.04, .05, l - 1.9], { r: .012, color: graphite });
  wheels(k, w, -1.72, [-h + .95, h - .95]);
  return k.build();
}
export function bus(k: Kit, w: number, l: number, seed: number) {
  const h = l / 2, yellow = seed % 2 ? "#e8a81c" : "#eeb52b", panes = Math.floor((l - 2.4) / 1.24);
  shell(k, [[-h + .1, 0], [h - .06, 0], [h, -2.4], [-h, -2.4], [-h - .04, -1.1]], w, yellow, { r: .28, bevel: .12 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < panes; i++) { const z = -h + 1.75 + i * 1.24; k.box("rubber", [s * (w / 2 + .002), -.72, z], [.03, .74, 1.14], { r: .05, soft: 2, color: "#17181b" }); k.box("gloss", [s * (w / 2 + .012), -.72, z], [.03, .64, 1.04], { r: .06, soft: 2, color: (i * 7 + seed) % 5 === 0 ? "#5a3a24" : glass }); k.box("alloy", [s * (w / 2 + .03), -.66, z], [.014, .02, 1.02], { r: 0 }); }
    for (const y of [-1.26, -1.5, -2.02]) k.box("rubber", [s * (w / 2 + .012), y, .1], [.03, .06, l - .7], { r: .014, color: "#202124" });
    k.print([s * (w / 2 + .014), -1.75, 0], [3.4, .3], [520, 46], once("line" + yellow + seed % 5, (c, cw, ch) => { c.fillStyle = yellow; c.fillRect(0, 0, cw, ch); c.fillStyle = "#1c1a16"; c.font = "bold 36px 'Helvetica Neue', Arial, sans-serif"; c.textAlign = "center"; c.fillText("LAB SHUTTLE  LINE " + (4 + seed % 5), cw / 2, 36, cw - 10); }), { turn: [0, s * Math.PI / 2, 0] });
  }
  k.at([0, -.72, h - .01], [0, 0, 0], () => { for (const s of [-1, 1]) k.box("gloss", [s * .55, 0, 0], [.92, .72, .06], { r: .07, soft: 2, color: glass }); });
  k.at([0, -.66, -h - .02], [0, 0, 0], () => k.box("gloss", [0, 0, 0], [w - .4, .95, .06], { r: .1, soft: 2, color: glass }));
  k.box("rubber", [0, -1.26, h + .02], [w - .2, .07, .05], { r: .014, color: "#202124" });
  k.box("plastic", [0, -.17, h + .01], [1.7, .22, .07], { r: .03, soft: 2, color: "#191a1d" }); k.print([0, -.17, h + .047], [1.6, .16], [320, 32], once("sign" + seed % 2, (c, cw, ch) => { c.fillStyle = "#141414"; c.fillRect(0, 0, cw, ch); c.fillStyle = "#ffb02e"; c.font = "bold 26px Menlo, monospace"; c.textAlign = "center"; c.fillText(seed % 2 ? "NOT IN SERVICE" : "HIGHER GROUND", cw / 2, 25, cw - 8); }));
  for (const s of [-1, 1]) for (const z of [-h - .02, h + .03]) k.ball("led", [s * (w / 2 - .22), -.19, z], .07, { color: "#ff5a1a" });
  lamps(k, w, -1.7, h + .01, false);
  // Roof: pressed seams, two hatches, rounded air unit off to one side.
  for (let z = -h + .5; z < h; z += .98) k.box("gloss", [0, .003, z], [w - .3, .016, .05], { r: .006, color: yellow });
  for (const z of [-h * .52, h * .45]) { k.box("steel", [.5, .02, z], [.78, .05, .78], { r: .03, soft: 2, color: "#d6cdb8" }); k.box("rubber", [.5, .03, z], [.62, .05, .62], { r: .03, soft: 2, color: "#2a2c30" }); }
  for (const s of [-1, 1]) k.rod("steel", [s * (w / 2 - .14), .03, -h + .4], [s * (w / 2 - .14), .03, h - .4], .025, { color: "#c98f14" });
  wheels(k, w, -2.35, [-h + 1.6, h - 2], .46);
  return k.build();
}
export function car(k: Kit, w: number, l: number, seed: number) {
  const h = l / 2, color = ["#a83a2c", "#2d6470", "#7c8a4a"][seed % 3];
  // The cabin is what he lands on. The bonnet and boot are nearly under.
  shell(k, [[-h + .5, 0], [h - .5, 0], [h + .2, -.6], [-h - .15, -.6]], w - .3, color, { r: .18, bevel: .1 });
  shell(k, [[-h - 1, -.68], [-h - .1, -.56], [h + .15, -.56], [h + .75, -.66], [h + .8, -1.3], [-h - 1.1, -1.3]], w, color, { r: .16, bevel: .1 });
  k.at([0, -.31, -h + .16], [.8, 0, 0], () => k.box("gloss", [0, 0, 0], [w - .56, .74, .04], { r: .06, soft: 2, color: glass }));
  k.at([0, -.31, h - .13], [-.86, 0, 0], () => k.box("gloss", [0, 0, 0], [w - .56, .74, .04], { r: .06, soft: 2, color: glass }));
  for (const s of [-1, 1]) { for (const [z, long] of [[-.62, 1.02], [.62, 1.02]]) k.box("gloss", [s * (w / 2 - .145), -.31, z], [.03, .38, long], { r: .08, soft: 2, color: glass }); k.box("gloss", [s * (w / 2 + .08), -.55, -h + .3], [.18, .14, .1], { r: .04, soft: 2, color }); k.box("alloy", [s * (w / 2 + .01), -.8, .2], [.03, .03, .2], { r: .01 }); k.rod("alloy", [s * (w / 2 - .3), .025, -h + .75], [s * (w / 2 - .3), .025, h - .75], .018); }
  for (const z of [-.9, .9]) k.box("steel", [0, .02, z], [w - .5, .035, .07], { r: .012, color: graphite });
  lamps(k, w, -.86, h + .78, false); k.box("alloy", [0, -1.06, h + .8], [w - .2, .12, .08], { r: .03, soft: 2 });
  k.print([0, -.86, h + .825], [.5, .12], [160, 40], label("LAVA 1", "", "#e8d9a4"));
  return k.build();
}
export function truck(k: Kit, w: number, l: number, seed: number) {
  const h = l / 2, tone = seed % 2 ? "#c9c3b4" : "#b9c2c2";
  // Ribbed box body with a cab in front.
  k.box("steel", [0, -1.28, 0], [w, 2.52, l], { r: .04, soft: 2, color: tone });
  for (const s of [-1, 1]) {
    for (let z = -h + .3; z < h; z += .46) k.box("steel", [s * (w / 2 + .012), -1.25, z], [.035, 2.3, .07], { r: .01, color: tone });
    k.print([s * (w / 2 + .034), -1.2, 0], [4.4, 1.5], [560, 190], once("truck" + seed % 2, (c, cw, ch) => { c.fillStyle = seed % 2 ? "#241026" : "#17120c"; c.fillRect(0, 0, cw, ch); c.fillStyle = seed % 2 ? "#d6ff1f" : "#ffb84d"; c.font = seed % 2 ? "italic bold 104px Georgia, serif" : "bold 110px 'Arial Narrow', Impact, sans-serif"; c.textAlign = "center"; c.fillText(seed % 2 ? "FuzzBox" : "tapecut", cw / 2, 128, cw - 40); }), { turn: [0, s * Math.PI / 2, 0] });
  }
  for (const s of [-1, 1]) { k.box("steel", [s * .59, -1.25, h + .02], [1.12, 2.3, .05], { r: .02, color: "#a7a394" }); for (const x of [.2, .4]) k.rod("alloy", [s * x, -2.3, h + .07], [s * x, -.2, h + .07], .018); }
  for (const [x, y] of [[-1, 0], [1, 0]]) k.box("alloy", [x * (w / 2 - .03), y - .02, 0], [.09, .09, l + .02], { r: .02, color: "#c0c5c9" });
  for (const z of [-h, h]) k.box("alloy", [0, -.02, z], [w, .09, .09], { r: .02, color: "#c0c5c9" });
  for (let z = -h + .7; z < h; z += .94) k.box("steel", [0, .004, z], [w - .24, .018, .07], { r: .006, color: tone });
  k.box("steel", [0, .012, -h + .5], [w - .3, .02, .5], { r: .004, color: "#d99a2b" });
  k.at([0, -.9, -h - .95], [0, 0, 0], () => { shell(k, [[-.72, .1], [.75, .3], [.85, -1.9], [-.95, -1.9], [-.95, -.9]], w - .16, seed % 2 ? "#54305c" : "#a85a26"); k.at([0, -.36, -.86], [.24, 0, 0], () => k.box("gloss", [0, 0, 0], [w - .5, .9, .04], { r: .08, soft: 2, color: glass })); });
  lamps(k, w, -2.2, h + .02, false); wheels(k, w, -2.7, [-h + .8, h - 1.2], .5);
  return k.build();
}

// Facades with deep windows, balconies and pipes, all from one kit each.
function facade(k: Kit, seed: number, plain = false) {
  const w = 11, h = [15, 19, 13][seed], random = stream(seed + 60), color = ["#b98a72", "#8d8791", "#c2a27a"][seed], holes: [number, number, number, number][] = [];
  const columns = 4, rows = Math.floor((h - 2.6) / 3);
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) holes.push([-w / 2 + 1.5 + i * 2.67, -h / 2 + 2.6 + j * 3, 1.35, 1.75]);
  k.plate("stucco", [0, h / 2 - 1, 0], [w, h, .4], holes, { r: .02, bevel: .02, hole: seed === 2 ? .66 : .04, color });
  k.box("rubber", [0, h / 2 - 1, -.3], [w - .2, h - .4, .1], { r: 0, color: "#0a0a0c" });
  k.box("stone", [0, h - .95, .1], [w + .3, .34, .8], { r: .05, soft: 2, color: "#b7ada0" }); k.box("stone", [0, h - 1.25, .08], [w + .1, .16, .6], { r: .03, color: "#9b9186" });
  holes.forEach(([x, y, hw, hh], i) => {
    const lit = random() > .66, top = y + h / 2 - 1;
    k.box("gloss", [x, top, -.12], [hw + .06, hh + .06, .03], { r: 0, color: lit ? "#6d3f1f" : "#1b2530" }); if (lit) k.box("led", [x, top + .1, -.1], [hw - .2, hh - .5, .01], { r: 0, color: ["#8a4c1c", "#7c3f16", "#5f4a24"][i % 3] });
    if (plain) return;
    k.box("wood", [x, top, -.07], [.06, hh, .06], { r: .01, color: "#d8cdbb" }); k.box("wood", [x, top + .2, -.07], [hw, .06, .06], { r: .01, color: "#d8cdbb" }); k.box("stone", [x, top - hh / 2 - .06, .22], [hw + .3, .1, .3], { r: .02, color: "#b7ada0" });
    if (seed !== 1 && random() > .55) { k.box("stone", [x, top - hh / 2 - .16, .62], [hw + .8, .12, .9], { r: .02, color: "#a2988c" }); for (let b = 0; b <= 9; b++) k.rod("steel", [x - hw / 2 - .36 + b * (hw + .72) / 9, top - hh / 2 - .1, 1.03], [x - hw / 2 - .36 + b * (hw + .72) / 9, top - hh / 2 + .75, 1.03], .014, { color: "#25282c", sides: 5 }); k.rod("steel", [x - hw / 2 - .4, top - hh / 2 + .76, 1.03], [x + hw / 2 + .4, top - hh / 2 + .76, 1.03], .025, { color: "#25282c" }); }
    else if (random() > .6) { k.box("steel", [x, top - hh / 2 + .22, .4], [.8, .5, .42], { r: .03, soft: 2, color: "#c5c4bb" }); k.ring("alloy", [x, top - hh / 2 + .22, .62], .17, .012); }
  });
  if (!plain) k.rod("steel", [w / 2 - .25, -1, .32], [w / 2 - .25, h - 1.2, .32], .07, { color: "#5d6a6c" });
  // On the roof: a tank, vents and an aerial.
  k.drum("wood", [-w * .25, h + .9, -3], 1.15, 2, { color: "#8a6a4c", sides: 22 }); k.lathe("steel", [-w * .25, h + 2.2, -3], [[1.25, -.3], [.1, .5], [0, .5]], { color: "#5b5450", sides: 22 }); for (const a of [0, 1, 2, 3]) k.rod("steel", [-w * .25 + Math.cos(a * 1.57 + .8), h - 1, -3 + Math.sin(a * 1.57 + .8)], [-w * .25 + Math.cos(a * 1.57 + .8), h, -3 + Math.sin(a * 1.57 + .8)], .06, { color: graphite });
  k.rod("steel", [w * .3, h - 1, -2], [w * .3, h + 3.4, -2], .035, { color: graphite }); for (let i = 0; i < 4; i++) k.rod("steel", [w * .3 - .7 + i * .1, h + 1.6 + i * .5, -2], [w * .3 + .7 - i * .1, h + 1.6 + i * .5, -2], .018, { color: graphite });
  k.box("stucco", [0, h / 2 - 1, -4], [w - .3, h, 7.4], { r: .02, color });
  // A shop under water level: only its awning and sign still show.
  const sign = ["CAFE 451", "DINER", "HARDWARE"][seed];
  k.at([0, 1.02, .95], [.42, 0, 0], () => { for (let i = 0; i < 11; i++) k.box("fabric", [-3.6 + i * .72, 0, 0], [.72, .05, 1.7], { r: .01, color: i % 2 ? "#e4d8c0" : ["#a33424", "#2d6470", "#7c6a2a"][seed] }); });
  k.box("wood", [0, 2.02, .3], [5.4, .66, .12], { r: .03, soft: 2, color: "#3a2a20" }); k.print([0, 2.02, .365], [5.1, .5], [560, 56], (c, cw, ch) => { c.fillStyle = "#2a1d15"; c.fillRect(0, 0, cw, ch); c.fillStyle = "#ffd08a"; c.font = "bold 42px Georgia, serif"; c.textAlign = "center"; c.fillText(sign, cw / 2, 43); });
  return k.build();
}

function balloon(k: Kit, colors: readonly string[]) {
  const points = Array.from({ length: 24 }, (_, i) => { const t = i / 23, a = t * Math.PI * .93; return new Vector2(Math.max(.02, Math.sin(a) * 3.2 * (1 - .16 * t * t)), 4.2 * Math.cos(a) * (t > .5 ? 1.18 : 1)); });
  const geometry = new LatheGeometry(points.reverse(), 48), { position } = geometry.attributes; geometry.computeVertexNormals();
  k.add("fabric", geometry, [0, 0, 0]);
  const root = k.build(false), mesh = root.children[0] as Mesh, color = mesh.geometry.attributes.color, tint = new Color();
  for (let i = 0; i < position.count; i++) { const a = Math.atan2(position.getZ(i), position.getX(i)) / Math.PI / 2 + 1, y = position.getY(i); tint.set(Math.abs(y) < .5 ? colors[2] : colors[Math.floor(a * 16) % 2]); color.setXYZ(i, tint.r, tint.g, tint.b); }
  k.box("wood", [0, -6.6, 0], [.9, .7, .9], { r: .1, soft: 2, color: "#9a7346" }); for (const x of [-1, 1]) for (const z of [-1, 1]) k.rod("rubber", [x * .42, -6.3, z * .42], [x * .75, -4.6, z * .75], .018, { sides: 4 }); k.ball("led", [0, -5.6, 0], .16, { color: "#ffb35a" });
  root.add(k.build(false));
  return root;
}

// Someone else is making a run for it, over there.
function stranger(k: Kit, cape: string) {
  k.box("rubber", [0, 1.05, 0], [.42, .62, .26], { r: .1, soft: 3, color: "#1a1420" }); k.ball("rubber", [0, 1.56, 0], .2, { color: "#1a1420" }); k.lathe("rubber", [0, 1.66, 0], [[0, .16], [.16, .15], [.2, 0], [.32, -.05], [.32, -.07], [0, -.03]], { color: "#1a1420", sides: 16 });
  const root = k.build(false), limbs = [[-.12, .76, .72], [.12, .76, .72], [-.27, 1.3, .55], [.27, 1.3, .55]].map(([x, y, l]) => { k.rod("rubber", [0, 0, 0], [0, -l, 0], .075, { color: "#1a1420" }); const g = k.build(false); g.position.set(x, y, 0); root.add(g); return g; });
  const cloth = new PlaneGeometry(.7, 1, 4, 6).translate(0, -.5, 0), { position } = cloth.attributes; for (let i = 0; i < position.count; i++) position.setZ(i, .1 * Math.sin(position.getY(i) * 6) * -position.getY(i)); cloth.computeVertexNormals();
  k.add("print", cloth, [0, 0, 0], { color: cape }, true); const wing = k.build(false); wing.position.set(0, 1.36, .16); root.add(wing);
  return { root, limbs, wing };
}

export const flow = `
  uniform float uTime, uFlicker; varying vec2 vUv; varying vec3 vAt;
  ${cloudNoise}
  vec3 melt(float v) { vec3 c = mix(vec3(.09, .022, .012), vec3(.85, .15, 0.), smoothstep(.3, .5, v)); c = mix(c, vec3(1.7, .6, .03), smoothstep(.48, .68, v)); return mix(c, vec3(3.2, 2.4, 1.1), smoothstep(.72, .92, v)); }
`;

export function streetZone(finishes: Finishes, sheet: Sheet) {
  const root = new Group(), fire = new Group(), k = new Kit(finishes, sheet, 71), random = stream(9);
  const contacts: [number, number, number][] = [], far = [-marks.street - 1, -marks.swallow - 56], D = marks.street - 103;

  // The street itself, three facades taking turns.
  const [kinds, plain] = [false, true].map(simple => [0, 1, 2].map(i => facade(new Kit(finishes, sheet, 300 + i, 1.6, simple ? { steel: "stone", gloss: "stone", rubber: "stone", wood: "stone", fabric: "stone", alloy: "stone" } : { gloss: "steel", rubber: "steel", wood: "steel", alloy: "steel" }), i, simple))), places: Matrix4[][] = [[], [], []];
  for (const s of [-1, 1]) for (let i = 0; i < 32; i++) places[(i * 2 + (s > 0 ? 1 : 0)) % 3].push(placed([s * (13.4 + random() * .7), 0, far[0] - 8.6 - i * 11.3], [0, -s * Math.PI / 2, 0], [1, .94 + random() * .16, 1]));
  // Up close with every bar and sill, further off without them.
  const [close, distant] = [kinds, plain].map(set => set.map((kind, i) => { const row = repeat(kind, places[i], ["#ffffff", "#e8dcd4", "#d5d2de"]); for (const mesh of row.children as Mesh[]) mesh.castShadow &&= set === kinds && (mesh.material as { name: string }).name === "stucco"; root.add(row); return row; }));
  const crowd: Group[] = [];
  for (const s of [-1, 1]) for (let z = far[0] - 1; z > far[1]; z -= 1.6) contacts.push([s * 12.2, z, .8]);
  // The back wall of the lab he comes out of.
  k.box("wall", [0, 9.4, far[0] + .75], [25, 9, .4], { r: .02, color: "#8a7f7a" }); for (const s of [-1, 1]) k.box("wall", [s * 7.1, 2.2, far[0] + .75], [10.8, 7, .4], { r: .02, color: "#8a7f7a" });

  // Lamp posts, half drowned, and sagging wires with laundry.
  const post = new Kit(finishes, sheet, 73);
  post.lathe("steel", [0, 0, 0], [[.16, -1], [.16, .4], [.1, .5], [.075, 4.4], [.09, 4.5]], { color: "#2c3338", sides: 14 }); post.cable("steel", [[0, 4.4, 0], [0, 5, 0], [.5, 5.4, 0], [1.2, 5.4, 0]], .05, { color: "#2c3338" });
  post.lathe("steel", [1.2, 5.3, 0], [[.05, .12], [.3, -.02], [.32, -.06], [0, -.02]], { color: "#2c3338" }); post.ball("led", [1.2, 5.24, 0], .13, { color: "#ffd9a0" });
  const poles: Matrix4[] = []; for (let i = 0; i < 23; i++) { const s = i % 2 ? 1 : -1, z = -112 - D - i * 14.6; poles.push(placed([s * 6.6, 0, z], [(random() - .5) * .16, s > 0 ? Math.PI : 0, (random() - .5) * .2])); contacts.push([s * 6.6, z, .2]); }
  crowd.push(repeat(post.build(), poles));
  for (let i = 0; i < 15; i++) {
    const z = -118 - D - i * 21.5, y = 10.5 + random() * 2, sag = 1.3; k.cable("rubber", [[-13, y, z], [-6, y - sag, z + .4], [0, y - sag * 1.3, z + .5], [6, y - sag, z + .3], [13, y + .4, z]], .022, { steps: 30, sides: 5, color: "#141418" });
    if (i % 2) for (let j = 0; j < 6; j++) k.box("fabric", [-5 + j * 2, y - sag * 1.15 - .42, z + .45], [.7 + random() * .5, .8, .03], { r: .012, color: ["#d8d2c2", "#a33424", "#2d6470", "#d99a2b", "#e8dfd0", "#54305c"][j], turn: [.12, (random() - .5) * .3, 0] });
  }
  // Traffic that did not make it: roofs along both kerbs, all of it beyond his reach.
  for (const [kind, build] of [[0, van], [1, car]] as const) {
    const model = build(new Kit(finishes, sheet, 80 + kind, 1, { alloy: "steel", plastic: "steel", rubber: "steel" }), kind ? 1.9 : 2.1, kind ? 3.6 : 5.2, 1), at: Matrix4[] = [];
    for (let i = 0; i < 15; i++) { const s = (i + kind) % 2 ? 1 : -1, z = -116 - D - i * 21 - kind * 10; at.push(placed([s * (8.8 + random() * 1.2), .35 + random() * .35, z], [(random() - .5) * .3, random() * 6, (random() - .5) * .24])); contacts.push([s * 9.4, z, 1.4]); }
    if (kind) for (const { x, z, level } of bumps) if (level === 2) contacts.push([x, z, .95]);
    crowd.push(repeat(model, at, ["#ffffff", "#b7c4c9", "#c9b7a0"]));
  }
  root.add(...crowd);
  // Balcony walkways on both sides for the other runners.
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) { const z = -112 - D - i * 20; k.box("stone", [s * 11.6, 4.4, z], [1.7, .3, 14], { r: .03, soft: 2, color: "#a2988c" }); for (let j = -3; j <= 3; j++) k.box("stone", [s * 12.2, 3.9, z + j * 2.1], [.5, .8, .3], { r: .04, color: "#8f867b" }); }
  root.add(k.build(), yard(finishes, sheet));

  const balloons = [balloon(new Kit(finishes, sheet, 90, 1, { wood: "fabric", rubber: "fabric" }), ["#c2412d", "#f0dcb8", "#22577a"]), balloon(new Kit(finishes, sheet, 91, 1, { wood: "fabric", rubber: "fabric" }), ["#7a3f8a", "#ffb84d", "#e8dfd0"])];
  const fleet = ([[0, -16, 21, -190, 1], [1, 13, 27, -222, 1.1], [0, 30, 34, -300, 1.5], [1, -34, 36, -290, 1.5], [0, -9, 40, -345, 1.4]] as const).map(([kind, x, y, z, size], i) => { const one = i > 1 ? balloons[kind].clone() : balloons[kind]; one.position.set(x, y, z - D - i * 24); one.scale.setScalar(size); root.add(one); return { one, x, y, i }; });
  const strangers = [stranger(new Kit(finishes, sheet, 95), "#a33424"), stranger(new Kit(finishes, sheet, 96), "#d99a2b")]; strangers.forEach(({ root: one }) => root.add(one));

  // The volcano that started it.
  const cone = new ConeGeometry(120, 88, 96, 40, true), { position } = cone.attributes, shade = stream(44), ridge = Array.from({ length: 24 }, shade);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i), a = (Math.atan2(z, x) / Math.PI / 2 + .5) * 24, j = Math.floor(a) % 24, f = a - Math.floor(a), r = ridge[j] * (1 - f) + ridge[(j + 1) % 24] * f, up = (y + 44) / 88;
    // Concave flanks and a broken crater instead of a point.
    const wide = 120 * (Math.pow(1 - up, 1.7) * .92 + .085) * (.86 + .28 * r * (1 - up * .5)), l = Math.hypot(x, z) || 1; position.setXYZ(i, x / l * wide, up > .97 ? 41 + r * 5 : y, z / l * wide);
  }
  cone.computeVertexNormals();
  const mountain = new Mesh(cone, new ShaderMaterial({ uniforms: { ...heat, uTone: { value: new Color("#2b1426") }, uMist: { value: new Color("#c85a55") } }, vertexShader: "varying vec2 vUv; varying vec3 vAt, vN; void main() { vUv = uv; vAt = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 vN; uniform vec3 uTone, uMist; ${flow}
      void main() {
        float up = vAt.y / 88. + .5, a = atan(vAt.z, vAt.x), n = cloud(vec2(a * 9., up * 7.));
        vec3 c = uTone * (.55 + .9 * n) + vec3(.62, .2, .16) * pow(max(dot(normalize(vN), normalize(vec3(-.7, .25, .2))), 0.), 2.) * .55;
        float run = abs(fract(a * 2.4 + n * .5 + (1. - up) * .4) - .5) * 2., vein = smoothstep(.93 - .1 * up, 1., run + .06 * cloud(vec2(a * 30., up * 20. + uTime * .3))) * smoothstep(.12, .5, up);
        c += melt(.5 + .4 * cloud(vec2(a * 20., up * 16. + uTime * .35))) * vein * 1.4 + vec3(1.5, .35, .05) * smoothstep(.9, 1.02, up);
        gl_FragColor = vec4(mix(uMist, c, smoothstep(-.04, .42, up) * .86), 1.);
      }` }));
  mountain.position.set(34, 26, -710); root.add(mountain);
  // Its plume: one tall sheet of slowly boiling ash with a fire fountain.
  const plume = new Mesh(new PlaneGeometry(130, 130), new ShaderMaterial({ uniforms: heat, transparent: true, depthWrite: false, vertexShader: "varying vec2 vUv; varying vec3 vAt; void main() { vUv = uv; vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `${flow}
      void main() {
        vec2 p = vec2(vUv.x - .5, vUv.y); p.x += (cloud(vec2(p.y * 3. - uTime * .05, 2.)) - .47) * .5 * p.y - p.y * p.y * .22;
        float wide = .035 + p.y * .3, n = cloud(vec2(p.x * 9., p.y * 7. - uTime * .09)), n2 = cloud(vec2(p.x * 22. + n * 2., p.y * 17. - uTime * .16));
        float ash = smoothstep(wide, wide * .25, abs(p.x) + (n - .45) * wide * 1.3) * smoothstep(1., .55, p.y);
        vec3 c = mix(vec3(.11, .06, .12), vec3(.75, .27, .26), smoothstep(.35, .75, n2) * .6 + .25 * smoothstep(.05, -.2, p.x)); c += vec3(1.9, .5, .07) * smoothstep(.34, 0., p.y) * smoothstep(.4, .7, n);
        float jet = smoothstep(.024 + p.y * .11, 0., abs(p.x) + (n2 - .45) * .05) * smoothstep(.27 + .04 * sin(uTime * 2.7), .02, p.y);
        gl_FragColor = vec4(mix(c, melt(.62 + .3 * n2) * 1.3, jet), max(ash * .94, jet));
      }` }));
  plume.position.set(34, 131, -712); root.add(plume);

  // Geysers and the wave share one molten look.
  const column = new CylinderGeometry(1, 1, 1, 40, 40, true).translate(0, .5, 0), jets = geysers.map(geyser => {
    const uniforms = { ...heat, uRise: { value: 0 } }, group = new Group();
    // A dense core inside two ragged, half-open skins that fall back outwards.
    for (const layer of [0, 1, 2]) {
      const material = new ShaderMaterial({ uniforms: { ...uniforms, uLayer: { value: layer } }, side: layer ? DoubleSide : FrontSide, transparent: true, depthWrite: !layer,
        vertexShader: `uniform float uTime, uRise, uLayer; varying vec2 vUv; varying vec3 vAt; varying float vFace; ${cloudNoise} void main() { vUv = uv; vec3 p = position; float h = p.y, a = atan(p.x, p.z);
          float lump = cloud(vec2(cos(a) * 1.4 + uLayer * 3., h * 5. - uTime * 5.) + sin(a)); float r = (.3 + uLayer * .13) * (1.25 - .55 * h + 1.5 * pow(h, 4.) * (.3 + uLayer * .4)) * (.55 + 1.05 * lump);
          p.xz = normalize(p.xz) * r; p.y = h * uRise * (.86 + .3 * lump) - pow(h, 6.) * uLayer * .5; vAt = (modelMatrix * vec4(p, 1.)).xyz; vFace = abs(dot(normalize(vec3(p.x, 0., p.z)), normalize(cameraPosition - vAt))); gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.); }`,
        fragmentShader: `${flow} uniform float uLayer; varying float vFace; void main() { float n = cloud(vec2(vUv.x * 14. + uLayer * 5., vUv.y * 7. - uTime * 4.2)), m = cloud(vec2(vUv.x * 30., vUv.y * 15. - uTime * 6.)); float heat = .3 + .46 * n + .2 * vFace - vUv.y * .26 + (1. - uLayer) * .06; float torn = smoothstep(.36 + uLayer * .1 + vUv.y * .26, .56 + uLayer * .1 + vUv.y * .3, n * .6 + m * .5); gl_FragColor = vec4(melt(heat) * uFlicker * .9, uLayer < .5 ? smoothstep(1., .8, vUv.y + (n - .5) * .6) : torn * .9); }` });
      const mesh = new Mesh(column, material); mesh.frustumCulled = false; group.add(mesh);
    }
    group.position.set(geyser.x, -.1, geyser.z); fire.add(group);
    return { mesh: group, rise: uniforms.uRise };
  });
  // The mouth of each one glows before it blows.
  const mouth = new ShaderMaterial({ uniforms: heat, transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: "varying vec2 vUv; varying vec3 vAt; void main() { vUv = uv; vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `${flow} void main() { float d = length(vUv - .5) * 2.; gl_FragColor = vec4(vec3(2.6, .8, .12) * (exp(-pow((d - .72) * 9., 2.)) + smoothstep(.7, 0., d) * .8 * cloud(vUv * 8. + uTime)), 1.); }` });
  const mouths = geysers.map(({ x, z }) => { const mesh = new Mesh(new PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), mouth); mesh.position.set(x, .2, z); fire.add(mesh); return mesh; });

  // The wave: a curling wall wider than the street.
  const rows = 34, cols = 90, points: number[] = [], uvs: number[] = [], index: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const t = j / rows, u = i / cols, x = (u - .5) * 46;
    // Out of the street, up a hollow face, over the crest and down in a curl.
    const face = Math.min(1, t / .66), over = Math.max(0, (t - .66) / .34), y = 13.5 * Math.pow(face, 1.7) + Math.sin(over * 2.7) * 2 - over * over * 5.4, z = -4 + 11 * Math.sin(face * 1.7) - Math.sin(over * 1.75) * 9.5;
    points.push(x, y, z); uvs.push(u * 9, t * 3);
    if (j < rows && i < cols) { const n = j * (cols + 1) + i; index.push(n, n + 1, n + cols + 1, n + 1, n + cols + 2, n + cols + 1); }
  }
  const crest = new BufferGeometry(); crest.setAttribute("position", new Float32BufferAttribute(points, 3)); crest.setAttribute("uv", new Float32BufferAttribute(uvs, 2)); crest.setIndex(index); crest.computeVertexNormals();
  const wave = new Mesh(crest, new ShaderMaterial({ uniforms: heat, side: DoubleSide,
    vertexShader: `uniform float uTime; varying vec2 vUv; varying vec3 vAt; varying float vUp; ${cloudNoise} void main() { vUv = uv; vec3 p = position; float n = cloud(vec2(p.x * .22, uTime * .5 + uv.y)); p.y *= .82 + .4 * n; p.z += (n - .5) * 5. + sin(p.x * .5 + uTime * 2.) * .5; vUp = uv.y / 3.; vAt = (modelMatrix * vec4(p, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.); }`,
    fragmentShader: `${flow} varying float vUp; void main() {
      // Boiling plates on the face, ropes of melt hanging from the lip.
      float lip = smoothstep(.6, .78, vUp); vec2 q = vec2(vUv.x * 1.3, vUv.y * 1.8 - uTime * .9), h = vec2(vUv.x * 4.2, vUv.y * .9 - uTime * .7);
      vec2 w = vec2(cloud(q + 3.), cloud(q + 8.)) - .47; float n = mix(cloud(q * 1.6 + w * 2.4), cloud(h * 1.6 + w), lip), plate = mix(cloud(q * 3.4 - w * 2.), cloud(h * 2.6 - w), lip), rope = cloud(vec2(vUv.x * 9., vUp * 2.));
      if (vUp > .84 + .2 * rope) discard;
      float v = n * .85 + .02 - .24 * smoothstep(.45, .7, plate) + .2 * smoothstep(.12, 0., vUp) + .2 * smoothstep(.1, 0., abs(vUp - .67)) * plate + .3 * smoothstep(.1, 0., .84 + .2 * rope - vUp);
      // The hollow under the curl lies in its own shade.
      float hollow = smoothstep(.34, .56, vUp) * (1. - smoothstep(.6, .68, vUp)); vec3 c = melt(v - hollow * .13) * uFlicker * .85;
      gl_FragColor = vec4(c + vec3(.12, .02, 0.) * vUp, 1.);
    }` }));
  wave.visible = false; wave.frustumCulled = false; root.add(wave);

  return {
    root, fire, plume, wave, contacts,
    // The geysers go on in the volcano, where the street does not.
    boil(s: number, blow: (x: number, z: number) => void, beat: (index: number) => number) {
      geysers.forEach((geyser, i) => {
        const now = beat(i), up = now === 2 ? 1 : 0, { mesh, rise } = jets[i], near = Math.abs(-geyser.z - s) < 110;
        rise.value = MathUtils.damp(rise.value, up * geyserBeat.height, up ? 14 : 6, 1 / 60); mesh.visible = near && rise.value > .06;
        mouths[i].scale.setScalar(now === 2 ? 1.2 : .25 + now * .95); mouths[i].visible = near && now > .02;
        if (now > .3 && Math.abs(-geyser.z - s) < 30 && Math.random() < (now === 2 ? .5 : .12)) blow(geyser.x, geyser.z);
      });
    },
    update(t: number, s: number, back = 26) {
      for (const row of close) nearby(row, back - s, -s - 52); for (const row of distant) nearby(row, -s - 52.01, -s - 400);
      for (const row of crowd) nearby(row, back - s, -s - 120);
      fleet.forEach(({ one, x, y, i }) => { one.position.x = x + Math.sin(t * .11 + i) * 2.4; one.position.y = y + Math.sin(t * .23 + i * 2) * 1.1; one.rotation.y = t * .05 + i; });
      strangers.forEach(({ root: one, limbs, wing }, i) => {
        // They keep a little ahead and jump the breaks in the balcony.
        const at = 118 + D + (((s - 104 - D) * 1.02 + 12 + i * 15 + Math.sin(t * .3 + i * 2) * 3)), part = MathUtils.euclideanModulo(at - 105 - D, 20), gap = MathUtils.clamp((part - 13.4) / 7.2, 0, 1), air = gap > 0 && gap < 1, side = i ? 1 : -1;
        one.position.set(side * 11.4, 4.55 + (air ? Math.sin(gap * Math.PI) * 1.5 : 0), -at); one.rotation.set(air ? -.5 : -.12, 0, 0);
        limbs.forEach((limb, j) => { limb.rotation.x = air ? [.6, -.5, -1.9, -1.9][j] : Math.sin(t * 12 + (j === 0 || j === 3 ? 0 : Math.PI)) * .9; limb.rotation.z = air && j > 1 ? (j === 2 ? -1.1 : 1.1) : 0; });
        wing.rotation.x = air ? 1.25 : .75 + .15 * Math.sin(t * 9 + i);
      });
    },
  };
}
export type StreetZone = ReturnType<typeof streetZone>;
