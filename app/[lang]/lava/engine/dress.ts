import { Group } from "three";
import type { Block, Spot } from "./course";
import { chair, crt, desk, type Screens } from "./furniture";
import { bench, board, container, drum, hat, keyboard, mattress, paperPlane, record, tile, toaster, trolley } from "./extras";
import { Kit, type Sheet } from "./kit";
import { bridge, ledge, lid, plate, raft, threshold } from "./lab";
import type { Contact } from "./lava";
import type { Finishes } from "./materials";
import { escalator, fan, pipe, quay, stub, wagon } from "./metro";
import { solid } from "./obstacles";
import { basalt, column, slabRaft, slate, vent } from "./volcano";
import { book, cassette, couch, fuzzbox, portal, reel, stairs, throne } from "./space";
import { bus, car, truck, van } from "./street";

// Turns a line of the course into the thing that stands there. The origin of
// every model is the middle of its top face.
export type Dressed = { root: Group; seat?: Group; pivot?: Group; still?: boolean; update?: (t: number) => void };
export function dress(spot: Spot, i: number, finishes: Finishes, sheet: Sheet, screens: Screens): Dressed {
  const k = new Kit(finishes, sheet, 400 + i, spot.level === 5 && spot.kind !== "throne" ? 4.5 : spot.level === 2 ? 2.4 : spot.level === 4 ? 2 : spot.level === 3 ? 1.6 : 1, spot.kind === "shelf" ? { alloy: "plastic", rubber: "plastic", fabric: "plastic" } : spot.level > 1 && spot.level < 5 ? { alloy: "steel", plastic: "steel" } : {}), [w, d] = spot.size, inside = (model: Group, scale = 1, turn = 0) => { const root = new Group(); model.scale.multiplyScalar(scale); model.rotation.y = turn; root.add(model); return root; };
  if ("wall" in spot) return { root: solid(k, spot as Block, i) };
  switch (spot.kind) {
    case "desk": { const root = inside(desk(k, screens).root, 1, Math.PI / 2); root.children[0].scale.set(1.14, 1, 1.12); return { root }; }
    case "chair": { const { root, seat } = chair(k); root.scale.setScalar(1.38); return { root, seat }; }
    case "lid": return { root: lid(k), still: true };
    case "slab": return { root: ledge(k, w, d, 31 + i) };
    case "crt": return { root: inside(crt(k, screens, i % 2 ? "#c9bda3" : "#b7b2a4"), w / .64, i % 2 ? .06 : -.05) };
    case "plate": return { root: plate(k, i % 2 ? "#2f6f9a" : "#b3402b") };
    case "crates": return { root: raft(finishes, sheet, w, d, 60 + i) };
    case "shelf": { const pivot = bridge(k), root = new Group(); root.add(pivot); pivot.position.set(0, -.29, -d / 2); return { root, pivot }; }
    case "threshold": return { root: threshold(k, w, d) };
    case "van": return { root: van(k, w, d, i) };
    case "bus": return { root: bus(k, w, d, i) };
    case "car": return { root: car(k, w, d, i) };
    case "truck": return { root: truck(k, w, d, i) };
    case "couch": return { root: couch(k, w, d) };
    case "throne": return { root: throne(k) };
    case "book": return book(k, w, d);
    case "fuzzbox": return { root: fuzzbox(k, w, d) };
    case "cassette": return { root: cassette(k, w, d) };
    case "reel": return { root: reel(k, w) };
    case "toaster": return { root: toaster(k, w, d) };
    case "bench": return { root: bench(k, w, d) };
    case "trolley": return { root: trolley(k, w, d) };
    case "tile": return { root: tile(k, w, d, i) };
    case "mattress": return { root: mattress(k, w, d, i) };
    case "container": return { root: container(k, w, d, i) };
    case "board": return { root: board(k, w, d), still: true };
    case "drum": return { root: drum(k, w, i) };
    case "keyboard": return { root: keyboard(k, w, d) };
    case "plane": return { root: paperPlane(k, w, d), still: true };
    case "hat": return { root: hat(k, w) };
    case "record": return { root: record(k, w) };
    case "stairs": return { root: stairs(k, w, d, spot.slope ?? 0) };
    case "quay": return { root: quay(k, w, d, spot.at[1], i) };
    case "stub": return { root: stub(k, w, spot.at[1]) };
    case "escalator": return escalator(k, w, d, spot.slope ?? 0);
    case "pipe": return { root: pipe(k, w, d) };
    case "wagon": return { root: wagon(k, w, d, 2.5, i) };
    case "handcar": case "cart": return { root: trolley(k, w, d) };
    case "fan": return { root: fan(k, w) };
    case "basalt": return { root: basalt(k, w, d, spot.at[1]) };
    case "column": return { root: column(k, w, spot.at[1]) };
    case "slate": return { root: slate(k, w, d, spot.at[1], i) };
    case "raft": return { root: slabRaft(k, w, d), still: true };
    case "vent": return { root: vent(k, w, spot.at[1]) };
    default: return { root: portal(k, w, d) };
  }
}
// Where each thing meets the melt.
export function footprint({ kind, react, at: [x, y, z], size: [w, d], level }: Spot): Contact[] {
  if (level === 5 || react === "surf" || react === "train" || react === "ferry" || level === 3 && y > 3 || kind === "lid" || kind === "shelf" || kind === "board" || kind === "trolley" || kind === "container") return [];
  if (kind === "desk") return [-1, 1].flatMap(a => [-1, 0, 1].map((b): Contact => [x + b * .44, z + a * 1.22, .07]));
  if (kind === "chair") return Array.from({ length: 5 }, (_, i): Contact => { const a = i / 5 * Math.PI * 2 + .3; return [x + Math.cos(a) * .43, z - Math.sin(a) * .43, .08]; });
  if (kind === "slate") return [[x, z, .34]];
  if (kind === "plate") return [[x, z, w * .3]];
  if (kind === "truck") return [[x, z - .9, w, d + 1.9]];
  if (kind === "car") return [[x, z, w, d + 1.8]];
  return [[x, z, w, d]];
}
