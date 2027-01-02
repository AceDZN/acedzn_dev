import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, Euler, ExtrudeGeometry, Float32BufferAttribute, Group, InstancedMesh, LatheGeometry,
  Matrix4, Mesh, Path, PlaneGeometry, Quaternion, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { tile, type Finish, type Finishes } from "./materials";
import { context, stream, texture } from "./textures";

export type V3 = readonly [number, number, number];
export type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void;
export type Fold = Partial<Record<Finish, Finish>>;
type Look = { color?: string; turn?: V3; grain?: 0 | 1 | 2 };

// Every label, book spine, poster and note shares one sheet.
export function printSheet() {
  const wide = 4096, high = 2048, c = context(wide, high);
  // Each print drops into the lowest place it fits, in steps of 16 pixels.
  const step = 16, tops: number[] = Array(wide / step).fill(0), known = new Map<Paint, Map<string, [number, number, number, number]>>();
  return {
    get used() { return Math.max(...tops) / high; },
    texture: texture(c, true, false),
    place(w: number, h: number, paint: Paint) {
      const same = known.get(paint) ?? new Map(), key = w + "x" + h, old = same.get(key);
      if (old) return old;
      const span = Math.ceil((w + 6) / step);
      let x = 0, y = Infinity;
      for (let i = 0; i + span <= tops.length; i++) { let top = 0; for (let j = i; j < i + span; j++) top = Math.max(top, tops[j]); if (top < y) { y = top; x = i * step; } }
      // A missing label is no reason to lose the game.
      if (y + h > high) { console.warn("The print sheet is full"); return [0, 0, 0, 0] as [number, number, number, number]; }
      tops.fill(y + h + 6, x / step, x / step + span);
      c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); paint(c, w, h); c.restore();
      const area: [number, number, number, number] = [(x + 1) / wide, (y + 1) / high, (w - 2) / wide, (h - 2) / high];
      same.set(key, area); known.set(paint, same);
      return area;
    },
  };
}
export type Sheet = ReturnType<typeof printSheet>;

// Collects parts in metres and turns them into one mesh per finish, so a
// chair of eighty parts costs four draw calls.
export class Kit {
  private readonly parts = new Map<Finish, BufferGeometry[]>();
  private frame = new Matrix4();
  readonly random: () => number;
  private readonly finishes: Finishes;
  private readonly sheet: Sheet;
  // Giant things get their texture enlarged with them.
  private readonly grain: number;
  // Finishes folded into another one: every finish is a draw call.
  private readonly fold: Fold;
  constructor(finishes: Finishes, sheet: Sheet, seed = 1, grain = 1, fold: Fold = {}) { this.grain = grain; this.fold = fold; this.finishes = finishes; this.sheet = sheet; this.random = stream(seed * 7919); }

  at(position: V3, turn: V3, add: () => void, scale = 1) {
    const before = this.frame;
    this.frame = before.clone().multiply(new Matrix4().compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(scale, scale, scale)));
    add();
    this.frame = before;
  }

  add(wanted: Finish, geometry: BufferGeometry, position: V3 = [0, 0, 0], { color = "#fff", turn = [0, 0, 0], grain }: Look = {}, keepUv = false) {
    const finish = this.fold[wanted] ?? wanted;
    const matrix = this.frame.clone().multiply(new Matrix4().compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(1, 1, 1)));
    const { position: at, normal, uv } = geometry.attributes, count = at.count, size = tile[finish] * this.grain, tint = new Color(color);
    if (!keepUv) {
      // Project the texture along the main axis of each face, in the part's
      // own space, starting somewhere else on every part.
      const shift = [this.random(), this.random()], p = new Vector3(), n = new Vector3();
      for (let i = 0; i < count; i++) {
        p.fromBufferAttribute(at, i); n.fromBufferAttribute(normal, i);
        const a = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], main = a[0] > a[1] && a[0] > a[2] ? 0 : a[1] > a[2] ? 1 : 2;
        const axes = [0, 1, 2].filter(axis => axis !== main);
        if (grain !== undefined && axes[1] === grain) axes.reverse();
        uv.setXY(i, p.getComponent(axes[0]) / size + shift[0], p.getComponent(axes[1]) / size + shift[1]);
      }
    }
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([tint.r, tint.g, tint.b], i * 3);
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    if (!geometry.index) geometry.setIndex(Array.from({ length: count }, (_, i) => i));
    for (const name of Object.keys(geometry.attributes)) if (!["position", "normal", "uv", "color"].includes(name)) geometry.deleteAttribute(name);
    geometry.applyMatrix4(matrix);
    const list = this.parts.get(finish) ?? [];
    list.push(geometry);
    this.parts.set(finish, list);
  }

  box(finish: Finish, position: V3, size: V3, look: Look & { r?: number; soft?: number } = {}) {
    const r = Math.min(look.r ?? .006, Math.min(...size) * .48);
    // Rounding nobody can see is not worth its triangles.
    const plain = !r || Math.min(...size) < .022, large = (look.soft ?? 1) > 1 && r > .055;
    this.add(finish, plain ? new BoxGeometry(...size) : large ? new RoundedBoxGeometry(...size, look.soft, r) : chamfered(size, r), position, look);
  }
  // A cylinder with eased rims.
  drum(finish: Finish, position: V3, radius: number, height: number, look: Look & { top?: number; sides?: number; ease?: number } = {}) {
    const top = look.top ?? radius, e = Math.min(look.ease ?? .004, height * .4, radius * .4, top * .4), h = height / 2;
    this.lathe(finish, position, [[0, -h], [radius - e, -h], [radius, -h + e], [top, h - e], [top - e, h], [0, h]], look);
  }
  lathe(finish: Finish, position: V3, profile: number[][], look: Look & { sides?: number } = {}) {
    // Repeat the corners, or the lathe rounds every edge over.
    const points: Vector2[] = [];
    profile.forEach(([x, y], i) => {
      points.push(new Vector2(x, y));
      if (i && i < profile.length - 1) points.push(new Vector2(x + 1e-5, y + 1e-5));
    });
    this.add(finish, new LatheGeometry(points, look.sides ?? 20), position, look);
  }
  rod(finish: Finish, from: V3, to: V3, radius: number, look: Look & { sides?: number } = {}) {
    const a = new Vector3(...from), axis = new Vector3(...to).sub(a), length = axis.length();
    const geometry = new CylinderGeometry(radius, radius, length, look.sides ?? 8);
    axis.normalize();
    geometry.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis));
    a.addScaledVector(axis, length / 2);
    this.add(finish, geometry, [a.x, a.y, a.z], look);
  }
  cable(finish: Finish, points: readonly V3[], radius: number, look: Look & { steps?: number; sides?: number; closed?: boolean } = {}) {
    const path = new CatmullRomCurve3(points.map(p => new Vector3(...p)), look.closed);
    this.add(finish, new TubeGeometry(path, look.steps ?? points.length * 6, radius, look.sides ?? 7, look.closed), [0, 0, 0], look);
  }
  // A coil lies in flat loops, each a little off the last.
  coil(finish: Finish, position: V3, radius: number, turns: number, thick: number, look: Look = {}) {
    const points: V3[] = [], total = turns * 12;
    for (let i = 0; i <= total; i++) {
      const a = i / 12 * Math.PI * 2, r = radius * (1 + .1 * Math.sin(i * 1.7));
      points.push([Math.cos(a) * r, i / total * thick * 1.1 * turns + .004 * Math.sin(i * 2.3), Math.sin(a) * r]);
    }
    this.at(position, look.turn ?? [0, 0, 0], () => this.cable(finish, points, thick, { color: look.color, steps: points.length * 2, sides: 6 }));
  }
  ring(finish: Finish, position: V3, radius: number, thick: number, look: Look & { arc?: number } = {}) {
    this.add(finish, new TorusGeometry(radius, thick, 8, 24, look.arc), position, look);
  }
  ball(finish: Finish, position: V3, radius: number, look: Look = {}) { this.add(finish, new SphereGeometry(radius, 14, 10), position, look); }

  // Sheet metal or moulded plastic with real openings. Faces +z.
  plate(finish: Finish, position: V3, size: V3, holes: readonly (readonly [x: number, y: number, w: number, h: number])[], look: Look & { r?: number; bevel?: number; hole?: number } = {}) {
    const [w, h, d] = size, bevel = look.bevel ?? .002;
    const shape = roundedRect(new Shape(), 0, 0, w - bevel * 2, h - bevel * 2, look.r ?? .01);
    for (const [x, y, hw, hh] of holes) shape.holes.push(roundedRect(new Path(), x, y, hw, hh, Math.min(hw * .49, hh * .49, look.hole ?? .012)));
    this.add(finish, new ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: (look.hole ?? .012) < .05 ? 1 : 3 }).translate(0, 0, -d / 2 + bevel), position, look);
  }
  print(position: V3, size: readonly [number, number], pixels: readonly [number, number], paint: Paint, look: Look & { bend?: number } = {}) {
    this.decal(position, size, this.sheet.place(pixels[0], pixels[1], paint), look);
  }
  decal(position: V3, size: readonly [number, number], [x, y, w, h]: readonly number[], look: Look & { bend?: number } = {}) {
    const cuts = look.bend ? 5 : 1, geometry = new PlaneGeometry(size[0], size[1], cuts, cuts), { uv, position: at } = geometry.attributes;
    for (let i = 0; i < uv.count; i++) {
      // Curl the free lower edge of a note.
      if (look.bend) { const t = 1 - uv.getY(i); at.setZ(i, look.bend * t * t * (.6 + .4 * uv.getX(i))); }
      uv.setXY(i, x + w * uv.getX(i), 1 - y - h * (1 - uv.getY(i)));
    }
    if (look.bend) geometry.computeVertexNormals();
    this.add("print", geometry, position, look, true);
  }
  // A solid pulled out of its outline. Drawn in x and y, centred on z.
  hull(finish: Finish, points: readonly (readonly [number, number])[], depth: number, position: V3, look: Look & { r?: number; bevel?: number } = {}) {
    const r = look.r ?? .08, bevel = Math.min(look.bevel ?? .03, depth * .4), shape = new Shape(), n = points.length;
    points.forEach(([x, y], i) => {
      const [ax, ay] = points[(i + n - 1) % n], [bx, by] = points[(i + 1) % n], la = Math.hypot(ax - x, ay - y), lb = Math.hypot(bx - x, by - y), q = Math.min(r, la * .45, lb * .45);
      const from = [x + (ax - x) / la * q, y + (ay - y) / la * q] as const, to = [x + (bx - x) / lb * q, y + (by - y) / lb * q] as const;
      if (i) shape.lineTo(...from); else shape.moveTo(...from);
      shape.quadraticCurveTo(x, y, ...to);
    });
    this.add(finish, new ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -depth / 2 + bevel), position, look);
  }
  build(shadow = true) {
    const group = new Group();
    this.parts.forEach((list, finish) => {
      const mesh = new Mesh(mergeGeometries(list), this.finishes[finish]);
      list.forEach(geometry => geometry.dispose());
      const solid = finish !== "glass" && finish !== "pet" && finish !== "led" && finish !== "screen";
      // Trim lies on something bigger that already throws the shadow.
      mesh.castShadow = shadow && solid && finish !== "print" && finish !== "sleek" && finish !== "alloy" && finish !== "rubber";
      mesh.receiveShadow = solid;
      group.add(mesh);
    });
    this.parts.clear();
    return group;
  }
}

export function roundedRect<T extends Path>(path: T, x: number, y: number, w: number, h: number, r: number) {
  const l = x - w / 2, b = y - h / 2, q = Math.min(r, w / 2, h / 2);
  path.moveTo(l + q, b); path.lineTo(l + w - q, b); path.quadraticCurveTo(l + w, b, l + w, b + q);
  path.lineTo(l + w, b + h - q); path.quadraticCurveTo(l + w, b + h, l + w - q, b + h);
  path.lineTo(l + q, b + h); path.quadraticCurveTo(l, b + h, l, b + h - q);
  path.lineTo(l, b + q); path.quadraticCurveTo(l, b, l + q, b);
  return path;
}

// A box with its edges cut. The faces keep their own normals and the cuts blend
// between them, so 44 triangles shade like a rounded edge.
function chamfered([w, h, d]: V3, r: number) {
  const half = [w / 2, h / 2, d / 2], points: number[] = [], normals: number[] = [], index: number[] = [];
  // One vertex per corner and axis: the corner of the face along that axis.
  const id = (sx: number, sy: number, sz: number, axis: number) => ((sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)) * 3 + axis;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (const axis of [0, 1, 2]) {
    const s = [sx, sy, sz]; for (const i of [0, 1, 2]) { points.push(s[i] * (half[i] - (i === axis ? 0 : r))); normals.push(i === axis ? s[i] : 0); }
  }
  const side = (a: number, b: number, c: number, out: readonly number[]) => {
    const p = (n: number) => new Vector3(points[n * 3], points[n * 3 + 1], points[n * 3 + 2]), origin = p(a);
    const facing = p(b).sub(origin).cross(p(c).sub(origin)).dot(new Vector3(out[0], out[1], out[2])); index.push(a, ...(facing > 0 ? [b, c] : [c, b]));
  };
  const at = (axis: number, s: number, u: number, v: number) => { const out = [0, 0, 0]; out[axis] = s; out[(axis + 1) % 3] = u; out[(axis + 2) % 3] = v; return out as [number, number, number]; };
  for (const axis of [0, 1, 2]) for (const s of [-1, 1]) {
    const out = at(axis, s, 0, 0), corner = (u: number, v: number) => id(...at(axis, s, u, v), axis);
    side(corner(-1, -1), corner(1, -1), corner(1, 1), out); side(corner(-1, -1), corner(1, 1), corner(-1, 1), out);
    // The edge this face shares with the next axis.
    const next = (axis + 1) % 3;
    for (const u of [-1, 1]) { const edge = at(axis, s, u, 0), a = id(...at(axis, s, u, -1), axis), b = id(...at(axis, s, u, 1), axis), c = id(...at(axis, s, u, 1), next), e = id(...at(axis, s, u, -1), next); side(a, b, c, edge); side(a, c, e, edge); }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) side(id(x, y, z, 0), id(x, y, z, 1), id(x, y, z, 2), [x, y, z]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3)); geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3)); geometry.setAttribute("uv", new Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2)); geometry.setIndex(index);
  return geometry;
}

// Draws only the copies of a repeated thing between two depths. The copies are
// sorted along the course once, so a stretch of it is one slice of an array.
type Crowd = { depth: Float32Array; matrices: Float32Array; colors: Float32Array | null; lo: number; hi: number };
const crowds = new WeakMap<InstancedMesh, Crowd>();
export function nearby(group: Group, nearZ: number, farZ: number) {
  for (const mesh of group.children as InstancedMesh[]) {
    if (!mesh.isInstancedMesh) continue;
    let crowd = crowds.get(mesh);
    if (!crowd) {
      const from = mesh.instanceMatrix.array, tint = mesh.instanceColor?.array, n = mesh.count, order = Array.from({ length: n }, (_, i) => i).sort((a, b) => from[b * 16 + 14] - from[a * 16 + 14]);
      const matrices = new Float32Array(n * 16), colors = tint ? new Float32Array(n * 3) : null;
      order.forEach((old, i) => { for (let j = 0; j < 16; j++) matrices[i * 16 + j] = from[old * 16 + j]; if (colors && tint) for (let j = 0; j < 3; j++) colors[i * 3 + j] = tint[old * 3 + j]; });
      crowd = { depth: Float32Array.from(order, old => from[old * 16 + 14]), matrices, colors, lo: -1, hi: -1 }; crowds.set(mesh, crowd);
    }
    let lo = 0; const { depth } = crowd; while (lo < depth.length && depth[lo] > nearZ) lo++;
    let hi = lo; while (hi < depth.length && depth[hi] >= farZ) hi++;
    mesh.visible = hi > lo;
    if (lo === crowd.lo && hi === crowd.hi) continue;
    crowd.lo = lo; crowd.hi = hi; mesh.count = hi - lo;
    for (let i = lo * 16, j = 0; i < hi * 16; i++, j++) mesh.instanceMatrix.array[j] = crowd.matrices[i];
    mesh.instanceMatrix.needsUpdate = true;
    if (crowd.colors && mesh.instanceColor) { for (let i = lo * 3, j = 0; i < hi * 3; i++, j++) mesh.instanceColor.array[j] = crowd.colors[i]; mesh.instanceColor.needsUpdate = true; }
    if (hi > lo) mesh.computeBoundingSphere();
  }
}

// The same built thing in many places, for the price of one.
export function repeat(source: Group, places: readonly Matrix4[], shades?: readonly string[]) {
  const group = new Group(), tint = new Color();
  for (const child of source.children as Mesh[]) {
    const mesh = new InstancedMesh(child.geometry, child.material, places.length);
    places.forEach((place, i) => { mesh.setMatrixAt(i, place); if (shades) mesh.setColorAt(i, tint.set(shades[i % shades.length])); });
    mesh.castShadow = child.castShadow; mesh.receiveShadow = child.receiveShadow;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}
export const placed = (position: V3, turn: V3 = [0, 0, 0], scale: number | V3 = 1) => new Matrix4().compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(...turn)), typeof scale === "number" ? new Vector3(scale, scale, scale) : new Vector3(...scale));
