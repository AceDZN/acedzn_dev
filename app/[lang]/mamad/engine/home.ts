import { AdditiveBlending, BackSide, BoxGeometry, CanvasTexture, Color, CylinderGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, PointLight, RepeatWrapping, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from "three";
import { Kit, type Sheet } from "../../lava/engine/kit";
import type { Finishes } from "../../lava/engine/materials";
import { mug } from "../../lava/engine/props";
import { SCALE } from "./room";

// Everything outside the safe room: the rest of the flat, the neighbours
// downstairs, the roof, and a city that is also awake. Metres, as in the room.
const inner = -1.6, outer = 1.9, far = -5, H = 2.6, D = 3, slab = .2, cut = "#4b4743", storey = H + slab, white = "#f3f1ea";
const { clamp } = MathUtils;

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function canvas(w: number, h: number) { const c = document.createElement("canvas").getContext("2d")!; c.canvas.width = w; c.canvas.height = h; return c; }
function picture(c: CanvasRenderingContext2D) { const map = new CanvasTexture(c.canvas); map.colorSpace = SRGBColorSpace; map.anisotropy = 4; return map; }

// A wide night: haze over the coast, towers, and low white blocks in front.
function city() {
  const w = 4096, h = 1024, c = canvas(w, h), random = dice(77), ground = h * .56;
  const sky = c.createLinearGradient(0, 0, 0, ground); sky.addColorStop(0, "#0a1230"); sky.addColorStop(.5, "#1b2450"); sky.addColorStop(.82, "#4a3a63"); sky.addColorStop(1, "#8a5560");
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(226,234,255,${.15 + random() * .6})`; const r = random() < .07 ? 2 : 1; c.fillRect(random() * w, random() ** 1.4 * ground * .8, r, r); }
  const rows = [
    { wall: "#3a3358", tall: [70, 210], wide: [34, 78], base: ground + 20, lit: .2, pane: "#c99a78" },
    { wall: "#262545", tall: [60, 150], wide: [60, 120], base: ground + 70, lit: .3, pane: "#f0b468" },
    { wall: "#171a33", tall: [70, 130], wide: [90, 170], base: ground + 170, lit: .34, pane: "#ffcf7d" },
  ];
  rows.forEach(({ wall, tall, wide, base, lit, pane }, row) => {
    for (let x = -40; x < w;) {
      const bw = wide[0] + random() * (wide[1] - wide[0]), bh = tall[0] + random() ** 2 * (tall[1] - tall[0]), top = base - bh;
      c.fillStyle = wall; c.fillRect(x, top, bw, h - top);
      const px = [4, 7, 10][row], gap = px * 2.1;
      for (let y = top + gap; y < base + 260; y += gap * 1.25) for (let u = x + gap * .7; u < x + bw - px; u += gap) if (random() < lit) { c.globalAlpha = .45 + random() * .5; c.fillStyle = random() < .14 ? "#8fc7ff" : pane; c.fillRect(u, y, px * .8, px); }
      c.globalAlpha = 1; c.fillStyle = wall;
      // Boilers, panels and aerials: no roof here is flat for long.
      if (row) for (let u = x + 8; u < x + bw - 18; u += 20 + random() * 22) { c.fillRect(u, top - 7, 13, 5); c.fillRect(u + 1, top - 3, 2, 4); c.fillRect(u + 10, top - 3, 2, 4); }
      if (random() < .4) { const u = x + bw * random(); c.fillRect(u, top - 26, 2, 26); c.fillStyle = "#ff5140"; if (!row) c.fillRect(u - 1, top - 29, 4, 4); }
      x += bw + (random() < .3 ? 10 + random() * 30 : 0);
    }
  });
  return picture(c);
}
// One block of flats, close enough to have shutters and laundry.
function block(seed: number, wall: string) {
  const c = canvas(256, 512), random = dice(seed);
  c.fillStyle = wall; c.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
    const u = 14 + x * 60, v = 14 + y * 62, on = random() < .42;
    c.fillStyle = on ? ["#ffcf86", "#ffdca6", "#9fc4ec", "#f5b46a"][Math.floor(random() * 4)] : "#10142a"; c.fillRect(u, v, 42, 32);
    c.fillStyle = "#00000055"; const shut = random() * 22; for (let i = 0; i < shut; i += 4) c.fillRect(u, v + i, 42, 2.4);
    if (on && random() < .35) { c.fillStyle = "#1a1626"; const p = u + 8 + random() * 22; c.beginPath(); c.arc(p, v + 17, 4.4, 0, 7); c.fill(); c.fillRect(p - 5, v + 21, 10, 11); }
    c.fillStyle = "#ffffff12"; c.fillRect(u - 4, v + 36, 50, 9); c.fillStyle = "#00000038"; c.fillRect(u - 4, v + 45, 50, 3);
    if (random() < .3) { c.fillStyle = "#cfd3d8"; c.globalAlpha = .35; c.fillRect(u + 30, v + 37, 15, 9); c.globalAlpha = 1; }
  }
  return picture(c);
}

export function buildHome(finishes: Finishes, sheet: Sheet, still: boolean) {
  const root = new Group(); root.scale.setScalar(SCALE);
  let seed = 60;
  const kit = () => new Kit(finishes, sheet, seed++);
  const width = inner - far, mid = (inner + far) / 2, whole = outer - far, middle = (outer + far) / 2;

  // ---- The shell of two floors, sliced open at the same line as the room.
  let k = kit();
  for (const [y, wall, left] of [[0, "#f0dfc0", "#e3b98c"], [-storey, "#b9cfd0", "#d8a79a"]] as const) {
    k.box("gloss", [mid, y - slab / 2, 0], [width, slab, D], { color: y ? "#a98b6d" : "#cdbb9c", r: 0 });
    for (let x = far + .6; x < inner; x += .6) k.box("rubber", [x, y + .001, 0], [.008, .002, D], { color: "#9a8a70", r: 0 });
    for (const z of [-.9, -.3, .3, .9]) k.box("rubber", [mid, y + .001, z], [width, .002, .008], { color: "#9a8a70", r: 0 });
    k.box("plastic", [(far + inner - .3) / 2, y + H / 2, -D / 2 - .05], [width - .3, H, .1], { color: wall, r: 0 });
    // The balcony window, in the far wall.
    const from = -.35, to = 1.15, top = 2.15;
    k.box("plastic", [far - .06, y + H / 2, (from - D / 2) / 2], [.12, H, from + D / 2], { color: left, r: 0 });
    k.box("plastic", [far - .06, y + H / 2, (to + D / 2) / 2], [.12, H, D / 2 - to], { color: left, r: 0 });
    k.box("plastic", [far - .06, y + (H + top) / 2, (from + to) / 2], [.12, H - top, to - from], { color: left, r: 0 });
    for (const z of [from, (from + to) / 2, to]) k.box("alloy", [far - .05, y + top / 2, z], [.05, top, .05], { color: "#e9e9e6", r: .006 });
    for (const v of [.03, top]) k.box("alloy", [far - .05, y + v, (from + to) / 2], [.05, .06, to - from], { color: "#e9e9e6", r: .006 });
    // The balcony itself.
    k.box("plastic", [far - .7, y - .08, .2], [1.2, .14, 2.4], { color: "#b9b2a4", r: 0 });
    for (let z = -.95; z <= 1.36; z += .11) k.rod("steel", [far - 1.25, y, z], [far - 1.25, y + 1, z], .008, { color: "#3b4148", sides: 6 });
    k.box("steel", [far - 1.25, y + 1.01, .2], [.05, .03, 2.4], { color: "#3b4148", r: .006 });
    k.box("plastic", [mid, y + H - .004, 0], [width, .016, D], { color: "#ece7da", r: 0 });
  }
  // Downstairs, right under him.
  k.box("gloss", [(inner + outer) / 2, -storey - slab / 2, 0], [outer - inner, slab, D], { color: "#b9a892", r: 0 });
  k.box("plastic", [0, -storey + H / 2, -D / 2 - .15], [3.8, H, .3], { color: "#dcc9d4", r: 0 });
  k.box("plastic", [1.75, -storey + H / 2, 0], [.3, H, D], { color: "#dcc9d4", r: 0 }); k.box("plastic", [-1.75, -storey + H / 2, 0], [.3, H, D], { color: "#dcc9d4", r: 0 });
  // The cut itself: dark, like a section in an architect's drawing.
  const face = D / 2 + .006, edge = (x: number, y: number, w: number, h: number) => k.box("plastic", [x, y, face], [w, h, .014], { color: cut, r: 0 });
  for (const y of [-storey - slab / 2, -slab / 2, H + slab / 2]) edge(middle, y, whole, slab);
  for (const y of [H / 2, H / 2 - storey]) { edge(-1.75, y, .3, H); edge(1.75, y, .3, H); edge(far - .06, y, .12, H); }
  k.box("plastic", [middle, H + slab / 2 + .005, 0], [whole + .02, slab - .01, D + .2], { color: "#8d877c", r: 0 });
  // The floors under that are shut, with the lights on.
  const low = -storey - slab, deepDown = 7;
  k.box("plastic", [middle, low - deepDown / 2, 0], [whole, deepDown, D], { color: "#8a8379", r: 0 });
  for (let row = 0; row < 2; row++) for (let i = 0; i < 4; i++) {
    const x = far + .95 + i * 1.72, y = low - 1.25 - row * 2.8, on = (i + row) % 3 !== 1;
    k.box("plastic", [x, y, D / 2 + .02], [1.12, 1.12, .05], { color: "#d9d4c8", r: .01 }); k.box(on ? "led" : "gloss", [x, y, D / 2 + .04], [.98, .98, .03], { color: on ? ["#7a5a30", "#5f4a3a", "#3c5168"][(i + row) % 3] : "#141a2c", r: 0 });
    k.box("plastic", [x, y + .36, D / 2 + .06], [.98, .26, .02], { color: "#c9c3b5", r: .004 }); if (i % 2) k.box("gloss", [x + .1, y - .86, D / 2 + .14], [.7, .44, .24], { color: "#dedbd2", r: .02 });
  }
  root.add(k.build(false));

  // ---- The roof: a boiler, its panel and somebody's old aerial.
  k = kit();
  const roof = H + slab;
  for (const z of [D / 2 + .05, -D / 2 - .05]) k.box("plastic", [middle, roof + .2, z], [whole + .1, .4, .1], { color: "#b9b2a5", r: .01 });
  for (const x of [-3.5, .5]) k.at([x, roof, .35], [0, .12, 0], () => {
    k.drum("gloss", [0, 1.02, -.32], .24, 1.1, { color: "#eceae4", turn: [0, 0, Math.PI / 2], sides: 24 });
    k.box("gloss", [0, .56, .3], [1.05, .05, 1.1], { color: "#15203c", r: .008, turn: [.72, 0, 0] }); for (let i = -3; i <= 3; i++) k.box("alloy", [i * .15, .59, .32], [.012, .01, 1.06], { color: "#5a6a8c", r: 0, turn: [.72, 0, 0] });
    for (const s of [-.46, .46]) { k.rod("steel", [s, 0, -.32], [s, .8, -.32], .02, { color: "#707780" }); k.rod("steel", [s, 0, .7], [s, .22, .7], .02, { color: "#707780" }); }
  });
  k.rod("alloy", [-1.5, roof, -.4], [-1.5, roof + 1.7, -.4], .014); for (let i = 0; i < 6; i++) k.rod("alloy", [-1.5 - .34 + i * .03, roof + 1.15 + i * .1, -.4], [-1.5 + .34 - i * .03, roof + 1.15 + i * .1, -.4], .007, { sides: 6 });
  root.add(k.build(false));

  // ---- The living room, left exactly as it was ninety seconds ago.
  k = kit();
  k.at([-3.45, 0, -.98], [0, 0, 0], () => {
    const cloth = "#3f7d78";
    k.box("fabric", [0, .24, .02], [1.9, .26, .82], { color: cloth, r: .05, soft: 3 }); k.box("fabric", [0, .56, -.34], [1.9, .56, .2], { color: cloth, r: .07, soft: 3 });
    for (const s of [-1, 1]) { k.box("fabric", [s * .96, .36, .02], [.18, .46, .84], { color: "#387069", r: .06, soft: 3 }); k.box("fabric", [s * .43, .42, .06], [.82, .16, .68], { color: "#4b8d87", r: .05, soft: 3 }); }
    k.box("fabric", [-.6, .64, -.14], [.4, .36, .13], { color: "#e0a23a", r: .05, soft: 3, turn: [-.3, 0, .12] }); k.box("fabric", [.62, .63, -.14], [.38, .34, .12], { color: "#c8503a", r: .05, soft: 3, turn: [-.3, 0, -.2] });
    // Somebody got up in a hurry.
    k.box("fabric", [.3, .52, .2], [.74, .05, .62], { color: "#efe6d2", r: .02, soft: 2, turn: [.05, .3, .04] }); k.box("fabric", [.36, .26, .5], [.7, .5, .05], { color: "#efe6d2", r: .02, soft: 2, turn: [-.1, .25, 0] });
  });
  k.box("fabric", [-3.5, .006, .25], [2.1, .012, 1.35], { color: "#8d4a4a", r: .004, turn: [0, .05, 0] }); k.box("fabric", [-3.5, .009, .25], [1.8, .012, 1.05], { color: "#e6cfa4", r: .004, turn: [0, .05, 0] });
  k.at([-3.55, 0, .2], [0, .08, 0], () => {
    k.drum("wood", [0, .36, 0], .42, .035, { color: "#b98752", sides: 30 }); for (let i = 0; i < 3; i++) { const a = i * 2.1 + .4; k.rod("wood", [Math.cos(a) * .3, .35, Math.sin(a) * .3], [Math.cos(a) * .36, 0, Math.sin(a) * .36], .018, { color: "#8a5f38" }); }
    k.drum("gloss", [-.14, .415, .06], .13, .08, { color: "#e9e4d8", top: .15, sides: 20 }); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .025 * Math.sqrt(i); k.ball("plastic", [-.14 + Math.cos(a) * r, .46 + (i % 3) * .008, .06 + Math.sin(a) * r], .021, { color: i % 2 ? "#fff3cf" : "#f4dfa4" }); }
    k.box("plastic", [.17, .386, -.1], [.05, .02, .17], { color: "#1e2024", r: .008, turn: [0, .5, 0] });
  });
  mug(k, [-3.33, .378, .34], "#3f78b0");
  // A floor lamp, a plant by the balcony, and the slippers he ran out of.
  k.drum("steel", [-4.72, .015, -1.12], .15, .03, { color: "#2b2e33", sides: 24 }); k.rod("steel", [-4.72, .02, -1.12], [-4.72, 1.5, -1.12], .012, { color: "#2b2e33" }); k.drum("led", [-4.72, 1.62, -1.12], .2, .28, { color: "#e8b06a", top: .13, sides: 26 });
  k.drum("gloss", [-4.68, .17, 1.3], .13, .34, { color: "#c46a45", top: .17, sides: 22 });
  for (let i = 0; i < 15; i++) { const a = i * 2.4, r = .14 + (i % 5) * .05, y = .62 + i * .055; k.cable("plastic", [[-4.68, .32, 1.3], [-4.68 + Math.cos(a) * r * .4, y * .8, 1.3 + Math.sin(a) * r * .4], [-4.68 + Math.cos(a) * r, y, 1.3 + Math.sin(a) * r]], .006, { color: "#3c6b3c", sides: 5, steps: 8 }); k.box("plastic", [-4.68 + Math.cos(a) * (r + .06), y + .01, 1.3 + Math.sin(a) * (r + .06)], [.2, .008, .1], { color: i % 3 ? "#4f8f4a" : "#6aa857", r: .004, turn: [0, -a, -.35] }); }
  for (const [x, z, turn] of [[-2.35, .62, 1.2], [-2.72, .95, .3]] as const) k.at([x, .012, z], [0, turn, 0], () => { k.box("rubber", [0, .01, 0], [.1, .022, .25], { color: "#2f6fb0", r: .01 }); k.cable("rubber", [[-.045, .02, .01], [-.02, .05, .05], [0, .03, .09], [.02, .05, .05], [.045, .02, .01]], .008, { color: "#f4d94c", steps: 16 }); });
  // A child's scooter against the front of the wall.
  k.at([-2.25, 0, -.35], [0, 1.45, .12], () => { k.box("plastic", [0, .09, 0], [.1, .025, .5], { color: "#e2447a", r: .01 }); for (const z of [-.27, .29]) k.drum("rubber", [0, .055, z], .055, .03, { color: "#22242a", turn: [0, 0, Math.PI / 2], sides: 18 }); k.rod("alloy", [0, .09, .25], [0, .78, .2], .014); k.rod("rubber", [-.15, .78, .2], [.15, .78, .2], .014, { color: "#2c2f36" }); });
  // Pictures, over the sofa.
  const paint = (a: string, b: string, d: string) => (c: CanvasRenderingContext2D, w: number, h: number) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; c.beginPath(); c.arc(w * .5, h * .46, h * .22, 0, 7); c.fill(); c.fillStyle = d; for (let i = 0; i < 3; i++) { c.globalAlpha = .5 + i * .25; c.beginPath(); c.moveTo(0, h * (.66 + i * .1)); c.quadraticCurveTo(w * (.3 + i * .2), h * (.5 + i * .12), w, h * (.7 + i * .09)); c.lineTo(w, h); c.lineTo(0, h); c.fill(); } c.globalAlpha = 1; };
  for (const [x, w, h, p] of [[-4, .5, .66, paint("#f4c98a", "#e8583a", "#2f5d73")], [-3.25, .7, .5, paint("#233a5e", "#f4e3b0", "#101c33")]] as const) { k.box("wood", [x, 1.62, -D / 2 + .015], [w, h, .03], { color: "#4a3526", r: .004 }); k.print([x, 1.62, -D / 2 + .033], [w - .06, h - .06], [Math.round(w * 300), Math.round(h * 300)], p); }
  // The neighbours: same hour, same drill, and a board of shesh besh.
  const ny = -storey;
  k.box("fabric", [.95, ny + .1, -.5], [.9, .18, 1.9], { color: "#c9b8cc", r: .07, soft: 3 }); k.box("fabric", [.95, ny + .22, -.1], [.92, .06, 1], { color: "#a3567a", r: .03, soft: 2 }); k.box("fabric", [.95, ny + .24, -1.15], [.55, .12, .36], { color: "#f3efe6", r: .05, soft: 3 });
  k.at([-.45, ny, .55], [0, .2, 0], () => {
    k.box("plastic", [0, .5, 0], [.8, .03, .6], { color: white, r: .01 }); for (const x of [-.34, .34]) for (const z of [-.24, .24]) k.box("plastic", [x, .25, z], [.04, .5, .04], { color: white, r: .006 });
    k.box("wood", [0, .535, 0], [.52, .04, .4], { color: "#7a4a2a", r: .006 }); for (const s of [-1, 1]) { k.box("wood", [s * .125, .556, 0], [.22, .006, .34], { color: "#d9b27c", r: 0 }); for (let i = 0; i < 5; i++) for (const e of [-1, 1]) k.drum("gloss", [s * .125 - .08 + i * .04, .566, e * (.15 - (i % 3) * .035)], .016, .012, { color: (i + e) % 2 ? "#23201e" : "#f2e8d5", sides: 14 }); }
  });
  for (const [x, z, color] of [[-1.15, .5, "#3f78b0"], [.25, .75, "#c8503a"]] as const) { k.drum("plastic", [x, ny + .2, z], .15, .4, { color, top: .12, sides: 20 }); k.drum("plastic", [x, ny + .41, z], .15, .03, { color, sides: 20 }); }
  // Their flat: a dining table and a fridge with too many magnets.
  k.box("wood", [-3.3, ny + .74, .3], [1.3, .04, .8], { color: "#a8784a", r: .01 }); for (const x of [-3.88, -2.72]) for (const z of [-.02, .62]) k.box("wood", [x, ny + .37, z], [.05, .74, .05], { color: "#8a5f38", r: .006 });
  k.drum("gloss", [-3.3, ny + .8, .3], .16, .08, { color: "#e9e4d8", top: .2, sides: 22 }); for (let i = 0; i < 5; i++) k.ball("plastic", [-3.3 + Math.cos(i * 1.26) * .08, ny + .86, .3 + Math.sin(i * 1.26) * .08], .05, { color: i % 2 ? "#f08a24" : "#e9a63a" });
  k.box("gloss", [-2.3, ny + .9, -1.1], [.72, 1.8, .66], { color: "#e4e6e6", r: .03 }); for (let i = 0; i < 9; i++) k.box("plastic", [-2.52 + (i % 3) * .2, ny + 1.15 + Math.floor(i / 3) * .17, -.765], [.08, .07, .01], { color: ["#e2b32e", "#c8452f", "#2f6fb0", "#3c8f5a"][i % 4], r: .003 });
  k.rod("rubber", [-3.3, ny + H, .3], [-3.3, ny + 1.75, .3], .005, { color: "#222" }); k.drum("led", [-3.3, ny + 1.68, .3], .2, .16, { color: "#d89a50", top: .07, sides: 24 });
  root.add(k.build());

  // ---- Light for each, kept short so none of it crosses a wall.
  const lights = ([[-3.9, 1.75, -.35, "#ffc98a", 3.4, 3.6], [-3.3, -storey + 1.45, .5, "#ffc080", 2.2, 3.2], [0, -storey + 2, .5, "#ffe0b8", 2.2, 3]] as const).map(([x, y, z, color, power, reach]) => {
    const light = new PointLight(color, power * SCALE, reach * SCALE, 1.3); light.position.set(x, y, z); root.add(light); return { light, power: power * SCALE };
  });

  // ---- The world. It is painted light, so nothing in the flat can darken it.
  const world = new Group(), owned: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(item: T) => { owned.push(item); return item; };
  const night = keep(city()); night.wrapS = RepeatWrapping; night.repeat.x = -1;
  const dome = keep(new MeshBasicMaterial({ map: night, side: BackSide, depthWrite: false, fog: false }));
  const shell = new Mesh(new CylinderGeometry(46, 46, 62, 64, 1, true), dome); shell.position.y = -2; shell.renderOrder = -2; world.add(shell);
  const walls = [["#3c3a56", 5], ["#4a4058", 19], ["#33385a", 42]].map(([wall, n]) => keep(new MeshBasicMaterial({ map: keep(block(n as number, wall as string)), fog: false })));
  const roofs = keep(new MeshBasicMaterial({ color: "#1b1d33", fog: false }));
  // x, z, width, depth, and how high the roof comes against his floor.
  const blocks = [[7.6, -7, 4.6, 4, .6], [13.5, -9.5, 5, 5, 4.2], [4.6, -14, 5, 4, 2.4], [18, -4, 5, 6, 1.2], [-11.5, -3, 4, 5, 1.5], [-12.5, 4, 4, 5, 3.4], [-16, -11, 6, 5, 5.5], [-7, -12, 5, 4, 2.2], [10.5, -19, 6, 5, 7]] as const;
  blocks.forEach(([x, z, w, d, top], i) => {
    const shape = new BoxGeometry(w, 16, d), paint = walls[i % 3], mesh = new Mesh(shape, [paint, paint, roofs, roofs, paint, paint]); mesh.position.set(x, top - 8, z); mesh.rotation.y = (i % 3 - 1) * .16; world.add(mesh);
    for (let j = 0; j < 3; j++) { const tank = new Mesh(new CylinderGeometry(.22, .22, .9, 12), roofs); tank.rotation.z = Math.PI / 2; tank.position.set(x - w * .3 + j * w * .3, top + .2, z + (j % 2) * .8); world.add(tank); }
  });
  // Interceptions: a spark climbs, its tail fades, and a flower opens.
  const c = canvas(128, 128), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [at, color] of [[0, "#fff"], [.12, "#fff3d0"], [.34, "#ffb35a88"], [1, "#ff7a2000"]] as const) g.addColorStop(at, color); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  const glow = keep(picture(c)), tailShape = new CylinderGeometry(.035, .012, 1, 6, 1); tailShape.translate(0, -.5, 0);
  const shots = Array.from({ length: 5 }, () => {
    const spark = new Sprite(keep(new SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }))), tail = new Mesh(tailShape, keep(new MeshBasicMaterial({ color: "#ffc98a", transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false })));
    spark.visible = tail.visible = false; world.add(spark, tail); return { spark, tail, from: new Vector3(), to: new Vector3(), age: 9, wait: 0 };
  });
  const way = new Vector3(), up = new Vector3(0, 1, 0), random = dice(911), hot = new Color("#fff0dc");
  let flash = 0, next = 1.2, turn = 0;
  const climb = 1.5;
  function launch(wait = 0) {
    const shot = shots[turn++ % shots.length], side = random() < .68 ? 1 : -1, x = side > 0 ? 6 + random() * 13 : -11 - random() * 12;
    shot.from.set(x + side * (3 + random() * 5), -1, -22); shot.to.set(x, 4.5 + random() * 5.5, -22); shot.age = -wait;
  }
  return {
    root, world,
    // A boom somewhere: the whole sky answers.
    boom(near: boolean) { flash = near ? 1 : .55; launch(); if (near) launch(.25); },
    update(dt: number, t: number, busy: boolean, power: number) {
      flash = Math.max(0, flash - dt * 2.4);
      if (busy && (next -= dt) < 0) { next = 1.6 + random() * 2.8; launch(); }
      let bloom = 0;
      for (const shot of shots) {
        shot.age += dt; const { spark, tail, from, to, age } = shot, paint = spark.material;
        const rising = age > 0 && age < climb, open = age - climb, burst = open >= 0 && open < 1.1;
        spark.visible = rising || burst; tail.visible = age > 0 && open < .5;
        if (age <= 0) continue;
        const u = clamp(age / climb, 0, 1); spark.position.lerpVectors(from, to, u); spark.position.x += Math.sin(u * Math.PI) * (from.x - to.x) * .25;
        if (tail.visible) { way.copy(spark.position).sub(from).normalize(); tail.position.copy(spark.position); tail.quaternion.setFromUnitVectors(up, way); tail.scale.set(1, 2.6 * Math.min(1, u * 3), 1); (tail.material as MeshBasicMaterial).opacity = .6 * (1 - clamp(open / .5, 0, 1)); }
        if (rising) { spark.scale.setScalar(.55 + .1 * Math.sin(age * 60)); paint.opacity = 1; } else if (burst) { const e = 1 - (1 - open / 1.1) ** 3; spark.scale.setScalar(.8 + (still ? 2 : 5) * e); paint.opacity = (1 - open / 1.1) ** 1.5; bloom = Math.max(bloom, 1 - open / .4); }
      }
      const shine = still ? 0 : .9 * flash + .35 * bloom;
      dome.color.set("#fff").multiplyScalar(.8).lerp(hot, shine * .6).multiplyScalar(1 + shine * .6); for (const wall of walls) wall.color.setScalar(.75 + shine * .5);
      lights.forEach(({ light, power: full }, i) => { light.intensity = full * (i ? 1 : power) * (1 + (still ? 0 : .03 * Math.sin(t * 7 + i * 3))); });
    },
    dispose() { for (const item of owned) item.dispose(); },
  };
}
export type Home = ReturnType<typeof buildHome>;
