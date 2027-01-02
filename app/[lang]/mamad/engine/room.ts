import { CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, SphereGeometry, SRGBColorSpace, Vector3 } from "three";
import { Kit, type Paint, type Sheet, type V3 } from "../../lava/engine/kit";
import type { Finishes } from "../../lava/engine/materials";
import { mug } from "../../lava/engine/props";

// The room is built in real metres. He is a little short for it, and his head is not.
export const SCALE = .9;
// He sits a quarter turn away from the viewer, so the lid does not hide his face.
export const CHAIR_YAW = -.5;
const W = 3.2, D = 3, H = 2.6, thick = .3;
// The door is in the left wall, towards the viewer.
const doorFrom = .1, doorTo = .95, doorTop = 2;
const concrete = "#efe9dc", band = "#cfdccf", steel = "#8ea2ab", frame = "#5f6e76", white = "#f3f1ea", card = "#b68f62";

const words = (lines: string[], back: string, ink: string, weight = 700): Paint => (c, w, h) => {
  c.fillStyle = back; c.fillRect(0, 0, w, h);
  // Without a direction, Hebrew puts its exclamation mark on the wrong side.
  c.direction = /[א-ת]/.test(lines.join("")) ? "rtl" : "ltr";
  c.fillStyle = ink; c.textAlign = "center"; c.textBaseline = "middle";
  // As large as the longest line allows.
  let size = h / (lines.length + .5);
  c.font = `${weight} ${size}px Arial, sans-serif`;
  size *= Math.min(1, w * .86 / Math.max(...lines.map(line => c.measureText(line).width)));
  c.font = `${weight} ${size}px Arial, sans-serif`;
  lines.forEach((line, i) => c.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.12));
};
// Crayon on printer paper: the house, the sun, and dad with his laptop.
const drawing: Paint = (c, w, h) => {
  c.fillStyle = "#fbf8ef"; c.fillRect(0, 0, w, h); c.lineWidth = w * .018; c.lineCap = "round";
  c.strokeStyle = "#3f9b4a"; c.beginPath(); for (let x = 0; x <= w; x += w / 14) c.lineTo(x, h * .84 + Math.sin(x * .09) * h * .02); c.stroke();
  c.strokeStyle = "#f2b01e"; c.beginPath(); c.arc(w * .82, h * .2, h * .1, 0, 7); c.stroke(); for (let i = 0; i < 8; i++) { const a = i * .785; c.beginPath(); c.moveTo(w * .82 + Math.cos(a) * h * .14, h * .2 + Math.sin(a) * h * .14); c.lineTo(w * .82 + Math.cos(a) * h * .2, h * .2 + Math.sin(a) * h * .2); c.stroke(); }
  c.strokeStyle = "#d8452e"; c.strokeRect(w * .1, h * .46, w * .3, h * .37); c.beginPath(); c.moveTo(w * .07, h * .46); c.lineTo(w * .25, h * .24); c.lineTo(w * .43, h * .46); c.stroke();
  c.strokeStyle = "#2b5fb8"; c.beginPath(); c.arc(w * .6, h * .5, h * .06, 0, 7); c.moveTo(w * .6, h * .56); c.lineTo(w * .6, h * .72); c.lineTo(w * .55, h * .83); c.moveTo(w * .6, h * .72); c.lineTo(w * .65, h * .83); c.moveTo(w * .6, h * .62); c.lineTo(w * .68, h * .66); c.stroke();
  c.strokeStyle = "#555"; c.strokeRect(w * .67, h * .62, w * .09, h * .07);
};

export function buildRoom(finishes: Finishes, sheet: Sheet, he: boolean) {
  const root = new Group(); root.scale.setScalar(SCALE);
  let seed = 1;
  const kit = () => new Kit(finishes, sheet, seed++);

  // ---- The shell: three walls, a floor and a ceiling. The fourth wall is the viewer's.
  let k = kit();
  k.box("gloss", [0, -.1, 0], [W, .2, D], { color: "#c9c0ad", r: 0 });
  for (let i = 1; i < 8; i++) k.box("rubber", [-W / 2 + i * .4, .0012, 0], [.008, .0024, D], { color: "#8f887a", r: 0 });
  for (let i = 1; i < 8; i++) k.box("rubber", [0, .0012, -D / 2 + i * .4 - .1], [W, .0024, .008], { color: "#8f887a", r: 0 });
  k.box("plastic", [0, H / 2, -D / 2 - thick / 2], [W + thick * 2, H, thick], { color: concrete, r: 0 });
  k.box("plastic", [W / 2 + thick / 2, H / 2 + .03, 0], [thick, H + .06, D], { color: concrete, r: 0 });
  const left = -W / 2 - thick / 2;
  k.box("plastic", [left, H / 2, (doorFrom - D / 2) / 2], [thick, H, doorFrom + D / 2], { color: concrete, r: 0 });
  k.box("plastic", [left, H / 2, (doorTo + D / 2) / 2], [thick, H, D / 2 - doorTo], { color: concrete, r: 0 });
  k.box("plastic", [left, (H + doorTop) / 2, (doorFrom + doorTo) / 2], [thick, H - doorTop, doorTo - doorFrom], { color: concrete, r: 0 });
  // Inside the roof on every side: two faces on one plane flicker.
  k.box("plastic", [0, H + .09, -.05], [W + thick, .18, D + .08], { color: "#e2dfd6", r: 0 });
  // Oil paint up to the shoulder, as in every stairwell in the country.
  const dado = 1.05;
  k.box("plastic", [0, dado / 2, -D / 2 + .003], [W, dado, .006], { color: band, r: 0 }); k.box("plastic", [0, dado, -D / 2 + .004], [W, .025, .008], { color: "#6f8079", r: 0 });
  k.box("plastic", [W / 2 - .003, dado / 2, 0], [.006, dado, D], { color: band, r: 0 }); k.box("plastic", [W / 2 - .004, dado, 0], [.008, .025, D], { color: "#6f8079", r: 0 });
  for (const [from, to] of [[-D / 2, doorFrom - .05], [doorTo + .05, D / 2]]) { k.box("plastic", [-W / 2 + .003, dado / 2, (from + to) / 2], [.006, dado, to - from], { color: band, r: 0 }); k.box("plastic", [-W / 2 + .004, dado, (from + to) / 2], [.008, .025, to - from], { color: "#6f8079", r: 0 }); }
  root.add(k.build(false));

  // ---- Steel: the door frame, the blast window and the two air pipes.
  k = kit();
  const jamb = -W / 2 + .012;
  for (const z of [doorFrom - .03, doorTo + .03]) k.box("steel", [jamb, doorTop / 2, z], [.05, doorTop, .06], { color: frame });
  k.box("steel", [jamb, doorTop + .03, (doorFrom + doorTo) / 2], [.05, .06, doorTo - doorFrom + .12], { color: frame });
  const back = -D / 2, wx = .62, wy = 1.5;
  k.box("steel", [wx, wy, back + .03], [1.12, 1.12, .06], { color: frame, r: .012 });
  k.box("steel", [wx, wy, back + .055], [.96, .96, .03], { color: "#66777f", r: .01 });
  for (const y of [wy - .6, wy + .6]) k.box("steel", [(wx - .58 + W / 2) / 2, y, back + .04], [W / 2 - wx + .58, .05, .05], { color: frame });
  for (const x of [wx - .3, wx + .3]) { k.box("alloy", [x, wy, back + .1], [.03, .24, .03], { r: .01 }); for (const y of [wy - .12, wy + .12]) k.box("alloy", [x, y, back + .085], [.03, .03, .04], { r: .006 }); }
  for (const x of [wx - .42, wx + .42]) for (const y of [wy - .42, wy + .42]) k.drum("alloy", [x, y, back + .072], .018, .012, { turn: [Math.PI / 2, 0, 0], sides: 6 });
  for (const x of [-1.22, -.84]) {
    k.drum("steel", [x, 2.27, back + .05], .125, .1, { turn: [Math.PI / 2, 0, 0], color: frame, sides: 24 });
    k.drum("steel", [x, 2.27, back + .11], .1, .03, { turn: [Math.PI / 2, 0, 0], color: steel, sides: 24 });
    k.box("alloy", [x, 2.27, back + .135], [.1, .022, .02], { r: .008 }); k.drum("alloy", [x, 2.27, back + .13], .016, .03, { turn: [Math.PI / 2, 0, 0], sides: 6 });
  }
  k.print([-.1, 1.78, back + .008], [.34, .12], [272, 96], words(he ? ["מרחב מוגן"] : ["SAFE ROOM"], "#f4d94c", "#1d1b16"));
  k.print([W / 2 - .008, 1.42, .35], [.3, .21], [240, 168], drawing, { turn: [0, -Math.PI / 2, .04] });
  for (const z of [.22, .48]) k.box("plastic", [W / 2 - .006, 1.535, z], [.004, .03, .06], { color: "#e9e2c4", r: 0, turn: [0, 0, 0] });
  // A socket, and the extension lead that lives here since the last round.
  k.box("plastic", [-W / 2 + .012, .32, -.55], [.02, .085, .085], { color: white, r: .01 });
  k.box("plastic", [-.72, .025, .42], [.06, .04, .3], { color: white, r: .012 }); for (let i = 0; i < 4; i++) k.drum("rubber", [-.72, .046, .31 + i * .07], .016, .004, { color: "#2a2c30" });
  k.drum("led", [-.72, .047, .55], .006, .004, { color: "#ff5a36" });
  k.cable("rubber", [[-W / 2 + .03, .3, -.55], [-W / 2 + .07, .05, -.5], [-1.3, .012, -.3], [-1, .012, .1], [-.74, .02, .27]], .007, { color: "#efece4", steps: 40 });
  k.cable("rubber", [[-.72, .04, .45], [-.6, .012, .5], [-.3, .012, .42], [-.12, .012, .2]], .005, { color: "#efece4", steps: 30 });
  // The string of lights the children asked for, so the room is less of a bunker.
  const string: V3[] = [], beads = 11;
  for (let i = 0; i <= beads * 4; i++) { const u = i / (beads * 4), sag = Math.sin(u * Math.PI * 2) ** 2; string.push([-.62 + u * (W / 2 + .56), 2.36 - sag * .12, back + .03]); }
  k.cable("rubber", string, .004, { color: "#2a2c30", steps: 90 });
  for (let i = 0; i < beads; i++) { const [x, y, z] = string[i * 4 + 2]; k.ball("led", [x, y - .03, z + .012], .022, { color: ["#ffd27a", "#ff9d6b", "#ffe9b0"][i % 3] }); }
  root.add(k.build());

  // ---- Shelves: everything that has no other place in the flat.
  k = kit();
  const sx = -1.03, sz = back + .24, sw = .96, sd = .4, levels = [.09, .52, .97, 1.42, 1.87];
  for (const x of [-sw / 2, sw / 2]) for (const z of [-sd / 2, sd / 2]) k.box("steel", [sx + x, .95, sz + z], [.03, 1.9, .03], { color: "#424a50", r: .004 });
  for (const y of levels) k.box("steel", [sx, y, sz], [sw, .022, sd], { color: "#59636a", r: .004 });
  const pack = (at: V3) => k.at(at, [0, 0, 0], () => {
    for (let i = 0; i < 6; i++) { const x = (i % 2 - .5) * .1, z = (Math.floor(i / 2) - 1) * .1; k.drum("gloss", [x, .13, z], .044, .26, { color: "#bfe1ee", sides: 12 }); k.drum("plastic", [x, .275, z], .017, .03, { color: "#2d7fd0", sides: 10 }); }
    k.box("gloss", [0, .1, 0], [.205, .16, .305], { color: "#d9eef5", r: .02 });
  });
  const box = (at: V3, size: V3, lines: string[], turn = 0) => k.at(at, [0, turn, 0], () => {
    k.box("wall", [0, size[1] / 2, 0], size, { color: card, r: .006 }); k.box("plastic", [0, size[1] + .0008, 0], [.05, .0016, size[2]], { color: "#c9a56f", r: 0 });
    k.print([0, size[1] * .5, size[2] / 2 + .002], [size[0] * .62, size[1] * .5], [256, Math.round(256 * size[1] * .5 / (size[0] * .62))], words(lines, "#f1ead9", "#25211c"));
  });
  pack([sx - .28, levels[0] + .011, sz]); pack([sx - .03, levels[0] + .011, sz]); pack([sx + .24, levels[0] + .011, sz + .02]);
  box([sx - .2, levels[1] + .011, sz], [.46, .32, .34], he ? ["כבלים", "לא לזרוק!"] : ["CABLES", "DO NOT THROW"]);
  box([sx + .27, levels[1] + .011, sz + .01], [.36, .26, .32], he ? ["פסח"] : ["WINTER"], -.08);
  // Board games, tins and the paper everybody bought in 2020.
  ["#c8452f", "#2f6fb0", "#e2b32e", "#3c8f5a"].forEach((color, i) => k.box("gloss", [sx - .24 + (i % 2) * .012, levels[2] + .03 + i * .042, sz], [.38 - i * .02, .04, .27], { color, r: .004, turn: [0, i * .06 - .06, 0] }));
  for (let i = 0; i < 4; i++) k.drum("fabric", [sx + .12 + (i % 2) * .115, levels[2] + .062 + Math.floor(i / 2) * .105, sz + .02], .056, .1, { color: "#f6f4ee", sides: 16 });
  for (let i = 0; i < 3; i++) { k.drum("alloy", [sx + .4, levels[2] + .066, sz - .1 + i * .09], .037, .11, { sides: 16 }); k.drum("plastic", [sx + .4, levels[2] + .066, sz - .1 + i * .09], .0378, .075, { color: ["#c23b2a", "#2c8a4a", "#d99a1f"][i], sides: 16 }); }
  k.drum("fabric", [sx - .2, levels[3] + .135, sz], .125, .44, { color: "#3f6b8a", turn: [0, 0, Math.PI / 2], sides: 18 }); for (const x of [-.12, .12]) k.ring("rubber", [sx - .2 + x, levels[3] + .135, sz], .127, .006, { turn: [0, Math.PI / 2, 0], color: "#1d2a33" });
  // The radio that was bought for exactly this.
  k.at([sx + .25, levels[3] + .011, sz + .04], [0, -.2, 0], () => {
    k.box("plastic", [0, .075, 0], [.26, .15, .08], { color: "#2b2e33", r: .014 }); k.drum("alloy", [-.06, .078, .042], .05, .006, { turn: [Math.PI / 2, 0, 0], color: "#8b9197", sides: 20 });
    k.box("gloss", [.07, .105, .041], [.09, .03, .004], { color: "#e8dcae", r: .002 }); k.drum("alloy", [.05, .055, .045], .013, .012, { turn: [Math.PI / 2, 0, 0] }); k.drum("alloy", [.095, .055, .045], .013, .012, { turn: [Math.PI / 2, 0, 0] });
    k.rod("alloy", [.11, .15, -.02], [.2, .47, -.06], .0035);
  });
  box([sx - .12, levels[4] + .011, sz], [.5, .3, .34], he ? ["חורף"] : ["SUMMER"], .05);
  k.box("fabric", [sx + .31, levels[4] + .07, sz], [.3, .12, .32], { color: "#a8443a", r: .04, soft: 3 });
  root.add(k.build());

  // ---- The right side: a mattress for the night, and a case nobody unpacked.
  k = kit();
  const mx = W / 2 - .47;
  k.box("fabric", [mx, .085, -.42], [.84, .17, 1.96], { color: "#d9d2c0", r: .07, soft: 3 });
  for (const s of [-1, 1]) k.rod("fabric", [mx + s * .405, .16, -1.32], [mx + s * .405, .16, .48], .012, { color: "#6d8fa3" });
  k.box("fabric", [mx, .2, -.02], [.88, .07, 1.02], { color: "#56789a", r: .03, soft: 2, turn: [0, .03, 0] }); k.box("fabric", [mx - .02, .245, -.42], [.9, .03, .2], { color: "#e9e2d2", r: .012, turn: [0, .03, 0] });
  k.box("fabric", [mx, .225, -1.1], [.56, .11, .36], { color: "#f3efe6", r: .05, soft: 3, turn: [0, -.12, 0] });
  k.at([W / 2 - .3, 0, 1.08], [0, -.25, 0], () => {
    k.box("plastic", [0, .4, 0], [.3, .68, .46], { color: "#2f7d7a", r: .05, soft: 3 }); for (const z of [-.14, 0, .14]) k.box("plastic", [0, .4, z], [.306, .6, .02], { color: "#27696a", r: .006 });
    for (const z of [-.1, .1]) k.rod("alloy", [.05, .74, z], [.05, .92, z], .008); k.box("plastic", [.05, .925, 0], [.03, .025, .24], { color: "#1d1f23", r: .01 });
    for (const z of [-.17, .17]) k.drum("rubber", [.08, .035, z], .035, .03, { turn: [Math.PI / 2, 0, 0], color: "#1b1b1e" });
  });
  // A rug from the living room, so the chair does not scrape.
  k.box("fabric", [.1, .006, .3], [1.7, .012, 1.2], { color: "#b8543f", r: .004, turn: [0, -.12, 0] });
  for (const [inset, color] of [[.1, "#e9d9b4"], [.2, "#2f5d73"], [.3, "#e0a23a"]] as const) k.box("fabric", [.1, .0075 + inset * .004, .3], [1.7 - inset * 2, .012, 1.2 - inset * 2], { color, r: .004, turn: [0, -.12, 0] });
  // The snack that gets a family through a night like this.
  k.at([.62, 0, .62], [0, .5, 0], () => {
    k.box("gloss", [0, .09, 0], [.15, .18, .07], { color: "#f2c21b", r: .03, soft: 2, turn: [-.14, 0, 0] });
    k.print([0, .095, .034], [.11, .1], [176, 160], words(he ? ["במבה"] : ["BAMBA"], "#d6282b", "#fff7df", 800), { turn: [-.14, 0, 0] });
  });
  // Water and a mug within reach, and the phone on top.
  pack([-.52, 0, .12]);
  mug(k, [.47, 0, .33], "#c8503a");
  k.box("gloss", [-.52, .302, .12], [.078, .01, .158], { color: "#15171b", r: .004, turn: [0, .35, 0] });
  root.add(k.build());

  // ---- The fan. The head is one piece, the blades another.
  k = kit();
  const fx = -.33, fz = back + .42, fy = 1.16, fanTurn: V3 = [0, .38, 0];
  k.drum("plastic", [fx, .025, fz], .2, .05, { color: "#e7e4dc", top: .17, sides: 24 }); k.rod("alloy", [fx, .05, fz], [fx, fy - .06, fz], .016);
  k.at([fx, fy, fz], fanTurn, () => {
    k.drum("plastic", [0, 0, -.06], .07, .16, { turn: [Math.PI / 2, 0, 0], color: "#e7e4dc", top: .05, sides: 18 });
    for (const z of [.02, .11]) k.ring("alloy", [0, 0, z], .215, .006); k.ring("alloy", [0, 0, .065], .225, .008, { color: "#d8dadc" });
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); k.cable("alloy", [[c * .04, s * .04, .125], [c * .16, s * .16, .125], [c * .215, s * .215, .11], [c * .225, s * .225, .065], [c * .215, s * .215, .02], [c * .08, s * .08, .01]], .0022, { sides: 4, steps: 10 }); }
    k.drum("plastic", [0, 0, .126], .045, .008, { turn: [Math.PI / 2, 0, 0], color: "#d8d4ca", sides: 18 });
  });
  root.add(k.build());
  k = kit();
  k.drum("plastic", [0, 0, 0], .035, .05, { turn: [Math.PI / 2, 0, 0], color: "#4c82a8", sides: 14 });
  for (let i = 0; i < 3; i++) k.at([0, 0, 0], [0, 0, i / 3 * Math.PI * 2], () => k.box("gloss", [.105, 0, 0], [.17, .085, .004], { color: "#5b95bd", r: .002, turn: [.35, 0, 0] }));
  const blades = k.build(false), fan = new Group();
  fan.position.set(fx, fy, fz); fan.rotation.set(...fanTurn); blades.position.z = .065; fan.add(blades); root.add(fan);

  // ---- The door swings on its own hinge.
  k = kit();
  const dw = doorTo - doorFrom;
  k.box("steel", [0, doorTop / 2, dw / 2], [.055, doorTop - .02, dw], { color: steel, r: .008 });
  k.box("steel", [.03, doorTop / 2 + .05, dw / 2], [.012, 1.5, dw - .22], { color: "#9bafb7", r: .006 });
  for (const y of [.3, 1, 1.7]) k.drum("alloy", [.01, y, .01], .018, .12, { sides: 10 });
  // The long handle that seals it.
  k.drum("alloy", [.05, 1.02, dw - .12], .034, .05, { turn: [0, 0, Math.PI / 2], sides: 16 }); k.box("alloy", [.085, 1.02, dw - .27], [.022, .034, .34], { r: .01 }); k.ball("plastic", [.085, 1.02, dw - .44], .026, { color: "#1d1f23" });
  k.print([.038, 1.5, dw / 2], [.34, .2], [272, 160], words(he ? ["שקט!", "דיפלוי"] : ["QUIET", "DEPLOYING"], "#fbf8ef", "#c23b2a"), { turn: [0, Math.PI / 2, -.05] });
  const door = new Group(); door.position.set(-W / 2 + .03, 0, doorFrom); door.add(k.build()); root.add(door);

  // ---- One bulb on a wire. It is the first thing to know about a boom.
  k = kit();
  const drop = .42;
  k.drum("plastic", [0, -.012, 0], .05, .024, { color: white }); k.rod("rubber", [0, -.02, 0], [0, -drop, 0], .004, { color: "#1b1b1e" }); k.drum("plastic", [0, -drop - .03, 0], .024, .07, { color: "#1d1f23", top: .018 });
  const bulb = new Group(), glass = new Mesh(new SphereGeometry(.047, 18, 12), new MeshBasicMaterial({ color: new Color("#ffd8a0").multiplyScalar(3.4) }));
  glass.position.y = -drop - .1; bulb.position.set(-.22, H, .58); bulb.add(k.build(false), glass); root.add(bulb);

  // The phone lights up when somebody wants something.
  const phone = new Mesh(new PlaneGeometry(.066, .144), new MeshBasicMaterial({ color: "#000" }));
  phone.rotation.set(-Math.PI / 2, 0, .35); phone.position.set(-.52, .3085, .12); root.add(phone);

  // ---- The chair every balcony has, in the size the children use. His legs are short:
  // on a deeper seat the edge would cut through his calves.
  k = kit();
  const seatTop = .285, plastic = { color: white }, cw = .48, cd = .28;
  k.box("gloss", [0, seatTop - .015, 0], [cw, .03, cd], { ...plastic, r: .014, soft: 2 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("gloss", [x * (cw / 2 - .035), (seatTop - .03) / 2, z * (cd / 2 - .035)], [.045, seatTop - .03, .045], { ...plastic, r: .01, turn: [z * .09, 0, -x * .07] });
  k.at([0, seatTop, -cd / 2 + .01], [-.15, 0, 0], () => {
    for (const x of [-1, 1]) k.box("gloss", [x * (cw / 2 - .03), .2, 0], [.04, .42, .03], { ...plastic, r: .01 });
    k.box("gloss", [0, .39, 0], [cw - .02, .08, .03], { ...plastic, r: .014, soft: 2 }); k.box("gloss", [0, .05, 0], [cw - .06, .04, .024], { ...plastic, r: .008 });
    for (let i = -2; i <= 2; i++) k.box("gloss", [i * .075, .215, 0], [.036, .3, .014], { ...plastic, r: .005 });
  });
  for (const x of [-1, 1]) { k.box("gloss", [x * (cw / 2 + .005), seatTop + .17, -.01], [.045, .024, cd - .02], { ...plastic, r: .01 }); k.box("gloss", [x * (cw / 2 + .005), seatTop + .08, cd / 2 - .04], [.036, .18, .036], { ...plastic, r: .008 }); }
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
