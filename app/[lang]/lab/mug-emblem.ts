import { LatheGeometry, type Vector2 } from "three";
import type { Assembly } from "./workshop-model";

// The same striped sunset as the CRT and T-shirt, wrapped round each mug.
// Keep the arc length equal to the height so the enamel disk stays round.
export function mugEmblem(a: Assembly, profile: Vector2[], radius: number) {
  const size = 1.04 * radius;
  const decal = new LatheGeometry(profile, 28, -.52, 1.04);
  const { position, uv } = decal.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setY(i, (position.getY(i) - profile[0].y) / size);
  }
  decal.scale(1.007, 1, 1.007);
  a.label([0, 0, 0], [size, size], [128, 128], c => {
    const disk = (r: number, color: string) => {
      c.beginPath();
      c.arc(64, 64, r, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    };
    disk(63, "#241322");
    disk(59, "#ffdfa1");
    disk(55, "#1c1330");
    c.clip();
    const sun = c.createLinearGradient(0, 19, 0, 89);
    sun.addColorStop(0, "#ffe756");
    sun.addColorStop(.47, "#ff811a");
    sun.addColorStop(1, "#ed1369");
    c.fillStyle = sun;
    c.beginPath();
    c.arc(64, 59, 39, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#1c1330";
    for (let j = 0; j < 5; j++) c.fillRect(0, 47 + 10 * j, 128, 2 + j);
    c.fill(new Path2D("M0 96L36 59 49 71 74 39 106 78 128 65V128H0Z"));
    c.fillStyle = "#ff4086";
    c.fill(new Path2D("M12 95L36 66 42 72 34 70Z M38 95L74 46 91 72 73 55 68 69 61 68Z"));
    c.fillStyle = "#26ddca";
    c.fill(new Path2D("M26 96H102L92 101H36Z M42 106H86L80 110H48Z"));
  }, undefined, false, decal);
}
