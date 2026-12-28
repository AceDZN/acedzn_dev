import { BufferGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, PlaneGeometry, ShaderMaterial, Shape, Vector2, type Matrix4 } from "three";
import { type Block, type Hazard, bumps, hazards, type Level, perches, ramps, rivers } from "./course";
import { Kit, nearby, placed, repeat, type Sheet } from "./kit";
import { heat, type Finishes } from "./materials";
import { drift, poseOf, type Pose } from "./physics";
import { graphite, hazard as stripes, label, slabGeometry } from "./props";
import { boulder } from "./space";
import { flow } from "./street";
import { wagon } from "./metro";
import { column } from "./volcano";

// Everything that stands, swings, slides or blows in his way. Each model fills
// exactly the shape that physics.ts tests against, so a near miss is a miss.

// A six-sided column of basalt with eased edges, its top at 0.
export function hexagon(r: number, high: number) {
  const shape = new Shape(Array.from({ length: 6 }, (_, i) => new Vector2(Math.cos(i * Math.PI / 3) * (r - .03), Math.sin(i * Math.PI / 3) * (r - .03))));
  return new ExtrudeGeometry(shape, { depth: high - .06, bevelThickness: .03, bevelSize: .03, bevelSegments: 1 }).rotateX(-Math.PI / 2).translate(0, .03 - high, 0) as BufferGeometry;
}

// Falling melt or steam on a flat sheet. power is 0 to 1.
export function curtain(w: number, h: number, steam = false) {
  const uniforms = { ...heat, uPower: { value: 1 }, uSize: { value: new Vector2(w, h) } };
  const mesh = new Mesh(new PlaneGeometry(w, h, 1, 1), new ShaderMaterial({ uniforms, side: DoubleSide, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 vUv; varying vec3 vAt; void main() { vUv = uv; vAt = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.); }",
    fragmentShader: `${flow} uniform float uPower; uniform vec2 uSize; void main() {
      vec2 p = vUv * uSize; float edge = min(vUv.x, 1. - vUv.x) * uSize.x;
      ${steam ? `
      float n = cloud(vec2(p.x * 1.6 - uTime * 3., p.y * 1.7 - uTime * 6.)), m = cloud(vec2(p.x * 4., p.y * 3.4 - uTime * 9.));
      float a = smoothstep(.22, .62, n * .7 + m * .4) * smoothstep(.05, .75, edge + (n - .5) * .7) * smoothstep(1., .45, vUv.y + (m - .5) * .5) * smoothstep(0., .12, vUv.y) * uPower; gl_FragColor = vec4(mix(vec3(.3, .33, .34), vec3(.8, .8, .77), m * .6 + n * .4), a * .46);` : `
      float n = cloud(vec2(p.x * 2.2, p.y * .7 + uTime * 3.4)), m = cloud(vec2(p.x * 6., p.y * 1.4 + uTime * 5.));
      float thread = smoothstep(.5, .72, cloud(vec2(p.x * 3., 4.))), body = smoothstep(0., .35, edge + (n - .5) * .5) * smoothstep(1. - uPower * 1.15, 1.1 - uPower, m * .6 + n * .5);
      gl_FragColor = vec4(melt(.2 + .42 * n + .2 * m - .16 * smoothstep(.5, .7, cloud(vec2(p.x * 1.5 + 9., p.y * .5 + uTime * 2.2)))) * uFlicker * .8, max(body, thread * step(.01, uPower) * .8 * smoothstep(0., .3, edge)));`}
    }` }));
  mesh.renderOrder = 3;
  return { mesh, power(value: number) { uniforms.uPower.value = value; mesh.visible = value > .01; } };
}

const chain = (k: Kit, from: number, to: number) => { k.rod("steel", [0, from, 0], [0, to, 0], .035, { color: "#59626a", sides: 6 }); for (let y = from; y < to; y += .5) k.box("steel", [0, y, 0], [.1, .16, .07], { r: .02, color: "#6a737a" }); };

// Things to run around or climb. The origin is the middle of the top.
export function solid(k: Kit, { kind, size: [w, d], wall }: Block, i: number) {
  const y = -wall / 2;
  if (kind === "box") {
    k.box("wood", [0, y, 0], [w - .06, wall - .04, d - .06], { r: .012, grain: 0, color: "#b08a5c" });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box("wood", [a * (w / 2 - .06), y, b * (d / 2 - .06)], [.12, wall, .12], { r: .012, grain: 1, color: "#8c6a42" });
    for (const s of [-1, 1]) for (const h of [-.07, -wall + .07]) k.box("wood", [0, h, s * (d / 2 - .05)], [w, .13, .1], { r: .012, grain: 0, color: "#8c6a42" });
    k.print([0, y, d / 2 - .02], [w * .6, wall * .4], [240, 130], label("HEAVY", "go around", "#c9b083", "#5a2c18"));
  } else if (kind === "vent") {
    k.box("steel", [0, y, 0], [w, wall, d], { r: .06, soft: 3, color: "#c9ccc6" });
    for (let n = 0; n < 4; n++) for (const s of [-1, 1]) k.box("steel", [0, -wall * (.24 + n * .16), s * (d / 2 + .002)], [w - .3, .05, .03], { r: .008, color: "#4a5056" });
    k.drum("steel", [0, .006, 0], Math.min(w, d) * .36, .03, { color: "#2b2f34", sides: 24 }); for (let n = 0; n < 3; n++) k.box("steel", [0, .024, 0], [Math.min(w, d) * .68, .012, .07], { r: 0, turn: [0, n * Math.PI / 3, 0], color: "#8b9298" });
    k.print([0, -wall + .1, d / 2 + .012], [w - .1, .14], [500, 32], stripes);
  } else if (kind === "gate") {
    for (const s of [-1, 0, 1]) { k.box("steel", [s * (w / 2 - .11), y, 0], [.22, wall, d], { r: .05, soft: 2, color: "#aeb6b8" }); k.box("led", [s * (w / 2 - .11), -.1, d / 2 + .004], [.1, .05, .012], { r: 0, color: "#ff3a1c" }); }
    for (const s of [-1, 1]) k.box("gloss", [s * w / 4, y - .02, 0], [w / 2 - .2, wall - .2, .08], { r: .03, soft: 2, color: "#b3402b" });
    k.box("steel", [0, -.04, 0], [w, .08, d], { r: .03, soft: 2, color: "#8b9298" });
  } else if (kind === "bench") {
    for (const z of [-.18, 0, .18]) k.box("wood", [0, -.04, z], [w, .08, .16], { r: .02, grain: 0, color: "#a9713f" }); for (const s of [-1, 1]) k.box("steel", [s * (w / 2 - .2), y - .04, 0], [.08, wall - .08, d - .1], { r: .02, color: graphite });
  } else { const rock = boulder(700 + i); rock.scale(w / 1.7, wall * .62, d / 1.7); k.add("stone", rock, [0, -wall * .58, 0], { color: "#8a7f80" }); }
  return k.build();
}

// The back half of a delivery van that went in nose first and settled flat: a
// roof to stand on, just above the melt.
function minibus(k: Kit, w: number, d: number) {
  k.box("gloss", [0, -1.1, 0], [w, 2.2, d], { r: .14, soft: 4, color: "#d8d4ca" });
  for (let z = -d / 2 + .24; z < d / 2 - .1; z += .25) k.box("gloss", [0, .002, z], [w - .36, .02, .08], { r: .008, color: "#c4c0b6" });
  for (const s of [-1, 1]) {
    k.box("steel", [s * (w / 2 - .12), .035, 0], [.04, .05, d - .3], { r: .012, color: graphite }); k.box("gloss", [s * w / 2, -.42, 0], [.03, .44, d - .4], { r: .06, soft: 2, color: "#14181b" });
    k.box("gloss", [s * w * .23, -.44, d / 2], [w * .38, .46, .03], { r: .06, soft: 2, color: "#14181b" }); k.box("led", [s * (w / 2 - .14), -.82, d / 2 + .004], [.12, .2, .03], { r: .02, color: "#ff3a1c" });
    k.box("gloss", [s * w * .23, -.44, -d / 2], [w * .38, .46, .03], { r: .06, soft: 2, color: "#14181b" });
  }
  k.box("steel", [0, -.9, d / 2 + .004], [.016, 1.2, .012], { r: 0, color: "#4a4843" }); k.print([0, -.86, d / 2 + .02], [.5, .13], [160, 40], label("LAVA 2", "", "#e8d9a4"));
  return k.build();
}

type Piece = { root: Group; spin?: Group; sheets?: ReturnType<typeof curtain>[] };
function build(k: Kit, one: Hazard, i: number): Piece {
  const root = new Group(), { size: [w, h, d], drop = 4 } = one;
  const done = (): Piece => { root.add(k.build()); return { root }; };
  switch (one.kind) {
    case "bar": case "cable": case "signal": {
      const r = h / 2, red = one.kind === "cable" ? "#c23a22" : "#d99a2b";
      k.rod("steel", [-w / 2, 0, 0], [w / 2, 0, 0], r, { color: "#dcd6c8", sides: 14 });
      for (let x = -w / 2 + .3; x < w / 2; x += .9) k.rod("steel", [x, 0, 0], [x + .42, 0, 0], r + .008, { color: red, sides: 14 });
      if (one.kind === "bar") for (const s of [-1, 1]) { k.box("steel", [s * (w / 2 - .12), 0, 0], [.2, .56, .5], { r: .03, soft: 2, color: "#39444c" }); k.rod("steel", [s * (w / 2 - .12), 0, 0], [s * (w / 2 - .12), 4.4, 0], .03, { color: graphite }); }
      if (one.kind === "cable") for (const s of [-1, 1]) for (const x of [2, 5, 8.2]) { k.box("led", [s * x, r + .06, 0], [.14, .1, .14], { r: .03, color: "#ff5a1a" }); if (x > 5) k.box("steel", [s * x, -.5, 0], [.3, 1.4, .3], { r: .04, soft: 2, color: "#39444c" }); }
      if (one.kind === "signal") for (const s of [-1, 1]) { k.box("steel", [s * 3.3, .5, 0], [.3, 7, .3], { r: .03, color: "#454d54" }); k.box("gloss", [s * 2.2, -.52, 0], [.42, .8, .26], { r: .06, soft: 2, color: "#17181b" }); k.ball("led", [s * 2.2, -.36, .13], .1, { color: "#ff2a12" }); k.ball("gloss", [s * 2.2, -.66, .13], .1, { color: "#123a1c" }); }
      return done();
    }
    case "crate": chain(k, h / 2, drop); solidBox(k, w, h, d); return done();
    case "ball":
      k.ball("steel", [0, 0, 0], w / 2, { color: "#3c444b" }); k.ring("steel", [0, 0, 0], w / 2 - .02, .05, { turn: [Math.PI / 2, 0, 0], color: "#d99a2b" }); k.drum("steel", [0, h / 2, 0], .16, .3, { color: "#d99a2b" }); chain(k, h / 2, drop); return done();
    case "express": root.add(wagon(k, w, d, h - .25, 7)); root.children[0].position.y = h / 2; root.children[0].rotation.y = Math.PI; return { root };
    case "sign": {
      k.box("steel", [0, 0, 0], [w, h, d - .1], { r: .06, soft: 2, color: "#20272c" });
      k.print([0, .2, d / 2 - .04], [w - .16, h * .5], [300, 220], label(["NO EXIT", "MIND", "WAY OUT", "PLATFORM"][i % 4], ["other side", "your head", "not here", "of lava"][i % 4], ["#e2a91f", "#d8ded8"][i % 2], "#17181a"));
      k.print([0, -h / 2 + .24, d / 2 - .04], [w - .16, .2], [500, 32], stripes); for (const s of [-1, 1]) k.box("led", [s * (w / 2 - .12), h / 2 - .14, d / 2 - .03], [.12, .12, .04], { r: .02, color: "#ff5a1a" });
      for (const s of [-1, 1]) k.rod("steel", [s * w * .3, h / 2, 0], [s * w * .3, h / 2 + 2.6, 0], .05, { color: "#454d54" }); return done();
    }
    case "jet": {
      const sheets = [0, 1, 2].map(n => { const one = curtain(w, h + .5, true); one.mesh.position.set(0, .1, (n - 1) * d * .34); one.mesh.rotation.y = (n - 1) * .3; root.add(one.mesh); return one; });
      k.drum("steel", [0, -h / 2 - .1, 0], .16, .34, { color: "#b3402b" }); for (const s of [-1, 1]) k.drum("alloy", [s * .6, -h / 2 - .12, 0], .09, .2); k.ring("steel", [0, -1.22, 0], .46, .06, { color: "#b3402b" }); root.add(k.build()); return { root, sheets };
    }
    case "arm":
      k.box("steel", [0, 0, 0], [w, h, d], { r: .1, soft: 3, color: "#d99a2b" }); for (let x = -w / 2 + .5; x < w / 2 - .2; x += 1) k.box("steel", [x, 0, 0], [.36, h + .012, d + .012], { r: .1, soft: 3, color: "#1d1f22" });
      k.drum("steel", [0, -.1, 0], .5, h + .5, { color: "#39444c", ease: .05 }); for (const s of [-1, 1]) k.box("led", [s * (w / 2 - .05), 0, 0], [.12, h * .6, d * .6], { r: .03, color: "#ff4a18" }); return done();
    case "roll": { const spin = new Group(), rock = boulder(720 + i); rock.scale(w / 1.8, w / 1.8, w / 1.8); k.add("stone", rock, [0, 0, 0], { color: "#6f5a58" }); spin.add(k.build()); root.add(spin); return { root, spin }; }
    case "fall": {
      const high = 9, sheets = [-.3, .3].map(z => { const one = curtain(w, high); one.mesh.position.set(0, high / 2 - h / 2 - .4, z * d); root.add(one.mesh); return one; });
      k.add("stone", slabGeometry(w + 3, 3, 1.4, 90 + i), [0, high - h / 2 + 1, 0], { color: "#4c4348" }); for (const s of [-1, 1]) k.add("stone", hexagon(.9, 16), [s * (w / 2 + 1.4), high - h / 2 + .6, -.3], { color: "#4c4348" }); root.add(k.build()); return { root, sheets };
    }
    case "arch":
      for (let x = -w / 2; x < w / 2; x += .8) k.add("stone", hexagon(h * .62, .82), [x + .8, 0, 0], { turn: [0, 0, -Math.PI / 2], color: ["#7d7076", "#6d6268", "#887a7c"][Math.floor(x * 7 + 99) % 3] }); for (const s of [-1, 1]) k.add("stone", hexagon(.8, 4), [s * w / 2, 1, 0], { color: "#5d5358" }); return done();
    case "die":
      k.box("plastic", [0, 0, 0], [w, h, d], { r: .2, soft: 4, color: i % 2 ? "#e8452c" : "#f0ead8" }); for (const [x, y] of [[-.4, -.4], [.4, .4], [0, 0], [-.4, .4], [.4, -.4]]) for (const s of [-1, 1]) { k.ball("rubber", [x, y, s * (d / 2 - .06)], .1, { color: "#17131f" }); if (x === y) k.ball("rubber", [x, s * (h / 2 - .06), y], .1, { color: "#17131f" }); } return done();
    default: return done();
  }
  function solidBox(kit: Kit, a: number, b: number, c: number) { kit.at([0, b / 2, 0], [0, 0, 0], () => { kit.box("wood", [0, -b / 2, 0], [a, b, c], { r: .02, grain: 0, color: "#b08a5c" }); for (const s of [-1, 1]) for (const y of [-.08, -b + .08]) kit.box("steel", [0, y, s * c / 2], [a + .02, .1, .04], { r: .01, color: "#39444c" }); kit.print([0, -b / 2, c / 2 + .012], [a * .7, .3], [240, 130], label("1000 KG", "swinging", "#c9b083", "#5a2c18")); }); }
}

export function obstacleField(finishes: Finishes, sheet: Sheet) {
  const root = new Group(), pose: Pose = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, on: true, warn: 0 };
  const pieces = hazards.map((one, i) => { const piece = build(new Kit(finishes, sheet, 900 + i, one.level === 5 ? 3 : 1.6, { plastic: one.level === 5 ? "plastic" : "steel", rubber: "steel", alloy: "steel" }), one, i); root.add(piece.root); return { one, ...piece }; });

  // Rocks and wrecks the rides bump into.
  const at = (level: Level) => perches.filter(one => one.level === level && one.bump);
  const crowd: Group[] = [], fold = { alloy: "steel", plastic: "steel", rubber: "steel", gloss: "steel" } as const;
  crowd.push(repeat(minibus(new Kit(finishes, sheet, 980, 2, fold), 1.84, 1.74), at(2).map(({ at: [x, top, z] }) => placed([x, top, z], [0, x % .06, 0])), ["#ffffff", "#9fc4cf", "#d9a48c", "#c9cf9a"]));
  crowd.push(repeat(column(new Kit(finishes, sheet, 984, 2.4), 2.1, 1.4), at(4).map(({ at: [x, top, z] }) => placed([x, top, z], [0, x, 0])), ["#d8c4c0", "#c0b0b4", "#e6cfc4"]));
  root.add(...crowd);
  const stray = new Kit(finishes, sheet, 990, 2); stray.add("stone", boulder(847)); const meteor = stray.build();
  const meteors = bumps.filter(({ level }) => level === 5).map(one => { const group = meteor.clone(); group.scale.setScalar(one.r * 1.12); root.add(group); return { one, group }; });

  // Ramps, and the edges of each way.
  const k = new Kit(finishes, sheet, 995, 2.2, fold);
  for (const { x, s, width, length, rise, level } of ramps) {
    const h = length / 2, stone = level === 4;
    k.at([x, .2, -s - h], [0, -Math.PI / 2, 0], () => k.hull(stone ? "stone" : "steel", [[h, 0], [-h, rise], [-h + .5, -.6], [h, -.6]], width, [0, 0, 0], { r: .03, bevel: .04, color: stone ? "#a08a80" : "#c98f2a" }));
    for (const n of [.2, .5, .8]) for (const side of [-1, 1]) k.box("led", [x + side * width * .2, .24 + rise * n, -s - length * n], [width * .42, .02, .16], { r: 0, turn: [Math.atan(rise / length), side * .6, 0], color: "#ffb02e" });
  }
  const guard = new Kit(finishes, sheet, 996, 2, fold), buoy = new Kit(finishes, sheet, 998, 3), rail: Matrix4[] = [], buoys: Matrix4[] = [];
  guard.at([0, 0, 0], [0, 0, 0], () => guard.hull("stone", [[-.34, -.6], [.34, -.6], [.3, .1], [.12, .4], [.09, .95], [-.09, .95], [-.12, .4], [-.3, .1]], 2.9, [0, 0, 0], { r: .02, bevel: .03, color: "#b8afa4" })); guard.print([.1, .72, 0], [2.6, .16], [500, 32], stripes, { turn: [0, Math.PI / 2, 0] }); guard.print([-.1, .72, 0], [2.6, .16], [500, 32], stripes, { turn: [0, -Math.PI / 2, 0] });
  buoy.ball("led", [0, 0, 0], .16, { color: "#ffb45a" }); buoy.ring("alloy", [0, 0, 0], .3, .04, { turn: [Math.PI / 2, 0, 0], color: "#c9b8ff" });
  for (const { from, to, half, level } of rivers) for (const side of [-1, 1]) for (let s = from; s < to; s += level === 5 ? 3.4 : 3) (level === 2 ? rail : level === 5 ? buoys : []).push(placed([side * (half + (level === 2 ? .3 : .2)), level === 5 ? 2 : 0, -s - 1.5], [0, 0, 0]));
  const edges = [repeat(guard.build(), rail), repeat(buoy.build(false), buoys)]; crowd.push(...edges); root.add(...edges, k.build());

  return {
    root,
    update(t: number, s: number, level: Level) {
      for (const row of crowd) nearby(row, 12 - s, -s - 95);
      for (const { one, group } of meteors) { group.visible = level === 5 && Math.abs(-one.z - s) < 95; if (group.visible) { group.position.set(drift(one, t), 2, one.z); group.rotation.set(t * .2 + one.z, t * .31, one.x); } }
      for (const { one, root: group, spin, sheets } of pieces) {
        const p = poseOf(one, t, pose), away = s + p.z;
        group.visible = (level < 3 ? one.level < 3 : one.level === level) && away < 14 + one.size[2] / 2 && away > -100 && (one.move !== "rush" || p.on); if (!group.visible) continue;
        group.position.set(p.x, p.y, p.z); group.rotation.y = p.yaw;
        if (one.move === "swing") group.rotation.z = Math.asin(Math.max(-1, Math.min(1, (p.x - one.at[0]) / (one.drop ?? 4))));
        if (one.kind === "die") group.rotation.set(t * 1.6, 0, .5); if (spin) spin.rotation.z = -(p.x - one.at[0]) / (one.size[0] / 2);
        sheets?.forEach(sheet => sheet.power(p.on ? 1 : p.warn * .3));
      }
    },
  };
}
