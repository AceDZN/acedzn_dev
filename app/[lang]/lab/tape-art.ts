import { channelFor, reels } from "./reels";
import { type BufferGeometry, PlaneGeometry } from "three";
import { randomStream } from "./workshop-model";

// Build the phosphor side of the tube with bowed edges and a convex surface.
export function tube() {
  const grid = new PlaneGeometry(315, 249, 44, 34);
  const pos = grid.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / 157.5;
    const y = pos.getY(i) / 124.5;
    const edge = x ** 8 * y ** 8;
    pos.setXYZ(i, 149 * x * (1 - .046 * y * y - .047 * edge),
      120 * y * (1 - .061 * x * x - .062 * edge), 21 - 11 * x * x - 9 * y * y);
  }
  grid.computeVertexNormals();
  return grid;
}

function facade(c: CanvasRenderingContext2D, sky: string, horizon: string, floor: string) {
  const random = randomStream();
  // Perspective lines of a glass office façade in the old promo reel.
  for (let i = 0; i < 3; i++) {
    const sx = 216 + 114 * i;
    const sy = 362 - 44 * i;
    for (let x = 0; x < 114; x += 9.5) {
      const y = sy - x * .40;
      c.fillStyle = floor;
      c.fillRect(sx+x, y, 10, 256);
      for (let j = 0; j < 6; j++) {
        c.globalAlpha = .1 + random() * .5;
        c.fillStyle = j === 3 ? horizon : sky;
        c.fillRect(sx + x, y + j * 18, 8.8, 17);
      }
      c.globalAlpha = 1;
    }
  }
  // Diffuse the sunset across the panes, retaining the dark mullions.
  c.save();
  c.transform(1, -.4, 0, 1, 216, 362);
  for (let k = 0; k < 36; k++) {
    const band = c.createLinearGradient(0, 0, 0, 120);
    const sun = Math.exp(-.014 * (k - 22) ** 2);
    band.addColorStop(0, "#281d4b7c");
    band.addColorStop(.41, horizon + "66");
    band.addColorStop(.62, sun > .6 ? "#fff8dacf" : horizon + "67");
    band.addColorStop(.85, "#10172c44");
    c.fillStyle = band;
    c.fillRect(9.5 * k + .8, 0, 8.2, 120);
  }
  c.restore();
}

function intro(c: CanvasRenderingContext2D) {
  // Backlit ribbons from the motion graphics title card.
  for (let i = 0; i < 12; i++) {
    const phase = i * 13;
    const ribbon = c.createLinearGradient(270, 320, 543, 300);
    ribbon.addColorStop(0, "#311507");
    ribbon.addColorStop(.6, i % 2 ? "#da6710" : "#ffbc34");
    ribbon.addColorStop(1, "#5c2214");
    c.fillStyle = ribbon;
    c.beginPath();
    c.moveTo(80, 107 + phase);
    c.bezierCurveTo(306, -95 + phase, 430, 522 - phase, 668, 64 + phase);
    c.lineTo(668, 542); c.lineTo(80, 542); c.fill();
    c.strokeStyle = "#ffc141";
    c.lineWidth = 1.8;
    c.stroke();
  }
}

function rewards(c: CanvasRenderingContext2D) {
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 5; col++) {
      const x = 175 + 121 * col + (row % 2 ? 60 : 0);
      const y = 117 + 77 * row;
      const k = (col + row) % 3;
      c.save();
      c.translate(x, y);
      c.fillStyle = ["#074a35", "#0c7d4a", "#136953"][k];
      c.beginPath(); c.moveTo(-60, 0); c.lineTo(0, 30);
      c.lineTo(0, 92); c.lineTo(-60, 62); c.fill();
      c.fillStyle = "#14362f"; c.beginPath(); c.moveTo(60, 0); c.lineTo(0, 30);
      c.lineTo(0, 92); c.lineTo(60, 62); c.fill();
      c.fillStyle = ["#58c694", "#00af65", "#8edbb3"][k];
      c.beginPath(); c.moveTo(-60, 0); c.lineTo(0, -30);
      c.lineTo(60, 0); c.lineTo(0, 30); c.fill();
      c.restore();
    }
  }
}

export function reel(c: CanvasRenderingContext2D, index: number, he: boolean) {
  const { mark, title, period, stop, time } = reels[index];
  const { second, sections } = channelFor(index);
  const [sky, horizon, floor] = [
    ["#56449d", "#ffb793", "#21204f"],
    ["#553325", "#ffb344", "#391d11"],
    ["#0e7760", "#8de6a5", "#0a3037"],
    ["#2446aa", "#92c9ff", "#16164a"],
    ["#81265c", "#ffa47c", "#371e3e"],
  ][stop];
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
  if (second) {
    // A broadcast ident for channel two, drawn directly on the tube.
    c.fillStyle = "#10086096";
    c.fillRect(0, 0, 640, 500);
    ["#ffffff", "#ffdf51", "#45f4f5", "#47dc9a", "#eb63ea", "#ed495b", "#527aff"].forEach((color, i) => {
      c.fillStyle = color;
      c.fillRect(385 + 26 * i, 143, 25, 113);
    });
    c.fillStyle = "#15192a";
    c.fillRect(385, 256, 181, 59);
    c.font = "bold 40px monospace";
    c.fillStyle = "white";
    c.fillText("CH 02", 412, 298);
  } else if (mark === "hlc") intro(c);
  else if (mark === "initial-rewards") rewards(c);
  else facade(c, sky, horizon, floor);
  c.fillStyle = "#12142aad";
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(640, 0); c.lineTo(640, 79);
  c.lineTo(304, 174); c.lineTo(170, 500); c.lineTo(0, 500); c.fill();
  c.fillStyle = "white";
  c.font = "bold italic 34px Arial";
  c.fillText(second ? he ? "ביקורשת" : "Bikoreshet" : "AceDesigns", 66, 94);
  c.font = "bold italic 58px Arial";
  const lines = he ? reels[index].he.split(" ") : index === 0 ? ["Web", "Promotion", "Reel"] : title.replace(" · ", " ").split(" ");
  if (lines.length > 3) lines.push(lines.splice(2).join(" "));
  lines.forEach((line, i) => c.fillText(line, 47, 210 + i * 57, second ? 314 : 398));
  c.font = "bold 32px Arial";
  c.fillText(he ? reels[index].periodHe : period, 49, 389);
  c.font = "bold 26px monospace";
  c.fillText(time, 455, 431);
  for (let i = 0; i < sections.length; i++) {
    c.fillStyle = stop === i ? "#fff" : "#ffffff68";
    c.fillRect(342 + i * 48, 76, 35, 10);
  }
  const shade = c.createRadialGradient(320, 245, 145, 320, 245, 377);
  shade.addColorStop(0, "#eeeaff12"); shade.addColorStop(1, "#0b040ff5");
  c.fillStyle = shade;
  c.fillRect(0, 0, 640, 500);
  c.fillStyle = "#07041644";
  for (let i = 0; i < 500; i += 5) c.fillRect(0, i, 640, 1.6);
}

// Keep the printed characters at a fixed scale. As the roller turns, the
// exposed part of each strip travels up the guide and curls over its top.
export function roller(geometry: BufferGeometry) {
  const { position, normal } = geometry.attributes;
  const rows = Float32Array.from({length: position.count}, (_, i) => position.getY(i) + 124.5);
  let previous = -1;
  return (fraction: number) => {
    if (fraction === previous) return;
    previous = fraction;
    const offset = (1 - fraction) * 249;
    for (let i = 0; i < position.count; i++) {
      const t = Math.max(0, rows[i] - offset);
      const angle = Math.max(t - 149, 0) / 57;
      position.setY(i, Math.min(t, 149) + 57 * Math.sin(angle));
      position.setZ(i, 57 * (Math.cos(angle) - 1));
      normal.setXYZ(i, 0, Math.sin(angle), Math.cos(angle));
    }
    position.needsUpdate = normal.needsUpdate = true;
  };
}

export function cvSlip(c: CanvasRenderingContext2D, he: boolean, title?: string) {
  const paper = c.createLinearGradient(0, 0, 0, 600);
  paper.addColorStop(0, "#634331");
  paper.addColorStop(.2, "#fff7ed");
  paper.addColorStop(.87, "#fff9f1");
  paper.addColorStop(1, "#a28c75");
  c.fillStyle = paper;
  c.fillRect(0, 0, 387, 600);
  c.fillStyle = "#211824";
  c.font = "italic bold 49px monospace";
  if (he) {
    c.save();
    c.font = "bold 54px Arial";
    c.textAlign = "right";
    c.fillText("אלכס", 347, 197);
    c.fillText("סינדלובסקי", 347, 252, 311);
    c.restore();
  } else {
    c.fillText("ALEX", 40, 197);
    c.fillText("SINDALOVSKY", 40, 252, 311);
  }
  if (title) {
    c.save();
    c.textAlign = "center";
    c.font = "bold 38px Arial";
    c.fillText(title, 193, 362, 315);
    c.restore();
  } else {
    c.fillText("CV.PDF", 132, 366);
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(45, 312); c.lineTo(79, 312); c.lineTo(99, 332); c.lineTo(99, 373); c.lineTo(45, 373); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(79, 312); c.lineTo(79, 332); c.lineTo(99, 332); c.stroke();
  }
  for (let x = 38; x < 345; x += 10) for (const y of [286, 410]) c.fillRect(x, y, 5, 4);
  c.fillStyle = "#26821a";
  c.beginPath(); c.roundRect(43, 440, 302, 80, 14); c.fill();
  c.fillStyle = "white"; c.font = "bold 51px monospace"; c.fillText(he ? "מוכן ✓" : "✓ READY", he ? 122 : 80, 498);
}
