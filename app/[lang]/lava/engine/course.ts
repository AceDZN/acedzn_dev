// The whole run, in metres. Everything here is plain data, so the physics
// can play it without a renderer (see scripts/check-lava.mjs).
//
// The course runs away from the camera, along -z. It is written down as "s",
// the distance forward, because that is how one thinks about a run.
export type Surface = "wood" | "metal" | "plastic" | "fabric" | "stone";
export type Reaction = "firm" | "wobble" | "sink" | "bob" | "surf" | "spin" | "flap" | "bridge" | "bounce" | "ferry" | "drop" | "train";
// 1 lab, 2 street, 3 metro, 4 volcano, 5 space.
export type Level = 1 | 2 | 3 | 4 | 5;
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
  // Escalators: how fast they carry him back.
  belt?: number;
  // How far down its sides are solid. Without it he passes underneath.
  sides?: number;
  // Flat top shorter than the model: metres cut off the far and the near end.
  trim?: readonly [far: number, near: number];
  // Round tops that fall away from a radius on, by so much per metre.
  cone?: readonly [from: number, drop: number];
  // How far past the edge his feet still find hold, where the usual is too little.
  rim?: number;
  // One piece of a bigger model: a bonnet, an armrest. It moves with "on".
  part?: boolean; on?: string; wall?: number;
  // A wreck or a rock beside the ride: it waits for him while he stands there.
  rest?: boolean; bump?: Bump;
  // How to leave it. Read by the test bot, not by the game.
  exit?: "jump" | "glide" | "swing" | "surf" | "walk" | "bounce";
};
type More = Partial<Pick<Spot, "react" | "slope" | "check" | "until" | "power" | "sway" | "exit" | "round" | "surface" | "belt" | "rim">>;

// Something solid in the way. He runs into its sides, and may stand on it. "on"
// names the platform that carries it.
export type Block = Spot & { wall: number; on?: string };
// Something that moves and throws him off his feet. "at" is its middle.
export type Hazard = {
  id: string; kind: string; level: Level;
  at: readonly [x: number, y: number, z: number]; size: readonly [w: number, h: number, d: number];
  move?: "slide" | "swing" | "turn" | "rush" | "pulse";
  // Seconds for one round, where it begins (0 to 1), and how far it goes:
  // metres for slides and rushes, radians for swings.
  period?: number; phase?: number; reach?: number;
  // Swings: length of the cable. Pulses: how much of the time it is on.
  // Rushes with a share wait out of sight for the rest of it.
  drop?: number; share?: number;
  // Rushes: how much higher the far end is than the middle.
  rise?: number;
};
// The way a ride takes: how wide, and how it winds.
export type River = { from: number; to: number; half: number; level: Level; sway?: number; waves?: number };
export type Bump = { x: number; z: number; r: number; level: Level; sway?: number; period?: number };
export type Ramp = { x: number; s: number; width: number; length: number; rise: number; level: Level };

const spots: Spot[] = [];
// These reach down into the melt.
const massive = /^(van|bus|car|truck|wagon|crates|slab|threshold|quay|basalt|column)$/;
let level: Level = 1;
// Near edge, then length: gaps can be read straight off the list.
function put(id: string, kind: string, x: number, top: number, s: number, width: number, length: number, more: More = {}) {
  spots.push({ id, kind, level, surface: "metal", at: [x, top, -(s + length / 2)], size: [width, length], sides: kind === "container" ? 1.5 : kind === "quay" && top > 3 ? .8 : massive.test(kind) ? top + 1 : kind === "vent" ? top + 1 : kind === "hat" ? 1.9 : undefined, trim: kind === "car" ? [.5, .5] : kind === "van" ? [1, 0] : undefined, ...more });
}

// Level 1. The overheating lab.
put("desk", "desk", 0, .76, -1.35, .96, 2.7, { surface: "wood", check: true });
put("chair", "chair", 0, .74, 3.1, .86, .86, { surface: "fabric", react: "wobble", exit: "swing" });
put("lid", "lid", 0, .24, 12.6, 2, 2, { react: "surf", round: true, until: 46.6, exit: "surf", check: true });
put("dock", "slab", 0, .5, 48.4, 3.6, 4, { surface: "stone", check: true, exit: "swing" });
put("crt-a", "crt", -1, .95, 60, 1.5, 1.5, { surface: "plastic", react: "bob", check: true });
put("plate-a", "plate", 1.5, .62, 63.4, 1.8, 1.8, { surface: "stone", react: "bob", round: true });
put("crt-b", "crt", -1.5, 1.05, 67, 1.5, 1.5, { surface: "plastic", react: "bob" });
put("plate-b", "plate", 1.4, .66, 70.3, 1.8, 1.8, { surface: "stone", react: "bob", round: true });
// The workshop: a toaster that throws him, trolleys, two hooks, loose tiles.
put("toaster", "toaster", -.4, .8, 74, 1.9, 1.8, { react: "bounce", power: 10.6, exit: "bounce" });
put("bench-a", "bench", 1.2, 1.2, 80.2, 2.4, 4.4, { surface: "wood", check: true });
put("trolley-a", "trolley", 0, 1, 87, 2, 2, { react: "ferry", sway: 2 });
put("trolley-b", "trolley", 0, 1.1, 91.4, 2, 2, { react: "ferry", sway: -2 });
put("bench-b", "bench", 0, .9, 95.8, 2.4, 3.6, { surface: "wood", check: true, exit: "swing" });
put("pallet", "slab", 0, .5, 108, 2.8, 2.6, { surface: "stone", exit: "swing" });
put("bench-c", "bench", 0, .8, 119.2, 2.4, 3.4, { surface: "wood", check: true });
put("tile-a", "tile", -1.6, .9, 124.2, 1.7, 1.7, { surface: "stone", react: "drop" });
put("tile-b", "tile", 1.4, 1, 127.7, 1.7, 1.7, { surface: "stone", react: "drop" });
put("tile-c", "tile", -1.2, .9, 131.2, 1.7, 1.7, { surface: "stone", react: "drop" });
put("hall-a", "crates", 0, .9, 134.8, 2.5, 5.8, { surface: "plastic", react: "sink", check: true });
put("hall-b", "crates", 0, .9, 143, 2.5, 5, { surface: "plastic", react: "sink" });
put("bridge", "shelf", 0, .96, 147.8, 1.9, 4.9, { surface: "wood", react: "bridge", until: 141, exit: "walk" });
put("hall-c", "crates", 0, .9, 152.4, 2.5, 8.8, { surface: "plastic", react: "sink", exit: "walk" });
put("door", "threshold", 0, .9, 161.2, 3, 4.4, { surface: "stone", check: true });

// Level 2. Sunset street, zigzagging from kerb to kerb.
level = 2;
put("van-a", "van", 1.6, 1.5, 168.4, 2.1, 5.2);
put("van-b", "van", -2.2, 1.7, 177.2, 2.1, 5.2);
put("bus-a", "bus", .8, 2.2, 185.6, 2.5, 10.4, { check: true });
put("car-a", "car", -2.6, 1.25, 199.2, 1.9, 3.6);
put("van-c", "van", 1.2, 1.7, 205.8, 2.1, 5.2);
put("truck-a", "truck", 4.4, 3, 213.8, 2.4, 7, { check: true, exit: "glide" });
put("bus-b", "bus", -2, 1.9, 232.4, 2.5, 10.4, { check: true });
put("car-b", "car", 1.6, 1.25, 246, 1.9, 3.6);
put("car-c", "car", -2.2, 1.25, 252.8, 1.9, 3.6);
put("van-d", "van", 1.6, 1.8, 260.3, 2.1, 5.2);
put("truck-b", "truck", -2, 2.8, 267.8, 2.4, 7, { check: true, exit: "glide" });
put("bus-c", "bus", 3, 2, 287, 2.5, 10.4, { check: true });
// A mattress up to a high roof, a crane, a surfboard, then a crane yard.
put("mattress-a", "mattress", 1.4, 1.4, 300, 2.5, 2.8, { surface: "fabric", react: "bounce", power: 12.6, exit: "bounce" });
put("truck-c", "truck", 0, 3.4, 306.8, 2.4, 7, { exit: "swing" });
put("van-e", "van", 0, 1.6, 322.6, 2.1, 5.2);
put("board", "board", 0, .34, 330.6, 1.5, 3, { surface: "plastic", react: "surf", until: 384, exit: "surf", check: true });
put("van-f", "van", 0, 1, 385.8, 2.1, 5.2, { check: true });
put("box-a", "container", 0, 1.6, 393.6, 2.4, 3.8, { react: "ferry", sway: 3 });
put("box-b", "container", 0, 1.9, 400.2, 2.4, 3.8, { react: "ferry", sway: -3 });
put("mattress-b", "mattress", 0, 1.5, 406.6, 2.5, 2.8, { surface: "fabric", react: "bounce", power: 12.6, exit: "bounce" });
put("truck-d", "truck", -1.6, 3.5, 413.4, 2.4, 7, { check: true, exit: "glide" });
put("bus-d", "bus", 2.6, 2.1, 431.4, 2.5, 10.4, { check: true });
put("bus-e", "bus", 0, 2.1, 444.6, 2.5, 26, { exit: "walk" });

// Level 3. The last train. The wave washes him down into the metro, and two
// tracks run between the platforms.
level = 3;
const tiled = { surface: "stone" } as const;
// The track runs down the middle. Nobody standing on a platform is ever hit.
put("quay-a", "quay", -3.15, 1.2, 900, 2.9, 9, { ...tiled, check: true });
put("quay-b", "quay", 3.15, 1.2, 912, 2.9, 8.4, { ...tiled, check: true });
put("quay-c", "quay", -3.15, 1.2, 923.4, 2.9, 13.6, { ...tiled, check: true });
put("stairs-up", "escalator", -3, 2.6, 939.4, 2, 10, { slope: -.28, belt: 3 });
put("gallery-a", "quay", -2.4, 4, 951.8, 3, 5, { ...tiled, check: true });
put("pipe", "pipe", .6, 3.8, 959.4, .8, 10);
put("gallery-b", "quay", 3, 3.8, 972, 3, 5, { ...tiled, check: true });
// Along the roof of the last train, under signals and around signs.
put("train", "wagon", 0, 2.6, 980.2, 2.7, 17, { react: "train", until: 1140, check: true });
put("quay-d", "quay", 2.8, 2.4, 1151.4, 3.2, 6, { ...tiled, check: true });
put("wreck", "wagon", -1.2, 2.2, 1160.6, 2.5, 12);
put("cart-a", "handcar", 0, 1.8, 1175.8, 2.1, 2.1, { react: "ferry", sway: 2.8 });
put("cart-b", "handcar", 0, 1.9, 1180.6, 2.1, 2.1, { react: "ferry", sway: -2.8 });
put("quay-e", "quay", 1.8, 1.9, 1185.6, 3.2, 5, { ...tiled, check: true });
put("tarp", "mattress", 0, 1.5, 1193.2, 2.5, 2.8, { surface: "fabric", react: "bounce", power: 12.6, exit: "bounce" });
put("fan", "fan", 0, 3.4, 1200.6, 6, 6, { round: true });
put("quay-f", "quay", -2.6, 3.2, 1210, 3.2, 5, tiled);
put("exit-hall", "quay", 0, 3, 1218.4, 5, 12, { ...tiled, check: true, exit: "walk" });

// Level 4. Inside the volcano: up the wall, down its river, up to the rim.
level = 4;
const rock = { surface: "stone" } as const;
put("shore", "basalt", 0, 1.1, 1300, 5, 7, { ...rock, check: true });
put("col-a", "column", 2.8, 1.4, 1309.6, 1.9, 1.9, { ...rock, round: true });
put("col-b", "column", 5.8, 1.9, 1313.4, 1.9, 1.9, { ...rock, round: true });
put("col-c", "column", 8.6, 2.4, 1317.2, 1.9, 1.9, { ...rock, round: true });
put("shelf-a", "basalt", 8.4, 2.6, 1321.6, 3.6, 11, { ...rock, check: true });
put("slate-a", "slate", 6, 2.7, 1335.2, 1.7, 1.7, { ...rock, react: "drop" });
put("slate-b", "slate", 3, 2.8, 1338.6, 1.7, 1.7, { ...rock, react: "drop" });
put("slate-c", "slate", 0, 2.9, 1342, 1.7, 1.7, { ...rock, react: "drop" });
put("shelf-b", "basalt", -2.4, 3, 1346.2, 3.6, 8.4, { ...rock, check: true });
put("col-d", "column", -5.6, 3.5, 1357, 1.9, 1.9, { ...rock, round: true });
put("col-e", "column", -8.4, 4, 1361, 1.9, 1.9, { ...rock, round: true });
put("shelf-c", "basalt", -8, 4.4, 1365.4, 3.4, 6, { ...rock, check: true, exit: "glide" });
put("shelf-d", "basalt", 0, 1.8, 1387.6, 5, 6, { ...rock, check: true });
put("raft", "raft", 0, .34, 1396, 2.2, 2.6, { ...rock, react: "surf", until: 1516, exit: "surf", check: true });
put("landing", "basalt", 0, 1, 1518.2, 4, 4.4, { ...rock, check: true });
put("vent", "vent", 0, 1.3, 1525.6, 2.6, 2.6, { ...rock, react: "bounce", round: true, power: 12.8, exit: "bounce" });
put("shelf-e", "basalt", 2.6, 3.8, 1532.2, 3.4, 6, { ...rock, check: true });
put("ore-a", "cart", 0, 3.9, 1541.2, 2.1, 2.1, { react: "ferry", sway: 3 });
put("ore-b", "cart", 0, 4.1, 1546.2, 2.1, 2.1, { react: "ferry", sway: -3 });
put("shelf-f", "basalt", -3, 4.2, 1551.4, 3.4, 13, { ...rock, check: true });
put("col-f", "column", -.2, 4.7, 1567, 1.9, 1.9, { ...rock, round: true });
put("col-g", "column", 2.6, 5.2, 1571, 1.9, 1.9, { ...rock, round: true });
put("rim", "basalt", 1, 5.6, 1575.6, 7, 12, { ...rock, check: true, exit: "walk" });

// Level 5. Everything he has made, adrift. Gravity is lighter here.
level = 5;
put("couch", "couch", 0, 0, 590, 4.4, 2.2, { surface: "fabric", check: true });
put("throne", "throne", 3.6, .5, 597.6, 3, 3, { surface: "fabric", react: "wobble" });
put("book", "book", -1.4, 1, 606.6, 7, 6.4, { surface: "fabric", react: "flap", check: true });
put("fuzzbox", "fuzzbox", 4.6, 2.2, 619, 6.4, 4.4, { surface: "plastic", react: "bob", exit: "glide" });
put("cassette", "cassette", -3.6, .8, 637, 6.4, 4.2, { surface: "plastic", react: "bob", check: true });
put("reel", "reel", 1.6, 1.6, 646.8, 7, 7, { surface: "metal", react: "spin", round: true });
// Three drums, a paper plane between the rocks, his own hat, golden hoops.
put("drum-a", "drum", -2.6, 1.4, 659, 3.8, 3.8, { surface: "fabric", react: "bounce", round: true, power: 9.4, exit: "bounce" });
put("drum-b", "drum", 2.6, 2, 669, 3.8, 3.8, { surface: "fabric", react: "bounce", round: true, power: 9.8, exit: "bounce" });
put("drum-c", "drum", -2.4, 2.6, 679.4, 3.8, 3.8, { surface: "fabric", react: "bounce", round: true, power: 9.8, exit: "bounce" });
put("keyboard", "keyboard", 0, 2.4, 690.4, 9, 5, { surface: "plastic", react: "bob", check: true });
put("plane", "plane", 0, 2, 699.6, 2.2, 3.4, { surface: "fabric", react: "surf", rim: .5, until: 756, exit: "surf", check: true });
put("hat", "hat", 0, 2.6, 758.4, 5.4, 5.4, { surface: "fabric", react: "bob", round: true, check: true, exit: "glide" });
put("record", "record", 0, 1.4, 792, 6, 6, { surface: "plastic", react: "ferry", sway: 4, round: true, check: true });
put("stairs", "stairs", 0, 3.4, 804.4, 5, 12, { surface: "fabric", slope: -.3 });
put("portal", "portal", 0, 4.6, 822.4, 4.4, 4.4, { surface: "stone", check: true, exit: "walk" });
export { spots };
export const spot = (id: string) => spots.find(one => one.id === id)!;

// Solid things standing on the platforms. side: from the middle, along: from
// the near edge.
export const blocks: Block[] = [];
function stand(on: string, kind: string, side: number, along: number, [w, d, wall]: readonly [w: number, d: number, high: number], surface: Surface = "metal") {
  const base = spot(on), z = base.at[2] + base.size[1] / 2 - along;
  blocks.push({ id: `${on}/${blocks.length}`, kind, level: base.level, surface, at: [base.at[0] + side, base.at[1] + (base.slope ?? 0) * (z - base.at[2]) + wall, z], size: [w, d], wall, on, round: kind === "boulder" });
}
stand("hall-a", "box", -.62, 3, [1.2, .9, 1.1], "wood"); stand("hall-c", "box", .62, 2.2, [1.2, .9, 1.1], "wood"); stand("hall-c", "box", -.62, 6, [1.2, .9, 1.1], "wood");
stand("bus-a", "vent", -.55, 3.4, [1.3, 1, 1]); stand("bus-a", "vent", .55, 7.4, [1.3, 1, 1]);
stand("bus-b", "vent", .55, 4, [1.3, 1, 1]); stand("bus-c", "vent", -.55, 3.6, [1.3, 1, 1]); stand("bus-c", "vent", .55, 7.2, [1.3, 1, 1]); stand("bus-d", "vent", 0, 5, [2.5, .8, .9]);
for (const [side, along] of [[.55, 4], [-.55, 8], [.55, 12], [-.55, 16]] as const) stand("bus-e", "vent", side, along, [1.3, 1, 1]);
stand("quay-a", "gate", .6, 4.4, [1.7, .4, 1.1]); stand("quay-b", "gate", -.6, 4.2, [1.7, .4, 1.1]); stand("quay-c", "bench", -.4, 5, [1.8, .6, .7]); stand("quay-c", "gate", .6, 9.4, [1.7, .4, 1.1]);
stand("wreck", "vent", .6, 3, [1.2, 1.2, .9]); stand("wreck", "vent", -.6, 6.6, [1.2, 1.2, .9]); stand("exit-hall", "gate", -1.2, 5, [2.6, .4, 1.1]);
stand("train", "vent", .75, 9, [1.1, 1.4, .7]);
stand("shelf-a", "boulder", -.9, 6.4, [1.6, 1.6, 1.2], "stone"); stand("shelf-f", "boulder", .9, 6.6, [1.6, 1.6, 1.2], "stone"); stand("rim", "boulder", -.6, 5, [2, 2, 1.4], "stone");

// Moving things to time.
export const hazards: readonly Hazard[] = [
  // A pipe across the corridor: hop, and the lid slides through below.
  { id: "lab-bar", kind: "bar", level: 1, at: [0, .92, -31.4], size: [6.8, .34, .34] },
  { id: "bench-hook", kind: "crate", level: 1, at: [1.2, 1.95, -82.6], size: [.9, .9, .9], move: "swing", drop: 3, reach: .62, period: 2.7 },
  { id: "hall-lamp", kind: "crate", level: 1, at: [0, 1.75, -145.6], size: [.9, .9, .9], move: "swing", drop: 3, reach: .6, period: 2.5 },
  { id: "bus-b-ball", kind: "ball", level: 2, at: [-2, 2.9, -239.6], size: [1.3, 1.3, 1.3], move: "swing", drop: 7, reach: .42, period: 3.1 },
  { id: "bus-e-ball", kind: "ball", level: 2, at: [0, 3.1, -464], size: [1.3, 1.3, 1.3], move: "swing", drop: 7, reach: .42, period: 3 },
  { id: "street-bar", kind: "cable", level: 2, at: [0, 1.05, -357.4], size: [17, .3, .3] },
  // The express never stops: out of its tunnel, and through the wall behind him.
  { id: "express", kind: "express", level: 3, at: [0, 1.7, -914], size: [2.3, 3.2, 15], move: "rush", reach: 35, period: 6.4, share: .54 },
  { id: "jet-a", kind: "jet", level: 3, at: [.6, 4.6, -963], size: [2.4, 1.7, .6], move: "pulse", period: 2.4, share: .4 },
  { id: "jet-b", kind: "jet", level: 3, at: [.6, 4.6, -967], size: [2.4, 1.7, .6], move: "pulse", period: 2.4, share: .4, phase: .5 },
  // Low signals to jump, tall signs to dodge.
  ...([[1010, 0], [1023, 1], [1035, -1], [1048, 0], [1060, -1], [1071, 1], [1083, 0], [1095, 1], [1106, -1], [1118, 0]] as const).map(([s, side], i): Hazard => side ? { id: `sign-${i}`, kind: "sign", level: 3, at: [side * .95, 3.9, -s], size: [1.5, 2.2, .3] } : { id: `signal-${i}`, kind: "signal", level: 3, at: [0, 3.05, -s], size: [7, .36, .36] }),
  { id: "fan-arm", kind: "arm", level: 3, at: [0, 3.75, -1203.6], size: [3.8, .4, .4], move: "turn", period: 6.6 },
  { id: "roll-a", kind: "roll", level: 4, at: [8.4, 3.35, -1331.2], size: [1.4, 1.4, 1.4], move: "slide", reach: 3.4, period: 3.4 },
  { id: "fall-b", kind: "fall", level: 4, at: [-2.4, 4.6, -1350.6], size: [4.4, 3.2, .8], move: "pulse", period: 3.2, share: .5 },
  { id: "arch", kind: "arch", level: 4, at: [0, 1.1, -1440], size: [14, .4, .5] },
  { id: "roll-c", kind: "roll", level: 4, at: [-3, 4.95, -1554.6], size: [1.4, 1.4, 1.4], move: "slide", reach: 3.4, period: 3 },
  { id: "roll-d", kind: "roll", level: 4, at: [-3, 4.95, -1562.2], size: [1.4, 1.4, 1.4], move: "slide", reach: 3.4, period: 3, phase: .5 },
  { id: "tone-arm", kind: "arm", level: 5, at: [1.6, 2.05, -650.3], size: [4.8, .4, .4], move: "turn", period: 6.2 },
  { id: "dice-a", kind: "die", level: 5, at: [-1.3, 4.2, -810.4], size: [1.3, 1.3, 1.3], move: "rush", reach: 7, rise: 2.1, period: 5.4 },
  { id: "dice-b", kind: "die", level: 5, at: [1.3, 4.2, -810.4], size: [1.3, 1.3, 1.3], move: "rush", reach: 7, rise: 2.1, period: 5.4, phase: .5 },
];

export const rivers: readonly River[] = [
  { from: 12, to: 47.6, half: 3.3, level: 1 }, { from: 330, to: 385, half: 5.6, level: 2 }, { from: 1396, to: 1517, half: 5, level: 4, sway: 5, waves: 2 }, { from: 699, to: 757, half: 8, level: 5 },
];
// Rides fly off these.
export const ramps: readonly Ramp[] = [
  { x: 0, s: 366, width: 2.6, length: 4, rise: 1.6, level: 2 },
  { x: 4.2, s: 1466, width: 5, length: 4.4, rise: 1.7, level: 4 },
];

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
// Warm air rises over the wide gaps. Under the hat it carries him.
export type Draft = { from: number; to: number; x: number; width: number; low: number; level: Level; speed?: number };
export const drafts: readonly Draft[] = [
  { from: 222.2, to: 231.8, x: 1.2, width: 9, low: 0, level: 2 },
  { from: 276.2, to: 286.4, x: .5, width: 9, low: 0, level: 2 },
  { from: 420.6, to: 430.8, x: .5, width: 9, low: 0, level: 2 },
  { from: 1372, to: 1387, x: -4, width: 14, low: 0, level: 4 },
  { from: 624.6, to: 636, x: .5, width: 14, low: -5, level: 5 },
  { from: 764, to: 791, x: 0, width: 14, low: -5, level: 5, speed: 11 },
];
export type Geyser = { x: number; z: number; offset: number };
export const geysers: readonly Geyser[] = [
  { x: -1, z: -183.6, offset: 0 }, { x: -1.2, z: -197.6, offset: 1.4 }, { x: -.2, z: -244.4, offset: .4 }, { x: -.3, z: -251.2, offset: 2 }, { x: -.4, z: -258, offset: .9 },
  // To either side of the surf, for show, then one between the boxes.
  { x: -7, z: -345, offset: 0 }, { x: 7, z: -356, offset: 1.2 }, { x: -7, z: -367, offset: 2.4 }, { x: 7, z: -377, offset: .6 }, { x: 0, z: -398.8, offset: 1.7 },
  { x: 2.6, z: -1346, offset: .3 }, { x: -4.2, z: -1359.9, offset: 1.6 }, { x: 5, z: -1390, offset: .8 }, { x: -5.4, z: -1521, offset: 2.1 }, { x: 5.2, z: -1528, offset: .5 }, { x: 1.3, z: -1569.9, offset: 1.1 },
];
export const geyserBeat = { cycle: 3.6, warn: 1.1, blow: .85, radius: .85, height: 5.4 } as const;
// 0 while quiet, up to 1 in the warning, 2 when it blows.
export function geyserAt({ offset }: Geyser, t: number) {
  const beat = (t + offset) % geyserBeat.cycle, { warn, blow } = geyserBeat;
  return beat < warn ? beat / warn : beat < warn + blow ? 2 : 0;
}
// Racks, sunken cars and rocks in the way of the surf. A ride bounces off.
const rocks = (level: Level, r: number, list: readonly (readonly [x: number, s: number, sway?: number, r?: number])[]) => list.map(([x, s, sway, big]): Bump => ({ x, z: -s, r: big ?? r, level, sway, period: 4.4 }));
export const bumps: readonly Bump[] = [
  ...rocks(1, .85, [[-1.3, 20], [1.3, 25.4], [-1.5, 36.2], [1.2, 41]]),
  // The street narrows to a ramp over a jam that fills it from kerb to kerb.
  ...rocks(2, 1, [[0, 338.4], [-3.4, 342], [2.4, 344.6], [-.8, 349.8], [4, 350.4], [-3.6, 354], [3.6, 363.6], [-3.6, 363.6], [-4.95, 373], [-2.7, 373], [-.2, 373], [2.3, 373], [4.8, 373], [0, 379.6]]),
  ...rocks(4, 1.05, [[1.6, 1410], [2.4, 1417], [-1.6, 1422], [-6.2, 1431], [-2.2, 1434.4], [-2, 1449], [-3.2, 1455], [.6, 1474.4], [2.7, 1474.4], [4.8, 1474.4], [6.9, 1474.4], [9, 1474.4], [2.8, 1486], [-3.4, 1490], [-4, 1498], [.2, 1506]]),
  ...rocks(5, 1.15, [[0, 709], [-4, 712.6, 1.6], [3.4, 717, 1.6], [-1.4, 721.6], [5.6, 724], [1.2, 728, 2.6], [-4.6, 731], [3.6, 736], [-1.4, 739.6, 2.6], [4.4, 744], [-4, 745.6], [.6, 749.4]]),
];
// What he may stand on out there: the same rocks, wrecks and ramps, as places.
// Those under a jump are lower.
const under = ({ z, level }: Bump) => ramps.some(ramp => ramp.level === level && -z > ramp.s && -z < ramp.s + 14);
export const perches: readonly Spot[] = [
  ...bumps.map((bump, i): Spot => {
    const { x, z, r, level } = bump, top = level === 1 ? 1.2 : level === 5 ? 2 + r * .95 : under(bump) ? .9 : 1.3, w = level === 5 ? r * 1.5 : r * 2;
    return { id: `perch-${i}`, kind: "perch", level, surface: level > 3 ? "stone" : "metal", at: [x, top, z], size: level === 1 ? [1.25, 1.05] : level === 2 ? [1.84, 1.74] : [w, w], round: level > 3, sides: level === 5 ? r * 1.9 : top + 1, rest: true, bump };
  }),
  ...ramps.map(({ x, s, width, length, rise, level }, i): Spot => ({ id: `ramp-${i}`, kind: "ramp", level, surface: level === 4 ? "stone" : "metal", at: [x, .22 + rise / 2, -s - length / 2], size: [width, length], slope: -rise / length, rest: true })),
];
// The rest of each model, so that whatever looks solid is. Lengths run from the
// middle of the top, far end negative; heights are measured from the top.
export const parts: Spot[] = [];
function piece(on: Spot, x: number, far: number, near: number, high: number, low: number, width: number, more: Partial<Spot> = {}) {
  const top = on.at[1] + (high + low) / 2; if (on.level < 5 && top < .2) return;
  parts.push({ id: `${on.id}+${parts.length}`, kind: "part", level: on.level, surface: on.surface, at: [on.at[0] + x, top, on.at[2] + (far + near) / 2], size: [width, near - far], slope: (low - high) / (near - far), sides: on.level < 5 ? top + 1 : undefined, part: true, on: on.id, ...more });
}
for (const one of spots) {
  const { kind, size: [w, d], slope = 0 } = one, h = d / 2;
  // Bonnet, windscreen, back window, boot.
  if (kind === "car") { piece(one, 0, -h - 1, -h - .15, -.68, -.57, w); piece(one, 0, -h - .15, -h + .5, -.57, 0, w - .3); piece(one, 0, h - .5, h + .2, 0, -.57, w - .3); piece(one, 0, h + .2, h + .75, -.57, -.66, w); }
  else if (kind === "van") piece(one, 0, -h, -h + 1, -1.08, -.8, w);
  else if (kind === "truck") piece(one, 0, -h - 1.72, -h, -.8, -.6, w - .16);
  else if (kind === "mattress") { piece(one, 0, -h - .25, -h, -.47, -.47, w - .1); piece(one, 0, h, h + .25, -.47, -.47, w - .1); }
  else if (kind === "vent") piece(one, 0, -h * 1.34, h * 1.34, -.72, -.72, w * 1.34, { round: true });
  else if (kind === "hat") piece(one, 0, -h - 1.7, h + 1.7, -1.9, -1.9, w + 3.4, { round: true, cone: [h + .18, .56] });
  else if (kind === "couch") { for (const s of [-1, 1]) piece(one, s * (w / 2 - .26), -h, h, .4, .4, .5, { wall: .4 }); piece(one, 0, h - .43, h, .74, .74, w - 1, { wall: .74 }); }
  else if (kind === "throne") piece(one, 1.35, -3, -.9, 2.9, 2.9, .7, { wall: 2.9 });
  else if (kind === "stairs" || kind === "escalator") { const [x, up, wide] = kind === "stairs" ? [w / 2 - .2, .92, .34] : [w / 2 - .07, .53, .16]; for (const s of [-1, 1]) piece(one, s * x, -h, h, up - slope * h, up + slope * h, wide, { wall: up }); }
}
// Scenery within his reach: the fridge, and the roof of the express tunnel.
parts.push({ id: "fridge-top", kind: "part", level: 1, surface: "metal", at: [-2.6, 3.41, -57.2], size: [1.6, 1.3], sides: 4.4, part: true }, { id: "tunnel-top", kind: "part", level: 3, surface: "stone", at: [0, 3.77, -949.5], size: [3.7, 17], sides: 4.8, part: true });
// Golden stickers mark the line through each stretch.
type Gem = readonly [x: number, y: number, s: number];
// Halfway over the gap that follows a platform.
const over = (id: string, up = 1.9): Gem => {
  const i = spots.findIndex(one => one.id === id), a = spots[i], b = spots[i + 1], near = -a.at[2] + a.size[1] / 2, far = -b.at[2] - b.size[1] / 2;
  return [(a.at[0] + b.at[0]) / 2, Math.max(a.at[1], b.at[1]) + up, (near + far) / 2];
};
const on = (id: string, side = 0, along = 0): Gem => { const { at, slope = 0 } = spot(id); return [at[0] + side, at[1] + 1 - slope * along, -at[2] + along]; };
export const stickers: readonly Gem[] = [
  [0, 2.1, 2.4], [0, 3.3, 9.4], [1.6, 1.2, 20], [-1.5, 1.2, 25.4], [0, 2.4, 31.4], [1.5, 1.2, 36.2], [-1.5, 1.2, 41], [0, 2.4, 57.8], over("crt-a"), over("crt-b"),
  over("toaster", 2.4), over("trolley-a"), [0, 3, 105.2], [0, 2.9, 116.4], over("tile-a"), over("tile-b"), [0, 2.4, 141.8], [-.7, 1.9, 154.6], [.7, 1.9, 158.4],
  over("van-a"), over("van-b"), over("bus-a"), over("van-c"), [2.4, 3.5, 224], [0, 3, 228.5], over("car-b"), over("van-d"), [-.6, 3.7, 278], [1.4, 3.1, 283],
  over("mattress-a", 2.2), [0, 4.8, 320.2], [2, 1.3, 338.4], [-1.4, 1.3, 344.6], [1.6, 1.3, 350], [0, 2.6, 357.4], [0, 3.2, 369.4], [2.4, 1.3, 379.6], over("box-a"), over("mattress-b", 2.2), [0, 4.4, 423.6], [1.6, 3.7, 430], [-.7, 3.1, 448.6], [.7, 3.1, 452.6], [-.7, 3.1, 456.6],
  over("quay-a"), over("quay-b"), on("quay-c", -.7, 2.6), over("quay-c"), on("stairs-up"), on("pipe", 0, -3), on("pipe", 0, 3), over("gallery-b"),
  ...([[1010, 0], [1023, 1], [1035, -1], [1048, 0], [1060, -1], [1071, 1], [1083, 0], [1095, 1], [1106, -1], [1118, 0]] as const).map(([s, side]): Gem => side ? [-side * .7, 3.6, s] : [0, 4.7, s]),
  on("wreck", .7, 1), over("cart-a"), over("tarp", 2.2), on("fan", 0, 1.8), over("fan"),
  over("shore"), over("col-a"), over("col-b"), over("slate-a"), over("slate-b"), over("shelf-b"), over("col-d"), [-6.4, 5.2, 1374], [-4, 4.2, 1379], [-1.4, 3.4, 1384],
  [4.2, 1.3, 1410], [6.2, 1.3, 1417], [-4.6, 1.3, 1434.4], [0, 2.7, 1440], [-5.4, 1.3, 1449], [4.6, 3.3, 1471], [0, 1.3, 1488], [0, 1.3, 1498], over("vent", 2.2), over("ore-a"), over("shelf-f"), over("col-f"),
  over("couch", 2.6), over("throne", 3), over("book", 2.6), [2, 3.9, 628], [-1, 2.8, 633], over("cassette", 2.6), over("drum-a", 3.6), over("drum-b", 3.6), over("drum-c", 3.6),
  [2.6, 2.9, 709], [-1, 2.9, 715], [2, 2.9, 721.6], [-2, 2.9, 731], [1, 2.9, 737], [-2, 2.9, 747], [3, 4.6, 770], [-3, 4.3, 778], [1, 4, 786], over("record", 2.6), [0, 7.6, 819.6],
];

// Golden hoops to steer through, under the hat and on the paper plane.
export const hoops: readonly Gem[] = [[2.6, 2.9, 709], [2, 2.9, 721.6], [-2, 2.9, 731], [-2, 2.9, 747], [3, 4.6, 770], [-3, 4.3, 778], [1, 4, 786]];

// Where the scene changes. "gap" is the empty stretch between street and space.
// The metro and the volcano lie further along the line than space does, but
// come before it: there is a cut on either side.
export const marks = { shop: 72.8, stacks: 133.4, street: 163, wave: 434, swallow: 465, gap: 530, space: 590, portal: 825, metro: 900, blast: 1222.5, volcano: 1300, erupt: 1580 } as const;
export const levelAt = (s: number): Level => s < marks.street ? 1 : s < marks.gap ? 2 : s < 880 ? 5 : s < 1260 ? 3 : 4;
// As far as he can go to the side: counters, cases, kerbs, tunnel walls.
export const lane = (s: number) => s > marks.stacks && s < marks.street ? 2.65 : [3.05, 5.9, 4.7, 13.4, 16][levelAt(s) - 1];
// Half the width of the volcano's floor. Along the river that is its bank.
const eased = (v: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const gorge = (s: number) => { const { from, to, half } = rivers.find(({ level }) => level === 4)!; return 13.6 - (13.6 - half) * eased(s, from - 11, from - 5) * (1 - eased(s, to + 2, to + 12)); };

// The distance shown on screen. Honest metres in the lab, a growing stride
// down the street and up the volcano, then planets.
export function distance(s: number) {
  const level = levelAt(s), part = (from: number, to: number) => Math.min(1, Math.max(0, (s - from) / (to - from)));
  if (level === 1) return Math.max(0, s);
  if (level === 2) return marks.street + (1200 - marks.street) * part(marks.street, marks.swallow) ** 1.25;
  if (level === 3) return 1200 + 3600 * part(marks.metro, marks.blast) ** 1.1;
  if (level === 4) return 4800 + 5200 * part(marks.volcano, marks.erupt) ** 1.1;
  return 21000 * (41268 / 21) ** part(marks.space, marks.portal);
}
