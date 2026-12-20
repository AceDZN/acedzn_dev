import { CatmullRomCurve3, LatheGeometry, TubeGeometry, Vector2, Vector3 } from "three";
import { mugEmblem } from "./mug-emblem";
import type { Assembly } from "./workshop-model";

// A single turned profile, in units of 1/50 of the cup's radius. The decal
// follows the same rings as the glaze, including the waist below the lip.
export function stoneware(a: Assembly, radius: number, side: 1 | -1 = 1) {
  const scale = radius / 50;
  const ivory = "#f5ebd8";
  const profile = [
    [0, 0], [31, 0], [33, .65], [34, 2], [34, 5],
    [35, 6], [39, 7.5], [42, 10], [45, 14], [47.5, 19],
    [49, 25], [50, 33], [50.25, 42], [49.8, 53], [48, 68], [47.5, 77],
    [47.8, 84], [48.9, 90], [49, 92], [48.5, 93.5], [47, 94.5],
    [45, 94.5], [43.5, 93.5], [43, 92], [42, 85], [42, 76], [0, 76],
  ].map(([x, y]) => new Vector2(x * scale, y * scale));
  const cup = new LatheGeometry(profile, 56);
  a.add(cup, [0, 0, 0], ivory, "silk");
  const { color, position } = cup.attributes;
  for (let i = 0; i < color.count; i++) {
    const y = position.getY(i) / scale;
    // Unglazed buff clay on the foot and occlusion inside the bowl.
    if (y <= 5) color.setXYZ(i, .43, .25, .13);
    else if (i % profile.length >= 23) {
      const light = Math.max(.13, (y - 80) / 14);
      color.setXYZ(i, light, .82 * light, .71 * light);
    }
  }
  mugEmblem(a, profile.slice(10, 16), radius);

  // Flare both ends into the wall, with a broad thumb rest at the top.
  const handle = [[44, 76], [57, 78], [70, 76], [77, 68], [78, 55],
    [74, 42], [64, 31], [53, 26], [44, 25]];
  const path = handle.map(([x, y]) => new Vector3(x * side * scale, y * scale, 0));
  const loop = new TubeGeometry(new CatmullRomCurve3(path), 32, 6.3 * scale, 12);
  const vertices = loop.attributes.position;
  const { tubularSegments, radialSegments } = loop.parameters;
  const center = new Vector3(), p = new Vector3();
  for (let ring = 0; ring <= tubularSegments; ring++) {
    loop.parameters.path.getPointAt(ring / tubularSegments, center);
    const flare = 1 + .55 * Math.max(0, (60 - Math.abs(center.x) / scale) / 16) ** 2;
    for (let j = 0; j <= radialSegments; j++) {
      const i = ring * (radialSegments + 1) + j;
      p.fromBufferAttribute(vertices, i).sub(center).multiplyScalar(flare).add(center);
      vertices.setXYZ(i, p.x, p.y, p.z);
    }
  }
  loop.scale(1, 1, 1.24);
  a.add(loop, [0, 0, 0], ivory, "silk");

  const coffee = [[43, 88.5], [41, 87.3], [38, 87], [0, 87]]
    .map(([x, y]) => new Vector2(x * scale, y * scale));
  a.add(new LatheGeometry(coffee, 48), [0, 0, 0], "#291306", "matte");
}
