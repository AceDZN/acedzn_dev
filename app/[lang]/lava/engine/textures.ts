import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

// All surfaces are painted at startup from the same tileable noise. Each one
// yields colour, roughness and a normal map that agree with one another.
export type Maps = { map: Texture; roughnessMap: Texture; normalMap: Texture };
type Dab = [r: number, g: number, b: number, rough: number];

export function stream(seed: number) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const { floor, min, max, abs, pow } = Math;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const step = (a: number, b: number, v: number) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Value noise that repeats over the tile. px and py are cells across it, so
// unequal numbers stretch it into grain or brush marks.
function noise(size: number, px: number, py: number, octaves: number, seed: number, gain = .5) {
  const out = new Float32Array(size * size), random = stream(seed);
  let weight = 1, sum = 0;
  for (let o = 0; o < octaves && max(px, py) <= size; o++, px *= 2, py *= 2, weight *= gain) {
    const grid = Float32Array.from({ length: px * py }, random);
    sum += weight;
    const col = new Int32Array(size), next = new Int32Array(size), ease = new Float32Array(size);
    for (let x = 0; x < size; x++) {
      const u = x / size * px, i = floor(u), f = u - i;
      col[x] = i; next[x] = (i + 1) % px; ease[x] = f * f * (3 - 2 * f);
    }
    for (let y = 0; y < size; y++) {
      const v = y / size * py, j = floor(v), f = v - j, t = f * f * (3 - 2 * f), a = j * px, b = (j + 1) % py * px;
      for (let x = 0; x < size; x++) {
        const l = col[x], r = next[x], e = ease[x];
        out[y * size + x] += weight * mix(mix(grid[a + l], grid[a + r], e), mix(grid[b + l], grid[b + r], e), t);
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}

// Fine scratches drawn with the canvas, read back as numbers.
function marks(size: number, seed: number, draw: (c: CanvasRenderingContext2D, random: () => number) => void) {
  const c = context(size, size);
  c.fillStyle = "#000"; c.fillRect(0, 0, size, size);
  c.strokeStyle = "#fff"; c.fillStyle = "#fff";
  draw(c, stream(seed));
  const { data } = c.getImageData(0, 0, size, size);
  return Float32Array.from({ length: size * size }, (_, i) => data[i * 4] / 255);
}

export function context(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  return canvas.getContext("2d", { willReadFrequently: true })!;
}

export function texture(c: CanvasRenderingContext2D, color = true, repeat = true) {
  const t = new CanvasTexture(c.canvas);
  t.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function bake(size: number, height: Float32Array, relief: number, paint: (i: number, dab: Dab) => void): Maps {
  const sheets = [0, 1, 2].map(() => context(size, size)), images = sheets.map(c => c.createImageData(size, size));
  const [color, rough, normal] = images.map(image => image.data), dab: Dab = [0, 0, 0, 0];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, k = i * 4;
    paint(i, dab);
    for (let c = 0; c < 3; c++) color[k + c] = dab[c];
    rough[k] = rough[k + 1] = rough[k + 2] = 255 * dab[3];
    const nx = (height[y * size + (x + size - 1) % size] - height[y * size + (x + 1) % size]) * relief;
    const ny = (height[(y + 1) % size * size + x] - height[(y + size - 1) % size * size + x]) * relief;
    const l = 127 / Math.hypot(nx, ny, 1);
    normal[k] = 128 + nx * l; normal[k + 1] = 128 + ny * l; normal[k + 2] = 128 + l;
    color[k + 3] = rough[k + 3] = normal[k + 3] = 255;
  }
  sheets.forEach((c, i) => c.putImageData(images[i], 0, 0));
  return { map: texture(sheets[0]), roughnessMap: texture(sheets[1], false), normalMap: texture(sheets[2], false) };
}

const size = 512;
const lines = (count: number, bend: number, long: number, thin: number, flat = 0) => (c: CanvasRenderingContext2D, random: () => number) => {
  for (let i = 0; i < count; i++) {
    const x = random() * size, y = random() * size, turn = flat ? (random() - .5) * flat : random() * Math.PI * 2, l = long * (.2 + random());
    c.globalAlpha = .15 + .85 * random() ** 2;
    c.lineWidth = thin * (.5 + random());
    c.beginPath(); c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(turn) * l / 2 + (random() - .5) * bend, y + Math.sin(turn) * l / 2 + (random() - .5) * bend, x + Math.cos(turn) * l, y + Math.sin(turn) * l);
    c.stroke();
  }
};

const recipes = {
  // Oiled walnut: rings, open pores along the grain, and years of scratches.
  wood() {
    const size = 1024, staves = 6, warp = noise(size, 2, 8, 3, 11), fibre = noise(size, 8, 256, 3, 12), pores = noise(size, 24, 512, 1, 13), wear = noise(size, 5, 5, 5, 14);
    const cuts = marks(size, 15, lines(90, 40, 190, 1)), random = stream(16), board = Array.from({ length: staves }, () => [random(), random()]), joint = new Float32Array(size * size);
    const ring = new Float32Array(size * size), relief = new Float32Array(size * size);
    for (let i = 0; i < ring.length; i++) {
      // Boards glued side by side, each sawn from another part of the log.
      const y = floor(i / size) / size * staves, stave = floor(y), v = y - stave, [shift, tight] = board[stave];
      const wave = .5 + .5 * Math.sin(2 * Math.PI * (v * (3.4 + tight * 4) + shift * 9 + (warp[(i + floor(shift * size) * 7) % warp.length] - .5) * (4 + tight * 4)));
      joint[i] = step(.012, .0, min(v, 1 - v));
      ring[i] = pow(wave, 3);
      relief[i] = fibre[i] * .4 - step(.7, .9, pores[i]) * .5 - cuts[i] * .9 - joint[i] * 1.4;
    }
    return bake(size, relief, 1.5, (i, d) => {
      const pore = step(.7, .92, pores[i]), tone = (.62 + .42 * fibre[i] + .14 * wear[i] - .17 * ring[i] - .2 * pore + .2 * board[floor(floor(i / size) / size * staves)][1]) * (1 - .62 * joint[i]);
      d[0] = 182 * tone + 46 * cuts[i]; d[1] = 112 * tone + 36 * cuts[i]; d[2] = 64 * tone + 26 * cuts[i];
      d[3] = .42 + .2 * fibre[i] + .24 * step(.45, .7, wear[i]) + .15 * pore + .2 * cuts[i];
    });
  },
  // Brushed, anodised aluminium. Neutral, so the parts bring the tint.
  metal() {
    const brush = noise(size, 4, 256, 2, 21, .8), cloud = noise(size, 5, 5, 4, 22), cuts = marks(size, 23, lines(90, 14, 90, .8));
    const relief = brush.map((v, i) => v * .5 - cuts[i] * .7);
    return bake(size, relief, .75, (i, d) => {
      const tone = 196 + 46 * (brush[i] - .5) - 34 * step(.5, .8, cloud[i]) + 50 * cuts[i];
      d[0] = tone; d[1] = tone; d[2] = tone * 1.01;
      d[3] = .24 + .2 * brush[i] + .3 * step(.42, .72, cloud[i]) + .15 * cuts[i];
    });
  },
  // Injection moulded plastic: fine texture, polished by hands in places.
  plastic() {
    const grain = noise(size, 170, 170, 2, 31), cloud = noise(size, 4, 4, 5, 32), dust = noise(size, 9, 9, 4, 33);
    const prints = marks(size, 34, (c, random) => {
      for (let i = 0; i < 16; i++) {
        c.save(); c.translate(random() * size, random() * size); c.rotate(random() * 6); c.scale(.72, 1);
        c.globalAlpha = .25 + .5 * random(); c.lineWidth = 1.1;
        for (let r = 3; r < 19; r += 2.9) { c.beginPath(); c.arc(0, r * .14, r, .3 * random(), 5.6 + random()); c.stroke(); }
        c.restore();
      }
      lines(120, 8, 50, .8)(c, random);
    });
    const relief = grain.map((v, i) => v * .55 - prints[i] * .16);
    return bake(size, relief, 1.2, (i, d) => {
      const tone = 214 + 24 * (grain[i] - .5) - 20 * step(.45, .85, dust[i]) + 12 * prints[i];
      d[0] = tone; d[1] = tone * .99; d[2] = tone * .97;
      d[3] = .5 + .34 * step(.36, .66, cloud[i]) - .15 * prints[i] + .1 * grain[i];
    });
  },
  // Scuffed rubber and cable jackets.
  rubber() {
    const grain = noise(size, 90, 90, 3, 41), cloud = noise(size, 5, 5, 4, 42), cuts = marks(size, 43, lines(260, 10, 34, 1.5));
    return bake(size, grain.map((v, i) => v * .6 - cuts[i] * .4), 1.5, (i, d) => {
      const tone = 150 + 40 * grain[i] + 60 * cuts[i] - 30 * cloud[i];
      d[0] = tone; d[1] = tone * .98; d[2] = tone * .95;
      d[3] = .74 + .18 * cloud[i] + .1 * cuts[i];
    });
  },
  // Poured concrete with burnt patches, glassy where it melted.
  stone() {
    const lump = noise(size, 6, 6, 6, 51, .55), grit = noise(size, 128, 128, 2, 52), burn = noise(size, 3, 3, 5, 53);
    const cracks = marks(size, 54, (c, random) => {
      for (let i = 0; i < 9; i++) {
        let x = random() * size, y = random() * size, turn = random() * 6.3;
        c.lineWidth = .8 + 1.8 * random(); c.beginPath(); c.moveTo(x, y);
        for (let s = 0; s < 26; s++) { turn += (random() - .5) * 1.3; x += Math.cos(turn) * 13; y += Math.sin(turn) * 13; c.lineTo(x, y); }
        c.stroke();
      }
    });
    return bake(size, lump.map((v, i) => v * 2.1 + grit[i] * .34 - cracks[i] * .8), 2.6, (i, d) => {
      const char = step(.46, .66, burn[i]), tone = (128 + 74 * (lump[i] - .5) + 50 * (grit[i] - .5)) * (1 - .74 * char) * (1 - .7 * cracks[i]);
      d[0] = tone * 1.03; d[1] = tone * .97; d[2] = tone * .92;
      d[3] = mix(.93, .5, char * step(.4, .6, lump[i])) - .1 * grit[i];
    });
  },
  // Woven seat fabric.
  fabric() {
    const worn = noise(size, 4, 4, 4, 61), fuzz = noise(size, 200, 200, 1, 62), weave = new Float32Array(size * size);
    for (let i = 0; i < weave.length; i++) {
      const x = i % size, y = floor(i / size), over = (floor(x / 8) + floor(y / 8)) % 2;
      const u = (over ? x : y) % 8 / 8 - .4375;
      weave[i] = 1 - 3.4 * u * u + .4 * fuzz[i];
    }
    return bake(size, weave, 1.5, (i, d) => {
      const tone = 120 + 74 * weave[i] + 40 * worn[i];
      d[0] = tone; d[1] = tone; d[2] = tone;
      d[3] = .84 + .14 * (1 - worn[i]);
    });
  },
  // Painted render on old houses: patched, rain-streaked, brick where it fell.
  stucco() {
    const lump = noise(size, 7, 7, 5, 81), grit = noise(size, 150, 150, 2, 82), lost = noise(size, 4, 4, 6, 83, .58), rain = noise(size, 34, 2, 4, 84), brick = new Float32Array(size * size), open = new Float32Array(size * size);
    for (let i = 0; i < brick.length; i++) { const y = floor(i / size), row = floor(y / 16), x = (i % size + (row % 2) * 16) % 32; brick[i] = y % 16 < 2 || x < 2 ? 0 : 1; open[i] = step(.72, .735, lost[i]); }
    return bake(size, lump.map((v, i) => mix(v * 1.1 + grit[i] * .3, brick[i] * .7 - .7, open[i])), 1.7, (i, d) => {
      const tone = 196 + 44 * (lump[i] - .5) + 22 * (grit[i] - .5) - 30 * step(.5, .85, rain[i]), b = brick[i], bare = open[i];
      d[0] = mix(tone, b ? 150 : 128, bare); d[1] = mix(tone * .985, b ? 88 : 118, bare); d[2] = mix(tone * .96, b ? 68 : 106, bare);
      d[3] = .84 + .1 * grit[i];
    });
  },
  // Painted lab wall: roller texture, drips of soot and chipped patches.
  wall() {
    const roller = noise(size, 120, 120, 2, 71), soot = noise(size, 4, 3, 5, 72), chip = noise(size, 9, 11, 6, 73, .62), drip = noise(size, 60, 2, 3, 74);
    return bake(size, roller.map((v, i) => v * .5 - step(.735, .75, chip[i]) * 1.2), 1.3, (i, d) => {
      const bare = step(.735, .75, chip[i]), tone = mix(178, 122, bare) - 34 * step(.4, .85, soot[i]) - 9 * step(.6, .85, drip[i]) + 14 * (roller[i] - .5);
      d[0] = tone; d[1] = tone * 1.01; d[2] = tone * 1.02;
      d[3] = .66 + .24 * soot[i] + .1 * bare;
    });
  },
};
export type Skin = keyof typeof recipes;

// One recipe at a time, so the page can still paint its loading screen.
export async function paintSkins(progress: (part: number) => void) {
  const names = Object.keys(recipes) as Skin[], out = {} as Record<Skin, Maps>;
  for (const [i, name] of names.entries()) {
    out[name] = recipes[name]();
    progress((i + 1) / names.length);
    await new Promise<void>(resume => setTimeout(resume, 0));
  }
  return out;
}

export const fract = (v: number) => v - floor(v);
export { abs, mix, step as ease };
