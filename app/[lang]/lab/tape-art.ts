import { PlaneGeometry } from "three";
import { randomStream } from "./workshop-model";

// Build the phosphor side of the tube with bowed edges and a convex surface.
export function tube() {
  const grid = new PlaneGeometry(315, 249, 44, 34);
  const pos = grid.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / 157.5;
    const y = pos.getY(i) / 124.5;
    const edge = x ** 8 * y ** 8;
    pos.setXYZ(i, 157.5 * x * (1 - .046 * y * y - .047 * edge),
      124.5 * y * (1 - .061 * x * x - .062 * edge), 21 - 11 * x * x - 9 * y * y);
  }
  grid.computeVertexNormals();
  return grid;
}

const titles = [
  ["Web", "Promotion", "Reel", "2013–2014"],
  ["HLC", "Video", "Intro", "2014"],
  ["Initial", "Rewards", "", "2015–2016"],
];

export function reel(c: CanvasRenderingContext2D, index: number) {
  const random = randomStream();
  const [sky, horizon, floor] = [
    ["#56449d", "#ffb793", "#21204f"],
    ["#553325", "#ffb344", "#391d11"],
    ["#0e7760", "#8de6a5", "#0a3037"],
  ][index];
  const g = c.createLinearGradient(300, 110, 470, 460);
  g.addColorStop(0, sky);
  g.addColorStop(.62, horizon);
  g.addColorStop(1, floor);
  c.fillStyle = g;
  c.fillRect(0, 0, 640, 500);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = ["#ffffff33", "#33132944", "#ffffff66", "#ffffff18"][i];
    c.beginPath();
    c.moveTo(90 + 38 * i, 480);
    c.lineTo(280 + 58 * i, 186);
    c.lineTo(640, 75 + 43 * i);
    c.fill();
  }
  // Perspective lines of a glass office façade in the old promo reel.
  for (let i = 0; i < 3; i++) {
    const sx = 224 + 118 * i;
    const sy = 366 - 47 * i;
    for (let x = 0; x < 115; x += 14) {
      const y = sy - x * .38;
      c.fillStyle = floor;
      c.fillRect(sx+x, y, 14, 256);
      for (let j = 0; j < 6; j++) {
        c.globalAlpha = .1 + random() * .5;
        c.fillStyle = j === 3 ? horizon : sky;
        c.fillRect(sx + x, y + j * 18, 13, 17);
      }
      c.globalAlpha = 1;
    }
  }
  c.fillStyle = "#12142aad";
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(640, 0); c.lineTo(640, 79);
  c.lineTo(304, 174); c.lineTo(170, 500); c.lineTo(0, 500); c.fill();
  c.fillStyle = "white";
  c.font = "bold italic 34px Arial";
  c.fillText("AceDesigns", 66, 94);
  c.font = "bold italic 58px Arial";
  titles[index].slice(0, 3).forEach((line, i) => c.fillText(line, 47, 212 + i * 57));
  c.font = "30px Arial";
  c.fillText(titles[index][3], 49, 380);
  for (let i = 0; i < 3; i++) {
    c.fillStyle = index === i ? "#fff" : "#ffffff80";
    c.fillRect(358 + i * 80, 76, 56, 10);
    c.beginPath(); c.arc(495 + i * 22, 438, 5, 0, Math.PI * 2); c.fill();
  }
  const shade = c.createRadialGradient(320, 245, 145, 320, 245, 377);
  shade.addColorStop(0, "#eeeaff12"); shade.addColorStop(1, "#0b040ff5");
  c.fillStyle = shade;
  c.fillRect(0, 0, 640, 500);
  c.fillStyle = "#07041644";
  for (let i = 0; i < 500; i += 5) c.fillRect(0, i, 640, 1.6);
}

export function receipt() {
  const plane = new PlaneGeometry(161, 249, 1, 40);
  const pos = plane.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + 124.5;
    const angle = Math.max(t - 112, 0) / 73;
    pos.setXYZ(i, pos.getX(i), Math.min(t, 112) + 73 * Math.sin(angle), 72 * (Math.cos(angle) - 1));
  }
  plane.computeVertexNormals();
  return plane;
}

export function cvSlip(c: CanvasRenderingContext2D) {
  c.fillStyle = "#fffaf3"; c.fillRect(0, 0, 387, 600);
  c.fillStyle = "#211824";
  c.font = "italic bold 49px monospace";
  c.fillText("ALEX", 40, 157);
  c.fillText("SINDALOVSKY", 40, 215, 311);
  c.fillText("CV.PDF", 132, 344);
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(45, 292); c.lineTo(79, 292); c.lineTo(99, 312); c.lineTo(99, 353); c.lineTo(45, 353); c.closePath(); c.stroke();
  c.beginPath(); c.moveTo(79, 292); c.lineTo(79, 312); c.lineTo(99, 312); c.stroke();
  for (let x = 38; x < 345; x += 10) for (const y of [256, 392]) c.fillRect(x, y, 5, 4);
  c.fillStyle = "#26821a";
  c.beginPath(); c.roundRect(43, 423, 302, 80, 14); c.fill();
  c.fillStyle = "white"; c.font = "bold 51px monospace"; c.fillText("✓ READY", 80, 480);
}
