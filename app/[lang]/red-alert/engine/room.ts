import { CanvasTexture, Color, Group, LatheGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, SRGBColorSpace, Vector2, Vector3 } from "three";
import { Kit, type Paint, type Sheet, type V3 } from "../../lava/engine/kit";
import type { Finishes } from "../../lava/engine/materials";
import { mug } from "../../lava/engine/props";
import { airFilter, balconyChair, band as bar, bed, bedroll, bottle, carton, extension, extinguisher, fanBlades, folded, games, glossy, pipe, radio, rug, rulesSheet, shell, shelving, sixpack, snackBag, socket, stool, suitcase, tangle, terrazzo, tin, tissue, toolbox, torch, words } from "./things";

// The room is built in real metres. He is a little short for it, and his head is not.
export const SCALE = .9;
// He sits a quarter turn away from the viewer, so the lid does not hide his face.
export const CHAIR_YAW = -.5;
const W = 3.2, D = 3, H = 2.6, thick = .3;
// The door is in the left wall, towards the viewer.
const doorFrom = .1, doorTo = .95, doorTop = 2;
const concrete = "#ece7db", band = "#c9d4c8", steel = "#c6cfce", frame = "#a3aeae", white = "#f3f1ea";

// Crayon on printer paper: the house, the sun, and dad with his laptop.
const drawing: Paint = (c, w, h) => {
  c.fillStyle = "#fbf8ef"; c.fillRect(0, 0, w, h); c.lineWidth = w * .018; c.lineCap = "round";
  c.strokeStyle = "#3f9b4a"; c.beginPath(); for (let x = 0; x <= w; x += w / 14) c.lineTo(x, h * .84 + Math.sin(x * .09) * h * .02); c.stroke();
  c.strokeStyle = "#f2b01e"; c.beginPath(); c.arc(w * .82, h * .2, h * .1, 0, 7); c.stroke(); for (let i = 0; i < 8; i++) { const a = i * .785; c.beginPath(); c.moveTo(w * .82 + Math.cos(a) * h * .14, h * .2 + Math.sin(a) * h * .14); c.lineTo(w * .82 + Math.cos(a) * h * .2, h * .2 + Math.sin(a) * h * .2); c.stroke(); }
  c.strokeStyle = "#d8452e"; c.strokeRect(w * .1, h * .46, w * .3, h * .37); c.beginPath(); c.moveTo(w * .07, h * .46); c.lineTo(w * .25, h * .24); c.lineTo(w * .43, h * .46); c.stroke();
  c.strokeStyle = "#2b5fb8"; c.beginPath(); c.arc(w * .6, h * .5, h * .06, 0, 7); c.moveTo(w * .6, h * .56); c.lineTo(w * .6, h * .72); c.lineTo(w * .55, h * .83); c.moveTo(w * .6, h * .72); c.lineTo(w * .65, h * .83); c.moveTo(w * .6, h * .62); c.lineTo(w * .68, h * .66); c.stroke();
  c.strokeStyle = "#555"; c.strokeRect(w * .67, h * .62, w * .09, h * .07);
};

// Two strips of tape, for everything that hangs on these walls.
const quiet = (he: boolean): Paint => (c, w, h) => {
  words(he ? ["שקט!", "דיפלוי"] : ["QUIET", "DEPLOYING"], "#fbf8ef", "#c23b2a")(c, w, h); c.fillStyle = "#0000000a"; c.fillRect(0, h * .49, w, 2); c.fillStyle = "#d9cf9ecc"; for (const x of [.06, .78]) c.fillRect(w * x, 0, w * .16, h * .1);
};

export function buildRoom(finishes: Finishes, sheet: Sheet, he: boolean) {
  const root = new Group(); root.scale.setScalar(SCALE);
  let seed = 1;
  const kit = () => new Kit(finishes, sheet, seed++);
  const back = -D / 2, left = -W / 2 - thick / 2;
  // The window sits deep in the wall, as it does in forty centimetres of concrete.
  const wx = .62, wy = 1.57, half = .49;
  // Out of his way: he comes running through the door and past it.
  const phoneX = -.55, phoneZ = .01;

  // ---- The shell: three walls, a floor and a ceiling. The fourth wall is the viewer's.
  let k = kit();
  // The slab throws a shadow, or the bulb would light the neighbours downstairs.
  k.box("enamel", [0, -.1, 0], [W, .2, D], { color: "#9c9484", r: 0 }); root.add(k.build());
  terrazzo(k, sheet, W, D);
  const wall = (from: number, to: number, low: number, high: number) => k.box("plaster", [(from + to) / 2, (low + high) / 2, back - thick / 2], [to - from, high - low, thick], { color: concrete, r: 0 });
  wall(-W / 2 - thick, wx - half, 0, H); wall(wx + half, W / 2 + thick, 0, H); wall(wx - half, wx + half, 0, wy - half); wall(wx - half, wx + half, wy + half, H);
  k.box("plaster", [W / 2 + thick / 2, H / 2 + .03, 0], [thick, H + .06, D], { color: concrete, r: 0 });
  k.box("plaster", [left, H / 2, (doorFrom - D / 2) / 2], [thick, H, doorFrom + D / 2], { color: concrete, r: 0 });
  k.box("plaster", [left, H / 2, (doorTo + D / 2) / 2], [thick, H, D / 2 - doorTo], { color: concrete, r: 0 });
  k.box("plaster", [left, (H + doorTop) / 2, (doorFrom + doorTo) / 2], [thick, H - doorTop, doorTo - doorFrom], { color: concrete, r: 0 });
  // Inside the roof on every side: two faces on one plane flicker.
  k.box("plaster", [0, H + .09, -.05], [W + thick, .18, D + .08], { color: "#e6e3da", r: 0 });
  // Oil paint up to the shoulder, as in every stairwell in the country.
  const dado = 1.05, line = "#8c9c92";
  k.box("enamel", [0, dado / 2, back + .003], [W, dado, .006], { color: band, r: 0 }); k.box("enamel", [0, dado, back + .004], [W, .018, .008], { color: line, r: 0 });
  k.box("enamel", [W / 2 - .003, dado / 2, 0], [.006, dado, D], { color: band, r: 0 }); k.box("enamel", [W / 2 - .004, dado, 0], [.008, .018, D], { color: line, r: 0 });
  for (const [from, to] of [[-D / 2, doorFrom - .06], [doorTo + .06, D / 2]]) { k.box("enamel", [-W / 2 + .003, dado / 2, (from + to) / 2], [.006, dado, to - from], { color: band, r: 0 }); k.box("enamel", [-W / 2 + .004, dado, (from + to) / 2], [.008, .018, to - from], { color: line, r: 0 }); }
  // A tiled skirting, one course high.
  k.box("enamel", [0, .035, back + .009], [W, .07, .012], { color: "#cdc4b2", r: 0 }); k.box("enamel", [W / 2 - .009, .035, 0], [.012, .07, D], { color: "#cdc4b2", r: 0 });
  for (const [from, to] of [[-D / 2, doorFrom - .06], [doorTo + .06, D / 2]]) k.box("enamel", [-W / 2 + .009, .035, (from + to) / 2], [.012, .07, to - from], { color: "#cdc4b2", r: 0 });
  root.add(k.build(false));

  // ---- Steel: the door frame, the blast window, the filter and its pipes.
  k = kit();
  const jamb = -W / 2 + .012, across = (doorFrom + doorTo) / 2, wide = doorTo - doorFrom;
  for (const z of [doorFrom - .03, doorTo + .03]) k.box("enamel", [jamb, doorTop / 2, z], [.05, doorTop, .06], { color: frame, r: .004 });
  k.box("enamel", [jamb, doorTop + .03, across], [.05, .06, wide + .12], { color: frame, r: .004 }); k.box("enamel", [jamb - .01, .008, across], [.05, .016, wide], { color: "#7d8688", r: .003 });
  // The shutter, shut, with a rubber seal round it and two dogs to hold it.
  const sunk = back - .2;
  k.box("enamel", [wx, wy, sunk - .03], [half * 2, half * 2, .06], { color: "#b4bcbc", r: 0 }); k.box("rubber", [wx, wy, sunk + .004], [half * 2 - .05, half * 2 - .05, .01], { color: "#17191b", r: 0 }); k.box("enamel", [wx, wy, sunk + .016], [half * 2 - .08, half * 2 - .08, .03], { color: steel, r: .006 });
  for (const y of [-.22, .22]) k.box("enamel", [wx, wy + y, sunk + .038], [half * 2 - .2, .05, .016], { color: "#bcc5c5", r: .005 });
  for (const s of [-1, 1]) { const x = wx + s * .3; k.drum("alloy", [x, wy, sunk + .05], .026, .04, { turn: [Math.PI / 2, 0, 0], sides: 18 }); k.box("enamel", [x - s * .01, wy + .085, sunk + .07], [.026, .2, .016], { color: "#a3352a", r: .007, turn: [0, 0, s * .06] }); }
  // In front of it, two panes that slide. One is open, for the air.
  const pane = (x: number, z: number) => {
    const w = half + .03, h = half * 2 - .06, a = .034; for (const s of [-1, 1]) { k.box("enamel", [x + s * (w - a) / 2, wy, z], [a, h, .022], { color: "#f0f0ec", r: .003 }); k.box("enamel", [x, wy + s * (h - a) / 2, z], [w - a * 2, a, .022], { color: "#f0f0ec", r: .003 }); k.box("rubber", [x + s * (w / 2 - a - .002), wy, z], [.004, h - a * 2, .012], { color: "#1a1c1e", r: 0 }); }
    k.box("pet", [x, wy, z], [w - a * 2, h - a * 2, .004], { color: "#b9d4d6", r: 0 });
  };
  pane(wx + half / 2 - .015, back - .075); pane(wx + half / 2 - .075, back - .045);
  for (const s of [-1, 1]) { k.box("enamel", [wx + s * (half - .007), wy, back - .06], [.014, half * 2, .09], { color: "#e3e3de", r: 0 }); k.box("enamel", [wx, wy + s * (half - .007), back - .06], [half * 2, .014, .09], { color: "#e3e3de", r: 0 }); }
  k.box("alloy", [wx - .005 - .075, wy, back - .03], [.012, .09, .012], { r: .003 });
  k.box("enamel", [wx, wy - half - .012, back + .018], [half * 2 + .12, .026, .09], { color: "#dcd6c8", r: .005 });
  // Air, if it comes to that.
  const port: V3 = [1.4, 1.62, back]; pipe(k, port, .05, false); pipe(k, [1.4, 1.95, back], .07, true); airFilter(k, sheet, [.7, .5, back], port, he);
  glossy(k, sheet, [-.17, 1.95, back + .006], [.34, .12], [272, 96], words(he ? ["מרחב מוגן"] : ["SAFE ROOM"], "#e9d94e", "#1d1b16")); rulesSheet(k, [-.17, 1.66, back + .005], he);
  k.print([W / 2 - .008, 1.42, .35], [.3, .21], [240, 168], drawing, { turn: [0, -Math.PI / 2, .04], bend: .012 });
  for (const z of [.22, .48]) k.box("gloss", [W / 2 - .006, 1.522, z], [.004, .03, .06], { color: "#e9e2c4", r: 0 });
  extinguisher(k, sheet, [-W / 2 + .006, .62, -.84]);
  // A socket, and the extension lead that lives here since the last round.
  socket(k, [-W / 2 + .006, .34, -.5], H); k.box("enamel", [-W / 2 + .016, 1.2, doorTo + .2], [.02, .084, .084], { color: white, r: .006 }); k.box("enamel", [-W / 2 + .028, 1.2, doorTo + .2], [.008, .05, .046], { color: "#f8f6f0", r: .003, turn: [0, 0, .07] });
  extension(k, sheet, [-.74, 0, .44], 1.42);
  k.cable("rubber", [[-W / 2 + .066, .336, -.5], [-W / 2 + .11, .2, -.49], [-W / 2 + .12, .03, -.44], [-1.34, .006, -.2], [-1.12, .006, .02], [-1.02, .006, .3], [-.9, .006, .66], [-.78, .012, .7], [-.765, .018, .6]], .0045, { color: "#e9e6dc", steps: 90 });
  k.cable("rubber", [[-.738, .074, .455], [-.7, .09, .46], [-.63, .03, .52], [-.5, .018, .62], [-.3, .018, .58], [-.17, .018, .4], [-.12, .03, .24]], .0035, { color: "#1d1e21", steps: 60 });
  k.cable("rubber", [[-.755, .083, .338], [-.75, .11, .3], [-.74, .06, .24], [-.735, .006, .17], [phoneX - .17, .1, phoneZ + .07], [phoneX - .152, .286, phoneZ + .04], [phoneX - .1, .302, phoneZ + .035], [phoneX - .03, .297, phoneZ + .01]], .0022, { color: "#f2f0ea", steps: 60 });
  // The string of lights the children asked for, so the room is less of a bunker. Four nails hold it.
  const string: V3[] = [], beads = 15, nails = 3, from = -.5, to = W / 2 - .06;
  for (let i = 0; i <= beads * 4; i++) { const u = i / (beads * 4), f = u * nails % 1, sag = u === 1 ? 0 : 1 - (2 * f - 1) ** 2; string.push([from + u * (to - from), 2.4 - sag * .11, back + .014]); }
  k.cable("rubber", string, .0026, { color: "#26402f", steps: 120, sides: 5 }); for (let i = 0; i <= nails; i++) k.drum("alloy", [from + i / nails * (to - from), 2.402, back + .01], .005, .02, { turn: [Math.PI / 2, 0, 0], sides: 8 });
  for (let i = 0; i < beads; i++) { const [x, y, z] = string[i * 4 + 2], tilt = (i * 7 % 5 - 2) * .16; k.at([x, y, z + .004], [0, 0, tilt], () => { k.drum("rubber", [0, -.01, 0], .0062, .02, { color: "#26402f", sides: 8 }); k.lathe("led", [0, -.045, 0], [[0, 0], [.006, .006], [.0095, .016], [.008, .026], [0, .027]], { color: ["#ffd27a", "#ff9d6b", "#ffe9b0"][i % 3], sides: 10 }); }); }

  // ---- Shelves: everything that has no other place in the flat.
  const sx = -1.03, sz = back + .25, sw = .96, sd = .42, levels = [.11, .53, .98, 1.43, 1.88];
  shelving(k, [sx, 0, sz], sw, sd, 1.91, levels);
  sixpack(k, sheet, [sx - .31, levels[0], sz + .01], he, .05); toolbox(k, [sx + .16, levels[0], sz + .05], -.06);
  carton(k, [sx - .2, levels[1], sz + .015], [.45, .27, .34], he ? ["כבלים", "לא לזרוק!"] : ["CABLES", "DO NOT THROW"], .02, true); tangle(k, [sx - .2, levels[1] + .2, sz + .015], .43, .34);
  carton(k, [sx + .265, levels[1], sz + .01], [.37, .27, .32], he ? ["פסח"] : ["WINTER"], -.07);
  games(k, sheet, [sx - .25, levels[2], sz + .04], he);
  for (const [x, z, y] of [[.02, .09, 0], [.135, .085, 0], [.03, -.03, 0], [.145, -.035, 0], [.08, .08, .098]] as const) tissue(k, [sx + x, levels[2] + y, sz + z]);
  const tins = he ? ["תירס", "חומוס", "טונה"] : ["CORN", "HUMMUS", "TUNA"];
  tin(k, sheet, [sx + .27, levels[2], sz + .1], tins[0], "#2f7d43", "#f5c52c", .037, .108, .2); tin(k, sheet, [sx + .355, levels[2], sz + .12], tins[1], "#b5452c", "#e6c88e", .037, .108, -.15); tin(k, sheet, [sx + .315, levels[2], sz + .01], tins[0], "#2f7d43", "#f5c52c");
  for (const [n, turn] of [[0, .3], [1, -.1], [2, .15]]) tin(k, sheet, [sx + .425, levels[2] + n * .042, sz + .03], tins[2], "#24588f", "#e5b7a0", .041, .041, turn);
  bedroll(k, [sx - .2, levels[3], sz + .03], .125, .46); radio(k, sheet, [sx + .25, levels[3], sz + .08], -.16);
  carton(k, [sx - .18, levels[4], sz], [.5, .3, .36], he ? ["חורף"] : ["SUMMER"], .05);
  folded(k, [sx + .275, levels[4], sz + .02], .34, .34, [["#8e3b35", .062], ["#d8cdb4", .05], ["#4d6a5c", .056], ["#c08a4a", .044]]);

  // ---- The right side: a mattress for the night, and a case nobody unpacked.
  bed(k, sheet, W / 2 - .45, back + .06, .48, .82);
  suitcase(k, [W / 2 - .28, 0, 1.06], -.25);
  // A rug from the living room, so the chair does not scrape.
  rug(k, sheet, [.1, 0, .32], 1.78, 1.18, -.12);
  snackBag(k, sheet, [.83, .016, .74], [-.34, -.12, .04], he);
  // Within reach: a stool, with the phone and a torch on it, water, and a mug.
  const stoolAt: V3 = [phoneX, 0, phoneZ]; stool(k, stoolAt, .292); torch(k, [phoneX - .085, .292, phoneZ - .05]); bottle(k, sheet, [phoneX - .25, 0, phoneZ - .04], he, .17, .5);
  mug(k, [.47, .01, .33], "#c8503a");
  k.box("gloss", [phoneX, .297, phoneZ], [.078, .009, .158], { color: "#15171b", r: .004, turn: [0, .35, 0] });
  root.add(k.build());

  // ---- The fan. The head is one piece, the blades another.
  k = kit();
  const fx = -.33, fz = back + .42, fy = 1.16, fanTurn: V3 = [0, .38, 0], face: V3 = [Math.PI / 2, 0, 0], ivory = "#e9e7df";
  k.drum("enamel", [fx, .012, fz], .2, .024, { color: ivory, top: .192, sides: 32, ease: .008 }); k.drum("enamel", [fx, .034, fz], .06, .03, { color: ivory, top: .034, sides: 24 }); k.rod("alloy", [fx, .04, fz], [fx, .74, fz], .0145, { sides: 14 }); k.rod("alloy", [fx, .7, fz], [fx, fy - .1, fz], .0105, { sides: 14 }); k.drum("enamel", [fx, .74, fz], .021, .05, { color: "#3a3f44", sides: 18 });
  k.cable("rubber", [[fx, .03, fz - .17], [fx - .02, .006, fz - .27], [fx - .2, .006, back + .05], [fx - .6, .006, back + .04]], .0036, { color: "#dedbd2", steps: 30 });
  k.at([fx, fy, fz], fanTurn, () => {
    shell(k, "enamel", [0, -.15, -.03], [.075, .11, .07], .016, { color: ivory }); for (let i = 0; i < 4; i++) k.box("gloss", [-.021 + i * .014, -.092, .008], [.01, .018, .012], { color: i === 2 ? "#c23b2a" : "#4a5056", r: .002 });
    k.lathe("enamel", [0, 0, -.02], [[0, -.13], [.03, -.126], [.052, -.1], [.062, -.05], [.062, 0], [0, 0]], { turn: face, color: ivory, sides: 26 });
    for (const [z, r] of [[.02, .216], [.065, .226], [.11, .216]]) k.ring("alloy", [0, 0, z], r, .0034); for (const r of [.085, .15]) k.ring("alloy", [0, 0, .128 - r * .04], r, .0016);
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), b = a + .16, e = Math.cos(b), g = Math.sin(b); k.cable("alloy", [[c * .04, s * .04, .128], [(c + e) * .08, (s + g) * .08, .125], [e * .212, g * .212, .112], [e * .2255, g * .2255, .065], [e * .212, g * .212, .018], [e * .08, g * .08, .006]], .0013, { sides: 3, steps: 10 }); }
    k.drum("enamel", [0, 0, .13], .044, .009, { turn: face, color: ivory, sides: 26 }); k.drum("gloss", [0, 0, .136], .02, .003, { turn: face, color: "#3d6f92", sides: 20 });
  });
  root.add(k.build());
  k = kit(); fanBlades(k, .2);
  const blades = k.build(false), fan = new Group();
  fan.position.set(fx, fy, fz); fan.rotation.set(...fanTurn); blades.position.z = .065; fan.add(blades); root.add(fan);

  // ---- The door swings on its own hinge.
  k = kit();
  const dw = doorTo - doorFrom;
  k.box("enamel", [0, doorTop / 2, dw / 2], [.055, doorTop - .02, dw - .006], { color: steel, r: .006 });
  // A pressed sheet over the core, with its seal showing round the edge.
  k.box("rubber", [.0285, doorTop / 2, dw / 2], [.006, doorTop - .05, dw - .034], { color: "#1a1c1e", r: 0 }); k.box("enamel", [.034, doorTop / 2, dw / 2], [.014, doorTop - .075, dw - .06], { color: "#cdd5d4", r: .005 });
  for (const y of [.52, 1.48]) { for (const s of [-1, 1]) { k.box("enamel", [.042, y + s * .33, dw / 2], [.006, .012, dw - .24], { color: "#b9c3c3", r: 0 }); k.box("enamel", [.042, y, dw / 2 + s * (dw / 2 - .12)], [.006, .672, .012], { color: "#b9c3c3", r: 0 }); } }
  for (const y of [.26, 1, 1.74]) { k.drum("alloy", [.045, y, .012], .0155, .15, { sides: 14 }); for (const q of [-.026, .026]) k.box("rubber", [.045, y + q, .012], [.033, .002, .033], { color: "#33383a", r: 0 }); k.box("enamel", [.043, y, .055], [.006, .13, .07], { color: frame, r: .001 }); for (const q of [-.04, .04]) k.drum("alloy", [.047, y + q, .065], .006, .004, { turn: [0, 0, Math.PI / 2], sides: 6 }); }
  // The long handle that seals it.
  const hz = dw - .1; k.box("alloy", [.045, 1.02, hz], [.01, .24, .07], { r: .003 }); for (const q of [-.1, .1]) k.drum("rubber", [.0505, 1.02 + q, hz], .005, .002, { turn: [0, 0, Math.PI / 2], color: "#2b2f31", sides: 10 }); k.drum("alloy", [.066, 1.05, hz], .021, .036, { turn: [0, 0, Math.PI / 2], sides: 22 });
  bar(k, "alloy", [[.082, 1.05, hz + .012], [.09, 1.05, hz - .03], [.092, 1.046, hz - .12], [.09, 1.04, hz - .2]], .026, .013, [0, 1, 0]); bar(k, "rubber", [[.0915, 1.045, hz - .15], [.0905, 1.041, hz - .21], [.0885, 1.036, hz - .29], [.085, 1.032, hz - .315]], .033, .021, [0, 1, 0], { color: "#17191b" });
  k.drum("alloy", [.052, .965, hz], .011, .012, { turn: [0, 0, Math.PI / 2], sides: 16 }); k.box("rubber", [.0585, .965, hz], [.001, .011, .003], { color: "#111", r: 0 });
  glossy(k, sheet, [.0425, 1.225, .33], [.13, .075], [160, 92], words(he ? ["לסגור", "ולנעול"] : ["CLOSE", "AND LOCK"], "#1f4f7d", "#ffffff"), [0, Math.PI / 2, 0]);
  k.print([.0465, 1.5, dw / 2 - .02], [.32, .22], [288, 198], quiet(he), { turn: [0, Math.PI / 2, -.05], bend: .012 });
  const door = new Group(); door.position.set(-W / 2 + .03, 0, doorFrom); door.add(k.build()); root.add(door);

  // ---- One bulb on a wire. It is the first thing to know about a boom.
  k = kit();
  const drop = .42;
  k.drum("enamel", [0, -.014, 0], .046, .028, { color: white, top: .05, sides: 26 }); k.rod("rubber", [0, -.02, 0], [0, -drop, 0], .0034, { color: "#1b1b1e" }); k.drum("rubber", [0, -drop - .006, 0], .012, .024, { color: "#1d1f23", top: .006, sides: 16 }); k.drum("gloss", [0, -drop - .034, 0], .0225, .046, { color: "#1d1f23", top: .018, sides: 20 }); k.drum("alloy", [0, -drop - .06, 0], .0175, .014, { sides: 18 });
  const bulb = new Group(), glass = new Mesh(new LatheGeometry([[0, -.05], [.016, -.048], [.031, -.038], [.0395, -.02], [.0405, -.004], [.035, .016], [.024, .032], [.0165, .044], [.015, .052]].map(([x, y]) => new Vector2(x, y)), 24), new MeshBasicMaterial({ color: new Color("#ffd8a0").multiplyScalar(3.4) }));
  glass.position.y = -drop - .108; bulb.position.set(-.22, H, .58); bulb.add(k.build(false), glass); root.add(bulb);

  // The phone lights up when somebody wants something.
  const phone = new Mesh(new PlaneGeometry(.068, .147), new MeshBasicMaterial({ color: "#000" }));
  phone.rotation.set(-Math.PI / 2, 0, .35); phone.position.set(phoneX, .3022, phoneZ); root.add(phone);

  // ---- The chair. His legs are short: on a deeper seat the edge would cut through his calves.
  k = kit();
  const seatTop = .285; balconyChair(k, seatTop, .48, .28);
  const chair = k.build(), chairAt = new Vector3(.06, 0, .12);
  chair.position.copy(chairAt); chair.rotation.y = CHAIR_YAW; root.add(chair);

  root.updateMatrixWorld(true);
  const world = (x: number, y: number, z: number) => new Vector3(x, y, z).multiplyScalar(SCALE);
  return {
    root, door, bulb, glass, blades, phone: phone.material as MeshBasicMaterial,
    // In the scene's own units.
    chair: chairAt.clone().multiplyScalar(SCALE), seat: seatTop * SCALE, lamp: world(-.22, H - drop - .1, .58), ceiling: H * SCALE, half: world(W / 2, 0, D / 2),
    hall: world(-W / 2 - thick - .7, 0, (doorFrom + doorTo) / 2), sill: world(-W / 2 + .45, 0, (doorFrom + doorTo) / 2), glow: world(-W / 2 - thick - .7, 1.7, (doorFrom + doorTo) / 2),
  };
}
export type Room = ReturnType<typeof buildRoom>;

// Seen from his side: the far row is the top of the print.
const keyboard: Paint = (c, w, h) => {
  c.fillStyle = "#101114"; c.fillRect(0, 0, w, h);
  const rows = [14, 14, 13, 12, 11], gap = 5, tall = (h - gap) / 6;
  const key = (x: number, y: number, wide: number) => { c.fillStyle = "#2b2d33"; c.fillRect(x, y, wide - gap, tall - gap); c.fillStyle = "#3a3d45"; c.fillRect(x, y, wide - gap, 4); c.fillStyle = "#aab2c0"; c.fillRect(x + wide * .34, y + tall * .36, wide * .16, tall * .2); };
  rows.forEach((count, i) => { const wide = (w - gap) / count; for (let n = 0; n < count; n++) key(gap + n * wide, gap + i * tall, wide); });
  let x = gap; for (const part of [.08, .08, .08, .1, .34, .1, .08, .07, .07]) { const wide = part * (w - gap); key(x, gap + 5 * tall, wide); x += wide; }
};
// His laptop. It sits on his knees, so it is built at his size.
export function buildLaptop(finishes: Finishes, sheet: Sheet) {
  const root = new Group(), w = .34, d = .23;
  let k = new Kit(finishes, sheet, 31);
  k.box("alloy", [0, .006, 0], [w, .012, d], { color: "#c9ccd0", r: .005 });
  k.print([0, .0128, .03], [w * .86, d * .5], [640, 218], keyboard, { turn: [-Math.PI / 2, 0, 0] }); k.box("alloy", [0, .0125, -.073], [w * .34, .001, d * .27], { color: "#8f949b", r: 0 });
  root.add(k.build());
  // Closed, the lid lies on the base and reaches towards him. It opens about its far edge.
  k = new Kit(finishes, sheet, 32);
  k.box("plastic", [0, .003, -d / 2], [w, .006, d], { color: "#70767e", r: .003 });
  k.drum("led", [0, .0064, -d / 2], .017, .001, { color: "#ffffff", sides: 20 });
  k.print([-.098, .0066, -.165], [.058, .058], [96, 96], words(["</>"], "#ffd23f", "#1d1b16", 800), { turn: [-Math.PI / 2, 0, .2] });
  k.print([.1, .0066, -.06], [.085, .039], [140, 64], words(["it works", "in a shelter"], "#fbf8ef", "#c23b2a", 800), { turn: [-Math.PI / 2, 0, -.12] });
  const lid = new Group(); lid.position.set(0, .013, d / 2); lid.add(k.build());
  const c = document.createElement("canvas").getContext("2d")!; c.canvas.width = 256; c.canvas.height = 160;
  const map = new CanvasTexture(c.canvas); map.colorSpace = SRGBColorSpace;
  const screen = new Mesh(new PlaneGeometry(w * .93, d * .9), new MeshBasicMaterial({ map, color: new Color(1.5, 1.5, 1.5) }));
  screen.rotation.x = Math.PI / 2; screen.position.set(0, -.0006, -d / 2); lid.add(screen); root.add(lid);
  const light = new PointLight("#a9cdff", 0, 1.1, 1.1); light.position.set(0, .15, .1); root.add(light);
  const shades = ["#7fd4ff", "#c9a4ff", "#9be38f", "#ffc96b", "#e8ecf2"];
  return {
    root, lid, light,
    // Bars instead of letters: nobody can read a screen this small.
    draw(lines: readonly string[]) {
      c.fillStyle = "#0d1320"; c.fillRect(0, 0, 256, 160); c.fillStyle = "#1a2234"; c.fillRect(0, 0, 256, 13);
      lines.slice(-11).forEach((line, i) => { const indent = line.length - line.trimStart().length; c.fillStyle = line.trimStart().startsWith("//") ? "#5d6b82" : shades[(line.length + i) % shades.length]; c.fillRect(12 + indent * 7, 21 + i * 12, Math.min(220, line.trim().length * 4.4), 6); });
      map.needsUpdate = true;
    },
    dispose() { map.dispose(); },
  };
}
