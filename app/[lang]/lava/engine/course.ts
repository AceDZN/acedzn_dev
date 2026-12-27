// The whole run, in metres. Everything here is plain data, so the physics
// can play it without a renderer (see scripts/check-lava.mjs).
//
// The course runs away from the camera, along -z. It is written down as "s",
// the distance forward, because that is how one thinks about a run.
export type Surface = "wood" | "metal" | "plastic" | "fabric" | "stone";
export type Reaction = "firm" | "wobble" | "sink" | "bob" | "surf" | "spin" | "flap" | "bridge";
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
  // How to leave it. Read by the test bot, not by the game.
  exit?: "jump" | "glide" | "swing" | "surf" | "walk";
};
type More = Partial<Pick<Spot, "react" | "slope" | "check" | "until" | "exit" | "round" | "surface">>;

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
put("hall-a", "crates", 0, .9, 74, 2.5, 6.6, { surface: "plastic", react: "sink", check: true });
put("hall-b", "crates", 0, .9, 83, 2.5, 5, { surface: "plastic", react: "sink" });
put("bridge", "shelf", 0, .96, 87.8, 1.9, 4.9, { surface: "wood", react: "bridge", until: 81, exit: "walk" });
put("hall-c", "crates", 0, .9, 92.4, 2.5, 8.8, { surface: "plastic", react: "sink", exit: "walk" });
put("door", "threshold", 0, .9, 101.2, 3, 4.4, { surface: "stone", check: true });

// Level 2. Sunset street.
level = 2;
put("van-a", "van", 0, 1.5, 108.4, 2.1, 5.2);
put("van-b", "van", 1.2, 1.6, 116.6, 2.1, 5.2, { check: true });
put("bus-a", "bus", 0, 2.2, 125.6, 2.5, 10.4, { check: true });
put("car-a", "car", -.8, 1.25, 139.4, 1.9, 3.6);
put("van-c", "van", 0, 1.7, 146.2, 2.1, 5.2, { check: true });
put("truck-a", "truck", 0, 3, 154.4, 2.4, 7, { check: true, exit: "glide" });
put("bus-b", "bus", 0, 1.9, 172.4, 2.5, 10.4, { check: true });
put("car-b", "car", .8, 1.25, 186.2, 1.9, 3.6);
put("car-c", "car", -.6, 1.25, 193.2, 1.9, 3.6);
put("van-d", "van", 0, 1.8, 200, 2.1, 5.2, { check: true });
put("truck-b", "truck", .6, 3.1, 208.2, 2.4, 7, { check: true, exit: "glide" });
put("bus-c", "bus", 0, 2, 227, 2.5, 10.4, { check: true });
put("bus-d", "bus", 0, 2.1, 240.4, 2.5, 10.4, { check: true });
put("bus-e", "bus", 0, 2.1, 253.6, 2.5, 26, { exit: "walk" });

// Level 3. Everything he has made, adrift. Gravity is lighter here.
level = 3;
put("couch", "couch", 0, 0, 399, 4.4, 2.2, { surface: "fabric", check: true });
put("throne", "throne", .8, .5, 406.6, 3, 3, { surface: "fabric", react: "wobble" });
put("book", "book", 0, 1, 415.6, 9, 6.4, { surface: "fabric", react: "flap", check: true });
put("fuzzbox", "fuzzbox", -1, 2.2, 428, 6.4, 4.4, { surface: "plastic", react: "bob", check: true, exit: "glide" });
put("cassette", "cassette", .5, .8, 445.4, 6.4, 4.2, { surface: "plastic", react: "bob", check: true });
put("reel", "reel", 0, 1.6, 455.8, 7, 7, { surface: "metal", react: "spin", round: true, check: true });
put("stairs", "stairs", 0, 3.4, 469, 5, 12, { surface: "fabric", slope: -.3, check: true });
put("portal", "portal", 0, 4.6, 487, 4.4, 4.4, { surface: "stone", check: true, exit: "walk" });
export { spots };
export const spot = (id: string) => spots.find(one => one.id === id)!;

// Things to swing from. A lamp is a pendulum. A door turns about its hinge.
export type Pivot = { id: string; kind: "lamp" | "door"; at: readonly [x: number, y: number, z: number]; reach: number; to: string };
export const pivots: readonly Pivot[] = [
  { id: "lamp", kind: "lamp", at: [0, 2.95, -7.2], reach: 2.5, to: "lid" },
  // "at" is the hinge, at the height of the handle.
  { id: "fridge", kind: "door", at: [-1.6, 2.25, -56.5], reach: 1.6, to: "crt-a" },
];
// Warm air rises over the wide gaps. Under the cape it carries him.
export type Draft = { from: number; to: number; x: number; width: number; low: number; level: Level };
export const drafts: readonly Draft[] = [
  { from: 162.2, to: 171.8, x: 0, width: 7, low: 0, level: 2 },
  { from: 216.2, to: 226.4, x: 0, width: 7, low: 0, level: 2 },
  { from: 433.6, to: 444.6, x: 0, width: 10, low: -5, level: 3 },
];
export type Geyser = { x: number; z: number; offset: number };
export const geysers: readonly Geyser[] = [
  { x: 1.1, z: -123.7, offset: 0 }, { x: -1, z: -137.7, offset: 1.4 }, { x: 0, z: -184.5, offset: .4 }, { x: .2, z: -191.5, offset: 2 }, { x: -.6, z: -198.4, offset: .9 },
];
export const geyserBeat = { cycle: 3.6, warn: 1.1, blow: .85, radius: .85, height: 5.4 } as const;
// 0 while quiet, up to 1 in the warning, 2 when it blows.
export function geyserAt({ offset }: Geyser, t: number) {
  const beat = (t + offset) % geyserBeat.cycle, { warn, blow } = geyserBeat;
  return beat < warn ? beat / warn : beat < warn + blow ? 2 : 0;
}
// Fallen racks in the surf corridor. A lid glances off them.
export const bumps: readonly { x: number; z: number; r: number }[] = [
  { x: -2, z: -20.5, r: .9 }, { x: 2, z: -27, r: .9 }, { x: -1.9, z: -33.5, r: .9 }, { x: 1.9, z: -40, r: .9 },
];
// Golden stickers mark the line through each stretch.
export const stickers: readonly (readonly [x: number, y: number, s: number])[] = [
  [0, 2.1, 2.4], [0, 3.3, 9.4], [.9, 1.2, 20.5], [-.9, 1.2, 27], [.9, 1.2, 33.5], [-.9, 1.2, 40], [0, 2.4, 57.8], [.2, 2.2, 65.8], [0, 2.4, 81.8], [0, 1.9, 97],
  [0, 3, 107], [.6, 3.2, 114.9], [0, 3.6, 137.6], [0, 4, 151.6], [0, 3.5, 165], [0, 2.9, 168.5], [.3, 3.2, 190.6], [.2, 3.6, 206.6], [0, 3.6, 219.5], [0, 3, 223], [0, 3.6, 239],
  [.4, 3.2, 403.8], [.4, 4.2, 412.4], [-.4, 5, 425], [-.4, 3.8, 437], [0, 2.8, 441.5], [.2, 4, 452.8], [0, 4.6, 466], [0, 6.4, 475], [0, 7.6, 484.2],
];

// Where the scene changes.
export const marks = { street: 103, wave: 243, swallow: 274, space: 399, portal: 489.6 } as const;
export const lane = (s: number) => s < 103 ? 3.6 : s < 300 ? 9 : 16;
export const levelAt = (s: number): Level => s < marks.street ? 1 : s < 300 ? 2 : 3;

// The distance shown on screen. Honest metres in the lab, a growing stride
// down the street, then planets.
export function distance(s: number) {
  if (s < marks.street) return Math.max(0, s);
  if (s < 300) { const t = Math.min(1, (s - marks.street) / (marks.swallow - marks.street)); return marks.street + (810 - marks.street) * t ** 1.25; }
  const t = Math.min(1, Math.max(0, (s - marks.space) / (marks.portal - marks.space)));
  return 21000 * (41268 / 21) ** t;
}
