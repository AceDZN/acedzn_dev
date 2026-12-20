import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide,
  Float32BufferAttribute, Group, Material, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, SphereGeometry, SRGBColorSpace, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Point = [number, number, number];
export type Paint = (ctx: CanvasRenderingContext2D) => void;
export const flat: Point = [-Math.PI / 2, 0, 0];

function canvas(w: number, h: number) {
  const surface = document.createElement("canvas");
  surface.width = w;
  surface.height = h;
  return surface.getContext("2d")!;
}

function map(ctx: CanvasRenderingContext2D) {
  const texture = new CanvasTexture(ctx.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function surface(w: number, h: number, paint: Paint) {
  const ctx = canvas(w, h);
  paint(ctx);
  return map(ctx);
}

export function randomStream() {
  let seed = 371;
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  };
}

// All paper, instrument faces and illuminated screens share one print sheet.
// Each receives a small gutter to keep neighboring ink out of its mipmaps.
export function workshopMaterials() {
  const ctx = canvas(2048, 1024);
  const atlas = map(ctx);
  const options = { vertexColors: true };
  const shade = surface(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#2e1104db");
    g.addColorStop(.51, "#2e110477");
    g.addColorStop(1, "#2e110400");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const paints = {
    matte: new MeshStandardMaterial({ ...options, roughness: .613 }),
    metal: new MeshStandardMaterial({ ...options, roughness: .269, metalness: .78, envMapIntensity: 1.23 }),
    silk: new MeshStandardMaterial({ ...options, roughness: .365, metalness: .225, envMapIntensity: 1.1, side: DoubleSide }),
    print: new MeshStandardMaterial({ ...options, roughness: .86, alphaTest: .35, map: atlas, side: DoubleSide }),
    lit: new MeshBasicMaterial({ ...options, map: atlas, toneMapped: false }),
    bulb: new MeshBasicMaterial({ ...options, toneMapped: false }),
    shade: new MeshBasicMaterial({ ...options, map: shade, transparent: true, depthWrite: false }),
  };
  let x = 0, y = 0, next = 0;

  function printUV(geometry: BufferGeometry, w: number, h: number, paint: Paint) {
    if (x + w > ctx.canvas.width) {
      x = 0;
      y = next;
    }
    if (y + h > ctx.canvas.height) throw new Error("Workshop print sheet is full");
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    paint(ctx);
    ctx.restore();
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (x + 1 + (w - 2) * uv.getX(i)) / ctx.canvas.width,
        1 - (y + 1 + (h - 2) * (1 - uv.getY(i))) / ctx.canvas.height);
    }
    next = Math.max(next, y + h + 8);
    x += w + 8;
  }
  return { ...paints, printUV };
}

type Finish = Exclude<keyof ReturnType<typeof workshopMaterials>, "printUV"> | Material;

// Work in millimetres for the small hardware. Bake local assembly transforms
// once and draw a single mesh per finish per moving assembly.
export class Assembly {
  private readonly parts = new Group();
  private parent = this.parts;
  constructor(private readonly materials: ReturnType<typeof workshopMaterials>) {}

  at(position: Point, rotation: Point, add: () => void) {
    const nest = new Group();
    nest.position.set(...position);
    nest.rotation.set(...rotation);
    const prev = this.parent;
    prev.add(nest);
    this.parent = nest;
    add();
    this.parent = prev;
  }

  add(geometry: BufferGeometry, position: Point, color: string, finish: Finish = "matte", rotation?: Point) {
    const mesh = new Mesh(geometry, typeof finish === "string" ? this.materials[finish] : finish);
    mesh.position.set(...position);
    if (rotation) mesh.rotation.set(...rotation);
    if (mesh.material.vertexColors && !geometry.hasAttribute("color")) {
      const rgb = new Color(color);
      const colors = new Float32BufferAttribute(new Float32Array(geometry.getAttribute("position").count * 3), 3);
      for (let i = 0; i < colors.count; i++) colors.setXYZ(i, rgb.r, rgb.g, rgb.b);
      geometry.setAttribute("color", colors);
    }
    this.parent.add(mesh);
    return mesh;
  }

  box(p: Point, size: Point, color: string, round = 0, finish?: Finish, rotation?: Point) {
    const geometry = round ? new RoundedBoxGeometry(...size, round > 5 ? 3 : 1, round) : new BoxGeometry(...size);
    // Cut the wide worktop from the same stock as its rolled edge. Mapping
    // every face to a full sheet compresses hundreds of rings into the lip.
    if (finish instanceof MeshStandardMaterial && finish.name === "walnut") {
      const { position, uv } = geometry.attributes;
      const [width, height, depth] = size;
      for (let i = 0; i < position.count; i++) {
        uv.setXY(i, .5 + position.getX(i) / width,
          .5 - position.getZ(i) / depth + (position.getY(i) - height / 2) / (depth + height));
      }
    }
    return this.add(geometry, p, color, finish, rotation);
  }

  cylinder(p: Point, r: number, h: number, color: string, finish?: Finish, rotation?: Point, bottom = r) {
    return this.add(new CylinderGeometry(r, bottom, h, r > 12 ? 36 : 12), p, color, finish, rotation);
  }

  bar(start: Point, end: Point, r: number, color: string, finish?: Finish) {
    const axis = new Vector3(...end).sub(new Vector3(...start));
    const mesh = this.cylinder(start, r, axis.length(), color, finish);
    mesh.position.addScaledVector(axis, .5);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), axis.normalize());
  }

  ball(p: Point, radius: number, color: string, finish: Finish = "metal") {
    return this.add(new SphereGeometry(radius, 12, 8), p, color, finish);
  }

  label(p: Point, size: [number, number], image: [number, number], paint: Paint, rotation?: Point, lit = false, geo?: BufferGeometry) {
    const geometry = geo ?? new PlaneGeometry(...size);
    this.materials.printUV(geometry, ...image, paint);
    this.add(geometry, p, "white", lit ? "lit" : "print", rotation);
  }

  shadow(x: number, z: number, w: number, d: number, y = 295.45) {
    this.add(new PlaneGeometry(w, d), [x, y, z], "white", "shade", flat);
  }

  build() {
    const result = new Group();
    result.scale.setScalar(.001);
    this.parts.updateMatrixWorld(true);
    const batches = new Map<Material, BufferGeometry[]>();
    this.parts.traverse(obj => {
      if (!(obj instanceof Mesh)) return;
      const pieces = batches.get(obj.material) ?? [];
      const geometry = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry;
      pieces.push(geometry.applyMatrix4(obj.matrixWorld));
      batches.set(obj.material, pieces);
    });
    batches.forEach((pieces, material) => {
      const mesh = new Mesh(mergeGeometries(pieces), material);
      mesh.receiveShadow = material instanceof MeshStandardMaterial;
      mesh.castShadow = mesh.receiveShadow && (material === this.materials.matte || material === this.materials.silk);
      result.add(mesh);
    });
    return result;
  }
}
