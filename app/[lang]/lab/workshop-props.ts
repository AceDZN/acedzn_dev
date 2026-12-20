import { CatmullRomCurve3, LatheGeometry, MeshStandardMaterial, PlaneGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from "three";
import { Assembly, flat, randomStream, surface, type Point } from "./workshop-model";
import { pothos } from "./workshop-room";

const bronze = "#b78348";
const gold = "#efac51";
const chrome = "#c9ae90";
const iron = "#484039";
const ebony = "#211c1d";
const face: Point = [Math.PI / 2, 0, 0];

function dial(a: Assembly, x: number, y: number, z: number, r: number, color: string) {
  a.cylinder([x, y, z], r + 2, 3, ebony, "matte", face);
  a.cylinder([x, y, z + 2], r + .5, 3, chrome, "metal", face);
  a.cylinder([x, y, z + 5], r, 7, color, "metal", face);
  a.cylinder([x, y, z + 9], r * .74, 1, color, "silk", face);
  a.box([x, y + .6 * r, z + 10], [1.3, 3, 1], "#e8dbc5");
}

function sunset(a: Assembly) {
  const screen = new PlaneGeometry(127, 87, 16, 12);
  const pos = screen.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / 63.5, y = pos.getY(i) / 43.5;
    pos.setXYZ(i, x * (63.5 - 4 * y ** 6), y * (43.5 - 4 * x ** 6), 7 * (1 - x * x) * (1 - y * y));
  }
  a.label([-11, 109, 82.6], [127, 87], [381, 261], c => {
    const sky = c.createLinearGradient(0, 0, 0, 261);
    sky.addColorStop(0, "#25194a");
    sky.addColorStop(.48, "#93467f");
    sky.addColorStop(.82, "#fe9387");
    sky.addColorStop(1, "#47145a");
    c.fillStyle = sky;
    c.fillRect(0, 0, 381, 261);
    c.fillStyle = "#ffbc4f";
    c.beginPath();
    c.arc(195, 136, 74, 0, Math.PI * 2);
    c.fill();
    const random = randomStream();
    for (let i = 0; i < 55; i++) {
      c.fillStyle = i % 3 ? "#ff85be7d" : "#fff5b68a";
      c.fillRect(random() * 370, 32 + random() * 123, random() * 61, 1 + random() * 2);
    }
    c.fillStyle = "#513395";
    c.fill(new Path2D("M0 210L67 167 99 181 139 135 166 149 223 105 277 171 305 151 381 211V261H0Z"));
    c.fillStyle = "#da5bb1";
    c.fill(new Path2D("M0 220L67 167 33 208 139 135 115 182 146 161 223 105 194 157 204 161 175 196 139 222 305 151 275 195V254H0Z"));
    c.fillStyle = "#241f5d";
    c.fill(new Path2D("M0 201L54 220 124 187 139 207 222 106 205 156 233 141 284 206 321 185 381 210V261H0Z"));
    c.fillStyle = "#3a5eb4";
    for (let i = 0; i < 8; i++) c.fillRect(random() * 77, 220 + i * 5, 265, 2);
    c.fillStyle = "#29183e6b";
    for (let i = 0; i < 261; i += 5) c.fillRect(0, i, 381, 1.4);
    const glass = c.createRadialGradient(197, 124, 98, 197, 124, 224);
    glass.addColorStop(0, "#eed9ff0f");
    glass.addColorStop(.67, "#25203a64");
    glass.addColorStop(1, "#150f17f7");
    c.fillStyle = glass;
    c.fillRect(0, 0, 381, 261);
    c.fillStyle = "#a3bcff15";
    c.fill(new Path2D("M10 18Q32 5 79 8Q65 41 61 94L10 97Z M86 9H123L113 90L67 94Z"));
    c.strokeStyle = "#fff3d33d";
    c.lineWidth = 3;
    c.stroke(new Path2D("M6 247Q4 163 11 42Q32 26 80 27 M354 44Q377 57 369 117"));
  }, undefined, true, screen);
}

function crt(a: Assembly) {
  a.box([0, 109, -8], [189, 124, 147], "#332f29", 10, "silk");
  a.box([0, 109, 57], [192, 126, 27], "#64574a", 6, "silk");
  a.box([-11, 109, 68], [145, 111, 20], "#493e38", 9, "matte");
  a.box([-11, 109, 73], [134, 97, 19], "#211d20", 9, "silk");
  sunset(a);
  for (let i = 0; i < 12; i++) {
    a.box([-94.8, 100, -61 + i * 7], [1, 63, 3], "#151413");
  }
  for (const y of [75, 109, 144]) {
    dial(a, 78, y, 71, 9, iron);
    a.ball([68, y + 10, 72], 1.5, "#d8b17d");
  }
  for (const x of [-75, 75]) a.box([x, 45, 35], [19, 8, 32], ebony, 2);
  a.box([0, 22, 1], [226, 43, 167], "#342d28", 4, "silk");
  a.box([0, 22, 84], [223, 40, 5], "#4d4036", 1, "silk");
  a.box([-10, 29, 87], [137, 18, 3], ebony, 1);
  a.box([-10, 29, 89], [130, 15, 2], "#3e352d", 1);
  a.label([-10, 29, 90.4], [28, 12], [84, 36], c => {
    c.fillStyle = "#382c24";
    c.fillRect(0, 0, 84, 36);
    c.fillStyle = "#fff2d7";
    c.font = "28px Arial";
    c.fillText("VHS", 12, 28);
  });
  a.box([0, 10, 87], [128, 15, 3], "#1b150f", 2);
  for (let i = 0; i < 5; i++) {
    const x = i * 24 - 48;
    a.box([x, 10, 89], [22, 12, 5], "#615145", 1, "silk");
    if (i === 2) a.box([x, 10, 92], [4, 4, .5], chrome);
    else a.cylinder([x, 10, 92], 2.5, .7, "#e8cba3", "metal", face).scale.x = 1.7;
  }
  a.box([82, 29, 87], [14, 5, 3], ebony, 1);
  a.box([82, 29, 89], [10, 2, 1], "#ffb936", 0, "bulb");
  for (const x of [81, 96]) a.box([x, 12, 89], [9, 10, 5], "#736251", 1, "metal");
}

export function archive(a: Assembly) {
  a.shadow(-475, 39, 371, 264);
  a.shadow(-475, 47, 329, 176);
  a.shadow(-678, 55, 210, 137);
  a.at([-466, 295, -7], [0, .602, 0], () => crt(a));
  a.at([-659, 279, 63], [0, 0, 0], () => pothos(a, false));
}

function printer(a: Assembly) {
  a.box([0, 34, 0], [144, 68, 112], "#40362e", 8, "silk");
  a.box([0, 62, -7], [142, 35, 99], "#63594c", 9, "silk");
  a.box([0, 80, 12], [108, 5, 12], ebony, 2);
  a.box([0, 51, 56], [142, 14, 3], "#463930", 1);
  for (const x of [-66, 66]) a.box([x, 38, 54], [1.5, 58, 3], ebony);
  a.box([0, 39, 56], [132, 1, 1.5], ebony);
  a.box([38, 45, 58], [21, 5, 3], "#261f15", 1);
  a.box([38, 45, 60], [15, 3, 2], "#93ff45", 1, "bulb");
  const sheet = new PlaneGeometry(82, 120, 1, 36);
  const pos = sheet.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + 60) / 120;
    const roll = Math.max(0, (t - .45) / .55) * Math.PI;
    pos.setY(i, 81 + Math.min(t, .45) * 120 + 21 * Math.sin(roll));
    pos.setZ(i, 12 - Math.min(t, .45) * 20 + 21 * (Math.cos(roll) - 1));
  }
  sheet.computeVertexNormals();
  a.label([0, 0, 0], [82, 120], [246, 360], c => {
    c.fillStyle = "#efdfc8";
    c.fillRect(0, 0, 246, 360);
    c.fillStyle = ebony;
    c.font = "bold 24px Courier";
    ["AceDZN", "Lab Receipt", "-------------", "Build  ... OK", "Lead   ... OK", "Learn  ... OK", "Play   ... OK"].forEach((s, i) => c.fillText(s, 26, 124 + 32 * i));
  }, undefined, false, sheet);
}

function radio(a: Assembly) {
  a.box([0, 76, 0], [167, 147, 110], "#3c3029", 10, "silk");
  a.box([0, 63, 0], [171, 7, 110], "#211914", 3);
  a.box([0, 110, 27], [152, 84, 69], "#584a41", 8, "silk");
  a.box([0, 122, 61], [104, 44, 8], "#241e16", 4);
  for (const x of [-76, 76]) {
    a.cylinder([x, 103, 66], 4.5, 81, iron, "metal");
    for (const y of [68, 143]) a.bar([x, y, 46], [x, y, 66], 4.5, chrome, "metal");
  }
  a.label([0, 122, 65.5], [92, 35], [276, 105], c => {
    c.fillStyle = "#241914";
    c.fillRect(0, 0, 276, 105);
    for (let x = 0; x < 276; x += 8) {
      const y = 50 + Math.sin(x / 18) * 9;
      const h = 3 + 29 * Math.pow(Math.cos(x / 24), 4) * Math.abs(Math.sin(x / 4));
      c.fillStyle = "#f39f20";
      c.fillRect(x, y - h, 5, 2 * h);
      c.fillStyle = "#ffdb70";
      c.fillRect(x, y, 5, 3);
    }
    c.fillStyle = "#251600bc";
    for (let y = 0; y < 105; y += 5) c.fillRect(0, y, 276, 1);
  }, undefined, true);
  for (const x of [-61, 61]) {
    for (const y of [102, 121, 140]) a.ball([x, y, 62], 3, bronze);
  }
  for (let x = -62; x <= 62; x += 7) a.box([x, 34, 55], [4, 38, 2], ebony, 1);
  for (const x of [-47, 47]) dial(a, x, 85, 63, 8, gold);
  for (const x of [-21, 0, 21]) {
    a.box([x, 85, 63], [13, 10, 5], "#201b19", 1);
    a.box([x, 85, 66], [10, 6, 4], x ? "#554838" : bronze, 1, "metal");
  }
  a.cylinder([29, 159, -25], 7, 25, ebony, "silk");
  a.cylinder([29, 183, -25], 4, 44, iron, "metal");
  for (const x of [-44, 44]) a.cylinder([x, 158, 12], 5, 22, darkMetal, "metal");
  a.box([0, 169, 12], [97, 8, 10], ebony, 3);
  a.at([102, 125, 35], [0, -.25, -.13], () => {
    a.box([0, 0, 0], [38, 76, 33], "#3d3734", 10, "silk");
    for (let i = 0; i < 4; i++) a.box([0, 24 - i * 9, 16], [26, 4, 3], ebony, 1);
    a.cylinder([0, -38, 0], 7, 16, ebony);
  });
  const coil: Vector3[] = [];
  for (let i = 0; i < 113; i++) {
    const u = i / 112;
    coil.push(new Vector3(98 + 32 * u + 7 * Math.cos(i * .8), 80 * (1 - u) ** 2 + 10, 35 + 48 * u + Math.sin(i * .8) * 7));
  }
  a.add(new TubeGeometry(new CatmullRomCurve3(coil), 112, 2.7, 6), [0, 0, 0], "#231c1b", "silk");
}

const darkMetal = "#504339";

function mug(a: Assembly) {
  const outline = [[0, 1], [31, 1], [35, 3], [36, 7], [36, 79], [35, 81], [33, 81], [32, 79], [32, 13]];
  const satin = surface(256, 256, c => {
    const random = randomStream();
    const patina = c.createLinearGradient(0, 0, 0, 256);
    patina.addColorStop(0, "#ffd582");
    patina.addColorStop(.38, "#d89442");
    patina.addColorStop(.67, "#aa6926");
    patina.addColorStop(1, "#684123");
    c.fillStyle = patina;
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 950; i++) {
      c.fillStyle = i % 2 ? "#87410815" : "#ffd38515";
      c.fillRect(random() * 300 - 44, random() * 256, 50, 1);
    }
  });
  a.add(new LatheGeometry(outline.map(([x, y]) => new Vector2(x, y)), 48), [0, 0, 0], gold,
    new MeshStandardMaterial({ map: satin, metalness: .83, roughness: .37 }));
  a.cylinder([0, 77, 0], 32, 1, "#301206", "silk");
  a.add(new TorusGeometry(34, 1.25, 6, 36), [0, 81, 0], "#ffcc70", "metal", face);
  a.add(new TorusGeometry(20, 5, 10, 24), [45, 40, 0], gold, "metal").scale.y = 1.15;
  a.label([0, 40, 36.5], [51, 16], [180, 56], c => {
    c.fillStyle = "#1e130c";
    c.font = "bold 42px Arial";
    c.fillText("AceDZN", 7, 42);
  });
}

function clipboard(a: Assembly) {
  a.box([0, 3, 0], [169, 6, 257], "#94582d", 3, "silk");
  a.box([0, 7, -1], [144, 3, 230], "#e1c8af", 1);
  a.label([0, 8.8, 0], [140, 223], [280, 446], c => {
    c.fillStyle = "#ffefdf";
    c.fillRect(0, 0, 280, 446);
    c.strokeStyle = "#9d846c77";
    for (let y = 80; y < 436; y += 37) c.strokeRect(24, y, 232, 0);
    c.fillStyle = ebony;
    c.strokeStyle = ebony;
    c.lineWidth = 3;
    c.font = "bold italic 29px Arial";
    ["Build", "Lead", "Educate", "Tinker"].forEach((word, i) => {
      const y = 72 + i * 74;
      c.fillText(word, 77, y);
      c.strokeRect(34, y - 17, 20, 20);
      if (i !== 3) c.stroke(new Path2D(`M37 ${y - 12}l9 11 19 -25`));
    });
  }, flat);
  a.box([0, 14, -110], [80, 10, 19], gold, 2, "metal");
  a.add(new TorusGeometry(10, 3, 8, 20), [0, 19, -114], gold, "metal");
  a.at([46, 14, 11], [Math.PI / 2, -.03, .24], () => pen(a, ebony));
}

function pen(a: Assembly, barrel: string) {
  a.cylinder([0, 0, 0], 4.5, 132, barrel, "silk");
  for (const y of [-65, -53, -46, -8, 51, 59]) a.cylinder([0, y, 0], 4.9, 4, gold, "metal");
  a.cylinder([0, 72, 0], .65, 17, gold, "metal", undefined, 4.8);
  a.box([0, -49, -5], [2, 35, 2], gold, 1, "metal");
}

export function fountainPen(a: Assembly) {
  a.at([0, 304, 0], [0, 0, Math.PI / 2], () => pen(a, bronze));
  for (let i = -2; i <= 2; i++) a.shadow(i * 27, 0, 80, 22, 299);
}

export function tools(a: Assembly) {
  a.shadow(373, 114, 246, 175);
  a.shadow(372, 122, 228, 136);
  a.shadow(506, 34, 310, 234);
  a.shadow(525, 52, 294, 143);
  a.shadow(224, 91, 153, 128);
  a.shadow(218, 91, 99, 95);
  a.shadow(206, 351, 276, 328, 299);
  a.shadow(183, 391, 246, 315, 296);
  a.at([372, 295, 107], [0, -.39, 0], () => printer(a));
  a.at([520, 295, 6], [0, -.44, 0], () => radio(a));
  a.at([218, 295, 91], [0, -.18, 0], () => mug(a));
  a.at([204, 299, 350], [0, -.256, 0], () => clipboard(a));
}
