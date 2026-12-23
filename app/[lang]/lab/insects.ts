import {
  BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, SphereGeometry, TubeGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Anatomical beetles, built from surfaces. +Z is forward, +Y is up, and the
// body is one unit long. Each one draws as a body and two sets of three legs.
type P3 = [number, number, number];
const { sin, cos, PI, max, min, abs, exp } = Math;

function tint(geometry: BufferGeometry, color: string, to = color) {
  const a = new Color(color), b = new Color(to), c = new Color(), at = geometry.getAttribute("position");
  geometry.computeBoundingBox();
  const { min: low, max: high } = geometry.boundingBox!, colors = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) c.lerpColors(a, b, (at.getY(i) - low.y) / max(1e-5, high.y - low.y)).toArray(colors, i * 3);
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.deleteAttribute("uv");
  return geometry.index ? geometry.toNonIndexed() : geometry;
}

// A domed plate. `outline` gives the half width along the body.
function plate(outline: (u: number) => number, length: number, height: number, z: number, y: number, ridges = 0, seam = 0) {
  const nu = 36, nv = 44, points: number[] = [], index: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, a = j / nv * PI, w = outline(u);
    const rib = ridges ? 1 + .028 * cos(ridges * 2 * a) * min(1, w * 6) : 1;
    const dip = seam * exp(-(((a - PI / 2) / .035) ** 2)) * min(1, w * 5);
    points.push(w * cos(a) * rib, y + height * (w / .3) ** .8 * sin(a) ** .82 * rib - dip, z + length * (u - .5));
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + nv + 1;
    index.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function limb(points: P3[], thick: number[], sides = 7) {
  const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)), false, "catmullrom", .2);
  const rings = 22, geometry = new TubeGeometry(curve, rings, 1, sides), at = geometry.getAttribute("position"), center = new Vector3();
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, k = t * (thick.length - 1), n = min(thick.length - 2, Math.floor(k)), r = thick[n] + (thick[n + 1] - thick[n]) * (k - n);
    curve.getPointAt(t, center);
    for (let j = 0; j <= sides; j++) {
      const v = i * (sides + 1) + j;
      at.setXYZ(v, center.x + (at.getX(v) - center.x) * r, center.y + (at.getY(v) - center.y) * r, center.z + (at.getZ(v) - center.z) * r);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}
const ball = (r: P3, at: P3) => new SphereGeometry(1, 18, 12).scale(...r).translate(...at);

export type Species = "scarab" | "runner" | "rhino" | "ghost" | "gold" | "stag";
const looks: Record<Species, { shell: string; edge: string; dark: string; ridges: number; wide: number; high: number; metal: number; rough: number; sheen: number }> = {
  scarab: { shell: "#1f8f5a", edge: "#06281c", dark: "#0d1712", ridges: 7, wide: 1, high: .27, metal: .62, rough: .25, sheen: 1 },
  runner: { shell: "#9a4a1d", edge: "#2b0f06", dark: "#1d0c06", ridges: 4, wide: .74, high: .17, metal: .15, rough: .22, sheen: .25 },
  rhino: { shell: "#33363d", edge: "#0b0c0f", dark: "#0c0c0e", ridges: 9, wide: 1.12, high: .33, metal: .72, rough: .36, sheen: .2 },
  ghost: { shell: "#9fd8ff", edge: "#29506e", dark: "#223544", ridges: 6, wide: .92, high: .25, metal: .1, rough: .08, sheen: 1 },
  gold: { shell: "#e2a62a", edge: "#6d3c05", dark: "#2a1a08", ridges: 0, wide: 1.12, high: .36, metal: .95, rough: .17, sheen: .35 },
  stag: { shell: "#4a1512", edge: "#0b0304", dark: "#0d0606", ridges: 8, wide: 1.05, high: .3, metal: .5, rough: .21, sheen: .55 },
};

export function insects() {
  const cache = new Map<Species, { body: BufferGeometry; legs: BufferGeometry[]; shell: MeshPhysicalMaterial; dark: MeshStandardMaterial }>();
  function parts(kind: Species) {
    const known = cache.get(kind);
    if (known) return known;
    const { shell, edge, dark, ridges, wide, high, metal, rough, sheen } = looks[kind], w = (value: number) => value * wide;
    const wings = plate(u => w(.3) * max(0, sin(PI * min(1, .1 + u * .9)) ** .55) * (.86 + .14 * u), .62, high, -.17, .075, ridges, .02);
    const thorax = plate(u => w(.26) * max(0, 1 - (2 * u - .78) ** 4 * .62) * min(1, (1 - u) * 9) * min(1, u * 9 + .72), .22, high * .82, .225, .072);
    const belly = ball([w(.25), .075, .42], [0, .075, -.04]);
    const face = ball([w(.14), high * .36, .1], [0, .1, .37]);
    const body = [tint(wings, edge, shell), tint(thorax, edge, shell), tint(belly, dark), tint(face, dark, edge)];
    if (kind === "gold") for (const [x, z] of [[.13, -.02], [-.13, -.02], [.16, -.24], [-.16, -.24], [.07, -.36], [-.07, -.36]] as const) {
      const lift = .075 + high * (1 - (x / w(.32)) ** 2) ** .5;
      body.push(tint(ball([.045, .02, .05], [x, lift - .022 - abs(x) * .04, z]), "#120c08"));
    }
    for (const s of [-1, 1]) {
      body.push(tint(ball([.036, .036, .036], [s * w(.12), .125, .4]), "#050505", "#2a2a2c"));
      const reach = kind === "runner" ? 1.9 : 1;
      body.push(tint(limb([[s * .07, .12, .44], [s * .15 * reach, .2, .53 * reach ** .4], [s * .24 * reach, .15, .62 * reach ** .5]], [.013, .008, .012], 5), dark, edge));
      const jaw = kind === "stag" ? 1 : kind === "rhino" ? .2 : .28;
      body.push(tint(limb([[s * .06, .1, .43], [s * .25 * jaw, .12, .43 + .2 * jaw], [s * .22 * jaw, .13, .43 + .42 * jaw], [s * .05 * jaw, .13, .43 + .56 * jaw]], [.04, .038, .026, .004], 8), edge, shell));
      if (kind === "stag") for (const [z, r] of [[.62, .1], [.76, .07]]) body.push(tint(limb([[s * .22, .125, z], [s * (.22 - r * .7), .13, z + .02], [s * (.22 - r), .13, z + .05]], [.022, .013, .002], 6), edge, shell));
    }
    if (kind === "rhino") body.push(tint(limb([[0, .14, .42], [0, .25, .56], [0, .42, .6], [0, .5, .52]], [.055, .042, .026, .006], 9), edge, "#5a5f69"));
    const legs = [0, 1].map(set => {
      const pieces: BufferGeometry[] = [];
      for (let i = 0; i < 6; i++) {
        if ((i + (i > 2 ? 1 : 0)) % 2 !== set) continue;
        const s = i < 3 ? -1 : 1, row = i % 3, z = [.24, .06, -.12][row], out = [.42, .5, .44][row] * (kind === "runner" ? 1.12 : 1), sweep = [.2, -.02, -.3][row] * (kind === "runner" ? 1.3 : 1);
        const knee: P3 = [s * out * .64, .19, z + sweep * .45], foot: P3 = [s * out, .012, z + sweep];
        pieces.push(tint(limb([[s * w(.15), .07, z], [s * out * .4, .15, z + sweep * .24], knee], [.03, .042, .024], 7), dark, edge));
        pieces.push(tint(limb([knee, [(knee[0] + foot[0]) / 2 + s * .02, .1, (knee[2] + foot[2]) / 2], foot], [.024, .019, .01], 6), dark, edge));
        pieces.push(tint(limb([foot, [s * (out + .05), .008, z + sweep * 1.2], [s * (out + .09), .014, z + sweep * 1.3]], [.009, .008, .003], 5), dark));
        for (const t of [.35, .6, .82]) {
          const x = knee[0] + (foot[0] - knee[0]) * t, y = knee[1] + (foot[1] - knee[1]) * t, d = knee[2] + (foot[2] - knee[2]) * t;
          pieces.push(tint(limb([[x, y, d], [x + s * .016, y - .01, d + .02], [x + s * .03, y - .024, d + .035]], [.007, .004, .001], 4), dark));
        }
      }
      return mergeGeometries(pieces);
    });
    const ghost = kind === "ghost";
    const made = {
      body: mergeGeometries(body), legs,
      shell: new MeshPhysicalMaterial({
        vertexColors: true, metalness: metal, roughness: rough, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: 2.2,
        iridescence: sheen, iridescenceIOR: 1.7, iridescenceThicknessRange: [260, 520], transparent: ghost, opacity: ghost ? .8 : 1,
      }),
      dark: new MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .2, envMapIntensity: 1.6, transparent: ghost, opacity: ghost ? .8 : 1 }),
    };
    cache.set(kind, made);
    return made;
  }
  return {
    make(kind: Species) {
      const { body, legs, shell, dark } = parts(kind);
      const root = new Group();
      // Ghosts and hit flashes need their own opacity and glow.
      const skin = shell.clone(), limbs = kind === "ghost" ? dark.clone() : dark;
      const trunk = new Mesh(body, skin), feet = legs.map(geometry => new Mesh(geometry, limbs));
      root.add(trunk, ...feet);
      root.traverse(part => { part.castShadow = part.receiveShadow = true; });
      return {
        root, skin, limbs,
        // Alternating tripods, the way a real one walks.
        walk(stride: number, amount: number) {
          feet.forEach((set, i) => {
            const phase = stride + i * PI;
            set.position.set(0, .03 * amount * max(0, sin(phase)), .055 * amount * cos(phase));
          });
          trunk.position.y = .008 * amount * sin(stride * 2);
          trunk.rotation.z = .03 * amount * sin(stride);
        },
        dispose() { skin.dispose(); if (limbs !== dark) limbs.dispose(); },
      };
    },
    dispose() { cache.forEach(({ body, legs, shell, dark }) => { body.dispose(); legs.forEach(leg => leg.dispose()); shell.dispose(); dark.dispose(); }); },
  };
}
export type Insect = ReturnType<ReturnType<typeof insects>["make"]>;
