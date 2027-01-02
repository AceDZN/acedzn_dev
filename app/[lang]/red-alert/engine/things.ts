import { type BufferGeometry, CatmullRomCurve3, CylinderGeometry, LatheGeometry, PlaneGeometry, SphereGeometry, TubeGeometry, Vector2, Vector3 } from "three";
import type { Kit, Paint, Sheet, V3 } from "../../lava/engine/kit";
import type { Finish } from "../../lava/engine/materials";
import { stream } from "../../lava/engine/textures";

// The things a family keeps in its safe room, each built from what gives the
// real one away: a seam, a label, a fold, a rib.
type Look = { color?: string; turn?: V3 };
const { PI, abs, cos, max, min, sin } = Math, TAU = PI * 2;
const smooth = (a: number, b: number, v: number) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hebrew = (text: string) => /[א-ת]/.test(text);

// ---- Shapes the kit does not have.
// A sheet bent any way at all. u runs right, v runs up, and the front looks at u × v.
function surface(nu: number, nv: number, at: (u: number, v: number) => V3) {
  const geometry = new PlaneGeometry(1, 1, nu, nv), { uv, position } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) position.setXYZ(i, ...at(uv.getX(i), uv.getY(i)));
  geometry.computeVertexNormals();
  return geometry;
}
// Lays a picture from the shared sheet over the whole of a shape.
function printed(geometry: BufferGeometry, [x, y, w, h]: readonly number[]) {
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, x + w * uv.getX(i), 1 - y - h * (1 - uv.getY(i)));
  return geometry;
}
// A flat band along a curve: an arm rest, a strap, a handle.
export function band(k: Kit, finish: Finish, points: readonly V3[], width: number, thick: number, side: V3, look: Look = {}) {
  const path = new CatmullRomCurve3(points.map(p => new Vector3(...p))), steps = points.length * 5, t = new Vector3(), b = new Vector3(), n = new Vector3(), p = new Vector3();
  k.add(finish, surface(steps, 10, (u, v) => {
    path.getPoint(u, p); path.getTangent(u, t); b.set(...side).addScaledVector(t, -t.dot(b.set(...side))).normalize(); n.crossVectors(b, t);
    const c = cos(v * TAU), s = sin(v * TAU);
    p.addScaledVector(b, Math.sign(c) * abs(c) ** .5 * width / 2).addScaledVector(n, Math.sign(s) * abs(s) ** .5 * thick / 2);
    return [p.x, p.y, p.z];
  }), [0, 0, 0], look);
}
// A moulded box: every corner round, and room for ribs. It stands on its position.
export function shell(k: Kit, finish: Finish, at: V3, [w, h, d]: V3, r: number, look: Look = {}, bump?: (x: number, z: number, nx: number) => number) {
  const cuts = bump ? 26 : 1, round = 5;
  const outline = (inset: number) => {
    const a = w / 2 - inset, b = d / 2 - inset, q = max(.0005, r - inset), out: [number, number, number, number][] = [];
    const line = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, n: number) => { for (let i = 0; i < n; i++) out.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, nx, nz]); };
    const turn = (x: number, z: number, from: number) => { for (let i = 0; i < round; i++) { const t = from + i / round * PI / 2; out.push([x + sin(t) * q, z + cos(t) * q, sin(t), cos(t)]); } };
    line(0, -b, q - a, -b, 0, -1, cuts); turn(q - a, q - b, PI); line(-a, q - b, -a, b - q, -1, 0, cuts); turn(q - a, b - q, PI * 1.5);
    line(q - a, b, a - q, b, 0, 1, cuts); turn(a - q, b - q, 0); line(a, b - q, a, q - b, 1, 0, cuts); turn(a - q, q - b, PI / 2); line(a - q, -b, 0, -b, 0, -1, cuts); out.push([0, -b, 0, -1]);
    return out;
  };
  const rows: [inset: number, y: number][] = [[r, 0]]; for (let i = 1; i <= round; i++) rows.push([r * (1 - sin(i / round * PI / 2)), r * (1 - cos(i / round * PI / 2))]);
  for (let i = round; i >= 0; i--) rows.push([rows[i][0], h - rows[i][1]]);
  const rings = rows.map(([inset]) => outline(inset)), nu = rings[0].length - 1, nv = rows.length + 1;
  k.add(finish, surface(nu, nv, (u, v) => {
    const j = Math.round(v * nv) - 1, i = Math.round(u * nu);
    if (j < 0 || j >= rows.length) return [0, j < 0 ? 0 : h, 0];
    const [x, z, nx, nz] = rings[j][i], out = bump ? bump(x, z, nx) * (1 - rows[j][0] / r) : 0;
    return [x + nx * out, rows[j][1], z + nz * out];
  }), at, look);
}
// A smooth turned shape, where the kit's own lathe keeps every edge sharp.
const turned = (k: Kit, finish: Finish, at: V3, profile: readonly (readonly [number, number])[], look: Look & { sides?: number } = {}) =>
  k.add(finish, new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), look.sides ?? 22), at, look);
// A paper label round a bottle or a tin, with its seam at the back.
const label = (k: Kit, sheet: Sheet, at: V3, radius: number, height: number, pixels: readonly [number, number], paint: Paint, finish: Finish = "sleek", turn = 0) =>
  k.add(finish, printed(new CylinderGeometry(radius, radius, height, 24, 1, true, PI), sheet.place(pixels[0], pixels[1], paint)), at, { turn: [0, turn, 0] }, true);
// A picture on a flat face, shinier than paper.
export const glossy = (k: Kit, sheet: Sheet, at: V3, size: readonly [number, number], pixels: readonly [number, number], paint: Paint, turn: V3 = [0, 0, 0]) =>
  k.add("sleek", printed(new PlaneGeometry(...size), sheet.place(pixels[0], pixels[1], paint)), at, { turn }, true);
// A hose with its rings.
function hose(k: Kit, points: readonly V3[], radius: number, color: string) {
  const path = new CatmullRomCurve3(points.map(p => new Vector3(...p))), rings = Math.round(path.getLength() / .016), steps = rings * 4, sides = 14;
  const geometry = new TubeGeometry(path, steps, radius, sides), { position, normal } = geometry.attributes;
  for (let i = 0; i < position.count; i++) { const out = .005 * sin(Math.floor(i / (sides + 1)) / 4 * TAU); position.setXYZ(i, position.getX(i) + normal.getX(i) * out, position.getY(i) + normal.getY(i) * out, position.getZ(i) + normal.getZ(i) * out); }
  geometry.computeVertexNormals();
  k.add("enamel", geometry, [0, 0, 0], { color });
}

// ---- Ink.
export const words = (lines: string[], back: string, ink: string, weight = 700): Paint => (c, w, h) => {
  c.fillStyle = back; c.fillRect(0, 0, w, h);
  // Without a direction, Hebrew puts its exclamation mark on the wrong side.
  c.direction = hebrew(lines.join("")) ? "rtl" : "ltr";
  c.fillStyle = ink; c.textAlign = "center"; c.textBaseline = "middle";
  // As large as the longest line allows.
  let size = h / (lines.length + .5);
  c.font = `${weight} ${size}px Arial, sans-serif`;
  size *= min(1, w * .86 / max(...lines.map(line => c.measureText(line).width)));
  c.font = `${weight} ${size}px Arial, sans-serif`;
  lines.forEach((line, i) => c.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.12));
};
// A thick marker in a hurry: no two letters sit alike.
function scrawl(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, most: number, random: () => number) {
  c.direction = "ltr"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = c.lineCap = "round"; c.fillStyle = c.strokeStyle = "#1d1a1c";
  c.font = `600 ${size}px Arial, sans-serif`;
  const letters = [...text], tight = size * .05; if (hebrew(text)) letters.reverse();
  let widths = letters.map(one => c.measureText(one).width + tight), whole = widths.reduce((sum, one) => sum + one, 0);
  if (whole > most) { size *= most / whole; c.font = `600 ${size}px Arial, sans-serif`; widths = letters.map(one => c.measureText(one).width + tight); whole = widths.reduce((sum, one) => sum + one, 0); }
  c.lineWidth = size * .045; let at = x - whole / 2;
  letters.forEach((one, i) => { c.save(); c.translate(at + widths[i] / 2, y + (random() - .5) * size * .1); c.rotate((random() - .5) * .16); c.globalAlpha = .88; c.fillText(one, 0, 0); c.strokeText(one, 0, 0); c.restore(); at += widths[i]; });
}
function speckle(c: CanvasRenderingContext2D, w: number, h: number, count: number, colors: readonly string[], size: number, random: () => number) {
  for (let i = 0; i < count; i++) { c.fillStyle = colors[Math.floor(random() * colors.length)]; c.beginPath(); c.ellipse(random() * w, random() * h, size * (.3 + random()), size * (.2 + random() * .7), random() * 3, 0, TAU); c.fill(); }
}

// ---- Terrazzo, as in every flat here until the nineties.
const chips = [0, 1, 2, 3].map((seed): Paint => (c, w, h) => {
  const random = stream(400 + seed), tone = [205, 200, 210, 203][seed];
  c.fillStyle = `rgb(${tone},${tone - 7},${tone - 20})`; c.fillRect(0, 0, w, h);
  speckle(c, w, h, 520, ["#b3a791", "#e9e4d8", "#8d8375", "#c2ad8c", "#dcd5c6", "#a39a8c"], w * .012, random);
  speckle(c, w, h, 70, ["#6f675d", "#9c7f63", "#f2eee4", "#857a6c"], w * .024, random);
  c.strokeStyle = "#7f776955"; c.lineWidth = 2; c.strokeRect(1, 1, w - 2, h - 2);
});
export function terrazzo(k: Kit, sheet: Sheet, width: number, depth: number, size = .4) {
  const gap = .004, nx = Math.round(width / size), nz = Math.ceil(depth / size), edge = (depth - (nz - 2) * size) / 2;
  let z = -depth / 2;
  for (let j = 0; j < nz; j++) {
    const d = j && j < nz - 1 ? size : edge;
    for (let i = 0; i < nx; i++) {
      const [x, y, w, h] = sheet.place(192, 192, chips[Math.floor(k.random() * 4)]);
      // A cut tile shows part of the picture, not a squeezed one.
      k.add("sleek", printed(new PlaneGeometry(size - gap, d - gap), [x, y, w, h * d / size]), [-width / 2 + (i + .5) * size, .0015, z + d / 2], { turn: [-PI / 2, 0, 0], color: ["#fff", "#f4f1ea", "#faf6ef"][Math.floor(k.random() * 3)] }, true);
    }
    z += d;
  }
}

// ---- Water. A litre and a half, ribbed below, smooth under the label.
const ribs: [number, number][] = Array.from({ length: 15 }, (_, i) => [i % 2 ? .0412 : .0435, .026 + i * .0062]);
const body: [number, number][] = [[0, .008], [.018, .006], [.03, .0005], [.039, .002], [.0432, .012], ...ribs, [.0405, .122], [.0395, .134], [.0405, .146], [.0436, .154], [.0436, .228], [.043, .238], [.0405, .252], [.035, .266], [.0265, .279], [.0185, .289], [.0142, .295], [.0136, .299]];
const spring = (he: boolean): Paint => he ? springHe : springEn;
const makeSpring = (title: string, line: string): Paint => (c, w, h) => {
  const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#1d5fa8"); sky.addColorStop(.62, "#58a9dc"); sky.addColorStop(1, "#d8eef7"); c.fillStyle = sky; c.fillRect(0, 0, w, h);
  c.fillStyle = "#eef7fb"; c.beginPath(); c.moveTo(0, h * .86); for (const [x, y] of [[.12, .62], [.2, .74], [.33, .5], [.46, .78], [.56, .6], [.7, .8], [.84, .56], [1, .82]]) c.lineTo(w * x, h * y); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  c.fillStyle = "#2f7d4f"; c.beginPath(); c.moveTo(0, h * .92); c.quadraticCurveTo(w * .3, h * .8, w * .55, h * .92); c.quadraticCurveTo(w * .8, h, w, h * .9); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  c.fillStyle = "#fff"; c.textAlign = "center"; c.direction = hebrew(title) ? "rtl" : "ltr"; c.font = `800 ${h * .34}px Arial, sans-serif`; c.fillText(title, w / 2, h * .36); c.font = `600 ${h * .13}px Arial, sans-serif`; c.fillText(line, w / 2, h * .52);
  c.fillStyle = "#fffc"; for (let i = 0; i < 26; i++) c.fillRect(w * .05 + i * 2.6, h * .12, i % 3 ? 1 : 2, h * .3);
};
const springHe = makeSpring("מעיין", "מים מינרליים"), springEn = makeSpring("SPRING", "MINERAL WATER");
export function bottle(k: Kit, sheet: Sheet, at: V3, he: boolean, fill = .258, turn = 0) {
  k.at(at, [0, turn, 0], () => {
    turned(k, "pet", [0, 0, 0], body, { color: "#9dbfca", sides: 20 });
    const inside = body.filter(([, y]) => y < fill).map(([x, y]): [number, number] => [max(0, x - .0016), y + .0012]), brim = inside.at(-1)![0];
    turned(k, "pet", [0, 0, 0], [...inside, [brim, fill], [0, fill]], { color: "#5d9db8", sides: 18 });
    label(k, sheet, [0, .191, 0], .0441, .07, [288, 74], spring(he));
    k.ring("pet", [0, .3, 0], .0145, .0018, { turn: [PI / 2, 0, 0], color: "#9dbfca" });
    k.drum("gloss", [0, .311, 0], .0152, .017, { color: "#1f6fc0", sides: 18, ease: .002 });
  });
}
// Six of them, in film that hangs on to the shoulders, with a handle taped over the top.
export function sixpack(k: Kit, sheet: Sheet, at: V3, he: boolean, turn = 0) {
  const gap = .0885;
  k.at(at, [0, turn, 0], () => {
    for (let i = 0; i < 6; i++) bottle(k, sheet, [(i % 2 - .5) * gap, 0, (Math.floor(i / 2) - 1) * gap], he, .262, (k.random() - .5) * 1.4);
    shell(k, "pet", [0, -.001, 0], [gap * 2 + .004, .272, gap * 3 + .004], .043, { color: "#a8bcc4" }, (x, z, nx) => -.0035 * (1 - abs(cos((abs(nx) > .5 ? z / gap : x / gap + .5) * PI))) + .001 * sin(x * 190 + z * 130));
    band(k, "gloss", [[0, .2, -gap * 1.5 - .004], [0, .268, -gap * 1.4], [0, .318, -gap * .6], [0, .326, 0], [0, .318, gap * .6], [0, .268, gap * 1.4], [0, .2, gap * 1.5 + .004]], .026, .0016, [1, 0, 0], { color: "#f6f7f5" });
  });
}

// ---- Cardboard: fluted, scuffed, taped, and labelled by whoever moved house last.
const kraft = (c: CanvasRenderingContext2D, w: number, h: number, seed: number) => {
  const random = stream(seed); c.fillStyle = "#b48c5e"; c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 3) { c.fillStyle = x % 6 ? "#00000009" : "#ffffff0b"; c.fillRect(x, 0, 1.5, h); }
  for (let i = 0; i < w * 1.6; i++) { c.fillStyle = random() < .5 ? "#7c5a3626" : "#e0bd8c2e"; c.fillRect(random() * w, random() * h, 2 + random() * 9, 1); }
  const rim = c.createLinearGradient(0, 0, 0, h); rim.addColorStop(0, "#5a3d2038"); rim.addColorStop(.06, "#5a3d2000"); rim.addColorStop(.92, "#5a3d2000"); rim.addColorStop(1, "#5a3d2048"); c.fillStyle = rim; c.fillRect(0, 0, w, h);
};
const plain: Paint = (c, w, h) => kraft(c, w, h, 501);
const written = new Map<string, Paint>();
const front = (lines: string[], tape: boolean): Paint => {
  const key = lines.join("|") + tape; if (!written.has(key)) written.set(key, (c, w, h) => {
    const random = stream(key.length * 31 + 7); kraft(c, w, h, 510 + key.length);
    if (tape) { c.fillStyle = "#d8b67c99"; c.fillRect(w * .44, 0, w * .12, h * .2); c.fillStyle = "#ffffff30"; c.fillRect(w * .46, 0, 3, h * .2); }
    // The printed arrows nobody reads.
    c.strokeStyle = c.fillStyle = "#4d3a28b0"; c.lineWidth = 2.4; for (const x of [.84, .91]) { c.beginPath(); c.moveTo(w * x, h * .92); c.lineTo(w * x, h * .8); c.stroke(); c.beginPath(); c.moveTo(w * x - 6, h * .82); c.lineTo(w * x, h * .74); c.lineTo(w * x + 6, h * .82); c.fill(); } c.fillRect(w * .81, h * .94, w * .13, 2.4);
    lines.forEach((line, i) => scrawl(c, line, w * .47, h * (lines.length > 1 ? .4 + i * .27 : .52), h * (lines.length > 1 ? .26 : .36), w * .78, random));
  });
  return written.get(key)!;
};
export function carton(k: Kit, at: V3, [w, h, d]: V3, lines: string[], turn = 0, opened = false) {
  const px = (n: number) => Math.round(n * 620);
  k.at(at, [0, turn, 0], () => {
    const wall = .006, e = .0008;
    if (opened) {
      // Four walls and a floor, so there is something to look into.
      for (const s of [-1, 1]) { k.box("plaster", [0, h / 2, s * (d - wall) / 2], [w, h, wall], { color: "#a98357", r: 0 }); k.box("plaster", [s * (w - wall) / 2, h / 2, 0], [wall, h, d - wall * 2], { color: "#a98357", r: 0 }); }
      k.box("plaster", [0, h * .55, 0], [w - .012, .01, d - .012], { color: "#3a2b1c", r: 0 });
      for (const s of [-1, 1]) k.at([s * w / 2, h, 0], [0, 0, s * -.95], () => { k.box("plaster", [s * .05, 0, 0], [.1, .005, d - .01], { color: "#b9925f", r: 0 }); });
      k.at([0, h, d / 2], [.62, 0, 0], () => k.print([0, -.045, .001], [w - .01, .09], [px(w), 56], plain)); k.at([0, h, -d / 2], [.3, 0, 0], () => k.print([0, .05, 0], [w - .01, .1], [px(w), 56], plain));
    } else {
      k.box("plaster", [0, h / 2, 0], [w, h, d], { color: "#b48c5e", r: .003 });
      k.print([0, h + e, 0], [w, d], [px(w), px(d)], plain, { turn: [-PI / 2, 0, 0] }); k.box("rubber", [0, h + .0012, 0], [w - .01, .0006, .003], { color: "#6d5233", r: 0 });
      k.box("gloss", [0, h + .0016, 0], [w + .002, .0008, .052], { color: "#caa468", r: 0 }); for (const s of [-1, 1]) k.box("gloss", [s * (w / 2 + e), h - .03, 0], [.0012, .062, .052], { color: "#caa468", r: 0 });
    }
    k.print([0, h / 2, d / 2 + e], [w, h], [px(w), px(h)], front(lines, !opened)); for (const s of [-1, 1]) k.print([s * (w / 2 + e / 2), h / 2, 0], [d, h], [px(d), px(h)], plain, { turn: [0, s * PI / 2, 0] });
  });
}
// The cables that may one day be needed, on their way out of the box.
export function tangle(k: Kit, at: V3, w: number, d: number) {
  k.at(at, [0, 0, 0], () => {
    const inks = ["#1b1b1e", "#e8e5dc", "#1b1b1e", "#2f62a8", "#55585c", "#c9742a", "#1b1b1e"];
    for (let i = 0; i < 7; i++) {
      const points: V3[] = [], out = i < 2; for (let j = 0; j < 9; j++) points.push([(k.random() - .5) * w * .8, .01 + k.random() * .07, (k.random() - .5) * d * .75]);
      if (out) { const x = w * (i ? .4 : -.475), low = -.07 - i * .05; points.push([x, .075, d * .34], [x + .01, .06, d / 2 + .012], [x + .012, low, d / 2 + .016], [x + .03, low - .02, d / 2 + .018], [x + .045, low + .03, d / 2 + .016]); }
      k.cable("rubber", points, i % 3 ? .0034 : .0046, { color: inks[i], steps: 64, sides: 6 });
      if (out) k.box(i ? "gloss" : "rubber", [w * (i ? .4 : -.475) + .047, -.07 - i * .05 + .042, d / 2 + .016], [.016, .03, .009], { color: inks[i], r: .002 });
    }
  });
}

// ---- Steel shelving: folded trays on slotted angle.
const slots: Paint = (c, w, h) => { c.fillStyle = "#23272a"; for (let y = 10; y < h - 6; y += 20) { c.beginPath(); c.ellipse(w / 2, y, w * .17, 5, 0, 0, TAU); c.fill(); } };
export function shelving(k: Kit, [x, , z]: V3, w: number, d: number, tall: number, levels: readonly number[]) {
  const color = "#9aa3a5", edge = .036, skin = .0035;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = x + sx * w / 2, pz = z + sz * d / 2;
    k.box("enamel", [px - sx * edge / 2, tall / 2, pz], [edge, tall, skin], { color, r: 0 }); k.box("enamel", [px, tall / 2, pz - sz * edge / 2], [skin, tall, edge], { color, r: 0 });
    k.print([px - sx * edge / 2, tall / 2, pz + .0023], [edge, tall], [20, 940], slots); k.print([px + .0023, tall / 2, pz - sz * edge / 2], [edge, tall], [20, 940], slots, { turn: [0, PI / 2, 0] });
    k.box("rubber", [px - sx * .016, .008, pz - sz * .016], [.044, .016, .044], { color: "#1e2022", r: .004 });
  }
  for (const y of levels) {
    k.box("enamel", [x, y - .002, z], [w - .008, .004, d - .008], { color: "#aab2b3", r: 0 });
    for (const s of [-1, 1]) { k.box("enamel", [x, y - .016, z + s * (d / 2 - .005)], [w - .008, .034, .003], { color: "#a3acad", r: 0 }); k.box("enamel", [x + s * (w / 2 - .005), y - .016, z], [.003, .034, d - .01], { color: "#a3acad", r: 0 }); }
    for (const s of [-1, 1]) for (const q of [-.012, .012]) k.drum("alloy", [x + s * (w / 2 - .018 + q * .6), y - .016, z + d / 2 + .004], .0052, .005, { turn: [PI / 2, 0, 0], sides: 6 });
  }
}

// ---- On the shelves.
const spines = new Map<string, Paint>();
const spine = (title: string, color: string, ink: string): Paint => {
  const key = title + color; if (!spines.has(key)) spines.set(key, (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h); c.fillStyle = "#00000026"; c.fillRect(0, h * .78, w, h * .22); c.fillStyle = "#ffffff30"; c.fillRect(0, 0, w, 2);
    c.fillStyle = ink; c.font = `900 ${h * .56}px Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(title, w / 2, h * .42);
    for (const x of [.08, .92]) { c.beginPath(); c.arc(w * x, h * .4, h * .2, 0, TAU); c.fill(); }
  });
  return spines.get(key)!;
};
export function games(k: Kit, sheet: Sheet, at: V3, he: boolean) {
  const stack = [["שש־בש", "BACKGAMMON", "#8e2f27", "#f3dfb0", .38, .05], ["רמי", "RUMMY", "#24507f", "#ffffff", .36, .046], ["שחמט", "CHESS", "#e3ded0", "#23211f", .33, .04], ["טריוויה", "TRIVIA", "#2f7a54", "#ffe08a", .31, .052]] as const;
  let y = at[1];
  stack.forEach(([hebrewName, name, color, ink, w, h], i) => {
    k.at([at[0] + (i % 2) * .012, y, at[2]], [0, [-.05, .04, -.02, .12][i], 0], () => {
      const d = .26; k.box("plaster", [0, h * .3, 0], [w - .006, h * .6, d - .006], { color: "#ece7db", r: .001 }); k.box("plaster", [0, h * .58, 0], [w, h * .82, d], { color, r: .0015 });
      const paint = spine(he ? hebrewName : name, color, ink); glossy(k, sheet, [0, h * .58, d / 2 + .0008], [w - .002, h * .8], [240, 30], paint); glossy(k, sheet, [w / 2 + .0008, h * .58, 0], [d - .002, h * .8], [168, 30], paint, [0, PI / 2, 0]);
      k.box("gloss", [0, h * .99 + .0005, 0], [w - .002, .001, d - .002], { color, r: 0 });
    });
    y += h;
  });
}
export function tissue(k: Kit, at: V3) {
  const r = .054, hole = .021, h = .098;
  k.at(at, [0, 0, 0], () => {
    turned(k, "linen", [0, 0, 0], [[hole, .002], [r * .7, 0], [r - .004, .001], [r, .005], [r, h - .005], [r - .004, h - .001], [r * .7, h], [hole, h - .002]], { color: "#f5f3ec", sides: 24 });
    turned(k, "plaster", [0, 0, 0], [[hole, h - .001], [hole - .0015, h - .001], [hole - .0015, .002]], { color: "#a88c68", sides: 16 });
    // The loose end.
    k.box("linen", [r * .62, h * .5, r * .8], [.03, h - .006, .0012], { color: "#ebe8df", r: 0, turn: [0, .66, 0] });
  });
}
const tinned = new Map<string, Paint>();
const tinLabel = (title: string, color: string, dot: string): Paint => {
  const key = title + color; if (!tinned.has(key)) tinned.set(key, (c, w, h) => {
    const random = stream(title.length * 97 + 5); c.fillStyle = color; c.fillRect(0, 0, w, h); c.fillStyle = "#fffdf4"; c.beginPath(); c.ellipse(w / 2, h * .36, w * .2, h * .27, 0, 0, TAU); c.fill();
    c.fillStyle = color; c.textAlign = "center"; c.textBaseline = "middle"; c.direction = hebrew(title) ? "rtl" : "ltr"; c.font = `900 ${h * (title.length > 5 ? .17 : .27)}px Arial, sans-serif`; c.fillText(title, w / 2, h * .37, w * .36);
    for (let i = 0; i < 70; i++) { c.fillStyle = dot; c.globalAlpha = .75 + random() * .25; c.beginPath(); c.arc(w * (.28 + random() * .44), h * (.78 + random() * .22), h * .055, 0, TAU); c.fill(); c.strokeStyle = "#0002"; c.stroke(); } c.globalAlpha = 1;
    c.fillStyle = "#fff"; c.fillRect(w * .08, h * .15, w * .12, h * .42); c.fillStyle = "#222"; for (let i = 0; i < 14; i++) c.fillRect(w * .09 + i * w * .0076, h * .2, i % 3 ? 1 : 2, h * .28);
  });
  return tinned.get(key)!;
};
export function tin(k: Kit, sheet: Sheet, at: V3, title: string, color: string, dot: string, r = .037, h = .108, turn = 0) {
  k.at(at, [0, 0, 0], () => {
    turned(k, "alloy", [0, 0, 0], [[0, .003], [r - .004, .003], [r - .002, 0], [r + .0008, .001], [r + .0008, .004], [r - .0008, .007], [r - .0008, h - .007], [r + .0008, h - .004], [r + .0008, h - .001], [r - .002, h], [r - .004, h - .004], [r * .5, h - .0045], [0, h - .004]], { color: "#d7dadc", sides: 24 });
    label(k, sheet, [0, h / 2, 0], r, h - .018, [256, h < .07 ? 64 : 96], tinLabel(title, color, dot), "sleek", turn);
    // The ring to open it with.
    k.ring("alloy", [0, h - .0015, r * .42], .008, .0014, { turn: [PI / 2, 0, 0] });
  });
}
const swirl: Paint = (c, w, h) => {
  c.fillStyle = "#3c5f78"; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 1, 0, TAU); c.fill();
  for (const [ink, wide, off] of [["#1f3444", 5, 0], ["#b8a06a", 2, 2.4]] as const) { c.strokeStyle = ink; c.lineWidth = wide; c.beginPath(); for (let a = 0; a < TAU * 6.4; a += .12) { const r = a / (TAU * 6.4) * (w / 2 - 4); c.lineTo(w / 2 + cos(a + off) * r, h / 2 + sin(a + off) * r); } c.stroke(); }
};
// A sleeping bag, rolled tight and pulled in by its two straps.
export function bedroll(k: Kit, at: V3, r: number, length: number) {
  const straps = [-.27, .27];
  k.at(at, [0, 0, 0], () => {
    const pinch = (x: number) => 1 - .07 * straps.reduce((sum, s) => sum + Math.exp(-(((x - s * length) / .022) ** 2)), 0) - .05 * smooth(.43, .5, abs(x / length));
    k.add("linen", surface(44, 36, (u, v) => { const x = (u - .5) * length, a = -v * TAU, puff = 1 + .012 * sin(a * 3 + x * 30) + .01 * sin(x * 74 + a * 2); return [x, r + cos(a) * r * pinch(x) * puff * .97, sin(a) * r * pinch(x) * puff]; }), [0, 0, 0], { color: "#3c6785" });
    for (const s of [-1, 1]) k.print([s * (length / 2 - .001), r, 0], [r * 1.94, r * 1.94], [128, 128], swirl, { turn: [0, s * PI / 2, 0] });
    for (const s of straps) {
      k.add("rubber", surface(24, 1, (u, v) => [s * length + (v - .5) * .022, r + cos(-u * TAU) * r * .945, sin(-u * TAU) * r * .955]).scale(1, 1, 1), [0, 0, 0], { color: "#17191c" }); k.box("gloss", [s * length, r + .03, r * .94], [.034, .026, .01], { color: "#101214", r: .003 });
      band(k, "rubber", [[s * length, r + .016, r * .97], [s * length + .004, r - .03, r * 1.02], [s * length + .008, r - .075, r * .98]], .018, .002, [1, 0, 0], { color: "#17191c" });
    }
  });
}
const dial: Paint = (c, w, h) => {
  c.fillStyle = "#25282c"; c.fillRect(0, 0, w, h); c.fillStyle = "#0b0c0e"; for (let y = 0; y < 11; y++) for (let x = 0; x < 12; x++) { const dx = x - 5.5, dy = y - 5; if (dx * dx + dy * dy < 31) { c.beginPath(); c.arc(w * .27 + dx * 7.4, h * .53 + dy * 7.4, 2.5, 0, TAU); c.fill(); } }
  c.fillStyle = "#f0dda0"; c.fillRect(w * .54, h * .2, w * .4, h * .26); c.fillStyle = "#2b251a"; c.font = `700 ${h * .08}px Arial, sans-serif`; c.textAlign = "center";
  [88, 92, 96, 100, 104, 108].forEach((mhz, i) => { const x = w * (.57 + i * .068); c.fillText(String(mhz), x, h * .3); c.fillRect(x, h * .33, 1.4, h * .09); }); for (let i = 0; i < 28; i++) c.fillRect(w * (.56 + i * .013), h * .38, 1, h * .05);
  c.fillStyle = "#d8301f"; c.fillRect(w * .72, h * .2, 2, h * .26); c.fillStyle = "#a9adb2"; c.font = `800 ${h * .085}px Arial, sans-serif`; c.fillText("FM · AM", w * .74, h * .6);
};
export function radio(k: Kit, sheet: Sheet, at: V3, turn: number) {
  k.at(at, [0, turn, 0], () => {
    shell(k, "enamel", [0, .004, 0], [.27, .155, .075], .014, { color: "#2a2d32" }); glossy(k, sheet, [0, .0815, .0382], [.246, .134], [256, 140], dial);
    for (const x of [.045, .09]) { k.drum("alloy", [x, .04, .045], .0125, .014, { turn: [PI / 2, 0, 0], sides: 20 }); k.box("plastic", [x, .046, .0525], [.002, .01, .001], { color: "#1b1c1f", r: 0 }); }
    band(k, "enamel", [[-.118, .15, 0], [-.116, .186, 0], [-.09, .2, 0], [.09, .2, 0], [.116, .186, 0], [.118, .15, 0]], .02, .008, [0, 0, 1], { color: "#1d1f23" });
    k.rod("alloy", [.118, .155, -.028], [.19, .4, -.05], .0022); k.rod("alloy", [.19, .4, -.05], [.213, .48, -.057], .0014); k.ball("alloy", [.213, .482, -.057], .004); for (const x of [-.1, .1]) k.box("rubber", [x, .003, 0], [.03, .006, .05], { color: "#111", r: .001 });
  });
}
// Blankets, folded by somebody who cared. The fold faces the room.
export function folded(k: Kit, at: V3, w: number, d: number, layers: readonly (readonly [color: string, thick: number])[]) {
  let y = at[1];
  layers.forEach(([color, t], n) => {
    const r = t / 2, give = w - n * .012, shift = (k.random() - .5) * .012;
    k.at([at[0] + shift, y + r, at[2]], [0, (k.random() - .5) * .07, 0], () => {
      k.add("linen", surface(18, 20, (u, v) => {
        // Along the top from the back, round the fold, and back underneath.
        const x = (u - .5) * give, s = (1 - v) * 3, sag = .003 * sin(x * 31 + n * 2) + .0025 * sin(x * 67 + n);
        if (s < 1) return [x, r + sag * s, -d / 2 + s * (d - r)]; if (s < 2) { const a = (s - 1) * PI; return [x, cos(a) * r + sag * cos(a), d / 2 - r + sin(a) * (r + sag)]; } return [x, -r, d / 2 - r - (s - 2) * (d - r)];
      }), [0, 0, 0], { color });
      for (const s of [-1, 1]) for (const q of [-.25, .25]) k.box("linen", [s * (give / 2 - .006), q * t * .94, -r * .4], [.012, t * .44, d - r * 1.3], { color, r: .004 });
    });
    y += t;
  });
}
export function toolbox(k: Kit, at: V3, turn: number) {
  const red = "#b3291f", w = .4, d = .19;
  k.at(at, [0, turn, 0], () => {
    k.box("enamel", [0, .062, 0], [w, .124, d], { color: red, r: .006 }); k.hull("enamel", [[-d / 2 - .002, 0], [d / 2 + .002, 0], [d / 2 + .002, .022], [d * .3, .062], [-d * .3, .062], [-d / 2 - .002, .022]], w + .004, [0, .126, 0], { color: "#c03226", turn: [0, PI / 2, 0], r: .006, bevel: .002 });
    k.box("rubber", [0, .1255, 0], [w + .001, .003, d + .001], { color: "#3a0d09", r: 0 });
    for (const x of [-.12, .12]) { k.box("alloy", [x, .124, d / 2 + .006], [.032, .05, .006], { r: .002 }); k.box("alloy", [x, .14, d / 2 + .01], [.022, .012, .006], { r: .002 }); }
    band(k, "alloy", [[-.085, .186, 0], [-.08, .206, 0], [-.06, .214, 0], [.06, .214, 0], [.08, .206, 0], [.085, .186, 0]], .008, .008, [0, 0, 1]); k.drum("rubber", [0, .214, 0], .0105, .1, { turn: [0, 0, PI / 2], color: "#17181a", sides: 14 });
    for (const s of [-1, 1]) for (const e of [-1, 1]) k.box("alloy", [s * (w / 2 - .008), .012, e * (d / 2 - .008)], [.022, .024, .022], { r: .002 });
  });
}

// ---- Steel in the wall: the filter, its hose and the two pipes.
const filterFace = (he: boolean): Paint => he ? filterHe : filterEn;
const makeFilter = (title: string, line: string): Paint => (c, w, h) => {
  c.fillStyle = "#e7e5dc"; c.fillRect(0, 0, w, h); c.strokeStyle = "#8a8d8a"; c.lineWidth = 2; c.strokeRect(5, 5, w - 10, h - 10);
  for (let y = 0; y < 9; y++) { c.fillStyle = "#4a4e50"; c.fillRect(w * .07, h * (.14 + y * .075), w * .36, h * .034); c.fillStyle = "#ffffffb0"; c.fillRect(w * .07, h * (.174 + y * .075), w * .36, 1.5); }
  c.fillStyle = "#1f4f7d"; c.fillRect(w * .5, h * .13, w * .43, h * .2); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.direction = hebrew(title) ? "rtl" : "ltr"; c.font = `800 ${h * .11}px Arial, sans-serif`; c.fillText(title, w * .715, h * .235, w * .4);
  c.fillStyle = "#30343a"; c.font = `600 ${h * .062}px Arial, sans-serif`; c.fillText(line, w * .715, h * .41, w * .42); c.fillStyle = "#30343a88"; for (let i = 0; i < 4; i++) c.fillRect(w * .53, h * (.48 + i * .04), w * (.37 - i % 2 * .07), 2);
};
const filterHe = makeFilter("מערכת סינון", "לשימוש בחירום בלבד"), filterEn = makeFilter("AIR FILTER", "EMERGENCY USE ONLY");
export function airFilter(k: Kit, sheet: Sheet, at: V3, port: V3, he: boolean) {
  const [x, y, z] = at, w = .46, h = .32, d = .17;
  shell(k, "enamel", [x, y, z + d / 2], [w, h, d], .016, { color: "#e2e0d6" }); glossy(k, sheet, [x, y + h / 2, z + d + .0012], [w - .04, h - .04], [336, 224], filterFace(he));
  k.drum("enamel", [x + .09, y + .065, z + d + .006], .028, .012, { turn: [PI / 2, 0, 0], color: "#24272b", sides: 24 }); k.box("gloss", [x + .09, y + .065, z + d + .016], [.008, .04, .012], { color: "#d8d5ca", r: .002, turn: [0, 0, -.7] }); k.drum("led", [x + .17, y + .065, z + d + .003], .006, .004, { turn: [PI / 2, 0, 0], color: "#39d06a", sides: 12 });
  const sx = x + w / 2, sy = y + h * .62, mid = z + d * .55; k.drum("enamel", [sx + .01, sy, mid], .046, .03, { turn: [0, 0, PI / 2], color: "#6d7274", sides: 22 });
  hose(k, [[sx + .02, sy, mid], [sx + .1, sy + .01, mid + .01], [port[0] - .02, sy + .12, mid + .05], [port[0], (sy + port[1]) / 2, mid + .05], [port[0], port[1] - .1, mid + .05], [port[0], port[1] - .01, z + .13], [port[0], port[1], z + .07]], .036, "#b9bcb8");
}
export function pipe(k: Kit, at: V3, r: number, capped: boolean) {
  const flat: V3 = [PI / 2, 0, 0], [x, y, z] = at;
  k.drum("enamel", [x, y, z + .012], r + .03, .024, { turn: flat, color: "#aeb6b6", sides: 30 }); k.drum("rubber", [x, y, z + .027], r + .012, .006, { turn: flat, color: "#1c1e20", sides: 30 }); k.drum("enamel", [x, y, z + .042], r + .006, .026, { turn: flat, color: "#c6cccb", sides: 30 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; k.drum("alloy", [x + cos(a) * (r + .021), y + sin(a) * (r + .021), z + .027], .0062, .008, { turn: flat, sides: 6 }); }
  if (capped) { k.drum("alloy", [x, y, z + .062], .011, .02, { turn: flat, sides: 12 }); k.at([x, y, z + .07], [0, 0, .5], () => { for (const s of [-1, 1]) k.hull("enamel", [[0, -.007], [s * .03, -.014], [s * .038, 0], [s * .03, .014], [0, .007]], .008, [0, 0, 0], { color: "#8e2a22", r: .004, bevel: .002 }); }); }
}
const rules = (he: boolean): Paint => he ? rulesHe : rulesEn;
const makeRules = (title: string): Paint => (c, w, h) => {
  c.fillStyle = "#f6f4ec"; c.fillRect(0, 0, w, h); c.fillStyle = "#e0701c"; c.fillRect(0, 0, w, h * .17); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.direction = hebrew(title) ? "rtl" : "ltr"; c.font = `800 ${h * .085}px Arial, sans-serif`; c.fillText(title, w / 2, h * .09, w * .9);
  for (let i = 0; i < 4; i++) { const y = h * (.27 + i * .18); c.fillStyle = ["#1f4f7d", "#c23b2a", "#2f7a54", "#8a6a1c"][i]; c.beginPath(); c.arc(w * .84, y, h * .05, 0, TAU); c.fill(); c.fillStyle = "#3a3d42"; for (let j = 0; j < 3; j++) c.fillRect(w * (.1 + (j === 2 ? .2 : 0)), y - h * .035 + j * h * .03, w * (j === 2 ? .4 : .6), 2.4); }
};
const rulesHe = makeRules("הנחיות למרחב המוגן"), rulesEn = makeRules("SAFE ROOM RULES");
export const rulesSheet = (k: Kit, at: V3, he: boolean) => { k.print(at, [.21, .297], [170, 240], rules(he), { turn: [0, 0, .012], bend: .008 }); for (const s of [-1, 1]) k.box("gloss", [at[0] + s * .08, at[1] + .15, at[2] + .0015], [.045, .017, .0006], { color: "#e6dfc2", r: 0, turn: [0, 0, s * .5] }); };

const extinguisherLabel: Paint = (c, w, h) => { c.fillStyle = "#f4f1e8"; c.fillRect(0, 0, w, h); c.fillStyle = "#b71f1a"; c.fillRect(0, 0, w, h * .24); c.fillStyle = "#26282c"; for (let i = 0; i < 3; i++) { c.fillRect(w * (.3 + i * .15), h * .34, w * .11, h * .28); } for (let i = 0; i < 4; i++) c.fillRect(w * .3, h * (.7 + i * .06), w * .4, 2); c.fillStyle = "#fff"; c.font = `800 ${h * .15}px Arial`; c.textAlign = "center"; c.fillText("FIRE · אש", w / 2, h * .18); };
export function extinguisher(k: Kit, sheet: Sheet, at: V3) {
  // Hangs on the left wall: x is out of it.
  const r = .056, h = .36, red = "#c2211b"; k.at(at, [0, PI / 2, 0], () => {
    const z = r + .012; turned(k, "gloss", [0, 0, z], [[0, .004], [r - .012, 0], [r - .003, .004], [r, .016], [r, h - .05], [r - .006, h - .026], [r - .022, h - .008], [.02, h], [0, h]], { color: red, sides: 26 }); label(k, sheet, [0, h * .47, z], r + .0006, .15, [256, 110], extinguisherLabel);
    k.drum("alloy", [0, h + .012, z], .017, .03, { sides: 16 }); k.box("enamel", [0, h + .04, z + .012], [.018, .012, .1], { color: "#1a1b1e", r: .004, turn: [-.16, 0, 0] }); k.box("alloy", [0, h + .022, z + .03], [.014, .008, .07], { r: .003, turn: [.1, 0, 0] });
    k.drum("alloy", [.024, h + .012, z], .013, .014, { turn: [0, 0, PI / 2], sides: 18 }); k.drum("led", [.0315, h + .012, z], .0095, .0015, { turn: [0, 0, PI / 2], color: "#3b5a34", sides: 16 }); k.ring("alloy", [-.022, h + .03, z + .02], .011, .0018, { turn: [0, PI / 2, 0] });
    k.cable("rubber", [[0, h + .01, z + .016], [-.03, h + .012, z + .05], [-.066, h - .05, z + .03], [-.068, h * .55, z + .012], [-.066, h * .36, z + .01]], .0075, { color: "#17181a", steps: 36 }); k.drum("rubber", [-.066, h * .3, z + .01], .012, .06, { top: .008, color: "#17181a", sides: 12 });
    k.box("enamel", [0, h * .7, .004], [.05, .16, .008], { color: "#2a2c30", r: .002 }); k.ring("enamel", [0, h * .76, z], r + .003, .003, { turn: [PI / 2, 0, 0], color: "#2a2c30" });
  });
}
// A socket with a plug in it, on the trunking that runs up to the ceiling: nobody cuts into these walls.
export function socket(k: Kit, at: V3, ceiling: number) {
  const [x, y, z] = at, white = "#ece9e0"; k.box("enamel", [x + .009, (y + ceiling) / 2, z], [.018, ceiling - y, .026], { color: "#e6e2d6", r: 0 }); k.box("enamel", [x + .016, y, z], [.032, .09, .09], { color: white, r: .008 }); k.box("enamel", [x + .034, y, z], [.004, .066, .066], { color: "#f6f4ee", r: .002 });
  k.drum("gloss", [x + .05, y - .004, z], .021, .03, { turn: [0, 0, PI / 2], color: "#f3f1ea", sides: 18 }); k.box("led", [x + .0365, y + .026, z + .022], [.0015, .006, .012], { color: "#7a2a12", r: 0 });
}
const sockets: Paint = (c, w, h) => { c.fillStyle = "#efece3"; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = w * (.14 + i * .2), y = h / 2; c.fillStyle = "#cfcabd"; c.beginPath(); c.arc(x, y, h * .36, 0, TAU); c.fill(); c.strokeStyle = "#a29d90"; c.lineWidth = 2; c.stroke(); c.fillStyle = "#1a1a1c"; for (const [dx, dy] of [[-.14, -.08], [.14, -.08], [0, .17]]) { c.beginPath(); c.arc(x + dx * h, y + dy * h, h * .055, 0, TAU); c.fill(); } } c.fillStyle = "#c8281a"; c.fillRect(w * .89, h * .28, w * .07, h * .44); c.fillStyle = "#ff8a6a"; c.fillRect(w * .9, h * .3, w * .05, h * .18); };
export function extension(k: Kit, sheet: Sheet, at: V3, turn: number) {
  k.at(at, [0, turn, 0], () => {
    shell(k, "enamel", [0, 0, 0], [.32, .038, .056], .012, { color: "#ece9df" }); glossy(k, sheet, [0, .0386, 0], [.29, .04], [290, 40], sockets, [-PI / 2, 0, 0]);
    // A charger in the first, the laptop in the third.
    k.box("gloss", [-.103, .06, 0], [.036, .044, .034], { color: "#f6f5f0", r: .006 }); k.box("rubber", [.013, .056, 0], [.03, .036, .034], { color: "#1b1c1f", r: .006 });
  });
}

// ---- Cloth.
// A pillow: full in the middle, thin at the seam, creased where a head has been.
export function pillow(k: Kit, at: V3, [w, h, d]: V3, turn: V3, color: string) {
  const geometry = new SphereGeometry(1, 40, 24), { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i), r = min(1, Math.hypot(x, z)), c = r ? x / r : 1, s = r ? z / r : 0, square = 1 / (abs(c) ** 5.5 + abs(s) ** 5.5) ** (1 / 5.5), a = Math.atan2(s, c);
    const full = Math.sqrt(max(0, 1 - r ** 3.4)), crease = .006 * sin(a * 13 + 1.3) * r ** 4 * full + .004 * sin(x * 9 + z * 5) * full, dent = y > 0 ? .022 * Math.exp(-((x * 1.7) ** 2 + (z * 2.3) ** 2)) : 0;
    position.setXYZ(i, r * c * square * w / 2, Math.sign(y) * (full * h / 2 + crease) - dent, r * s * square * d / 2);
  }
  geometry.computeVertexNormals(); k.add("linen", geometry, [at[0], at[1] + h / 2, at[2]], { color, turn });
}
const plaid: Paint = (c, w, h) => {
  c.fillStyle = "#3f607f"; c.fillRect(0, 0, w, h); const n = 6, q = w / n;
  for (let i = 0; i < n * 2; i++) for (const across of [true, false]) { const at = i * q; for (const [off, wide, ink] of [[.1, .34, "#22384f88"], [.56, .05, "#e8dcc0b0"], [.64, .05, "#e8dcc0b0"], [.82, .08, "#a8483abb"]] as const) { c.fillStyle = ink; if (across) c.fillRect(0, at + off * q, w, wide * q); else c.fillRect(at + off * q, 0, wide * q, h); } }
  // The weave, just visible.
  c.fillStyle = "#ffffff0c"; for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1); c.fillStyle = "#0000000f"; for (let x = 0; x < w; x += 3) c.fillRect(x, 0, 1, h);
};
// A mattress on the floor, a sheet, and a blanket that somebody has thrown back.
export function bed(k: Kit, sheet: Sheet, x: number, z0: number, z1: number, w: number) {
  const top = .17, len = z1 - z0, zc = (z0 + z1) / 2;
  shell(k, "linen", [x, .004, zc], [w, top, len], .035, { color: "#e4dfd1" }, (px, pz) => .002 * sin(px * 40) * sin(pz * 37));
  for (const y of [.03, top - .024]) { const a = w / 2 + .001, b = len / 2 + .001, q = .035; k.cable("linen", [[-a, y, q - b], [-a, y, 0], [-a, y, b - q], [-a + q * .3, y, b - q * .3], [q - a, y, b], [0, y, b], [a - q, y, b]].map(([px, py, pz]): V3 => [x + px, py, zc + pz]), .0045, { color: "#7f93a3", steps: 60, sides: 6 }); }
  const near = z1, from = z0 + len * .4, hang = .125;
  // Distance along the cloth, turned into a place: flat on top, then over the edge.
  const over = (s: number, edge: number): [number, number] => { const r = .03, q = s - (edge - r), arc = r * PI / 2; if (q <= 0) return [s, 0]; if (q < arc) return [edge - r + sin(q / r) * r, -(1 - cos(q / r)) * r]; return [edge, -r - (q - arc)]; };
  const puff = (sx: number, sz: number) => .036 + .012 * sin(sx * 8 + sz * 5) + .009 * sin(sx * 17 - sz * 11 + 1) + .007 * sin(sz * 24 + sx * 6);
  k.add("print", printed(surface(54, 54, (u, v) => {
    const sx = (1 - u) * (w + hang) - .03 * sin(v * 7), sz = (1 - v) * (near - from + hang) + .05 * sin(u * 5 + .6) * v, [dx, ya] = over(sx, w + .014), [dz, yb] = over(sz, near - from + .014), down = min(0, ya + yb), loft = puff(sx, sz);
    const hangs = smooth(0, .09, -down), ripple = hangs * (.012 * sin(sz * 23 + 2) + .007 * sin(sx * 27)) + .008 * hangs;
    return [x + w / 2 - dx - (ya < -.02 ? ripple : 0), max(.006, top + loft * (1 - hangs * .5) + down), from + dz + (yb < -.02 ? ripple : 0)];
  }), sheet.place(512, 512, plaid)), [0, 0, 0], {}, true);
  // The top sheet, turned down over the blanket.
  k.add("linen", surface(40, 12, (u, v) => {
    const sx = (1 - u) * (w + .012), line = .05 * sin((1 - sx / (w + hang)) * 5 + .6), sz = line + .15 - v * .24, rim = Math.sqrt(max(0, 1 - ((v - .5) * 2) ** 4)), bend = smooth(w - .04, w + .012, sx);
    return [x + w / 2 - sx, top + puff(sx, max(line, sz)) * smooth(line - .09, line + .02, sz) + .016 * rim + .003 * sin(sx * 38 + v * 3) - .03 * bend, from + sz];
  }), [0, 0, 0], { color: "#efeadd" });
  pillow(k, [x + .01, top - .006, z0 + .24], [.6, .15, .4], [.03, -.1, 0], "#f4f0e6"); pillow(k, [x - .06, top + .085, z0 + .2], [.5, .13, .34], [.16, .16, .02], "#9fb4bf");
}
const kilim: Paint = (c, w, h) => {
  const f = 26, red = "#84392d", navy = "#2a3a49", cream = "#cfc3a5", ochre = "#ab8140", random = stream(73);
  c.clearRect(0, 0, w, h); c.lineWidth = 2; for (let y = 2; y < h; y += 5) for (const x of [0, w - f]) { c.strokeStyle = random() < .5 ? "#d9cdb0" : "#c4b696"; c.beginPath(); c.moveTo(x, y + random() * 3); c.lineTo(x + f, y + random() * 3); c.stroke(); }
  c.save(); c.beginPath(); c.rect(f, 0, w - f * 2, h); c.clip(); c.fillStyle = red; c.fillRect(0, 0, w, h);
  const stripe = (x: number, wide: number, color: string) => { c.fillStyle = color; c.fillRect(x, 0, wide, h); c.fillRect(w - x - wide, 0, wide, h); };
  stripe(f + 16, 62, navy); stripe(f + 86, 8, cream); stripe(f + 100, 8, ochre);
  const gem = (x: number, y: number, a: number, b: number, color: string) => { const n = 6; c.fillStyle = color; for (let i = -n; i <= n; i++) { const s = 1 - abs(i) / (n + 1); c.fillRect(x - a * s, y + (i - .5) * b * 2 / (n * 2 + 1), a * 2 * s, b * 2 / (n * 2 + 1) + .6); } };
  for (let y = 30; y < h; y += 60) for (const x of [f + 47, w - f - 47]) { gem(x, y, 24, 24, ochre); gem(x, y, 13, 13, cream); gem(x, y, 5, 5, red); }
  const x0 = f + 124, wide = w - x0 * 2; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = x0 + (i + .5) * wide / 4, y = (j + .5) * h / 3, a = wide / 8.3, b = h / 6.3; gem(x, y, a, b, (i + j) % 2 ? navy : cream); gem(x, y, a * .74, b * .74, (i + j) % 2 ? ochre : red); gem(x, y, a * .5, b * .5, (i + j) % 2 ? red : navy); gem(x, y, a * .22, b * .22, cream); }
  // Wool: rows of knots, and dye lots that never match.
  for (let y = 0; y < h; y += 3) { c.fillStyle = `rgba(0,0,0,${.05 + random() * .07})`; c.fillRect(0, y, w, 1); c.fillStyle = `rgba(${random() < .5 ? "255,240,210" : "20,10,5"},${random() * .07})`; c.fillRect(0, y, w, 3); } for (let x = 0; x < w; x += 4) { c.fillStyle = "#0000000e"; c.fillRect(x, 0, 1, h); } c.restore();
};
export function rug(k: Kit, sheet: Sheet, at: V3, w: number, d: number, turn: number) {
  k.add("print", printed(surface(36, 24, (u, v) => { const edge = max(abs(u - .5), abs(v - .5)) * 2; return [(u - .5) * w, .007 + .003 * sin(u * 13 + v * 4) * sin(v * 9) + .006 * smooth(.97, 1, edge) * max(0, sin(u * 17 + v * 11)), (.5 - v) * d]; }), sheet.place(896, 600, kilim)), at, { turn: [0, turn, 0] }, true);
}

// ---- The case nobody unpacked: a ribbed shell, a zip, four wheels.
export function suitcase(k: Kit, at: V3, turn: number) {
  const w = .27, h = .62, d = .44, y = .055, color = "#2b5f63";
  k.at(at, [0, turn, 0], () => {
    const rib = (v: number) => { const s = abs(((v / .05) % 1 + 1) % 1 - .5) * 2; return .0065 * smooth(.3, .55, s); };
    shell(k, "gloss", [0, y, 0], [w, h, d], .05, { color }, (x, z, nx) => abs(nx) > .7 ? rib(z) * smooth(.19, .15, abs(z)) : 0);
    // The zip runs all the way round, with the lid's rim either side of it.
    const loop = (off: number, r: number, finish: Finish, ink: string) => { const a = h / 2 + off, b = d / 2 + off, q = .05; const points: V3[] = []; for (const [sy, sz, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 4; i++) { const t = (from + i / 4) * PI / 2; points.push([0, y + h / 2 + sy * (a - q) + cos(t) * q, sz * (b - q) + sin(t) * q]); } k.cable(finish, points, r, { color: ink, closed: true, steps: 120, sides: 6 }); };
    loop(.0005, .006, "rubber", "#101416"); k.at([-.012, 0, 0], [0, 0, 0], () => loop(.001, .0035, "gloss", "#234e52")); k.at([.012, 0, 0], [0, 0, 0], () => loop(.001, .0035, "gloss", "#234e52"));
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      const wx = s * .085, wz = e * .165; k.box("enamel", [wx, .052, wz], [.05, .03, .05], { color: "#15181a", r: .008 }); for (const q of [-.013, .013]) k.drum("rubber", [wx + .006, .024, wz + q], .024, .015, { turn: [PI / 2, 0, 0], color: "#26282b", sides: 18 }); k.drum("alloy", [wx + .006, .024, wz], .007, .046, { turn: [PI / 2, 0, 0], sides: 10 });
    }
    const top = y + h; for (const z of [-.085, .085]) { k.box("enamel", [-.07, top + .002, z], [.034, .012, .034], { color: "#16191b", r: .004 }); k.rod("alloy", [-.07, top, z], [-.07, top + .19, z], .0075, { sides: 12 }); k.rod("alloy", [-.07, top + .19, z], [-.07, top + .3, z], .0058, { sides: 12 }); }
    band(k, "enamel", [[-.07, top + .285, -.092], [-.07, top + .305, -.088], [-.07, top + .315, -.05], [-.07, top + .316, .05], [-.07, top + .305, .088], [-.07, top + .285, .092]], .03, .024, [1, 0, 0], { color: "#17191c" });
    band(k, "rubber", [[.05, top - .004, -.075], [.05, top + .018, -.055], [.05, top + .026, 0], [.05, top + .018, .055], [.05, top - .004, .075]], .026, .008, [1, 0, 0], { color: "#1a1d1f" });
    // A tag from the last flight that was not cancelled.
    band(k, "rubber", [[.05, top + .02, .05], [.075, top + .015, .07], [.13, top - .05, .085]], .006, .002, [0, 0, 1], { color: "#111" }); k.print([.152, top - .11, .088], [.05, .12], [64, 150], tag, { turn: [.06, PI / 2, .08] });
  });
}
const tag: Paint = (c, w, h) => { c.fillStyle = "#f6f4ee"; c.fillRect(0, 0, w, h); c.fillStyle = "#1a1c20"; c.font = `900 ${w * .36}px Arial, sans-serif`; c.textAlign = "center"; c.fillText("TLV", w / 2, h * .2); for (let i = 0; i < 24; i++) c.fillRect(w * .14, h * .3 + i * h * .022, w * .72, i % 3 ? 1.4 : 2.6); c.fillStyle = "#c2362a"; c.fillRect(0, h * .9, w, h * .1); };

// ---- The snack that gets a family through a night like this.
const snack = (he: boolean): Paint => he ? snackHe : snackEn;
const makeSnack = (title: string): Paint => (c, w, h) => {
  const random = stream(88); c.clearRect(0, 0, w, h); c.beginPath(); const teeth = 22; c.moveTo(0, 5); for (let i = 0; i <= teeth; i++) c.lineTo(i / teeth * w, i % 2 ? 0 : 5); for (let i = teeth; i >= 0; i--) c.lineTo(i / teeth * w, i % 2 ? h : h - 5); c.closePath(); c.clip();
  const back = c.createLinearGradient(0, 0, 0, h); back.addColorStop(0, "#f7cf2e"); back.addColorStop(1, "#eaa414"); c.fillStyle = back; c.fillRect(0, 0, w, h); c.fillStyle = "#c9271f"; c.beginPath(); c.ellipse(w / 2, h * .36, w * .42, h * .15, -.07, 0, TAU); c.fill();
  c.save(); c.translate(w / 2, h * .365); c.rotate(-.07); c.fillStyle = "#fff9e6"; c.textAlign = "center"; c.textBaseline = "middle"; c.direction = hebrew(title) ? "rtl" : "ltr"; c.font = `900 ${h * .17}px Arial, sans-serif`; c.fillText(title, 0, 0, w * .7); c.restore();
  // Peanut puffs, in a heap.
  for (let i = 0; i < 46; i++) { const x = w * (.12 + random() * .76), y = h * (.66 + random() * .2), a = random() * 3; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = "#a8651f"; c.beginPath(); c.ellipse(0, 2, 14, 7, 0, 0, TAU); c.fill(); c.fillStyle = ["#e3a550", "#d9973f", "#edb765"][i % 3]; c.beginPath(); c.ellipse(0, 0, 13, 6, 0, 0, TAU); c.fill(); c.restore(); }
  c.fillStyle = "#ffffff44"; for (const y of [.02, .945]) for (let i = 0; i < 4; i++) c.fillRect(0, h * y + i * 4, w, 1.6);
};
const snackHe = makeSnack("במבה"), snackEn = makeSnack("BAMBA");
export function snackBag(k: Kit, sheet: Sheet, at: V3, turn: V3, he: boolean) {
  const w = .17, h = .235, area = sheet.place(232, 320, snack(he));
  for (const s of [1, -1]) k.add("sleek", printed(surface(18, 24, (u, v) => {
    const mid = smooth(.04, .3, v) * smooth(.96, .7, v), puff = .036 * max(0, sin(u * PI)) ** .55 * mid, crimp = .0035 * sin(u * 34) * (1 - mid) + .0028 * sin(u * 21 + v * 12) * mid;
    return [(u - .5) * w * (1 - .07 * mid) * s, v * h, s * (puff + crimp * s)];
  }), area), at, { turn }, true);
}

// ---- Furniture.
// The chair every balcony has: one piece of plastic, out of one mould.
export function balconyChair(k: Kit, seat: number, w: number, d: number) {
  const color = "#eeece5", half = w / 2, hollow = (x: number) => -.05 * (1 - (x / half) ** 2), lean = (y: number) => -y * .2;
  // The seat is a shallow dish with a rolled front edge.
  k.add("enamel", surface(16, 14, (u, v) => { const x = (u - .5) * w, s = (1 - v) * 1.14; const roll = max(0, s - 1); return [x, seat - .006 * sin(u * PI) * sin(min(1, s) * PI) - roll * roll * 2, -d / 2 + min(1.06, s) * d]; }), [0, 0, 0], { color }); k.box("enamel", [0, seat - .02, 0], [w - .012, .024, d - .008], { color, r: .008 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.at([sx * (half - .012), seat - .012, sz * (d / 2 - .012)], [-sz * .13, 0, sx * .09], () => {
    // Legs are folded, not solid.
    k.hull("enamel", [[0, 0], [-sx * .062, 0], [-sx * .034, .012 - seat], [0, .012 - seat]], .007, [0, 0, 0], { color, r: .004, bevel: .002 }); k.hull("enamel", [[0, 0], [sz * .062, 0], [sz * .034, .012 - seat], [0, .012 - seat]], .007, [0, 0, 0], { color, r: .004, bevel: .002, turn: [0, PI / 2, 0] });
  });
  const back = -d / 2 + .004, high = .4, slats = 7;
  for (let i = 0; i < slats; i++) { const x = (i / (slats - 1) - .5) * (w - .07), arch = .03 * (1 - (x / half) ** 2); band(k, "enamel", [0, .33, .66, 1].map((t): V3 => { const y = t * (high + arch); return [x * (1 + .06 * t), seat + y - .01, back + hollow(x) * (.3 + .7 * t) + lean(y)]; }), i % (slats - 1) ? .034 : .046, .009, [1, 0, 0], { color }); }
  const rail = (y: number, arch: number, wide: number, grow: number) => band(k, "enamel", [-1, -.66, -.33, 0, .33, .66, 1].map((t): V3 => { const x = t * half * grow, up = y + arch * (1 - t * t); return [x, seat + up, back + hollow(t * half * .97) * (.3 + .7 * up / high) + lean(up)]; }), wide, .012, [0, 1, -.2], { color });
  rail(high, .032, .056, 1); rail(.05, .004, .034, .96);
  for (const s of [-1, 1]) band(k, "enamel", [[s * half * .98, seat + .26, back + lean(.26)], [s * (half + .008), seat + .2, back + .01], [s * (half + .014), seat + .176, -.03], [s * (half + .014), seat + .17, d / 2 - .06], [s * (half + .012), seat + .15, d / 2 - .008], [s * (half + .004), seat + .08, d / 2 + .012], [s * (half - .012), seat + .012, d / 2 - .004], [s * (half - .03), seat - .014, d / 2 - .03]], .044, .01, [1, 0, 0], { color });
}
export function stool(k: Kit, at: V3, high: number) {
  k.at(at, [0, .3, 0], () => {
    const wood = "#fff0d2"; k.drum("wood", [0, high - .014, 0], .15, .028, { color: wood, sides: 32, ease: .007 });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4, c = cos(a), s = sin(a), b = a + PI / 2; k.rod("wood", [c * .085, high - .02, s * .085], [c * .135, 0, s * .135], .0125, { color: "#f3dfba", sides: 12 }); k.rod("wood", [c * .117, .105, s * .117], [cos(b) * .117, .105, sin(b) * .117], .008, { color: "#f3dfba", sides: 10 }); }
  });
}
export function torch(k: Kit, at: V3) {
  turned(k, "enamel", at, [[0, 0], [.021, 0], [.023, .003], [.023, .03], [.015, .045], [.0145, .12], [.0165, .124], [.0165, .138], [.013, .142], [0, .142]], { color: "#24272b", sides: 20 }); k.box("gloss", [at[0], at[1] + .08, at[2] + .0145], [.009, .02, .005], { color: "#d1492c", r: .002 }); k.ring("alloy", [at[0], at[1] + .03, at[2]], .0232, .0012, { turn: [PI / 2, 0, 0] });
}
// Three broad blades with a twist in them.
export function fanBlades(k: Kit, r: number) {
  for (let i = 0; i < 3; i++) k.add("enamel", surface(12, 8, (u, v) => { const at = .03 + u * (r - .03), wide = .34 + .62 * sin(min(1, u * 1.15) * PI * .62), a = (v - .5) * wide + .3 * u; return [cos(a) * at, sin(a) * at, (v - .5) * .062 * (1 - .45 * u) + .006 * sin(v * PI)]; }), [0, 0, 0], { color: "#8fb4c9", turn: [0, 0, i / 3 * TAU] });
  for (let i = 0; i < 3; i++) k.add("enamel", surface(12, 8, (u, v) => { const at = .03 + u * (r - .03), wide = .34 + .62 * sin(min(1, u * 1.15) * PI * .62), a = (.5 - v) * wide + .3 * u; return [cos(a) * at, sin(a) * at, (.5 - v) * .062 * (1 - .45 * u) + .006 * sin(v * PI) - .002]; }), [0, 0, 0], { color: "#8fb4c9", turn: [0, 0, i / 3 * TAU] });
  k.drum("enamel", [0, 0, 0], .036, .05, { turn: [PI / 2, 0, 0], color: "#dfe3e2", sides: 20 });
}
