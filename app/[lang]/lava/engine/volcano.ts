import { Group, type Matrix4, type Mesh } from "three";
import { marks, rivers, spot } from "./course";
import { Kit, nearby, placed, repeat, type Sheet } from "./kit";
import type { Finishes } from "./materials";
import { curtain, hexagon } from "./obstacles";
import { bend } from "./physics";
import { graphite, slabGeometry } from "./props";
import { stream } from "./textures";

// Level 4: inside the volcano. Everything here cooled into six-sided columns.
const tones = ["#8c8088", "#7c7179", "#998c8e", "#857a86"];
export function basalt(k: Kit, w: number, d: number, y: number) {
  const r = .46, dx = r * 1.5, dz = r * Math.sqrt(3), nx = Math.max(1, Math.round((w - r * 2) / dx)), nz = Math.max(1, Math.round((d - dz) / dz)), sx = (w - r * 2) / nx, sz = (d - dz) / nz;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const edge = i === 0 || i === nx || j === 0 || j === nz, odd = i % 2 ? sz / 2 : 0; if (odd && j === nz) continue;
    k.add("stone", hexagon(r * 1.02, edge ? y + 1 : .6), [-w / 2 + r + i * sx, -.035 * k.random(), -d / 2 + dz / 2 + j * sz + odd], { color: tones[Math.floor(k.random() * 4)] });
  }
  k.box("stone", [0, -.1 - (y + .9) / 2, 0], [w - .7, y + .9, d - .8], { r: .02, color: "#4a4046" });
  return k.build();
}
export function column(k: Kit, w: number, y: number) {
  const r = w / 2 * .39; k.add("stone", hexagon(r, y + 1), [0, 0, 0], { color: "#a3979a" });
  for (let i = 0; i < 6; i++) { const a = (i + .5) * Math.PI / 3; k.add("stone", hexagon(r, y + 1), [Math.cos(a) * r * 1.74, -.03 * k.random(), Math.sin(a) * r * 1.74], { color: tones[i % 4] }); }
  return k.build();
}
export function slate(k: Kit, w: number, d: number, y: number, seed: number) {
  k.add("stone", slabGeometry(w * 1.08, d * 1.08, .3, seed), [0, 0, 0], { color: "#c08a72" }); k.add("stone", hexagon(.34, y + 1.4), [0, -.2, 0], { color: "#5d5358" });
  for (const a of [.4, 2.1, 3.9]) k.box("led", [Math.cos(a) * .36, .002, Math.sin(a) * .36], [.6, .006, .025], { r: 0, turn: [0, -a, 0], color: "#c8431a" }); return k.build();
}
export function slabRaft(k: Kit, w: number, d: number) {
  k.add("stone", slabGeometry(w * 1.04, d * 1.04, .34, 77), [0, 0, 0], { color: "#b3a3a0" }); k.ring("led", [0, -.24, 0], w * .47, .05, { turn: [Math.PI / 2, 0, 0], color: "#ff6a1c" });
  k.at([0, 0, -d / 2 + .3], [0, 0, 0], () => { k.box("stone", [0, .05, 0], [w * .55, .1, .18], { r: .03, soft: 2, color: "#7c7179" }); }); return k.build();
}
export function vent(k: Kit, w: number, y: number) {
  const r = w / 2; k.lathe("stone", [0, 0, 0], [[r * .5, -.3], [r * .62, 0], [r * .92, 0], [r, -.08], [r * 1.12, -.6], [r * 1.5, -y - .8]], { color: "#7c6a68", sides: 18 }); k.drum("led", [0, -.16, 0], r * .6, .06, { color: "#ff7a24", sides: 24 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; k.add("stone", hexagon(.2, .5), [Math.cos(a) * r * .84, .02 * k.random(), Math.sin(a) * r * .84], { color: tones[i % 4] }); } return k.build();
}

export function volcanoZone(finishes: Finishes, sheet: Sheet, plume: Mesh) {
  const root = new Group(), random = stream(404), river = rivers.find(({ level }) => level === 4)!, from = marks.volcano - 16, to = marks.erupt + 26;
  const soft = (v: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // Where the rock begins. Along the river that is exactly the bank.
  const reach = (s: number) => 13.6 - (13.6 - river.half) * soft(s, river.from - 11, river.from - 5) * (1 - soft(s, river.to + 2, river.to + 12));
  const cliff = new Kit(finishes, sheet, 411, 3); cliff.add("stone", hexagon(.86, 26)); const post = cliff.build();
  for (const mesh of post.children) mesh.castShadow = false;
  const rows: Group[] = [], shades = ["#6d6066", "#5c5157", "#7a6a6c", "#524850"];
  [[.8, .7, 1.1], [2.2, 2.6, 2.4], [3.7, 5.4, 4], [5.3, 9.5, 6]].forEach(([out, low, more], n) => {
    const at: Matrix4[] = []; for (let s = from; s < to; s += 1.36) for (const side of [-1, 1]) at.push(placed([bend(river, s) + side * (reach(s) + out + (n ? (random() - .5) * .5 : .04)), low + random() * more, -s - n * .6], [0, (random() - .5) * .3, n ? (random() - .5) * .05 : 0]));
    rows.push(repeat(post, at, shades));
  });
  root.add(...rows);
  const k = new Kit(finishes, sheet, 412, 3);
  // The wall he came through, and dark rock behind the columns.
  for (let x = -14; x <= 14; x += 1.4) for (const n of [0, 1]) if (n || Math.abs(x) > 2.4) k.add("stone", hexagon(.86, 22), [x + n * .7, 7 + random() * 5 + n * 4, -from + 2 + n * 1.4], { color: shades[Math.floor(random() * 4)] });
  // Cableways for the ore buckets.
  for (const id of ["ore-a", "ore-b"]) { const { at } = spot(id), y = at[1] + 4.17; k.box("steel", [0, y, at[2]], [28, .16, .2], { r: .012, color: "#8a5a34" }); for (const s of [-1, 1]) { k.box("wood", [s * 8, y / 2 - .5, at[2]], [.3, y + 1, .3], { r: .03, color: "#7a5a3c" }); k.rod("steel", [s * 8, y, at[2]], [s * 13, y + 4, at[2]], .04, { color: graphite }); } }
  root.add(k.build());
  const falls = Array.from({ length: 12 }, (_, i) => { const s = 1306 + i * 26, side = i % 2 ? 1 : -1, one = curtain(2.6 + random() * 2, 15); one.mesh.position.set(bend(river, s) + side * (reach(s) + 2.9), 7, -s); one.mesh.rotation.y = -side * 1.15; root.add(one.mesh); return { mesh: one.mesh, s }; });
  const smoke = plume.clone(); smoke.position.set(6, 48, -marks.erupt - 190); smoke.scale.setScalar(1.15); root.add(smoke);
  return { root, reach: (s: number) => ({ middle: bend(river, s), half: reach(s) }), update(s: number) { for (const row of rows) nearby(row, 14 - s, -s - 130); for (const one of falls) one.mesh.visible = one.s > s - 12 && one.s < s + 120; } };
}
export type VolcanoZone = ReturnType<typeof volcanoZone>;
