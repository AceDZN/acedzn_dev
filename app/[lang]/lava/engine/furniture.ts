import { BoxGeometry, Color, Group, Mesh, PlaneGeometry, SphereGeometry, type Material } from "three";
import { Kit, type V3 } from "./kit";
import { books, dark, graphite, hazard, keyboard, label, mug, powerStrip, slabGeometry, stickyNote } from "./props";
import { stream } from "./textures";

// Pieces are modelled around the middle of the face he lands on, so the
// platform can move them without knowing what they are.
export type Screens = { crt: Material; wide: Material; side: Material };
export type Piece = {
  root: Group;
  // The part that tilts, when the rest stays put. Turns to face a runner.
  seat?: Group;
  // Swinging lamp head and other loose ends.
  sway?: Group[];
};
export type Leg = [x: number, z: number, r: number];

const powder = "#4a535c";

export function desk(k: Kit, screens: Screens) {
  const top = .76, w = 2.7, d = .96;
  // Worktop: a thick board, a proud front lip and a dark shadow gap.
  k.box("wood", [0, -.022, 0], [w, .044, d], { r: .012, soft: 4, grain: 0 });
  k.box("wood", [0, -.05, d / 2 - .03], [w - .02, .03, .05], { r: .006, grain: 0, color: "#b98f6e" });
  k.box("steel", [0, -.062, -.04], [w - .3, .028, .06], { color: graphite });
  // Cable ports in the top.
  for (const x of [-.72, .72]) { k.ring("rubber", [x, .001, -.24], .036, .006, { turn: [Math.PI / 2, 0, 0], color: "#111" }); k.drum("rubber", [x, -.001, -.24], .034, .004, { color: "#050505" }); }
  for (const s of [-1, 1]) {
    // Two-stage lifting columns on long feet, bolted to a cross plate.
    const x = s * 1.08;
    k.box("steel", [x, -.054, 0], [.1, .016, .8], { color: powder });
    k.box("steel", [x, -.25, 0], [.095, .4, .075], { r: .01, color: powder });
    k.box("alloy", [x, -.5, 0], [.078, .5, .058], { r: .008, color: "#aeb4ba" });
    k.box("steel", [x, -top + .035, 0], [.1, .05, .86], { r: .014, soft: 2, color: powder });
    for (const z of [-.4, .4]) k.drum("rubber", [x, -top - .02, z], .03, .06, { color: "#17171a" });
    for (const z of [-.3, .3]) for (const dx of [-.03, .03]) k.drum("alloy", [x + dx, -.064, z], .008, .006, { sides: 6 });
    k.box("steel", [x * .72, -.09, 0], [.7, .05, .03], { color: powder });
  }
  // Under the top: a wire tray, its bundle, a control box and loose runs.
  for (let i = 0; i < 24; i++) { const x = -.86 + i * .075; k.cable("alloy", [[x, -.06, -.36], [x, -.17, -.35], [x, -.19, -.28], [x, -.17, -.2], [x, -.1, -.19]], .0022, { steps: 9, sides: 4, color: "#777d84" }); }
  for (const [y, z] of [[-.1, -.19], [-.19, -.28], [-.12, -.36]]) k.rod("alloy", [-.88, y, z], [.88, y, z], .003, { color: "#777d84", sides: 5 });
  const run = ["#141416", "#1b1b1e", "#a33424", "#20435c", "#d0c9b8", "#141416"];
  run.forEach((color, i) => {
    const z = -.31 + i % 3 * .035, y = -.165 + (i > 2 ? .022 : 0);
    k.cable("rubber", Array.from({ length: 10 }, (_, j): V3 => [-.9 + j * .2, y + .008 * Math.sin(j * 2 + i), z + .01 * Math.cos(j * 1.7 + i)]), .0075, { color, steps: 36 });
  });
  k.box("plastic", [.3, -.09, .02], [.28, .05, .13], { r: .01, color: dark });
  powerStrip(k, [-.35, -.095, .06], [Math.PI, .05, 0]);
  k.cable("rubber", [[.72, -.02, -.24], [.72, -.16, -.24], [.8, -.42, -.2], [.7, -.62, -.05], [.95, -.5, .02], [1.03, -.3, .05]], .007, { color: "#151517" });
  k.cable("rubber", [[-.72, -.02, -.24], [-.71, -.2, -.22], [-.6, -.36, -.12], [-.4, -.3, 0], [-.3, -.12, .05]], .007, { color: "#a33424" });
  // Drawer block hanging on the right.
  k.at([.72, -.27, .1], [0, 0, 0], () => {
    k.box("steel", [0, 0, 0], [.4, .36, .6], { r: .008, color: powder });
    [.115, .02, -.1].forEach((y, i) => {
      const h = i === 2 ? .13 : .085;
      k.box("steel", [0, y, .304], [.38, h, .016], { r: .005, color: "#69747e" });
      k.box("alloy", [0, y + h / 2 - .02, .318], [.13, .01, .016], { r: .004 });
    });
    stickyNote(k, [-.1, -.09, .315], [0, 0, 0]);
  });
  keyboard(k, [-.25, 0, -.12], .06);
  k.lathe("rubber", [.18, 0, -.1], [[0, 0], [.1, 0], [.1, .003], [0, .003]], { color: "#1a1c20", sides: 30 });
  k.at([.18, .003, -.1], [0, .3, 0], () => { k.lathe("plastic", [0, 0, 0], [[0, 0], [.028, 0], [.032, .01], [.026, .026], [.012, .034], [0, .035]], { color: "#d9d2c3" }); k.box("rubber", [0, .034, -.012], [.005, .007, .014], { color: dark }); });
  // The raised back shelf, with everything Alex would hate to lose.
  k.at([0, 0, -.45], [0, 0, 0], () => {
    k.box("wood", [0, .148, 0], [2.3, .024, .22], { r: .007, soft: 2, grain: 0, color: "#c9a27f" });
    for (const x of [-1.13, -.38, .38, 1.13]) k.box("steel", [x, .068, 0], [.018, .136, .19], { r: .004, color: graphite });
    k.box("wood", [0, .068, -.095], [2.26, .13, .012], { r: 0, grain: 0, color: "#8f6d50" });
    books(k, -1.08, .001, -.01, .62, .125, .15);
    for (let i = 0; i < 3; i++) k.box("plastic", [.5 + i * .19, .035 + i % 2 * .004, 0], [.17, .06, .14], { r: .008, color: ["#3f5a68", "#a45a2f", "#40454b"][i] });
    mug(k, [.93, .16, .0]);
    stickyNote(k, [-.2, .07, .012], [0, 0, 0], .075); stickyNote(k, [.12, .07, -.08], [0, 0, 0], .075); stickyNote(k, [.0, .15, .112], [.1, 0, 0], .06);
    // Two monitors on one gas arm, behind the back edge and out of the way.
    k.box("steel", [0, .3, -.17], [.05, .72, .04], { r: .008, color: graphite });
    k.box("steel", [0, -.02, -.13], [.12, .05, .12], { r: .008, color: graphite });
    for (const s of [-1, 1]) {
      k.at([s * .46, .56, -.12], [-.05, -s * .16, 0], () => {
        k.rod("alloy", [-s * .44, -.02, -.09], [0, 0, -.06], .018, { color: "#7f868d" });
        k.box("plastic", [0, 0, -.045], [.34, .22, .05], { r: .02, soft: 2, color: dark });
        for (let i = 0; i < 9; i++) k.box("rubber", [-.12 + i * .03, .05, -.071], [.012, .06, .003], { r: .001, color: "#000" });
        k.plate("plastic", [0, 0, 0], [.86, .5, .03], [[0, .008, .826, .462]], { r: .014, bevel: .004, hole: .004, color: "#2a2d32" });
        k.box("rubber", [0, .008, -.012], [.84, .47, .012], { r: 0, color: "#050505" });
        k.box("led", [.39, -.233, .0155], [.012, .004, .002], { r: 0, color: "#ff7b2a" });
        stickyNote(k, [-.37, -.25, .018], [0, 0, 0], .07);
      });
    }
  });
  const root = k.build();
  for (const s of [-1, 1]) {
    const screen = new Mesh(new PlaneGeometry(.826, .462), s < 0 ? screens.wide : screens.side);
    screen.position.set(s * .46, .568, -.57); screen.rotation.set(-.05, -s * .16, 0);
    screen.translateZ(.004);
    root.add(screen);
  }
  // Architect's lamp. The head hangs from its last joint and sways.
  k.at([-1.0, .16, -.44], [0, .55, 0], () => {
    k.drum("steel", [0, .012, 0], .075, .024, { color: "#b3402b", sides: 32, ease: .008 });
    k.drum("alloy", [0, .036, 0], .014, .03);
    for (const x of [-.011, .011]) { k.rod("steel", [x, .045, 0], [x - .14, .4, 0], .0055, { color: "#b3402b" }); k.rod("steel", [x - .14, .4, 0], [x + .17, .66, 0], .0055, { color: "#b3402b" }); }
    k.drum("alloy", [-.14, .4, 0], .017, .032, { turn: [Math.PI / 2, 0, 0] });
    k.cable("alloy", Array.from({ length: 40 }, (_, i): V3 => [-.02 - i * .0022 + .0065 * Math.cos(i * 1.6), .1 + i * .0052, .0065 * Math.sin(i * 1.6)]), .0014, { steps: 120, sides: 4 });
    k.cable("rubber", [[.17, .66, .012], [.0, .56, .02], [-.15, .41, .02], [-.08, .2, .02], [0, .03, .03], [0, .02, -.1]], .003, { color: "#111" });
  });
  root.add(k.build());
  k.at([0, 0, 0], [0, .55, -.35], () => {
    k.drum("alloy", [0, 0, 0], .015, .034, { turn: [Math.PI / 2, 0, 0] });
    k.lathe("steel", [.02, -.03, 0], [[.02, .02], [.026, 0], [.034, -.03], [.078, -.1], [.081, -.104], [.077, -.103], [.03, -.028], [.018, 0]], { color: "#b3402b", sides: 30 });
    k.ball("led", [.02, -.085, 0], .028, { color: "#ffdba0" });
  });
  const head = k.build();
  // The end of the second arm, after the base's own turn.
  head.position.set(-1.0 + .17 * Math.cos(.55), .82, -.44 - .17 * Math.sin(.55));
  root.add(head);
  return { root, sway: [head], legs: [[-1.08, -.4, .11], [-1.08, 0, .1], [-1.08, .4, .11], [1.08, -.4, .11], [1.08, 0, .1], [1.08, .4, .11]] as Leg[] };
}

export function chair(k: Kit) {
  const floor = -.54;
  // Five curved spokes, twin casters, a gas lift.
  for (let i = 0; i < 5; i++) k.at([0, floor, 0], [0, i / 5 * Math.PI * 2 + .3, 0], () => {
    k.cable("alloy", [[.02, .125, 0], [.12, .12, 0], [.22, .1, 0], [.31, .082, 0]], .02, { color: "#9aa1a8", sides: 8 });
    k.box("alloy", [.17, .098, 0], [.27, .02, .03], { r: .008, turn: [0, 0, -.14], color: "#8a9198" });
    k.rod("alloy", [.31, .04, 0], [.31, .09, 0], .007);
    k.at([.31, .032, 0], [0, i * 1.3, 0], () => {
      for (const s of [-1, 1]) { k.drum("rubber", [0, 0, s * .017], .031, .019, { turn: [Math.PI / 2, 0, 0], color: "#1b1b1e", ease: .006 }); k.drum("alloy", [0, 0, s * .027], .011, .004, { turn: [Math.PI / 2, 0, 0] }); }
      k.box("plastic", [0, .018, 0], [.05, .03, .05], { r: .012, soft: 2, color: dark });
    });
  });
  k.drum("alloy", [0, floor + .125, 0], .045, .07, { top: .034, color: "#9aa1a8" });
  k.drum("plastic", [0, floor + .22, 0], .029, .15, { color: "#1d1f23" });
  const root = k.build();
  k.drum("alloy", [0, -.19, 0], .017, .17);
  // Tilt mechanism with its levers.
  k.box("steel", [0, -.115, 0], [.2, .05, .24], { r: .012, soft: 2, color: "#2b2f35" });
  k.rod("alloy", [.08, -.115, .04], [.26, -.12, .06], .006); k.box("plastic", [.27, -.12, .06], [.06, .014, .03], { r: .006, color: dark });
  k.drum("plastic", [0, -.115, .14], .026, .05, { turn: [Math.PI / 2, 0, 0], color: dark });
  k.box("plastic", [0, -.082, 0], [.48, .022, .46], { r: .01, soft: 2, color: "#1f2226" });
  // Waterfall cushion with welted edges.
  k.add("fabric", cushion(.57, .09, .55), [0, -.04, 0], { color: "#4f8294" });
  for (const y of [-.07, -.026]) k.cable("rubber", outline(.272, .262).map(([x, z]): V3 => [x, y, z]), .0035, { closed: true, steps: 80, sides: 5, color: "#16282f" });
  // Spine and a curved mesh back.
  k.cable("steel", [[0, -.11, .1], [0, -.12, .28], [0, -.03, .345], [0, .2, .34], [0, .42, .325]], .017, { color: "#2b2f35", steps: 30 });
  const curve = (x: number) => .33 - x * x * 1.05;
  const edge = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.pow(Math.abs(c) ** 4 + Math.abs(s) ** 4, .25), x = c * q * .235; return [x, .36 + s * q * .22, curve(x) - .02 * s * q] as V3; });
  k.cable("plastic", edge, .013, { closed: true, steps: 90, color: "#24282d" });
  for (let i = 1; i < 26; i++) { const y = .148 + i * .0166; k.cable("rubber", [-1, -.5, 0, .5, 1].map((t): V3 => { const x = t * .226; return [x, y, curve(x) - .02 * (y - .36) / .22]; }), .0026, { steps: 8, sides: 4, color: "#33383f" }); }
  for (let i = 0; i < 15; i++) { const x = -.21 + i * .03; k.rod("rubber", [x, .15, curve(x) + .02], [x, .57, curve(x) - .02], .0018, { sides: 4, color: "#33383f" }); }
  k.box("plastic", [0, .24, .335], [.32, .07, .022], { r: .01, soft: 2, color: "#24282d" });
  const seat = k.build();
  root.add(seat);
  return { root, seat, legs: Array.from({ length: 5 }, (_, i): Leg => { const a = i / 5 * Math.PI * 2 + .3; return [Math.cos(a) * .31, -Math.sin(a) * .31, .075]; }) };
}
// Upholstery: round corners, a full crown, and two sewn channels.
export function cushion(w: number, h: number, d: number) {
  const geometry = new BoxGeometry(2, 2, 2, 24, 6, 24), { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i), m = Math.max(Math.abs(x), Math.abs(z)), round = m / (Math.pow(Math.abs(x) ** 5 + Math.abs(z) ** 5, .2) || 1);
    const side = 1 - .06 * y * y, seam = Math.exp(-(((Math.abs(x) - .46) / .05) ** 2)) * (y > 0 ? 1 : 0) * (1 - m ** 8);
    position.setXYZ(i, x * round * side * w / 2, y * h / 2 * (1 - .42 * m ** 5) - seam * .009 + (y > 0 ? (z < 0 ? -.012 * z * z : 0) : 0), z * round * side * d / 2);
  }
  geometry.computeVertexNormals();
  return geometry;
}
export const outline = (hx: number, hz: number) => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.pow(Math.abs(c) ** 6 + Math.abs(s) ** 6, 1 / 6);return [c * q * hx, s * q * hz]; });

// Moulded transit case with ribs, corner armour, latches and a drop handle.
export function flightCase(k: Kit, y: number, h: number, color: string, name: string, turn = 0) {
  const w = .92, d = .72, half = h / 2;
  k.at([0, y + half, 0], [0, turn, 0], () => {
    k.box("plastic", [0, -h * .16, 0], [w - .03, h * .68 - .006, d - .03], { r: .022, soft: 2, color });
    k.box("plastic", [0, h * .34, 0], [w - .03, h * .32 - .006, d - .03], { r: .022, soft: 2, color });
    // The lid's metal tongue and groove.
    k.box("alloy", [0, h * .18, 0], [w - .012, .022, d - .012], { r: .004, color: "#aab0b6" });
    for (const s of [-1, 1]) {
      for (const x of [-.3, -.1, .1, .3]) { k.box("plastic", [x, -h * .2, s * (d / 2 - .012)], [.035, h * .52, .02], { r: .007, color }); }
      for (const z of [-.2, .2]) k.box("plastic", [s * (w / 2 - .012), -h * .2, z], [.02, h * .52, .035], { r: .007, color });
      for (const x of [-.22, .22]) {
        k.box("alloy", [x, h * .18, s * (d / 2 + .002)], [.075, .1, .014], { r: .004, color: "#8e959c" });
        k.box("alloy", [x, h * .2, s * (d / 2 + .012)], [.045, .055, .01], { r: .004, color: "#c5cad0" });
        k.rod("alloy", [x - .03, h * .13, s * (d / 2 + .012)], [x + .03, h * .13, s * (d / 2 + .012)], .005);
      }
      k.plate("steel", [s * (w / 2 - .002), h * .02, 0], [.2, .11, .012], [[0, 0, .15, .07]], { turn: [0, s * Math.PI / 2, 0], color: "#5b6269" });
      k.cable("rubber", [[s * (w / 2 + .01), .04, -.07], [s * (w / 2 + .02), -.01, -.06], [s * (w / 2 + .022), -.015, .06], [s * (w / 2 + .01), .04, .07]], .009, { color: "#17181a", steps: 9, sides: 4 });
      for (const z of [-1, 1]) for (const v of [-1, 1]) {
        k.at([s * (w / 2 - .018), v * (half - .02), z * (d / 2 - .018)], [0, 0, 0], () => {
          k.box("alloy", [-s * .018, 0, z * .009], [.075, .06, .024], { r: .006, color: "#a1a8ae" });
          k.box("alloy", [s * .009, 0, -z * .018], [.024, .06, .075], { r: .006, color: "#a1a8ae" });
          k.box("alloy", [-s * .012, v * .012, -z * .012], [.07, .026, .07], { r: .006, color: "#a1a8ae" });
        });
      }
    }
    // Grip strips on the lid, stencil and shipping label on the front.
    for (const x of [-.24, 0, .24]) k.box("rubber", [x, half - .006, 0], [.13, .008, .5], { r: .003, color: "#202225" });
    k.print([-.01, -h * .12, d / 2 + .0], [.26, .12], [220, 100], label(name, "ACEDZN LAB / HANDLE WITH CARE"));
    k.print([.31, -h * .24, d / 2 + .0], [.13, .05], [150, 58], hazard);
  });
}
export function bookshelf(k: Kit) {
  const w = 1.7, d = .5, h = 2.1, t = .032;
  k.box("wood", [0, -.02, 0], [w + .03, .04, .58], { r: .009, soft: 3, grain: 0 });
  k.box("wood", [0, -h / 2 - .02, -d / 2 + .008], [w - .02, h - .04, .012], { r: 0, grain: 1, color: "#7c5d45" });
  for (const x of [-1, 0, 1]) k.box("wood", [x * (w / 2 - t / 2), -h / 2 - .02, 0], [t, h - .04, d - .02], { r: .005, grain: 1, color: "#c39d7d" });
  k.box("wood", [0, -h + .05, d / 2 - .03], [w - .08, .09, .02], { r: .004, grain: 0, color: "#9b7757" });
  const levels = [-.44, -.85, -1.26, -1.67, -2.0];
  for (const y of levels) for (const s of [-1, 1]) {
    k.box("wood", [s * (w / 4), y, .005], [w / 2 - t * 1.5, .026, d - .05], { r: .005, grain: 0 });
    for (const z of [-.15, .15]) k.drum("alloy", [s * (w / 2 - t) - s * .004, y - .018, z], .006, .012, { turn: [0, 0, Math.PI / 2], sides: 8 });
  }
  levels.slice(0, 4).forEach((y, i) => {
    const base = y + .014, room = i ? .33 : .32;
    books(k, -.8, base, .06, [.72, .44, .7, .5][i], room, .24);
    books(k, .04, base, .06, [.42, .7, .3, .62][i], room, .24);
    if (i === 0) { for (let b = 0; b < 3; b++) k.box("fabric", [.64, base + .02 + b * .037, .06], [.26 - b * .02, .034, .2], { r: .004, color: ["#26415c", "#c49a4a", "#7c2d24"][b], turn: [0, b * .14 - .1, 0] }); }
    if (i === 1) { k.box("plastic", [-.2, base + .11, .05], [.25, .22, .24], { r: .016, soft: 2, color: "#59646e" }); k.print([-.2, base + .11, .171], [.14, .07], [120, 60], label("TAPES", "1998 / 2006")); }
    if (i === 2) { mug(k, [.46, base, .1], "#d9c9a8"); k.coil("rubber", [.64, base + .01, .06], .075, 6, .007, { color: "#d9742a" }); }
    if (i === 3) k.coil("rubber", [-.16, base + .01, .06], .08, 5, .008, { color: "#22577a" });
    stickyNote(k, [[-.6, .3, -.3, .5][i], y - .02, .235], [.05, 0, 0], .075);
    stickyNote(k, [[.66, -.5, .22, -.62][i], y - .03, .236], [.05, 0, 0], .075);
  });
  return { root: k.build(), legs: [[-.8, 0, .16], [-.55, 0, .16], [-.27, 0, .16], [0, 0, .16], [.27, 0, .16], [.55, 0, .16], [.8, 0, .16], [-.7, .2, .1], [-.35, .2, .1], [0, .2, .1], [.35, .2, .1], [.7, .2, .1]] as Leg[] };
}

// One old monitor, with its tube bulging inside the bezel. Its top is at 0.
export function crt(k: Kit, screens: Screens, color: string) {
  terminal(k, -.56, 0, color);
  stickyNote(k, [-.25, -.06, .318], [0, 0, 0], .08);
  const root = k.build(), glass = new SphereGeometry(1, 24, 18, Math.PI / 2 - .27, .54, Math.PI / 2 - .21, .42), tube = new Mesh(glass, screens.crt);
  fitSphere(glass, .47, .36);
  tube.position.set(0, -.245, .235);
  root.add(tube);
  return root;
}

// One terminal: a moulded shell that narrows towards the tube, a deep bezel.
function terminal(k: Kit, y: number, turn: number, color: string) {
  const w = .66, h = .56, d = .62;
  k.at([0, y + h / 2, 0], [0, turn, 0], () => {
    k.plate("plastic", [0, 0, d / 2 - .04], [w, h, .08], [[0, .035, .5, .385]], { r: .035, bevel: .009, hole: .045, color });
    // Bezel funnel and the dark well behind it.
    for (const s of [-1, 1]) { k.box("plastic", [s * .243, .035, d / 2 - .055], [.03, .4, .07], { r: .005, turn: [0, s * .42, 0], color: "#26282b" }); k.box("plastic", [0, .035 + s * .19, d / 2 - .055], [.5, .03, .07], { r: .005, turn: [-s * .42, 0, 0], color: "#26282b" }); }
    k.box("plastic", [0, .005, .08], [w - .03, h - .03, .34], { r: .03, soft: 2, color });
    k.box("plastic", [0, .0, -.13], [w - .13, h - .09, .26], { r: .035, soft: 2, color });
    k.box("plastic", [0, .0, -.27], [w - .3, h - .24, .09], { r: .02, soft: 2, color });
    // Rear and top ventilation, cut through a plate over a black core.
    const slots = Array.from({ length: 14 }, (_, i) => [-.195 + i * .03, 0, .012, .15] as const);
    k.box("rubber", [0, .02, -.255], [.46, .2, .012], { r: 0, color: "#040404" });
    k.plate("plastic", [0, .02, -.264], [.5, .22, .01], slots, { color, turn: [0, Math.PI, 0] });
    k.box("rubber", [0, h / 2 - .015, .06], [.44, .004, .17], { r: 0, color: "#040404" });
    k.plate("plastic", [0, h / 2 - .011, .06], [.5, .2, .012], slots, { color, turn: [-Math.PI / 2, 0, 0] });
    for (const s of [-1, 1]) { k.box("rubber", [s * (w / 2 - .0165), .04, .08], [.004, .16, .24], { r: 0, color: "#040404" }); k.plate("plastic", [s * (w / 2 - .013), .04, .08], [.28, .18, .008], Array.from({ length: 6 }, (_, i) => [0, -.065 + i * .026, .22, .01] as const), { color, turn: [0, s * Math.PI / 2, 0] }); }
    // Controls, badge, feet.
    k.drum("plastic", [.27, -.22, d / 2 + .008], .017, .022, { turn: [Math.PI / 2, 0, 0], color: "#34373b" });
    k.drum("plastic", [.215, -.22, d / 2 + .008], .017, .022, { turn: [Math.PI / 2, 0, 0], color: "#34373b" });
    k.box("plastic", [.12, -.22, d / 2 + .003], [.045, .02, .012], { r: .003, color: "#c2412d" });
    k.box("led", [.075, -.22, d / 2 + .001], [.012, .006, .006], { r: 0, color: "#ff6a1f" });
    k.print([-.2, -.22, d / 2 + .002], [.14, .03], [170, 36], (c, cw, ch) => { c.fillStyle = "#33302b"; c.fillRect(0, 0, cw, ch); c.fillStyle = "#e4c98b"; c.font = "bold 22px Georgia, serif"; c.fillText("AceTron 451", 10, 26, cw - 20); });
    for (const x of [-.24, .24]) for (const z of [-.16, .24]) k.drum("rubber", [x, -h / 2 + .002, z], .02, .022, { color: "#151517" });
  });
}
// Lay the patch out flat again: x across, y up, a shallow dome in z.
function fitSphere(geometry: SphereGeometry, w: number, h: number) {
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) - .5, v = uv.getY(i) - .5;
    position.setXYZ(i, u * w, v * h, .034 * (1 - 2.4 * (u * u + v * v)));
  }
  geometry.computeVertexNormals();
}

// A piece of the old floor: worn tiles on a jagged bed of concrete, with the
// reinforcement torn out of its sides.
export function slab(k: Kit, w: number, d: number, seed: number) {
  k.add("stone", slabGeometry(w * 1.12, d * 1.12, .6, seed), [0, -.012, 0], { color: "#a9aca8" });
  const random = stream(seed + 5), nx = 4, nz = 3, tw = w * .96 / nx, td = d * .96 / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const corner = (i === 0 || i === nx - 1) && (j === 0 || j === nz - 1);
    if (corner && random() > .35) continue;
    // No two tiles alike: worn, sunk a little, some snapped in two.
    const shade = new Color((i + j) % 2 ? "#46545a" : "#a3a596").multiplyScalar(.62 + random() * .5), color = `#${shade.getHexString()}`, split = random() < .38 ? .3 + random() * .4 : 0;
    const x = (i + .5 - nx / 2) * tw, z = (j + .5 - nz / 2) * td, width = tw - .012;
    for (const [from, to] of split ? [[0, split - .012], [split + .012, 1]] : [[0, 1]])
      k.box("plastic", [x + ((from + to) / 2 - .5) * width, -.006 - random() * .006, z], [(to - from) * width, .016, td - .012], { r: .003, color, turn: [(random() - .5) * .035, (random() - .5) * (corner ? .2 : split ? .07 : .02), (random() - .5) * (split ? .06 : .03)] });
  }
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1, z = (random() - .5) * d * .7, y = -.13 - random() * .1, x = side * w * .5;
    k.cable("steel", [[x * .8, y, z], [x + side * .08, y + .01, z], [x + side * (.14 + random() * .08), y + (random() - .3) * .12, z + (random() - .5) * .1]], .0085, { color: "#7d4a33", sides: 6 });
  }
}
