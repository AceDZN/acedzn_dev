import {
  AdditiveBlending, CircleGeometry, Color, Group, InstancedMesh, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  Object3D, PlaneGeometry, RingGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3, type Material, type Raycaster, type Texture,
} from "three";
import { benchTop, liveCanvas, texture } from "./game-bench";
import { insects, type Insect, type Species } from "./insects";
import type { Outing } from "./outing";
import { core, fullCore, hotfixAt, type Bug, type Squash } from "./squash";
import { Assembly, randomStream, workshopMaterials, type Point } from "./workshop-model";

const { damp, clamp, lerp, smoothstep } = MathUtils;
const steel = "#c2b8ab", gold = "#dba24c", black = "#151313";
const front: Point = [Math.PI / 2, 0, 0];
// The circuit board, in millimetres around its centre.
const width = 640, depth = 420, deck = 13;

// Everything on the board that a beetle has to climb: x, z, half sizes, height.
const blocks: [number, number, number, number, number][] = [
  [0, -45, 47, 47, 17], [-150, -140, 62, 34, 46], [172, -62, 9, 88, 34], [196, -62, 9, 88, 34], [220, -62, 9, 88, 34], [244, -62, 9, 88, 34],
  [-262, -120, 34, 62, 40], [-170, 118, 92, 9, 13], [-170, 158, 92, 9, 13], [92, 128, 27, 27, 10], [228, 142, 40, 22, 26],
];
// Smaller parts without a printed outline: chokes, capacitors, the coin cell,
// the crystals and the tweezers on the mat.
const lumps: typeof blocks = [
  [-70, -115, 9, 72, 15], [-101, -69, 18, 28, 28], [148, 66, 41, 7, 18], [286, 106, 12, 28, 33], [24, 168, 26, 26, 9], [130, 20, 11, 6, 7], [136, 168, 11, 6, 7],
];
const everything = [...blocks, ...lumps];
function heightAt(x: number, z: number) {
  x *= 1000; z = z * 1000;
  let top = Math.abs(x) < width / 2 + 6 && Math.abs(z) < depth / 2 + 6 ? deck : Math.abs(x) < 430 && Math.abs(z - 6) < 250 ? 3 : 0;
  for (const [bx, bz, w, d, h] of everything) if (Math.abs(x - bx) < w + 6 && Math.abs(z - bz) < d + 6) top = Math.max(top, deck + h);
  return top / 1000;
}

function boardFace() {
  const W = 1536, H = 1008, k = W / width, X = (x: number) => (x + width / 2) * k, Z = (z: number) => (z + depth / 2) * k;
  const random = randomStream();
  const routes: number[][] = [];
  // Buses leave the core in parallel and turn in forty-five degree steps.
  for (const [dx, dz, n] of [[1, 0, 18], [-1, 0, 16], [0, 1, 20], [0, -1, 10]]) for (let i = 0; i < n; i++) {
    const off = (i - n / 2) * 4.4, r: number[] = [dx ? dx * 47 : off, dz ? -45 + dz * 47 : -45 + off];
    let [x, z] = r;
    const push = (nx: number, nz: number) => { x = nx; z = nz; r.push(x, z); };
    push(x + dx * (16 + Math.abs(off) * .5), z + dz * (16 + Math.abs(off) * .5));
    const bend = off * 1.2;
    push(x + (dx ? dx * Math.abs(bend) : bend), z + (dz ? dz * Math.abs(bend) : bend));
    push(x + dx * (44 + 130 * random()), z + dz * (44 + 100 * random()));
    routes.push(r);
  }
  for (let i = 0; i < 90; i++) {
    let x = (random() - .5) * width * .94, z = (random() - .5) * depth * .92;
    const r = [x, z];
    for (let s = 0; s < 3; s++) { const a = Math.floor(random() * 8) * Math.PI / 4, l = 8 + random() * 46; x += Math.cos(a) * l; z += Math.sin(a) * l; r.push(x, z); }
    routes.push(r);
  }
  const trace = (c: CanvasRenderingContext2D, line: string, pad: string, wide: number) => {
    c.lineJoin = "round"; c.strokeStyle = line; c.lineWidth = wide;
    for (const r of routes) {
      c.beginPath(); for (let i = 0; i < r.length; i += 2) c.lineTo(X(r[i]), Z(r[i + 1])); c.stroke();
      c.fillStyle = pad; c.beginPath(); c.arc(X(r[r.length - 2]), Z(r[r.length - 1]), 4.6, 0, 7); c.fill();
    }
  };
  const holes: [number, number][] = [[-305, -195], [305, -195], [-305, 195], [305, 195], [-60, 195], [60, -195]];
  const map = texture(W, H, c => {
    c.fillStyle = "#0c2a21"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) { c.fillStyle = random() > .5 ? "#06180f22" : "#2c6a5016"; c.fillRect(random() * W, random() * H, 3 + random() * 20, 1); }
    trace(c, "#1f5a45", "#c69a4e", 3.2);
    c.fillStyle = "#c69a4e"; for (const [x, z] of holes) { c.beginPath(); c.arc(X(x), Z(z), 17, 0, 7); c.fill(); }
    c.strokeStyle = c.fillStyle = "#d9d6c4"; c.lineWidth = 2; c.font = "600 17px ui-monospace, Menlo, monospace"; c.textAlign = "left";
    for (const [x, z, w, d] of blocks) c.strokeRect(X(x - w) - 7, Z(z - d) - 7, w * 2 * k + 14, d * 2 * k + 14);
    [["U1  CORE", -46, 14], ["DIMM A1 A2 B1 B2", 158, 38], ["VRM", -212, -98], ["X16_1", -262, 104], ["X16_2", -262, 180], ["U7 BIOS", 64, 110], ["J4", 188, 176]].forEach(([t, x, z]) => c.fillText(String(t), X(Number(x)), Z(Number(z))));
    c.font = "800 38px ui-monospace, Menlo, monospace"; c.fillText("PROD-1", X(-40), Z(112)); c.font = "600 19px ui-monospace, Menlo, monospace"; c.fillText("REV 13.7   ACEDZN LAB   MADE LATE AT NIGHT", X(-40), Z(124));
    for (let i = 0; i < 70; i++) { c.font = "600 11px ui-monospace, monospace"; c.fillText("RCL"[i % 3] + (100 + i), random() * W, random() * H); }
  });
  const metal = texture(W / 2, H / 2, c => {
    c.scale(.5, .5); c.fillStyle = "#009a00"; c.fillRect(0, 0, W, H);
    trace(c, "#006a30", "#004cff", 3.2); c.fillStyle = "#004cff"; for (const [x, z] of holes) { c.beginPath(); c.arc(X(x), Z(z), 17, 0, 7); c.fill(); }
  }, true);
  const bump = texture(W, H, c => { c.fillStyle = "#777"; c.fillRect(0, 0, W, H); trace(c, "#a5a5a5", "#d8d8d8", 3.2); }, true);
  return new MeshPhysicalMaterial({ map, metalnessMap: metal, roughnessMap: metal, metalness: 1, roughness: .72, bumpMap: bump, bumpScale: .7, clearcoat: .5, clearcoatRoughness: .3, envMapIntensity: 1.1 });
}

function board(a: Assembly, pcb: Material) {
  const random = randomStream();
  a.at([0, 307, 0], [0, 0, 0], () => {
    a.shadow(0, 0, 780, 560, .8);
    // Anti-static mat, standoffs, then the board
    a.box([0, 1.5, 6], [860, 3, 500], "#25323a", 1);
    for (const x of [-305, 0, 305]) for (const z of [-195, 195]) a.cylinder([x, 5, z], 7, 6, gold, "metal", undefined, 7);
    a.box([0, 10.4, 0], [width, 3.4, depth], "#0a1f18", .8);
    a.add(new PlaneGeometry(width - 2, depth - 2), [0, 12.3, 0], "white", pcb, [-Math.PI / 2, 0, 0]);
    for (const x of [-305, 305]) for (const z of [-195, 195]) { a.cylinder([x, 14, z], 6.5, 3, steel, "metal"); a.box([x, 15.6, z], [9, .8, 1.6], black, 0, "metal", [0, x + z, 0]); }
    const y = deck;
    // Processor in its socket
    a.at([0, y, -45], [0, 0, 0], () => {
      a.box([0, 3, 0], [98, 6, 98], "#1d1a19", 2, "silk");
      for (const s of [-1, 1]) { a.box([0, 7, s * 45], [94, 4, 6], steel, 1.4, "metal"); a.box([s * 45, 7, 0], [6, 4, 94], steel, 1.4, "metal"); }
      a.box([0, 8, 0], [78, 5, 78], "#12301f", 1);
      a.box([0, 13, 0], [66, 6, 66], "#cfc8bd", 2.6, "metal");
      a.bar([52, 9, -40], [52, 9, 34], 1.8, steel, "metal"); a.bar([52, 9, 34], [58, 9, 40], 1.8, steel, "metal");
    });
    // Power stage: finned heatsink, chokes, capacitors
    a.at([-150, y, -140], [0, 0, 0], () => { a.box([0, 5, 0], [124, 10, 68], "#26282b", 1.5, "silk"); for (let i = 0; i < 13; i++) a.box([-57 + i * 9.5, 27, 0], [3, 38, 66], i % 2 ? "#33363a" : "#3b3f44", .8, "silk"); a.box([0, 47, 0], [30, 1.6, 66], gold, .5, "metal"); });
    for (let i = 0; i < 7; i++) { const x = -70 + i * 0, z = -178 + i * 21; if (z > -30) break; a.box([x, y + 7, z], [17, 14, 15], "#4b4a4c", 2, "silk"); a.box([x, y + 14.2, z], [9, .8, 8], "#2d2c2e", .3); }
    const cap = (x: number, z: number, r: number, h: number, sleeve: string) => {
      a.add(new LatheGeometry([[0, 0], [r, 0], [r, 2], [r * .9, 3.4], [r, 5], [r, h - 1.4], [r * .93, h]].map(([u, v]) => new Vector2(u, v)), 28), [x, y, z], sleeve, "silk");
      a.cylinder([x, y + h - .3, z], r * .88, 1, steel, "metal");
      for (const t of [0, 1.05, 2.1]) a.box([x, y + h + .3, z], [r * 1.5, .3, .8], "#5f5a55", 0, "metal", [0, t, 0]);
    };
    for (let i = 0; i < 6; i++) cap(-92 - (i % 2) * 19, -88 + Math.floor(i / 2) * 19, 7.4, 22 + (i % 2) * 4, i % 3 ? "#1b2b4a" : "#24201f");
    for (let i = 0; i < 5; i++) cap(114 + i * 17, 66, 6, 17, "#5a2116");
    cap(286, 90, 11, 32, "#1b2b4a"); cap(286, 122, 11, 32, "#1b2b4a");
    // Memory
    for (let i = 0; i < 4; i++) a.at([172 + i * 24, y, -62], [0, 0, 0], () => {
      a.box([0, 5, 0], [9, 10, 184], black, 1.2); for (const s of [-1, 1]) a.box([0, 9, s * 90], [9, 20, 8], "#c9beb0", 1.4);
      a.box([0, 20, 0], [2, 24, 172], "#0d2f22", .3); a.box([0, 24, 0], [7, 22, 170], i % 2 ? "#6c2015" : "#35393d", 1.6, "silk"); a.box([0, 34, 0], [7.4, 2, 120], gold, .6, "metal");
      for (let j = 0; j < 9; j++) a.box([3.8, 24, -72 + j * 18], [.8, 14, 3], black, .2);
    });
    // Back panel connectors
    a.at([-262, y, -120], [0, 0, 0], () => { a.box([0, 18, -28], [66, 36, 58], steel, 1.4, "metal"); a.box([0, 13, 32], [66, 26, 52], "#b1a79b", 1.4, "metal"); for (const z of [-40, -16]) a.box([-33.4, 18, z], [2, 20, 16], black, .5); for (const z of [22, 42]) a.box([-33.4, 13, z], [2, 7, 14], "#1f4e9a", .5); });
    // Expansion slots
    for (const z of [118, 158]) { a.box([-170, y + 5.5, z], [184, 11, 11], black, 1.4); a.box([-170, y + 11.4, z], [178, .6, 2.4], "#000", 0); a.box([-72, y + 8, z], [12, 14, 9], "#c9beb0", 1.4); for (let i = 0; i < 30; i++) a.box([-256 + i * 5.8, y + 11.6, z + 1.6], [1.6, .5, 1.4], gold, 0, "metal"); }
    // Chips, coin cell, crystals and hundreds of tiny parts
    a.box([92, y + 4, 128], [54, 8, 54], "#191718", 1.4); a.cylinder([72, y + 8.1, 108], 2.6, .5, "#4b4744");
    for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { a.box([66 + i * 4.3, y + 1.5, 128 + s * 29], [2, 1.6, 7], steel, 0, "metal"); a.box([92 + s * 29, y + 1.5, 102 + i * 4.3], [7, 1.6, 2], steel, 0, "metal"); }
    a.cylinder([24, y + 3, 168], 25, 5, black); a.cylinder([24, y + 6.4, 168], 21, 3.4, steel, "metal"); a.box([24, y + 8.2, 168], [14, .4, 2], "#6b655e", 0, "metal"); a.box([24, y + 8.2, 168], [2, .4, 14], "#6b655e", 0, "metal");
    a.box([228, y + 13, 142], [80, 26, 44], "#2a2d30", 2, "silk"); for (let i = 0; i < 6; i++) a.box([196 + i * 12.8, y + 26.4, 142], [8, .8, 32], black, .2);
    for (const [x, z] of [[130, 20], [136, 168]]) a.box([x, y + 3, z], [20, 6, 9], "#d4cabc", 2.8, "metal");
    for (let i = 0; i < 230; i++) {
      const x = (random() - .5) * 600, z = (random() - .5) * 380;
      if (heightAt(x / 1000, z / 1000) > .0131) continue;
      const turn = random() > .5 ? Math.PI / 2 : 0, big = random() > .86;
      a.at([x, y, z], [0, turn, 0], () => {
        if (big) { a.box([0, 2.4, 0], [12, 4, 9], "#1b1919", .6); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) a.box([-4.2 + k * 2.8, .8, s * 5.6], [1.2, .8, 3], steel, 0, "metal"); }
        else { a.box([0, 1, 0], [4.4, 1.9, 2.8], i % 3 ? "#8b6a45" : "#1c1a1a", .2); for (const s of [-1, 1]) a.box([s * 2.3, 1, 0], [1.1, 2.1, 2.9], steel, .2, "metal"); }
      });
    }
    // Loose screws and tweezers beside the board
    for (const [x, z, r] of [[372, 90, .4], [384, 132, 2], [360, 158, 1.1]]) a.at([x, 5, z], [Math.PI / 2, 0, r], () => { a.cylinder([0, 0, 0], 4, 14, gold, "metal"); a.cylinder([0, 7, 0], 7, 3, gold, "metal"); });
    a.at([-384, 5, 60], [0, .24, 0], () => { for (const s of [-1, 1]) a.box([s * 5, 2, 0], [5, 2, 150], steel, .9, "metal", [0, s * .07, 0]); });
  });
}

// A brass-headed mallet: turned faces, walnut handle, leather wrap.
function mallet() {
  const root = new Group(), body = new Group();
  root.add(body);
  const brass = new MeshStandardMaterial({ color: "#d39a4b", metalness: .95, roughness: .24, envMapIntensity: 1.6 });
  const rubber = new MeshPhysicalMaterial({ color: "#8c140d", roughness: .42, clearcoat: .4 });
  const wood = new MeshPhysicalMaterial({ color: "#6b3a1c", roughness: .42, clearcoat: .5, clearcoatRoughness: .25 });
  const wrap = new MeshStandardMaterial({ color: "#1f1512", roughness: .82 });
  const add = (g: Mesh["geometry"], m: Material, at: Point, rot: Point = [0, 0, 0]) => { const p = new Mesh(g, m); p.position.set(...at); p.rotation.set(...rot); p.castShadow = p.receiveShadow = true; body.add(p); return p; };
  const turned = (p: [number, number][], n = 48) => new LatheGeometry(p.map(([x, y]) => new Vector2(x, y)), n);
  // The face is at y = 0. Millimetres.
  add(turned([[0, 0], [20, 0], [23.5, 2], [24.5, 7], [23, 13], [0, 13]]), rubber, [0, 0, 0]);
  add(turned([[23, 12], [25, 13], [25, 17], [20, 20], [17.5, 26], [17.5, 44], [20, 50], [25, 53], [25, 57], [22, 60], [0, 61]]), brass, [0, 0, 0]);
  for (const y of [28, 42]) add(new TorusGeometry(17.7, 1, 8, 40), brass, [0, y, 0], front);
  add(turned([[9, 0], [8.4, 24], [7.6, 70], [9.4, 128], [11.4, 176], [9.6, 214], [5, 220], [0, 221]], 28), wood, [0, 35, 6], front);
  add(turned([[10.6, 96], [11.6, 132], [12.8, 176], [11.4, 200]], 28), wrap, [0, 35, 6], front);
  for (let i = 0; i < 12; i++) add(new TorusGeometry(11.3 + i * .1, .7, 6, 24), wrap, [0, 35, 106 + i * 8]);
  add(turned([[0, 0], [6, 0], [5, 4], [0, 5]], 6), brass, [0, 35, -16], [-Math.PI / 2, 0, 0]);
  body.scale.setScalar(.001);
  return { root, body, dispose() { body.children.forEach(p => (p as Mesh).geometry.dispose()); [brass, rubber, wood, wrap].forEach(m => m.dispose()); } };
}

export function squashStage(game: Squash) {
  const root = new Group();
  const swarm = insects(), paints = workshopMaterials(), pcb = boardFace(), owned: { dispose: () => void }[] = [swarm, pcb];
  for (const map of [pcb.map, pcb.metalnessMap, pcb.bumpMap]) owned.push(map!);
  const own = <T extends { dispose: () => void }>(item: T) => { owned.push(item); return item; };
  const kit = new Assembly(paints);
  board(kit, pcb);
  const set = kit.build();
  root.add(set);
  const tool = mallet();
  own(tool);
  root.add(tool.root);

  // The lid of the core carries a small live display.
  const lid = liveCanvas(256, 256);
  own(lid.map);
  const lidMat = own(new MeshBasicMaterial({ map: lid.map, toneMapped: false, transparent: true }));
  const face = new Mesh(own(new PlaneGeometry(.052, .052)), lidMat);
  face.position.set(core.x, benchTop + .0302, core.z);
  face.rotation.x = -Math.PI / 2;
  root.add(face);
  const halo = own(new MeshBasicMaterial({ color: "#5dffb0", transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: .5 }));
  const ring = new Mesh(own(new RingGeometry(.0465, .0485, 64)), halo);
  ring.position.set(core.x, benchTop + .0215, core.z); ring.rotation.x = -Math.PI / 2; root.add(ring);

  // Splats: glossy, domed drops around a cracked shell
  const goo = own(texture(256, 256, c => {
    const random = randomStream();
    c.fillStyle = "#fff"; c.translate(128, 128);
    c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, r = 40 + 15 * Math.sin(a * 5 + 1) + 10 * Math.sin(a * 9) + 6 * random(); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill();
    for (let i = 0; i < 34; i++) { const a = random() * 6.283, d = 55 + random() ** 1.6 * 66, r = 1.5 + random() * 6 * (1.5 - d / 121); c.beginPath(); c.ellipse(Math.cos(a) * d, Math.sin(a) * d, r * 1.9, r, a, 0, 7); c.fill(); }
  }));
  const splatGeometry = own(new CircleGeometry(.5, 24));
  const splats = Array.from({ length: 14 }, () => {
    const material = own(new MeshPhysicalMaterial({ color: "#5c6b12", alphaMap: goo, transparent: true, roughness: .12, clearcoat: 1, depthWrite: false, bumpMap: goo, bumpScale: 2, polygonOffset: true, polygonOffsetFactor: -4 }));
    const item = new Mesh(splatGeometry, material);
    item.rotation.x = -Math.PI / 2; item.visible = false; item.receiveShadow = true;
    root.add(item);
    return { item, material, age: 99 };
  });
  let splat = 0;

  const count = 150, bits = own(new InstancedMesh(own(new SphereGeometry(1, 8, 6)), own(new MeshPhysicalMaterial({ roughness: .2, clearcoat: 1 })), count));
  bits.frustumCulled = false; bits.castShadow = true;
  const drops = Array.from({ length: count }, () => ({ x: 0, y: -1, z: 0, vx: 0, vy: 0, vz: 0, r: 0, life: 0, stretch: 1 }));
  const plain = new Color("#5c6b12");
  for (let i = 0; i < count; i++) bits.setColorAt(i, plain);
  root.add(bits);
  let drop = 0;
  const shock = own(new MeshBasicMaterial({ color: "#ffd9a0", transparent: true, blending: AdditiveBlending, depthWrite: false }));
  const wave = new Mesh(own(new RingGeometry(.86, 1, 72)), shock);
  wave.rotation.x = -Math.PI / 2; wave.visible = false; root.add(wave);
  let waveAge = 9, waveSize = .05;

  const pool = new Map<number, { insect: Insect; kind: Species; y: number; pitch: number }>();
  const corpses: { insect: Insect; age: number; y: number }[] = [];
  const guts: Record<Species, string> = { scarab: "#5a6b10", runner: "#7a3d0c", rhino: "#4d4a18", ghost: "#4aa6d8", gold: "#c88a10", stag: "#6b1208" };
  const dummy = new Object3D(), point = new Vector3(), tint = new Color();
  const swing = { down: -1, x: 0, z: .12, tx: 0, tz: .12, hit: true, y: .07, tilt: 0 };
  let shake = 0, painted = -1, flash = 0;

  function dress(item: { insect: Insect }, x: number, y: number, z: number, size: number, heading: number) {
    item.insect.root.position.set(x, y, z);
    item.insect.root.rotation.set(0, heading, 0);
    item.insect.root.scale.setScalar(size);
  }
  function burst(x: number, z: number, kind: Species, dead: boolean) {
    const y = benchTop + heightAt(x, z), big = kind === "stag" ? 2 : 1;
    tint.set(dead ? guts[kind] : "#ffd28a");
    for (let i = 0; i < (dead ? 22 : 9) * big; i++) {
      const d = drops[drop], a = Math.random() * 6.283, v = (.08 + Math.random() * .34) * big ** .5;
      Object.assign(d, { x, y: y + .012, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: .15 + Math.random() * .5, r: dead ? .0011 + Math.random() * .0026 * big : .0009, life: dead ? .9 : .35, stretch: dead ? 1 : 4 });
      bits.setColorAt(drop, tint);
      drop = (drop + 1) % count;
    }
    bits.instanceColor!.needsUpdate = true;
    if (!dead) return;
    const s = splats[splat];
    splat = (splat + 1) % splats.length;
    s.age = 0; s.item.visible = true; s.item.position.set(x, y + .0012 + splat * .00006, z); s.item.rotation.z = Math.random() * 6.3;
    s.item.scale.setScalar((kind === "stag" ? .26 : .1) * (.85 + Math.random() * .4)); s.material.color.set(guts[kind]);
  }

  return {
    root,
    // Where the ray meets the board.
    aim(ray: Raycaster) {
      root.updateWorldMatrix(true, false);
      const high = root.localToWorld(point.set(0, benchTop + .014, 0)).y, { origin, direction } = ray.ray;
      if (direction.y > -.02) return;
      root.worldToLocal(point.copy(origin).addScaledVector(direction, (high - origin.y) / direction.y));
      game.aim.x = clamp(point.x, -.46, .46);
      game.aim.z = clamp(point.z, -.22, .28);
    },
    swing() {
      if (swing.down >= 0 && swing.down < .1) return;
      Object.assign(swing, { down: 0, hit: false, tx: game.aim.x, tz: game.aim.z });
    },
    render(t: number, dt: number, still: boolean, out: Outing, aspect: number) {
      if (swing.down >= 0) {
        swing.down += dt;
        if (!swing.hit && swing.down > .065) {
          swing.hit = true;
          game.slam(swing.tx, swing.tz);
        }
        if (swing.down > .3) swing.down = -1;
      }
      game.step(dt);
      for (const hit of game.hits.splice(0)) {
        if (hit.kind) burst(hit.x, hit.z, hit.kind, !!hit.dead);
        else {
          shake = Math.max(shake, hit.power ? 1 : .32);
          waveAge = 0; waveSize = hit.power ? .2 : .055;
          wave.position.set(hit.x, benchTop + heightAt(hit.x, hit.z) + .003, hit.z);
          shock.color.set(hit.power ? "#ff8a3c" : "#ffd9a0");
        }
        if (hit.dead) {
          // Keep the shell where it fell, flattened.
          for (const [id, item] of pool) if (item.kind === hit.kind && !game.bugs.some(bug => bug.id === id) && Math.hypot(item.insect.root.position.x - hit.x, item.insect.root.position.z - hit.z) < .04) { pool.delete(id); corpses.push({ insect: item.insect, age: 0, y: item.y }); break; }
        }
      }

      const alive = new Set<number>();
      for (const bug of game.bugs) {
        alive.add(bug.id);
        let item = pool.get(bug.id);
        if (!item) { item = { insect: swarm.make(bug.kind), kind: bug.kind, y: heightAt(bug.x, bug.z), pitch: 0 }; pool.set(bug.id, item); root.add(item.insect.root); }
        pose(bug, item, dt, t);
      }
      for (const [id, item] of pool) if (!alive.has(id)) { item.insect.root.removeFromParent(); item.insect.dispose(); pool.delete(id); }
      for (let i = corpses.length - 1; i >= 0; i--) {
        const dead = corpses[i], { root: body, skin } = dead.insect;
        dead.age += dt;
        const size = body.scale.x;
        body.scale.set(size, size * .16, size);
        if (dead.age < 5 && corpses.length < 15) continue;
        skin.transparent = true; body.position.y -= dt * .006; body.scale.multiplyScalar(1 - dt * 3);
        if (dead.age > 6) { body.removeFromParent(); dead.insect.dispose(); corpses.splice(i, 1); }
      }

      drops.forEach((d, i) => {
        if (d.life > 0) {
          d.life -= dt; d.vy -= 2.6 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
          const low = benchTop + heightAt(d.x, d.z);
          if (d.y < low) { d.y = low; d.vx *= .1; d.vz *= .1; d.vy = 0; }
        }
        dummy.position.set(d.x, d.y, d.z);
        dummy.scale.set(d.r, d.r * (d.stretch > 1 ? 1 : .8), d.r * d.stretch).multiplyScalar(clamp(d.life * 5, 0, 1));
        if (d.life > 0 && d.stretch > 1) dummy.lookAt(point.set(d.x + d.vx, d.y + d.vy, d.z + d.vz)); else dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        bits.setMatrixAt(i, dummy.matrix);
      });
      bits.instanceMatrix.needsUpdate = true;
      for (const s of splats) { s.age += dt; s.material.opacity = 1 - smoothstep(s.age, 5, 8); s.item.visible = s.age < 8; }
      waveAge += dt;
      wave.visible = waveAge < .4;
      wave.scale.setScalar(.012 + waveSize * (1 - (1 - Math.min(1, waveAge / .4)) ** 3));
      shock.opacity = .8 * (1 - smoothstep(waveAge, 0, .4));

      // The mallet follows the pointer, winds up and drops.
      const k = still ? 1 : 1 - Math.exp(-26 * dt), striking = swing.down >= 0 && swing.down < .14;
      swing.x = lerp(swing.x, striking ? swing.tx : game.aim.x, striking ? 1 - Math.exp(-60 * dt) : k);
      swing.z = lerp(swing.z, striking ? swing.tz : game.aim.z, striking ? 1 - Math.exp(-60 * dt) : k);
      const ground = heightAt(swing.x, swing.z), hot = game.charge >= hotfixAt;
      const down = swing.down < 0 ? 0 : swing.down < .065 ? (swing.down / .065) ** 2 : swing.down < .12 ? 1 : 1 - smoothstep(swing.down, .12, .3);
      swing.y = lerp(.062 + (still ? 0 : .004 * Math.sin(t * 2.4)), .001, down);
      tool.root.position.set(swing.x, benchTop + ground + swing.y, swing.z);
      tool.root.rotation.set(lerp(.5, 0, down), clamp(-swing.x * .9, -.5, .5), 0, "YXZ");
      tool.root.visible = game.phase !== "ready";
      if (hot) tool.root.scale.setScalar(1.12 + .04 * Math.sin(t * 14)); else tool.root.scale.setScalar(1);

      flash = game.health <= 2 && game.phase === "wave" ? .5 + .5 * Math.sin(t * 6) : damp(flash, 0, 5, dt);
      const hurt = game.health / fullCore;
      tint.setHSL(lerp(.01, .42, hurt), 1, .62);
      halo.color.copy(tint);
      halo.opacity = .55 + .35 * Math.sin(t * 3);
      out.glow.copy(tint);
      out.glowPower = 1.1 + 1.4 * flash + (hot ? .8 : 0);
      out.light = 1;
      out.mood.setRGB(1 + .1 * flash, 1 - .16 * flash, 1 - .2 * flash);
      if (t - painted > .08 || t < painted) {
        painted = t;
        const { c } = lid, color = "#" + tint.getHexString();
        c.clearRect(0, 0, 256, 256);
        c.fillStyle = "#07130ff0"; c.beginPath(); c.roundRect(6, 6, 244, 244, 18); c.fill();
        c.fillStyle = c.strokeStyle = color; c.textAlign = "center"; c.font = "800 58px ui-monospace, Menlo, monospace"; c.fillText("PROD", 128, 84);
        for (let i = 0; i < fullCore; i++) { c.globalAlpha = i < game.health ? 1 : .16; c.fillRect(28 + i * 41, 176, 34, 44); }
        c.globalAlpha = 1; c.lineWidth = 5; c.beginPath();
        for (let x = 24; x <= 232; x += 4) { const beat = ((x / 208 - t * .7) % 1 + 1) % 1; c.lineTo(x, 132 - (beat < .08 ? 30 * Math.sin(beat / .08 * Math.PI) : beat < .14 ? -12 : 0) * (hurt || .05)); }
        c.stroke();
        lid.map.needsUpdate = true;
      }

      // Lean over the bench. Tall screens step back and widen the lens.
      shake = damp(shake, 0, 9, dt);
      const tall = clamp(1.42 / aspect, 1, 3), step = 1 + .24 * (tall - 1), q = still ? 0 : shake * .006;
      out.fov = 2 * Math.atan(Math.tan(.31) * tall / step) * 180 / Math.PI;
      out.look.set(swing.x * .05 + q * Math.sin(t * 91), benchTop + .01, .018 + q * Math.sin(t * 77 + 1));
      out.eye.set(swing.x * .09, benchTop + .62 * step, .018 + .53 * step);
      root.localToWorld(out.look);
      root.localToWorld(out.eye);
    },
    dispose() {
      for (const { insect } of [...pool.values(), ...corpses]) insect.dispose();
      const maps = new Set<Texture>();
      set.children.forEach(part => { (part as Mesh).geometry.dispose(); });
      for (const paint of Object.values(paints)) if (typeof paint !== "function") { if (paint.map) maps.add(paint.map); paint.dispose(); }
      maps.forEach(map => map.dispose());
      owned.forEach(item => item.dispose());
    },
  };

  function pose(bug: Bug, item: { insect: Insect; kind: Species; y: number; pitch: number }, dt: number, t: number) {
    // Feel the ground under the whole body. The legs reach the highest point
    // near the middle, and the body tips towards whatever the nose is climbing.
    const fx = Math.sin(bug.heading), fz = Math.cos(bug.heading), half = bug.size * .5, wide = bug.size * .3;
    const under = (along: number, side: number) => heightAt(bug.x + fx * along * half + fz * side * wide, bug.z + fz * along * half - fx * side * wide);
    const row = (along: number) => Math.max(under(along, 0), under(along, 1), under(along, -1));
    const nose = Math.max(row(1.1), row(.6)), middle = row(0), tail = Math.max(row(-1), row(-.55));
    const slope = clamp(Math.atan2(nose - tail, bug.size), -.75, .75);
    // High enough that neither end dips into what it stands on.
    const reach = Math.sin(slope) * half, tall = Math.max(middle, nose - reach, tail + reach);
    item.y = damp(item.y, tall, tall > item.y ? 26 : 9, dt);
    item.pitch = damp(item.pitch, slope, 13, dt);
    dress(item, bug.x, benchTop + item.y, bug.z, bug.size * smoothstep(bug.age, 0, .3), bug.heading);
    item.insect.root.rotation.set(-item.pitch, bug.heading, bug.hurt * .3 * Math.sin(t * 50), "YXZ");
    item.insect.walk(bug.stride, bug.stun ? 0 : 1);
    const { skin, limbs } = item.insect;
    skin.emissive.set(bug.hurt ? "#ff5a22" : bug.kind === "gold" ? "#7a4a00" : "#000000");
    skin.emissiveIntensity = bug.hurt || .35;
    if (bug.kind === "ghost") skin.opacity = limbs.opacity = .85 * bug.fade * (1 - .75 * Math.min(1, bug.scared / .42));
  }
}
export type SquashStage = ReturnType<typeof squashStage>;
