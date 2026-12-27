import { AdditiveBlending, DoubleSide, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Euler, Vector3, ShaderMaterial } from "three";
import { bumps, marks } from "./course";
import { bookshelf, flightCase, slab } from "./furniture";
import { workshop } from "./extras";
import { Kit, nearby, placed, repeat, type Paint, type Sheet, type V3 } from "./kit";
import type { Finishes } from "./materials";
import { graphite, hazard, label, slabGeometry, stickyNote } from "./props";
import { context, stream, texture } from "./textures";

// Level 1: the lab, a flooded server corridor, the kitchen and the stacks.
const X = 4.3, H = 5.5, back = 5, end = -marks.street + .4;
const long = back - end;

const serverFront: Paint = (c, w, h) => {
  c.fillStyle = "#0d0f12"; c.fillRect(0, 0, w, h);
  const random = stream(12);
  for (let y = 6; y < h - 20;) {
    const u = [18, 34, 26, 18][Math.floor(random() * 4)];
    c.fillStyle = ["#23272d", "#2e343b", "#1a1d21", "#39414a"][Math.floor(random() * 4)]; c.fillRect(8, y, w - 16, u - 3);
    c.fillStyle = "#0006"; c.fillRect(8, y + u - 6, w - 16, 3); c.fillStyle = "#ffffff12"; c.fillRect(8, y, w - 16, 1.5);
    if (u > 20) for (let x = 22; x < w - 80; x += 22) { c.fillStyle = "#0b0c0e"; c.fillRect(x, y + 5, 18, u - 13); c.fillStyle = "#59626b"; c.fillRect(x + 2, y + 7, 3, u - 17); }
    else { c.fillStyle = "#08090a"; for (let x = 24; x < w - 80; x += 5) c.fillRect(x, y + 4, 2.4, u - 11); }
    for (let i = 0; i < 4; i++) { c.fillStyle = random() > .5 ? "#ff5a22" : random() > .4 ? "#ffc04d" : "#4fd2ff"; c.fillRect(w - 62 + i * 11, y + u / 2 - 3, 5, 4); }
    y += u;
  }
};
// One city and one moon outside every window. The picture depends only on the
// direction you look in, so the view slides behind the frames as he runs.
const outside = () => new ShaderMaterial({
  vertexShader: `varying vec3 place; void main() { vec4 w = modelMatrix * vec4(position, 1.); place = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
    varying vec3 place;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
    void block(inout vec3 color, float a, float up, float width, float low, float high, float seed, vec3 wall, float lit) {
      float x = a / width, id = floor(x), f = fract(x), tall = low + (high - low) * hash(vec2(id, seed));
      float inset = .5 * step(.72, hash(vec2(id, seed + 3.))) * step(tall - .02, up) * step(.22, abs(f - .5));
      float body = (1. - smoothstep(tall - fwidth(up), tall + fwidth(up), up)) * step(inset, .1);
      vec2 grid = vec2(x * 9., up * 170.), cell = floor(grid), in_ = fract(grid);
      float pane = step(.24, in_.x) * step(in_.x, .74) * step(.3, in_.y) * step(in_.y, .78) * step(.74, hash(cell + seed)) * step(up, tall - .007);
      // Too far to tell the lights apart: let them melt into a glow.
      pane = mix(pane, .09, smoothstep(.25, .9, max(fwidth(grid.x), fwidth(grid.y))));
      color = mix(color, wall + lit * pane * mix(vec3(1., .56, .17), vec3(.55, .8, 1.), step(.86, hash(cell + seed + 9.))), body);
    }
    void main() {
      vec3 d = place - cameraPosition; float a = atan(d.x, -d.z), up = d.y / length(d.xz) + .2;
      vec3 color = mix(lin(vec3(.24, .44, .52)), lin(vec3(.115, .29, .4)), smoothstep(-.02, .1, up)); color = mix(color, lin(vec3(.03, .09, .16)), smoothstep(.08, .5, up));
      vec2 s = vec2(a, up) * 85.; vec2 star = fract(s) - .5; float k = hash(floor(s));
      color += step(.93, k) * smoothstep(.11, .03, length(star)) * smoothstep(.02, .2, up) * .75;
      vec2 m = vec2(a - .7, up - .175); float r = length(m), lab = step(-11., place.z), disc = (1. - smoothstep(.031, .0335, r)) * lab;
      color += lin(vec3(.45, .62, .78)) * .5 * exp(-r * 15.) * lab;
      float seas = .16 * smoothstep(.016, .006, length(m - vec2(-.012, .010))) + .13 * smoothstep(.013, .004, length(m - vec2(.012, -.008)));
      color = mix(color, vec3(.80, .87, .93) * (1. - seas), disc);
      block(color, a, up, .046, .03, .10, 11., lin(vec3(.09, .21, .29)), .22);
      block(color, a + .4, up, .07, -.01, .07, 47., lin(vec3(.027, .066, .105)), .8);
      gl_FragColor = vec4(color, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

export function labZone(finishes: Finishes, sheet: Sheet) {
  const root = new Group(), k = new Kit(finishes, sheet, 97), random = stream(31);

  // Walls, kick panels, rails. The wall faces inwards only.
  for (const s of [-1, 1]) k.at([s * X, 0, (back + end) / 2], [0, -s * Math.PI / 2, 0], () => {
    k.add("wall", new PlaneGeometry(long, H + 1, Math.ceil(long / 2), 6), [0, H / 2 - .5, 0], { color: "#8ea6a2" });
    k.box("steel", [0, .96, .035], [long, .05, .05], { r: .008, color: graphite });
    k.box("steel", [0, 4.2, .03], [long, .06, .04], { r: .008, color: graphite });
    for (let x = -long / 2 + 1.2; x < long / 2; x += 2.4) {
      k.box("steel", [x, .42, .02], [2.34, 1, .03], { r: .008, color: "#46535b" });
      k.box("steel", [x + 1.2, H / 2 + .5, .01], [.05, H - 1.1, .04], { r: .006, color: "#5e6d75" });
      for (const d of [-1.1, 1.1]) k.drum("alloy", [x + d, .82, .038], .014, .008, { turn: [Math.PI / 2, 0, 0], sides: 6 });
    }
  });
  k.at([0, 0, back], [0, Math.PI, 0], () => k.add("wall", new PlaneGeometry(X * 2, H + 1, 6, 6), [0, H / 2 - .5, 0], { color: "#8ea6a2" }));
  for (const s of [-1, 1]) for (let i = 0; i < Math.floor(long / 17.7); i++) k.print([s * (X - .036), 1.04, back - 9 - i * 17.7], [17.6, .07], [900, 14], hazard, { turn: [0, -s * Math.PI / 2, 0] });

  // Ceiling: panels, steel joists, pipes and a run of strip lights.
  k.add("wall", new PlaneGeometry(X * 2, long, 6, 40).rotateX(Math.PI / 2), [0, H, (back + end) / 2], { color: "#4c585f" });
  for (let z = back - 1.5; z > end; z -= 3) { k.box("steel", [0, H - .1, z], [X * 2, .2, .1], { r: .01, color: "#333c43" }); k.box("steel", [0, H - .2, z], [X * 2, .02, .2], { r: .004, color: "#333c43" }); }
  for (const [x, y, r, color] of [[-3.7, 4.9, .1, "#8a5a3c"], [-3.4, 5.05, .06, "#6c767e"], [3.75, 4.95, .13, "#6c767e"], [3.4, 5.1, .045, "#a33424"]] as const) {
    k.rod("steel", [x, y, back], [x, y, end], r, { color, sides: 12 });
    for (let z = back - 2; z > end; z -= 6) k.box("alloy", [x, y + r, z], [r * 2.6, .5, .05], { r: .005, color: "#7b848b" });
  }
  for (let z = 1.5, i = 0; z > end + 4; z -= 9, i++) {
    const on = i % 3 !== 1;
    k.box("steel", [0, H - .34, z], [.24, .07, 2.2], { r: .012, color: "#7c878e" });
    k.rod(on ? "led" : "plastic", [0, H - .39, z - 1.02], [0, H - .39, z + 1.02], .024, { color: on ? "#4f8fa6" : "#9aa4a6" });
  }
  // Night windows, deep in the wall.
  const glass = outside();
  for (const [side, z] of [[-1, 1.2], [1, -.6], [-1, -6.2], [1, -7.4], [-1, -51], [1, -50], [1, -60], [-1, -63.5], [1, -68.5], [-1, -77.5], [1, -84], [-1, -98.4], [1, -104.6], [-1, -117.5], [1, -122]] as const) k.at([side * X, 2.75, z], [0, -side * Math.PI / 2, 0], () => {
    const view = new Mesh(new PlaneGeometry(2.4, 1.8), glass); view.position.set(side * (X - .02), 2.75, z); view.rotation.y = -side * Math.PI / 2; root.add(view);
    for (const s of [-1, 1]) { k.box("steel", [s * 1.24, 0, .06], [.1, 2, .14], { r: .012, color: "#2b3339" }); k.box("steel", [0, s * .95, .06], [2.6, .1, .14], { r: .012, color: "#2b3339" }); }
    k.box("steel", [0, 0, .04], [.045, 1.86, .05], { r: .008, color: "#2b3339" }); k.box("steel", [0, .3, .04], [2.44, .04, .05], { r: .008, color: "#2b3339" });
    k.box("wood", [0, -1.02, .12], [2.7, .05, .26], { r: .012, grain: 0, color: "#b98f6e" });
  });

  // The lab end: whiteboard, pegboard, poster.
  k.at([-X + .04, 2.7, -2.7], [0, Math.PI / 2, 0], () => {
    k.box("alloy", [0, 0, 0], [2.1, 1.15, .04], { r: .01 });
    k.print([0, 0, .0215], [2, 1.05], [560, 292], (c, w, h) => {
      c.fillStyle = "#dfe6e6"; c.fillRect(0, 0, w, h); c.lineWidth = 4; c.lineCap = "round"; c.font = "bold 24px 'Comic Sans MS', 'Chalkboard SE', cursive";
      const box = (x: number, y: number, t: string, color: string) => { c.strokeStyle = c.fillStyle = color; c.strokeRect(x, y, 128, 52); c.fillText(t, x + 12, y + 34, 106); };
      box(30, 40, "browser", "#1f4e79"); box(216, 40, "agents", "#1f4e79"); box(402, 40, "prod", "#1f4e79"); box(216, 190, "FLOOR", "#c2341d");
      c.strokeStyle = "#333"; for (const x of [160, 346]) { c.beginPath(); c.moveTo(x, 66); c.lineTo(x + 52, 66); c.lineTo(x + 40, 58); c.moveTo(x + 52, 66); c.lineTo(x + 40, 74); c.stroke(); }
      c.strokeStyle = "#c2341d"; c.beginPath(); c.moveTo(280, 186); c.lineTo(280, 100); c.moveTo(270, 114); c.lineTo(280, 98); c.lineTo(290, 114); c.stroke();
      c.fillStyle = "#c2341d"; c.fillText("why is it hot??", 366, 224); c.fillStyle = "#2c6e49"; c.fillText("1. stay calm", 30, 200); c.fillText("2. run", 30, 236);
    });
  });
  k.at([X - .05, 2.6, -3.4], [0, -Math.PI / 2, 0], () => {
    k.box("wood", [0, 0, 0], [2, 1.1, .03], { r: .006, grain: 0, color: "#a98a6c" });
    k.at([-.7, .1, .03], [0, 0, .1], () => { k.box("wood", [0, -.16, 0], [.045, .4, .04], { r: .014, soft: 2, grain: 1, color: "#d9b184" }); k.box("alloy", [0, .06, 0], [.22, .07, .06], { r: .012, soft: 2 }); });
    [["#c2412d", .24], ["#d99a2b", .2], ["#22577a", .27]].forEach(([color, l], i) => { const x = -.38 + i * .14; k.drum("gloss", [x, .24, .035], .022, .14, { color: color as string, sides: 8 }); k.rod("alloy", [x, .18, .035], [x, .18 - Number(l), .035], .007); });
    k.coil("rubber", [.3, .05, .05], .17, 6, .011, { turn: [Math.PI / 2, 0, 0], color: "#d9742a" });
    k.ring("plastic", [.72, .1, .05], .13, .017, { arc: Math.PI, color: "#22252a" }); for (const s of [-1, 1]) k.drum("rubber", [.72 + s * .13, .07, .05], .05, .05, { turn: [0, 0, Math.PI / 2], color: "#2b2f35" });
    k.print([.6, -.36, .0165], [.42, .2], [240, 128], label("DAYS SINCE", "LAST ERUPTION: 0", "#f0e9da", "#a3271a"));
    stickyNote(k, [-.1, -.36, .018], [0, 0, 0], .11); stickyNote(k, [.14, -.34, .018], [0, 0, 0], .11);
  });

  // Portals between the rooms: heavy steel frames that squeeze the view.
  for (const [z, wide, high, text] of [[-10.6, 2.9, 4.7, "SERVER ROOM"], [-47.6, 2.9, 4.6, "KITCHEN"], [-marks.shop, 2.9, 4.6, "WORKSHOP"], [-marks.stacks, 2.5, 4.4, "STACKS"]] as const) {
    for (const s of [-1, 1]) { k.box("wall", [s * (wide + (X - wide) / 2), H / 2 - .3, z], [X - wide, H + .6, .3], { r: .01, color: "#7b908d" }); k.box("steel", [s * wide, high / 2 - .4, z], [.16, high + .8, .46], { r: .02, soft: 2, color: "#39444c" }); }
    k.box("wall", [0, high + (H - high) / 2, z], [wide * 2, H - high, .3], { r: .01, color: "#7b908d" }); k.box("steel", [0, high, z], [wide * 2 + .16, .18, .46], { r: .02, soft: 2, color: "#39444c" });
    k.print([0, high + .02, z + .24], [wide * 2, .1], [900, 18], hazard); k.print([0, high + .4, z + .16], [1.6, .36], [420, 94], label(text, "KEEP OFF THE FLOOR", "#17262e", "#a9d6e4"));
  }

  // Kitchen: counters and wall cupboards to either side of the gap.
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
    const z = -57.6 - i * 1.7, color = i % 3 ? "#5d7d78" : "#6c8b84";
    if (s < 0 && i < 1) continue;
    k.at([s * (X - .34), 0, z], [0, -s * Math.PI / 2, 0], () => {
      k.box("gloss", [0, .5, 0], [1.66, 1.2, .62], { r: .02, soft: 2, color }); k.box("wood", [0, 1.13, .02], [1.7, .06, .7], { r: .014, soft: 2, grain: 0 });
      for (const x of [-.42, .42]) { k.box("gloss", [x, .55, .32], [.78, .96, .03], { r: .02, soft: 2, color }); k.box("alloy", [x * .35, .9, .35], [.16, .018, .02], { r: .006 }); }
      if (i % 4 < 2) { k.box("gloss", [0, 3.55, -.1], [1.66, .9, .4], { r: .02, soft: 2, color }); for (const x of [-.42, .42]) { k.box("gloss", [x, 3.55, .115], [.78, .84, .03], { r: .02, soft: 2, color }); k.box("alloy", [x * .35, 3.24, .14], [.16, .018, .02], { r: .006 }); } }
      else for (let p = 0; p < 3; p++) k.lathe("alloy", [-.5 + p * .5, 2.9, .1], [[0, 0], [.17, .01], [.19, .13], [.18, .13], [.16, .02], [0, .012]], { turn: [Math.PI / 2, 0, 0], sides: 26 });
      if (i % 2) { k.lathe("gloss", [-.4, 1.16, 0], [[0, 0], [.13, 0], [.15, .22], [.14, .24], [.13, .23], [.12, .02], [0, .02]], { color: "#b8452c", sides: 26 }); k.rod("alloy", [-.62, 1.34, 0], [-.18, 1.34, 0], .012); }
      else for (let p = 0; p < 5; p++) k.lathe("gloss", [.35, 1.16 + p * .026, 0], [[0, 0], [.08, 0], [.16, .025], [.155, .03], [0, .012]], { color: p % 2 ? "#d8d2c2" : "#4b7f8f", sides: 26 });
    });
  }

  // The stacks: wall to wall cases and one last wall with the way out.
  const doorZ = end + .1;
  for (const s of [-1, 1]) k.box("wall", [s * (1.7 + (X - 1.7) / 2), H / 2 - .3, doorZ], [X - 1.7, H + .6, .34], { r: .01, color: "#7b908d" });
  k.box("wall", [0, 4.3 + (H - 4.3) / 2, doorZ], [3.4, H - 4.3, .34], { r: .01, color: "#7b908d" });
  for (const s of [-1, 1]) k.box("steel", [s * 1.66, 2.3, doorZ], [.16, 4.1, .5], { r: .02, soft: 2, color: "#39444c" });
  k.box("steel", [0, 4.3, doorZ], [3.48, .18, .5], { r: .02, soft: 2, color: "#39444c" });
  k.box("plastic", [0, 4.72, doorZ + .24], [1.5, .46, .12], { r: .03, soft: 2, color: "#14201a" });
  k.print([0, 4.72, doorZ + .305], [1.36, .36], [380, 100], (c, w, h) => { c.fillStyle = "#0b2618"; c.fillRect(0, 0, w, h); c.fillStyle = "#6dffab"; c.font = "bold 78px 'Helvetica Neue', Arial, sans-serif"; c.textAlign = "center"; c.fillText("EXIT", w / 2, 78); });
  k.box("led", [0, 4.47, doorZ + .3], [1.3, .02, .02], { r: 0, color: "#3fe98a" });
  root.add(k.build(false));
  const doors = [-1, 1].map(s => {
    const hinge = new Group(); hinge.position.set(s * 1.58, .9, doorZ);
    k.at([-s * .78, 1.65, 0], [0, 0, 0], () => {
      k.plate("steel", [0, 0, 0], [1.54, 3.3, .08], [[0, .75, .7, .9]], { r: .02, bevel: .006, hole: .06, color: "#8c3f2a" });
      k.box("glass", [0, .75, 0], [.74, .94, .02], { r: 0 }); k.box("alloy", [0, -.1, .07], [1.2, .06, .05], { r: .02, soft: 2 }); k.box("alloy", [0, -1.45, .045], [1.4, .3, .012], { r: .004, color: "#9aa1a8" });
    });
    hinge.add(k.build()); root.add(hinge);
    return hinge;
  });

  const racks = bumps.filter(({ level }) => level === 1);
  // Server towers down both sides of the corridor.
  const tower = new Kit(finishes, sheet, 5);
  tower.box("steel", [0, 1.5, 0], [1.16, 3.2, .86], { r: .025, soft: 2, color: "#2c343b" });
  tower.print([0, 1.62, .436], [1.02, 2.7], [240, 620], serverFront);
  for (const s of [-1, 1]) tower.box("steel", [s * .545, 1.6, .45], [.05, 2.86, .05], { r: .01, color: "#49545d" });
  for (const y of [.2, 3.02]) tower.box("steel", [0, y, .45], [1.1, .06, .05], { r: .01, color: "#49545d" });
  for (let i = 0; i < 4; i++) tower.cable("rubber", [[-.3 + i * .18, 3.1, .1], [-.32 + i * .2, 3.6, .05], [-.2 + i * .1, 4.3, -.1], [-.3 + i * .16, 4.9, -.1]], .022, { color: ["#17181a", "#d9742a", "#22577a", "#a33424"][i], sides: 6 });
  tower.box("led", [.42, 3.06, .47], [.08, .018, .014], { r: 0, color: "#ff5a22" });
  const rows: Matrix4[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < 29; i++) rows.push(placed([s * (X - .52), -.12 - .1 * random(), -12.4 - i * 1.21], [(random() - .5) * .02, -s * Math.PI / 2 + (random() - .5) * .05, (random() - .5) * .05]));
  // The ones that fell across the lane.
  for (const { x, z } of racks) rows.push(placed([x * 1.32, -.28, z + .5], [-1.18, Math.sign(x) * -.5, 0]));
  const crowd = [repeat(tower.build(), rows)];

  // Cases stacked along the last stretch.
  const box = new Kit(finishes, sheet, 8, 1, { alloy: "steel", rubber: "plastic" }); flightCase(box, 0, .62, "#c8c8c8", "ACE 07");
  const stack: Matrix4[] = [], shades = ["#a97f4e", "#4f5a68", "#a34f30", "#767a4c", "#3f7078"];
  for (const s of [-1, 1]) for (let z = -marks.stacks - 1.4; z > end + 1.6; z -= 1.35) { const high = 1 + Math.floor(random() * 3); for (let i = 0; i < high; i++) stack.push(placed([s * (X - .72) + (random() - .5) * .12, .1 + i * .8, z + (random() - .5) * .1], [0, s * Math.PI / 2 + (random() - .5) * .16, 0], 1.3)); }
  crowd.push(repeat(box.build(), stack, shades));

  // Bookcases that topple into the melt as he runs past.
  const shelf = new Kit(finishes, sheet, 19, 1, { alloy: "plastic", rubber: "plastic", fabric: "plastic" }), library = bookshelf(shelf).root;
  const fallers = ([[-1, -136.8, 131.5], [1, -140.4, 135], [-1, -146, 140.5], [1, -154.6, 148.6], [-1, -158, 152.4]] as const).map(([side, z, from]) => {
    const pivot = new Group(), model = library.clone(); model.position.set(0, 2.1, .27); model.scale.setScalar(1.2); model.position.multiplyScalar(1.2);
    const turned = new Group(); turned.rotation.y = -side * Math.PI / 2; pivot.add(model); turned.add(pivot); turned.position.set(side * (X - .9), .05, z); root.add(turned);
    return { pivot, turned, from, fall: 0 };
  });

  // The floor, before it gives way.
  const size = .86, across = Math.floor(X * 2 / size), along = 18, tileKit = new Kit(finishes, sheet, 23);
  tileKit.box("plastic", [0, 0, 0], [size - .012, .07, size - .012], { r: .008 }); tileKit.box("stone", [0, -.09, 0], [size * .94, .12, size * .94], { r: .02, color: "#8d8a84" });
  const tiles: { x: number; z: number; delay: number; spin: number }[] = [];
  for (let i = 0; i < across; i++) for (let j = 0; j < along; j++) { const x = (i - (across - 1) / 2) * size, z = back - .5 - j * size; tiles.push({ x, z, delay: Math.max(0, Math.hypot(x, z + 3) * .13 + random() * .4), spin: (random() - .5) * 2.4 }); }
  const floor = repeat(tileKit.build(), tiles.map(({ x, z }) => placed([x, -.02, z])), tiles.map(({ x, z }) => (Math.round((x + 99 * size) / size) + Math.round((z + 99 * size) / size)) % 2 ? "#59686d" : "#a9aa9c"));
  floor.traverse(node => { if (node instanceof InstancedMesh) node.frustumCulled = false; });
  root.add(floor);
  const q = new Quaternion(), e = new Euler(), p = new Vector3(), one = new Vector3(1, 1, 1), m = new Matrix4();
  let broken = -1;

  // Rubble along the walls.
  const per = 92;
  for (let i = 0; i < 4; i++) {
    const rock = new Kit(finishes, sheet, 200 + i); rock.add("stone", slabGeometry(1, 1, .5, 300 + i * 17, 1));
    crowd.push(repeat(rock.build(false), Array.from({ length: per }, (_, j) => { const s = j % 2 ? 1 : -1, big = .35 + random() ** 2 * .8; return placed([s * (X - .15 - random() * .5), .02 + random() * .12, 3 - (j + i / 4) / per * (long - 3)], [0, random() * 6, s * (.2 + random() * .5)], [big, .7, big * .8]); }), ["#5d5a56", "#8a857d", "#3e3c3a"]));
  }

  const shop = workshop(finishes, sheet, X); root.add(shop.root); crowd.push(...shop.rows);
  root.add(...crowd);

  // The lamp and the fridge he swings from.
  const lampKit = new Kit(finishes, sheet, 61), lamp = new Group();
  lampKit.rod("steel", [0, 0, 0], [0, -2.32, 0], .022, { color: "#b3402b" }); lampKit.drum("alloy", [0, -.03, 0], .1, .06);
  lampKit.lathe("steel", [0, -2.5, 0], [[.03, .24], [.09, .2], [.13, .1], [.46, -.12], [.48, -.15], [.45, -.14], [.1, .06], [.02, .1]], { color: "#b3402b", sides: 36 }); lampKit.ball("led", [0, -2.56, 0], .1, { color: "#ffdba0" });
  lampKit.ring("alloy", [0, -2.68, 0], .4, .018, { turn: [Math.PI / 2, 0, 0], color: "#c9a257" }); for (const a of [0, 1, 2]) lampKit.rod("alloy", [Math.cos(a * 2.1) * .4, -2.68, Math.sin(a * 2.1) * .4], [Math.cos(a * 2.1) * .44, -2.62, Math.sin(a * 2.1) * .44], .008);
  lamp.add(lampKit.build()); root.add(lamp);
  const fridge = new Kit(finishes, sheet, 62), cold = new Group(), leaf = new Group();
  fridge.at([-1.05, 0, -.86], [0, 0, 0], () => {
    for (const s of [-1, 1]) fridge.box("gloss", [s * .86, 1.6, 0], [.1, 3.6, 1.5], { r: .03, soft: 2, color: "#c9d6d2" });
    fridge.box("gloss", [0, 3.36, 0], [1.8, .1, 1.5], { r: .03, soft: 2, color: "#c9d6d2" }); fridge.box("gloss", [0, 1.6, -.72], [1.8, 3.6, .08], { r: .02, color: "#aebcb8" });
    for (const y of [.7, 1.35, 2, 2.65]) fridge.box("glass", [0, y, 0], [1.6, .03, 1.3], { r: .008 });
    for (let i = 0; i < 9; i++) fridge.lathe("gloss", [-.55 + i % 3 * .5, .72 + Math.floor(i / 3) * .65, .1], [[0, 0], [.09, 0], [.1, .2], [.05, .28], [.05, .34], [0, .34]], { color: ["#c2412d", "#d9a02f", "#3f7d5b"][i % 3], sides: 16 });
    fridge.box("led", [0, 3.26, .2], [1.2, .02, .06], { r: 0, color: "#cfefff" });
  });
  cold.add(fridge.build()); root.add(cold);
  // The door hangs from its hinge: length along -z at angle 0.
  fridge.box("gloss", [0, -.5, -.84], [.11, 3.3, 1.66], { r: .04, soft: 3, color: "#dbe6e2" }); fridge.box("rubber", [.06, -.5, -.84], [.02, 3.1, 1.5], { r: .006, color: "#4a5558" });
  for (const y of [-.4, .2]) fridge.box("gloss", [.12, y, -.84], [.12, .1, 1.3], { r: .02, color: "#c3d1cd" });
  fridge.rod("alloy", [-.12, -.55, -1.52], [-.12, .35, -1.52], .03, { sides: 12 }); for (const y of [-.5, .3]) fridge.rod("alloy", [0, y, -1.52], [-.12, y, -1.52], .02);
  for (const [y, z, color] of [[.6, -.5, "#d6ff1f"], [.45, -.9, "#ffb84d"], [.75, -1.1, "#8fd8e8"]] as const) fridge.box("print", [-.062, y, z], [.01, .16, .2], { r: 0, color });
  leaf.add(fridge.build()); root.add(leaf);

  // Light falling in through the open exit.
  const shaft = context(256, 64), rays = shaft.createImageData(256, 64); for (let i = 0; i < 256 * 64; i++) { const x = i % 256 / 255, y = Math.floor(i / 256) / 63; rays.data.set([255, 178, 122, 255 * x * x * (1 - x ** 14) * Math.sin(y * Math.PI) ** .7], i * 4); } shaft.putImageData(rays, 0, 0);
  const light = new MeshBasicMaterial({ map: texture(shaft, true, false), transparent: true, opacity: 0, depthWrite: false, side: DoubleSide, blending: AdditiveBlending }), beam = new Group();
  for (let i = 0; i < 7; i++) { const sheet = new Mesh(new PlaneGeometry(9.5, 3).rotateY(Math.PI / 2), light); sheet.position.set((i - 3) * .45, 0, 0); sheet.rotation.y = (i - 3) * .035; beam.add(sheet); }
  beam.position.set(0, 1.9, end + 4.9); beam.rotation.x = .12; root.add(beam);

  const contacts: [number, number, number][] = [];
  for (const s of [-1, 1]) for (let z = 4; z > end + 1.6; z -= .7) contacts.push([s * (X - .1), z, .16]);
  for (const { x, z } of racks) contacts.push([x, z, .7]);
  return {
    root, lamp, leaf, cold, contacts,
    update(s: number, crack: number, dt: number) {
      for (const row of crowd) nearby(row, 9 - s, -s - 60);
      shop.update(s, dt);
      const open = MathUtils.smoothstep(s, marks.street - 12, marks.street - 5.5);
      doors.forEach((door, i) => { door.rotation.y = (i ? -1 : 1) * open * 1.95; });
      light.opacity = open * .1 * (1 - MathUtils.smoothstep(s, marks.street - 7.5, marks.street - 4)); beam.visible = light.opacity > .002;
      for (const f of fallers) {
        if (s > f.from) f.fall = Math.min(1, f.fall + dt * .55); else if (s < 40) f.fall = 0;
        // Slow to start, quick at the end, then under.
        f.pivot.rotation.x = f.fall ** 2.6 * 1.32; f.turned.position.y = .05 - MathUtils.smoothstep(f.fall, .8, 1) * .7;
      }
      if (crack === broken) return;
      broken = crack; floor.visible = crack < 6;
      tiles.forEach(({ x, z, delay, spin }, i) => {
        const t = Math.max(0, crack - .35 - delay), shake = crack > .1 && !t ? Math.sin(crack * 70 + i) * .008 : 0, drop = t * t * 1.9;
        m.compose(p.set(x, -.02 + shake - Math.min(1.6, drop), z), q.setFromEuler(e.set(spin * t * .7, spin * t * .2, spin * t * .5)), one);
        for (const mesh of floor.children as InstancedMesh[]) mesh.setMatrixAt(i, m);
      });
      for (const mesh of floor.children as InstancedMesh[]) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// The things he lands on in the lab, modelled around their top face.
export function lid(k: Kit) {
  k.lathe("chrome", [0, 0, 0], [[0, -.012], [.5, -.02], [.84, -.05], [.9, -.03], [.97, .02], [1, .015], [.99, -.02], [.9, -.09], [.6, -.13], [0, -.15]], { sides: 56, color: "#e6ecef" });
  for (const r of [.36, .62]) k.ring("chrome", [0, -.012 - r * .012, 0], r, .006, { turn: [Math.PI / 2, 0, 0], color: "#aab4ba" });
  k.lathe("rubber", [0, -.01, 0], [[0, .012], [.26, .012], [.28, .004], [.28, 0], [0, 0]], { color: "#202326", sides: 40 });
  for (const s of [-1, 1]) k.cable("steel", [[-.16, 0, s * .96], [-.14, .05, s * 1.1], [0, .06, s * 1.15], [.14, .05, s * 1.1], [.16, 0, s * .96]], .026, { color: "#26282c" });
  return k.build();
}
export function plate(k: Kit, color: string) {
  k.lathe("gloss", [0, 0, 0], [[0, -.05], [.5, -.05], [.56, -.035], [.86, .015], [.9, .012], [.88, -.02], [.56, -.1], [.5, -.12], [0, -.12]], { sides: 56, color: "#e3ded0" });
  for (const [r, w] of [[.8, .022], [.72, .008]]) k.ring("gloss", [0, r === .8 ? .004 : -.009, 0], r, w, { turn: [Math.PI / 2, 0, 0], color });
  k.at([.2, -.03, .1], [0, .8, 0], () => { k.rod("alloy", [0, 0, -.1], [0, .01, .5], .016); for (const x of [-.04, -.013, .013, .04]) k.rod("alloy", [x, 0, -.1], [x, .005, -.3], .008); k.box("alloy", [0, 0, -.1], [.1, .014, .06], { r: .005 }); });
  return k.build();
}
// Rows of transit cases, strapped into one raft.
export function raft(finishes: Finishes, sheet: Sheet, width: number, length: number, seed: number) {
  const rows = Math.round(length / 1.02), step = length / rows, places: Matrix4[] = [], random = stream(seed);
  for (let i = 0; i < rows; i++) for (const s of [-1, 1]) places.push(placed([s * width / 4, -1.02, -length / 2 + step * (i + .5)], [0, s * Math.PI / 2 + (random() - .5) * .03, 0], [step / .94, 1.02 / .62, width / 2 / .74]));
  const k = new Kit(finishes, sheet, seed, 1, { alloy: "steel", rubber: "plastic" }); flightCase(k, 0, .62, "#d2d2d2", "ACE 07");
  const root = repeat(k.build(), places, ["#a97f4e", "#4f5a68", "#a34f30", "#767a4c", "#3f7078"].slice(seed % 3).concat("#8a6a44"));
  for (let z = -length / 2 + 1; z < length / 2; z += 1.9) k.box("fabric", [0, .008, z], [width + .02, .012, .1], { r: .004, color: "#d9742a" });
  root.add(k.build());
  return root;
}
// Two bookcases end to end. It stands on its foot at -z and comes down flat.
export function bridge(k: Kit) {
  const pivot = new Group(), one = bookshelf(k).root;
  for (const i of [0, 1]) { const model = one.clone(); model.scale.setScalar(1.12); model.position.set(0, 2.42 * (i + 1), 0); pivot.add(model); }
  return pivot;
}
export function threshold(k: Kit, w: number, d: number) {
  k.box("stone", [0, -.55, 0], [w, 1.1, d], { r: .04, soft: 2, color: "#a9a39a" });
  k.box("steel", [0, -.002, .6], [w - .5, .02, d - 1.6], { r: .006, color: "#5b666e" });
  for (let i = 0; i < 40; i++) k.box("alloy", [-1 + i % 8 * .28, .012, -.6 + Math.floor(i / 8) * .5], [.11, .008, .024], { r: .003, turn: [0, i % 2 ? .7 : -.7, 0], color: "#7d8890" });
  k.print([0, .001, -d / 2 + .16], [w - .1, .22], [500, 40], hazard, { turn: [-Math.PI / 2, 0, 0] });
  return k.build();
}
export const ledge = (k: Kit, w: number, d: number, seed: number) => { slab(k, w, d, seed); return k.build(); };
export type LabZone = ReturnType<typeof labZone>;
export type { V3 };
