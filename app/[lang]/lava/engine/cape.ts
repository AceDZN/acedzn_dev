import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshStandardMaterial, type Object3D, Vector3 } from "three";
import { scorched } from "./materials";
import { context, texture } from "./textures";

// The best thing within reach: a picnic blanket, knotted at the neck. A small
// cloth on springs that turns into a wing when he holds on to its corners.
const cols = 9, rows = 11, wide = .62, long = .7, count = cols * rows;

export function cape() {
  const c = context(256, 256), stripe = (at: number) => at % 64 < 32;
  for (let x = 0; x < 256; x += 8) for (let y = 0; y < 256; y += 8) { const n = Number(stripe(x)) + Number(stripe(y)); c.fillStyle = ["#f4ead8", "#d85a4a", "#a81f22"][n]; c.fillRect(x, y, 8, 8); }
  c.globalAlpha = .1; for (let i = 0; i < 256; i += 2) { c.fillStyle = i % 4 ? "#000" : "#fff"; c.fillRect(i, 0, 1, 256); c.fillRect(0, i, 256, 1); } c.globalAlpha = 1;
  const map = texture(c); map.repeat.set(1.15, 1.3);
  const at = new Float32Array(count * 3), old = new Float32Array(count * 3), uv = new Float32Array(count * 2), index: number[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const n = j * cols + i; uv.set([i / (cols - 1), 1 - j / (rows - 1)], n * 2); if (i < cols - 1 && j < rows - 1) index.push(n, n + cols, n + 1, n + 1, n + cols, n + cols + 1); }
  const geometry = new BufferGeometry(); geometry.setAttribute("position", new BufferAttribute(at, 3)); geometry.setAttribute("uv", new BufferAttribute(uv, 2)); geometry.setIndex(index);
  const mesh = new Mesh(geometry, scorched(new MeshStandardMaterial({ map, roughness: .92, side: DoubleSide }), 0, .7)); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
  // Shearing threads matter as much as the straight ones.
  const links: [number, number, number][] = [], cell = wide / (cols - 1), drop = long / (rows - 1);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const n = j * cols + i; if (i < cols - 1) links.push([n, n + 1, cell]); if (j < rows - 1) links.push([n, n + cols, drop]); if (i < cols - 1 && j < rows - 1) links.push([n, n + cols + 1, Math.hypot(cell, drop)], [n + 1, n + cols, Math.hypot(cell, drop)]); if (j < rows - 2) links.push([n, n + cols * 2, drop * 2]); }
  const left = new Vector3(), right = new Vector3(), handL = new Vector3(), handR = new Vector3(), chest = new Vector3(), ahead = new Vector3(), side = new Vector3(), goal = new Vector3(), up = new Vector3(0, 1, 0);
  let fresh = true, spare = 0;
  type Wearer = { shoulders: Object3D[]; hands: Object3D[]; chest: Object3D; facing: number; glide: number; vx: number; vy: number; vz: number; light: boolean };
  // Where a thread would be under a full wing: stretched between the fists,
  // arched over his back.
  const wing = (u: number, v: number, t: number) => {
    goal.lerpVectors(handL, handR, u); const arch = Math.sin(u * Math.PI);
    return goal.addScaledVector(up, arch * (.34 - v * .1) + .05 * Math.sin(t * 13 + v * 5 + u * 3) * v - v * .16).addScaledVector(ahead, -v * 1.08 + arch * .12 - .02 * Math.sin(t * 17 + u * 9) * v);
  };
  return {
    mesh,
    reset() { fresh = true; },
    update(dt: number, t: number, w: Wearer) {
      w.shoulders[0].getWorldPosition(left); w.shoulders[1].getWorldPosition(right); w.hands[0].getWorldPosition(handL); w.hands[1].getWorldPosition(handR); w.chest.getWorldPosition(chest);
      ahead.set(Math.sin(w.facing), 0, Math.cos(w.facing)); side.subVectors(right, left).normalize();
      const middle = goal.addVectors(left, right).multiplyScalar(.5).clone();
      const pin = (i: number, out: Vector3) => { const u = i / (cols - 1) - .5; return out.copy(middle).addScaledVector(side, u * .42).addScaledVector(ahead, -.13 - .05 * Math.cos(u * 3)).addScaledVector(up, .07 - Math.abs(u) * .06); };
      const spot = new Vector3();
      if (fresh || Math.abs(at[0] - middle.x) + Math.abs(at[2] - middle.z) > 4) {
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { pin(i, spot).addScaledVector(side, (i / (cols - 1) - .5) * .3 * j / rows).addScaledVector(up, -j * drop).addScaledVector(ahead, -j * .012); const k = (j * cols + i) * 3; at.set([spot.x, spot.y, spot.z], k); old.set([spot.x, spot.y, spot.z], k); }
        fresh = false;
      }
      spare = Math.min(spare + dt, .05);
      const h = 1 / 90, speed = Math.hypot(w.vx, w.vz);
      for (; spare >= h; spare -= h) {
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const k = (j * cols + i) * 3, gust = Math.sin(t * 9 + j * .8 + i * .5) * Math.sin(t * 5.3 + i), pull = .5 + j / rows;
          // Wind is his own speed turned round, plus a restless breeze.
          const ax = (-w.vx * 5.4 + side.x * gust * (1.4 + speed * .7)) * pull, ay = (w.light ? -3.4 : -9.5) - w.vy * 3.2 * pull + gust * speed * .5, az = (-w.vz * 5.4 + side.z * gust * (1.4 + speed * .7)) * pull;
          const push = [ax - ahead.x * 1.3, ay, az - ahead.z * 1.3];
          for (let a = 0; a < 3; a++) { const v = Math.max(-.12, Math.min(.12, (at[k + a] - old[k + a]) * .955)); old[k + a] = at[k + a]; at[k + a] += v + push[a] * h * h; }
          if (w.glide > .02) { const g = wing(i / (cols - 1), j / (rows - 1), t), m = w.glide * .38; at[k] += (g.x - at[k]) * m; at[k + 1] += (g.y - at[k + 1]) * m; at[k + 2] += (g.z - at[k + 2]) * m; }
        }
        for (let pass = 0; pass < 5; pass++) {
          if (w.glide < .5) for (const [a, b, rest] of links) {
            const p = a * 3, q = b * 3, dx = at[q] - at[p], dy = at[q + 1] - at[p + 1], dz = at[q + 2] - at[p + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, f = (d - rest) / d * .5;
            at[p] += dx * f; at[p + 1] += dy * f; at[p + 2] += dz * f; at[q] -= dx * f; at[q + 1] -= dy * f; at[q + 2] -= dz * f;
          }
          if (w.glide < .5) for (let i = 0; i < cols; i++) { pin(i, spot); at.set([spot.x, spot.y, spot.z], i * 3); }
          // Keep it off his back and legs.
          for (let n = cols; n < count; n++) { const k = n * 3, dx = at[k] - chest.x, dz = at[k + 2] - chest.z, behind = -(dx * ahead.x + dz * ahead.z), lift = w.glide > .3 ? -1 : .17; if (behind < lift) { at[k] -= ahead.x * (lift - behind); at[k + 2] -= ahead.z * (lift - behind); } }
        }
      }
      geometry.attributes.position.needsUpdate = true; geometry.computeVertexNormals();
    },
  };
}
