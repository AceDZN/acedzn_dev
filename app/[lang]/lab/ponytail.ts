import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector3 } from "three";

// Sweep clumps out of the tie on the original sculpt. Individual wisps
// follow the same frames as their parent lock, then peel off near the tips.
export function ponytail() {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const fibers: number[] = [];
  const steps = 34;
  const strand = new Vector3(), color = new Color();
  const tie = new Vector3(-.083, .646, -.058);
  const palette = ["#a26936", "#784420", "#975629", "#a7703b", "#6c3915"].map(c => new Color(c));
  for (let i = 0; i < 24; i++) {
    const theta = i * 2.39996;
    const u = Math.cos(theta), v = Math.sin(theta);
    const curl = Math.sin(i * 12.907);
    const wave = .009 * Math.sin(i * 2.11);
    const lift = .011 * Math.cos(4.1 * i);
    const lock = new CatmullRomCurve3([
      new Vector3(-.061, .766 + .019 * u, -.061 + .018 * v),
      new Vector3(-.067, .705 + .009 * u, -.097 + .024 * v),
      tie.clone().add(new Vector3(-.009 * u, .011 * u, .014 * v)),
      new Vector3(-.106 - .008 * u, .632 + .037 * u + lift, -.093 + .03 * v - wave),
      new Vector3(-.128 - .021 * u - lift, .61 + .045 * u - wave, -.143 + .042 * v),
      new Vector3(-.129 - .017 * u + wave, .582 + .015 * curl, -.181 + .038 * v),
      new Vector3(-.137 - .018 * u - lift, .564 + .019 * curl, -.219 + .033 * v),
      new Vector3(-.156 - .017 * u + wave, .584 + .025 * curl, -.242 + .028 * v),
    ]);
    const frames = lock.computeFrenetFrames(steps, false);
    const centers = lock.getSpacedPoints(steps);
    const radius = .0082 + .0027 * curl;
    const hue = palette[i % palette.length];
    for (let layer = 0; layer < 3; layer++) {
      const sides = layer === 0 ? 11 : 4;
      const base = positions.length / 3;
      for (let j = 0; j <= steps; j++) {
        const f = j / steps;
        const spread = radius * (1 - .52 * Math.exp(-210 * (f - .297) ** 2) + .28 * Math.sin(5 * f - 1)) * (1 - f ** 4);
        const phase = theta + 2.1 * layer + f * curl * 1.72;
        const offset = layer === 0 ? 0 : spread * .96 + f ** 3 * .001;
        const r = layer === 0 ? spread : (.0013 + .00029 * layer) * (1 - f ** 3);
        for (let k = 0; k < sides; k++) {
          const azimuth = k * Math.PI * 2 / sides;
          const angle = azimuth + phase;
          fibers.push(Math.cos(azimuth), Math.sin(azimuth), layer === 0 ? 1 : 0);
          strand.copy(centers[j])
            .addScaledVector(frames.normals[j], offset * Math.sin(phase) + r * Math.sin(angle))
            .addScaledVector(frames.binormals[j], offset * Math.cos(phase) + r * .67 * Math.cos(angle));
          positions.push(strand.x, strand.y, strand.z);
          const streak = layer === 0 ? .84 + .47 * Math.sin(k * 2.8) : .97 + .12 * layer;
          color.copy(hue).multiplyScalar(streak);
          colors.push(color.r, color.g, color.b);
          if (j < steps) {
            const a = base + j * sides + k, b = base + j * sides + (k + 1) % sides;
            indices.push(a, a + sides, b, b, a + sides, b + sides);
          }
        }
      }
    }
  }

  // Two turns of a dark fabric hair tie around the narrowest point.
  const axis = new Vector3(-.69, -.42, -.46).normalize();
  const across = new Vector3().crossVectors(axis, new Vector3(0, 0, 1)).normalize();
  const depth = new Vector3().crossVectors(axis, across);
  for (const offset of [-.004, .004]) {
    const start = positions.length / 3;
    for (let j = 0; j < 32; j++) {
      const theta = j * Math.PI / 16;
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4, r = .023 + .0067 * Math.cos(a);
        strand.copy(tie).addScaledVector(across, r * Math.cos(theta))
          .addScaledVector(depth, r * Math.sin(theta)).addScaledVector(axis, offset + .005 * Math.sin(a));
        positions.push(strand.x, strand.y, strand.z);
        fibers.push(1, 0, 0);
        colors.push(.018, .015, .023);
        const row = start + 8 * j, next = start + 8 * ((j + 1) % 32), h = (k + 1) % 8;
        indices.push(row + k, next + k, row + h, row + h, next + k, next + h);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("fiber", new Float32BufferAttribute(fibers, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: .52 }));
  // Work in the lock’s own frame so fine filaments stay attached during
  // the turn. Fade frequencies above the pixel grid to avoid shimmer.
  mesh.material.onBeforeCompile = shader => {
    shader.vertexShader = "attribute vec3 fiber; varying vec3 filament;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nfilament = fiber;");
    shader.fragmentShader = "varying vec3 filament;\n" + shader.fragmentShader.replace(
      "#include <opaque_fragment>", `
        float azimuth = atan(filament.y, filament.x);
        float visibility = 1. - smoothstep(.12,.32,fwidth(azimuth));
        float streaks = sin(azimuth * 13.) * .24 + cos(azimuth * 9.) * .31;
        outgoingLight *= 1. + visibility * filament.z * streaks;
        #include <opaque_fragment>
      `);
  };
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
