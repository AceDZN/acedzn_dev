// The worker imports this file, so keep three.js out of it.
export const grainSize = [1536, 768] as const;

export function randomStream() {
  let seed = 371;
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  };
}

// Yields between short batches. The worker runs straight through, and the
// fallback on the main thread stops to let the page respond.
export function* paintGrain(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D): Generator<void> {
  const [w, h] = grainSize;
  const random = randomStream();
  const image = c.createImageData(w, h);
  const values = image.data;
  const grain = Float32Array.from({ length: 1800 }, () => (random() - .5) * 14);
  const { sin, cos } = Math;
  for (let y = 0; y < h; y++) {
    yield;
    const wave = sin(y / 47) * 4, blend = cos(y / 66) * 3;
    for (let x = 0; x < w; x++) {
      const dx = (x - 1120) / 164, dy = (y - 688) / 26;
      const knot = 1 / (1 + dx * dx + dy * dy);
      const u = y + sin(x / 130 + y / 67) * wave + cos(x / 79 + y / 42) * blend - 60 * knot * dy;
      const v = u + sin(u / 24) * 11 + 3 * sin(u / 17 + x / 282);
      const seam = .5 + .5 * cos(v * .36 + 2 * sin(v / 7));
      const rays = grain[128 + Math.floor(u * 2)] + 3 * sin(u * 1.24 + sin(x / 118));
      const level = sin(u / 62 + x / 410) * 7 + 10 * sin(v / 17) - 21 * seam * seam * seam * seam * seam
        + rays - 41 * knot * knot * knot + 20 * (random() - .5);
      const i = 4 * (y * w + x);
      values[i] = 177 + level * .92;
      values[i + 1] = 133 + level * .88;
      values[i + 2] = 98 + level * .79;
      values[i + 3] = 255;
    }
  }
  c.putImageData(image, 0, 0);
  for (let i = 0; i < 4400; i++) {
    if (i % 40 === 0) yield;
    const y = random() * h;
    const x = random() * (w + 150) - 150;
    const span = 5 + random() ** 2 * 155;
    c.strokeStyle = random() > .58 ? "#f8e5cd33" : "#55291136";
    c.lineWidth = .45 + 1.6 * random() ** 3;
    c.beginPath();
    for (let u = x; u <= x + span; u += 5) {
      c.lineTo(u, y + Math.sin((u + y * .6) / 70) * 1.4 + Math.cos(y / 43 + u / 150) * 3.2 + random() * .35);
    }
    c.stroke();
  }
}
