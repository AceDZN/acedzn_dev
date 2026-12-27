// The whole run, in metres. Everything here is plain data, so the physics
// can play it without a renderer (see scripts/check-lava.mjs).
//
// The course runs away from the camera, along -z. It is written down as "s",
// the distance forward, because that is how one thinks about a run.
export type Surface = "wood" | "metal" | "plastic" | "fabric" | "stone";
export type Reaction = "firm" | "wobble" | "sink" | "bob" | "surf" | "spin" | "flap" | "bridge" | "bounce" | "ferry" | "drop";
export type Level = 1 | 2 | 3;
export type Spot = {
  id: string;
  // Which model stands here.
  kind: string;
  level: Level;
  surface: Surface;
  // Centre of the top face in world space, then its width and depth.
  at: readonly [x: number, top: number, z: number];
  size: readonly [width: number, depth: number];
  round?: boolean;
  react?: Reaction;
  // Rise of the top face along +z. A staircase climbing forward is negative.
  slope?: number;
  // He comes back here after a fall.
  check?: boolean;
  // Lids: how far they cruise. Bridges: where he sets them off.
  until?: number;
  // Springy things: how hard they throw him. Ferries: how far they drift.
  power?: number;
  sway?: number;
  // How to leave it. Read by the test bot, not by the game.
  exit?: "jump" | "glide" | "swing" | "surf" | "walk" | "bounce";
};
type More = Partial<Pick<Spot, "react" | "slope" | "check" | "until" | "power" | "sway" | "exit" | "round" | "surface">>;

const spots: Spot[] = [];
let level: Level = 1;
// Near edge, then length: gaps can be read straight off the list.
function put(id: string, kind: string, x: number, top: number, s: number, width: number, length: number, more: More = {}) {
  spots.push({ id, kind, level, surface: "metal", at: [x, top, -(s + length / 2)], size: [width, length], ...more });
}

// Level 1. The overheating lab.
put("desk", "desk", 0, .76, -1.35, .96, 2.7, { surface: "wood", check: true });
put("chair", "chair", 0, .74, 3.1, .86, .86, { surface: "fabric", react: "wobble", exit: "swing" });
put("lid", "lid", 0, .24, 12.6, 2, 2, { react: "surf", round: true, until: 46.6, exit: "surf", check: true });
put("dock", "slab", 0, .5, 48.4, 3.6, 4, { surface: "stone", check: true, exit: "swing" });
put("crt-a", "crt", -.1, .95, 60, 1.5, 1.5, { surface: "plastic", react: "bob", check: true });
put("plate-a", "plate", .5, .62, 63.4, 1.8, 1.8, { surface: "stone", react: "bob", round: true });
put("crt-b", "crt", -.2, 1.05, 67, 1.5, 1.5, { surface: "plastic", react: "bob" });
put("plate-b", "plate", .3, .66, 70.3, 1.8, 1.8, { surface: "stone", react: "bob", round: true });
// The workshop: a toaster that throws him, trolleys, two hooks, loose tiles.
put("toaster", "toaster", 0, .8, 74, 1.9, 1.8, { react: "bounce", power: 10.6, exit: "bounce" });
put("bench-a", "bench", 0, 1.2, 80.2, 2.4, 4.4, { surface: "wood", check: true });
put("trolley-a", "trolley", 0, 1, 87, 2.2, 2.2, { react: "ferry", sway: 1.1 });
put("trolley-b", "trolley", 0, 1.1, 91.4, 2.2, 2.2, { react: "ferry", sway: -1.1 });
put("bench-b", "bench", 0, .9, 95.8, 2.4, 3.6, { surface: "wood", check: true, exit: "swing" });
put("pallet", "slab", 0, .5, 108, 2.8, 2.6, { surface: "stone", check: true, exit: "swing" });
put("bench-c", "bench", 0, .8, 119.2, 2.4, 3.4, { surface: "wood", check: true });
put("tile-a", "tile", -.25, .9, 124.2, 1.8, 1.7, { surface: "stone", react: "drop" });
put("tile-b", "tile", .35, 1, 127.7, 1.8, 1.7, { surface: "stone", react: "drop" });
put("tile-c", "tile", 0, .9, 131.2, 1.8, 1.7, { surface: "stone", react: "drop" });
put("hall-a", "crates", 0, .9, 134.8, 2.5, 5.8, { surface: "plastic", react: "sink", check: true });
put("hall-b", "crates", 0, .9, 143, 2.5, 5, { surface: "plastic", react: "sink" });
put("bridge", "shelf", 0, .96, 147.8, 1.9, 4.9, { surface: "wood", react: "bridge", until: 141, exit: "walk" });
put("hall-c", "crates", 0, .9, 152.4, 2.5, 8.8, { surface: "plastic", react: "sink", exit: "walk" });
put("door", "threshold", 0, .9, 161.2, 3, 4.4, { surface: "stone", check: true });

// Level 2. Sunset street.
level = 2;
put("van-a", "van", 0, 1.5, 168.4, 2.1, 5.2);
put("van-b", "van", 1.2, 1.6, 176.6, 2.1, 5.2, { check: true });
put("bus-a", "bus", 0, 2.2, 185.6, 2.5, 10.4, { check: true });
put("car-a", "car", -.8, 1.25, 199.4, 1.9, 3.6);
put("van-c", "van", 0, 1.7, 206.2, 2.1, 5.2, { check: true });
put("truck-a", "truck", 0, 3, 214.4, 2.4, 7, { check: true, exit: "glide" });
put("bus-b", "bus", 0, 1.9, 232.4, 2.5, 10.4, { check: true });
put("car-b", "car", .8, 1.25, 246.2, 1.9, 3.6);
put("car-c", "car", -.6, 1.25, 253.2, 1.9, 3.6);
put("van-d", "van", 0, 1.8, 260, 2.1, 5.2, { check: true });
put("truck-b", "truck", .6, 3.1, 268.2, 2.4, 7, { check: true, exit: "glide" });
put("bus-c", "bus", 0, 2, 287, 2.5, 10.4, { check: true });
// A mattress up to a high roof, a crane, a surfboard, then a crane yard.
put("mattress-a", "mattress", 0, 1.4, 300, 2.5, 2.8, { surface: "fabric", react: "bounce", power: 12.6, exit: "bounce" });
put("truck-c", "truck", 0, 3.4, 306.8, 2.4, 7, { check: true, exit: "swing" });
put("van-e", "van", 0, 1.6, 322.6, 2.1, 5.2, { check: true });
put("board", "board", 0, .34, 330.6, 1.5, 3, { surface: "plastic", react: "surf", until: 384, exit: "surf", check: true });
put("van-f", "van", 0, 1, 385.8, 2.1, 5.2, { check: true });
put("box-a", "container", 0, 1.6, 393.6, 2.4, 3.8, { react: "ferry", sway: 1.7 });
put("box-b", "container", 0, 1.9, 400.2, 2.4, 3.8, { react: "ferry", sway: -1.7 });
put("mattress-b", "mattress", 0, 1.5, 406.6, 2.5, 2.8, { surface: "fabric", react: "bounce", power: 12.6, exit: "bounce" });
put("truck-d", "truck", 0, 3.5, 413.4, 2.4, 7, { check: true, exit: "glide" });
put("bus-d", "bus", 0, 2.1, 431.4, 2.5, 10.4, { check: true });
put("bus-e", "bus", 0, 2.1, 444.6, 2.5, 26, { exit: "walk" });

// Level 3. Everything he has made, adrift. Gravity is lighter here.
level = 3;
put("couch", "couch", 0, 0, 590, 4.4, 2.2, { surface: "fabric", check: true });
put("throne", "throne", .8, .5, 597.6, 3, 3, { surface: "fabric", react: "wobble" });
put("book", "book", 0, 1, 606.6, 9, 6.4, { surface: "fabric", react: "flap", check: true });
put("fuzzbox", "fuzzbox", -1, 2.2, 619, 6.4, 4.4, { surface: "plastic", react: "bob", check: true, exit: "glide" });
put("cassette", "cassette", .5, .8, 636.4, 6.4, 4.2, { surface: "plastic", react: "bob", check: true });
put("reel", "reel", 0, 1.6, 646.8, 7, 7, { surface: "metal", react: "spin", round: true, check: true });
// Three drums, a paper plane between the rocks, his own hat, golden hoops.
put("drum-a", "drum", -1, 1.4, 659, 4.4, 4.4, { surface: "fabric", react: "bounce", round: true, power: 9.4, exit: "bounce" });
put("drum-b", "drum", 1.2, 2, 669.6, 4.4, 4.4, { surface: "fabric", react: "bounce", round: true, power: 9.8, exit: "bounce" });
put("drum-c", "drum", -.6, 2.6, 680.4, 4.4, 4.4, { surface: "fabric", react: "bounce", round: true, power: 9.8, exit: "bounce" });
put("keyboard", "keyboard", 0, 2.4, 690.4, 9, 5, { surface: "plastic", react: "bob", check: true });
put("plane", "plane", 0, 2, 699.6, 2.2, 3.4, { surface: "fabric", react: "surf", until: 756, exit: "surf", check: true });
put("hat", "hat", 0, 2.6, 758.4, 5.4, 5.4, { surface: "fabric", react: "bob", round: true, check: true, exit: "glide" });
put("record", "record", 0, 1.4, 792, 6.4, 6.4, { surface: "plastic", react: "ferry", sway: 1.6, round: true, check: true });
put("stairs", "stairs", 0, 3.4, 804.4, 5, 12, { surface: "fabric", slope: -.3, check: true });
put("portal", "portal", 0, 4.6, 822.4, 4.4, 4.4, { surface: "stone", check: true, exit: "walk" });
export { spots };
export const spot = (id: string) => spots.find(one => one.id === id)!;

// Things to swing from. A lamp is a pendulum. A door turns about its hinge.
export type Pivot = { id: string; kind: "lamp" | "door"; at: readonly [x: number, y: number, z: number]; reach: number; to: string };
export const pivots: readonly Pivot[] = [
  { id: "lamp", kind: "lamp", at: [0, 2.95, -7.2], reach: 2.5, to: "lid" },
  // "at" is the hinge, at the height of the handle.
  { id: "fridge", kind: "door", at: [-1.6, 2.25, -56.5], reach: 1.6, to: "crt-a" },
  { id: "hook-a", kind: "lamp", at: [0, 3.05, -102.7], reach: 2.5, to: "pallet" },
  { id: "hook-b", kind: "lamp", at: [0, 2.75, -113.9], reach: 2.5, to: "bench-c" },
  { id: "crane", kind: "lamp", at: [0, 5.6, -317.1], reach: 2.5, to: "van-e" },
];
// Warm air rises over the wide gaps. Under the cape it carries him.
export type Draft = { from: number; to: number; x: number; width: number; low: number; level: Level; speed?: number };
export const drafts: readonly Draft[] = [
  { from: 222.2, to: 231.8, x: 0, width: 7, low: 0, level: 2 },
  { from: 276.2, to: 286.4, x: 0, width: 7, low: 0, level: 2 },
  { from: 420.6, to: 430.8, x: 0, width: 7, low: 0, level: 2 },
  { from: 624.6, to: 635.6, x: 0, width: 10, low: -5, level: 3 },
  { from: 764, to: 791, x: 0, width: 12, low: -5, level: 3, speed: 11 },
];
export type Geyser = { x: number; z: number; offset: number };
export const geysers: readonly Geyser[] = [
  { x: 1.1, z: -183.7, offset: 0 }, { x: -1, z: -197.7, offset: 1.4 }, { x: 0, z: -244.5, offset: .4 }, { x: .2, z: -251.5, offset: 2 }, { x: -.6, z: -258.4, offset: .9 },
  // To either side of the surf, for show, then one between the boxes.
  { x: -4.2, z: -345, offset: 0 }, { x: 4.2, z: -356, offset: 1.2 }, { x: -4.2, z: -367, offset: 2.4 }, { x: 4.2, z: -377, offset: .6 }, { x: 0, z: -398.8, offset: 1.7 },
];
export const geyserBeat = { cycle: 3.6, warn: 1.1, blow: .85, radius: .85, height: 5.4 } as const;
// 0 while quiet, up to 1 in the warning, 2 when it blows.
export function geyserAt({ offset }: Geyser, t: number) {
  const beat = (t + offset) % geyserBeat.cycle, { warn, blow } = geyserBeat;
  return beat < warn ? beat / warn : beat < warn + blow ? 2 : 0;
}
// Racks, sunken cars and rocks beside the surf. A lid glances off them.
export const bumps: readonly { x: number; z: number; r: number; level: Level }[] = [
  { x: -2, z: -20.5, r: .9, level: 1 }, { x: 2, z: -27, r: .9, level: 1 }, { x: -1.9, z: -33.5, r: .9, level: 1 }, { x: 1.9, z: -40, r: .9, level: 1 },
  { x: 2.1, z: -343, r: 1, level: 2 }, { x: -2.1, z: -351, r: 1, level: 2 }, { x: 2.1, z: -359, r: 1, level: 2 }, { x: -2.1, z: -367, r: 1, level: 2 }, { x: 2.1, z: -375, r: 1, level: 2 },
  { x: -2.3, z: -712, r: 1, level: 3 }, { x: 2.3, z: -721, r: 1, level: 3 }, { x: -2.3, z: -730, r: 1, level: 3 }, { x: 2.3, z: -739, r: 1, level: 3 },
];
// Golden stickers mark the line through each stretch.
export const stickers: readonly (readonly [x: number, y: number, s: number])[] = [
  [0, 2.1, 2.4], [0, 3.3, 9.4], [.9, 1.2, 20.5], [-.9, 1.2, 27], [.9, 1.2, 33.5], [-.9, 1.2, 40], [0, 2.4, 57.8], [.2, 2.2, 65.8],
  [0, 3.5, 77.6], [0, 2.4, 89.9], [0, 3, 105.2], [0, 2.9, 116.4], [0, 2.4, 127], [0, 2.4, 141.8], [0, 1.9, 157],
  [0, 3, 167], [.6, 3.2, 174.9], [0, 3.6, 197.6], [0, 4, 211.6], [0, 3.5, 225], [0, 2.9, 228.5], [.3, 3.2, 250.6], [.2, 3.6, 266.6], [0, 3.6, 279.5], [0, 3, 283],
  [0, 5.3, 304], [0, 4.8, 320.2], [-.9, 1.3, 343], [.9, 1.3, 351], [-.9, 1.3, 359], [.9, 1.3, 367], [-.9, 1.3, 375], [0, 3.4, 398.9], [0, 5.4, 410.6], [0, 4.3, 423.6], [0, 3.6, 430],
  [.4, 3.2, 594.8], [.4, 4.2, 603.4], [-.4, 5, 616], [-.4, 3.8, 628], [0, 2.8, 632.5], [.2, 4, 643.8], [0, 6.2, 666.6], [.3, 7, 677.2], [-.2, 7.2, 687.6],
  [1, 2.9, 712], [-1, 2.9, 721], [1, 2.9, 730], [-1, 2.9, 739], [0, 4.6, 770], [0, 4.3, 778], [0, 4, 786], [0, 4.6, 801.4], [0, 6.4, 810.4], [0, 7.6, 819.6],
];

// Golden hoops to steer through, under the cape and on the paper plane.
export const hoops: readonly (readonly [x: number, y: number, s: number])[] = [[1, 2.9, 712], [-1, 2.9, 721], [1, 2.9, 730], [-1, 2.9, 739], [0, 4.6, 770], [0, 4.3, 778], [0, 4, 786]];

// Where the scene changes. "gap" is the empty stretch between street and space.
export const marks = { shop: 72.8, stacks: 133.4, street: 163, wave: 434, swallow: 465, gap: 530, space: 590, portal: 825 } as const;
export const lane = (s: number) => s < marks.street ? 3.6 : s < marks.gap ? 9 : 16;
export const levelAt = (s: number): Level => s < marks.street ? 1 : s < marks.gap ? 2 : 3;

// The distance shown on screen. Honest metres in the lab, a growing stride
// down the street, then planets.
export function distance(s: number) {
  if (s < marks.street) return Math.max(0, s);
  if (s < marks.gap) { const t = Math.min(1, (s - marks.street) / (marks.swallow - marks.street)); return marks.street + (1200 - marks.street) * t ** 1.25; }
  const t = Math.min(1, Math.max(0, (s - marks.space) / (marks.portal - marks.space)));
  return 21000 * (41268 / 21) ** t;
}
