import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector3 } from "three";

// Sweep tapered locks out from the short knot on the original sculpt. The
// tips turn back toward the shoulder. All strands share one draw call.
export function ponytail() {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const sides = 10, steps = 23;
  const strand = new Vector3(), color = new Color();
  for (let i = 0; i < 64; i++) {
    const theta = i * 2.39996;
    const u = Math.cos(theta), v = Math.sin(theta);
    const reach = .83 + .17 * Math.sin(9.3 * i);
    const curl = Math.sin(i * 12.907);
    const wave = .011 * Math.sin(i * 2.11);
    const lift = .012 * Math.cos(4.1 * i);
    const path = new CatmullRomCurve3([
      new Vector3(-.035, .653 + .017 * u, -.117 + .018 * v),
      new Vector3(-.062, .629 + .018 * u, -.079 + .019 * v),
      new Vector3(-.095 - .011 * u + wave, .648 + .035 * u + lift, -.078 + .031 * v - wave),
      new Vector3(-.123 - .023 * u - lift, .634 + .018 * u - wave, -.073 + .032 * v + lift),
      new Vector3(-.127 - .038 * u + wave, .613 - .052 * reach, -.092 + .036 * v + wave),
      new Vector3(-.162 - .029 * u - lift, .605 - .064 * reach + .026 * curl, -.086 + .034 * v),
    ]);
    const frames = path.computeFrenetFrames(steps, false);
    const base = positions.length / 3;
    const radius = i < 34 ? .0075 + .0026 * curl : .00173;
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
        color.copy(hue).multiplyScalar(k % 3 === 0 ? .42 : 1.39);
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
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: .412 }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
