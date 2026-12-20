import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector3 } from "three";

// Sweep tapered locks out from the short knot on the original sculpt. The
// tips turn back toward the shoulder. All strands share one draw call.
export function ponytail() {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const sides = 10, steps = 23;
  const strand = new Vector3(), color = new Color();
  for (let i = 0; i < 42; i++) {
    const theta = i * 2.39996;
    const u = Math.cos(theta), v = Math.sin(theta);
    const reach = .83 + .17 * Math.sin(9.3 * i);
    const curl = Math.sin(i * 12.907);
    const path = new CatmullRomCurve3([
      new Vector3(-.035, .653 + .017 * u, -.117 + .018 * v),
      new Vector3(-.048, .62 + .018 * u, -.085 + .018 * v),
      new Vector3(-.088 + .009 * u, .655 + .036 * u, -.083 + .036 * v),
      new Vector3(-.128 - .032 * u, .628 + .017 * u, -.089 + .037 * v),
      new Vector3(-.139 - .037 * u, .612 - .067 * reach, -.086 + .039 * v),
      new Vector3(-.163 - .03 * u, .60 - .068 * reach + .018 * curl, -.081 + .035 * v),
    ]);
    const frames = path.computeFrenetFrames(steps, false);
    const base = positions.length / 3;
    const radius = i < 30 ? .0081 + .002 * curl : .0028;
    const hue = new Color(["#985828", "#522c10", "#723c18", "#a2612c", "#552815"][i % 5]);
    for (let j = 0; j <= steps; j++) {
      const f = j / steps;
      const center = path.getPointAt(f);
      const r = radius * (.55 + .64 * Math.sin(f * Math.PI)) * (1 - f ** 4);
      for (let k = 0; k < sides; k++) {
        const a = k * Math.PI * 2 / sides + f;
        strand.copy(center).addScaledVector(frames.normals[j], r * Math.sin(a))
          .addScaledVector(frames.binormals[j], r * Math.cos(a));
        positions.push(strand.x, strand.y, strand.z);
        color.copy(hue).multiplyScalar(k % 3 === 0 ? .63 : 1.15);
        colors.push(color.r, color.g, color.b);
        if (j < steps) {
          const a = base + j * sides + k, b = base + j * sides + (k + 1) % sides;
          indices.push(a, a + sides, b, b, a + sides, b + sides);
        }
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: .46 }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
