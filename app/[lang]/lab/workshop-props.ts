import { CatmullRomCurve3, CylinderGeometry, LatheGeometry, MeshStandardMaterial, PlaneGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from "three";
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
  a.shadow(-446, 69, 329, 176);
  a.shadow(-650, 55, 210, 137);
  a.shadow(-437, 97, 300, 113);
  a.shadow(-415, 62, 188, 92);
  a.at([-422, 295, 14], [0, .563, 0], () => crt(a));
  a.at([-650, 295, 46], [0, 0, 0], () => pothos(a, false));
}

function printer(a: Assembly) {
  a.box([0, 34, 0], [144, 68, 112], "#40362e", 8, "silk");
  a.box([0, 62, -7], [142, 35, 99], "#63594c", 9, "silk");
  for (const x of [-62, 62]) {
    a.box([x, 48, -3], [3.5, 62, 99], "#332a25", 2, "silk");
    a.box([x, 78, -23], [3.6, 3, 42], "#352620", 1, "metal");
    a.cylinder([x, 80, 16], 2, 1, bronze, "metal");
  }
  a.box([0, 80, 12], [108, 5, 12], ebony, 2);
  a.box([0, 51, 56], [142, 14, 3], "#463930", 1);
  for (const x of [-66, 66]) a.box([x, 38, 54], [1.5, 58, 3], ebony);
  a.box([0, 39, 56], [132, 1, 1.5], ebony);
  a.box([38, 33, 56], [12, 3.5, 2], "#2b2119", 1);
  a.box([38, 33, 57], [6, 1, .6], bronze);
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
    c.font = "italic bold 24px Courier";
    ["AceDZN", "Lab Receipt", "-------------", "Build  ... OK", "Lead   ... OK", "Learn  ... OK", "Play   ... OK"].forEach((s, i) => c.fillText(s, 26, 124 + 32 * i));
  }, undefined, false, sheet);
}

function radio(a: Assembly) {
  a.box([0, 76, 0], [167, 147, 110], "#3c3029", 10, "silk");
  a.box([0, 63, 0], [171, 7, 110], "#211914", 3);
  a.box([0, 110, 27], [152, 84, 69], "#584a41", 8, "silk");
  a.box([0, 122, 60], [109, 50, 7], "#45392f", 4, "metal");
  a.box([0, 122, 61], [104, 44, 8], "#241e16", 4);
  for (const x of [-76, 76]) {
    a.cylinder([x, 103, 66], 4.5, 81, iron, "metal");
    for (const y of [68, 143]) a.bar([x, y, 46], [x, y, 66], 4.5, chrome, "metal");
  }
  a.label([0, 122, 65.5], [92, 35], [276, 105], c => {
    c.fillStyle = "#241914";
    c.fillRect(0, 0, 276, 105);
    c.strokeStyle = "#8b4e1666";
    for (let x = 0; x < 276; x += 12) c.strokeRect(x, 0, 0, 105);
    for (let y = 0; y < 105; y += 12) c.strokeRect(0, y, 276, 0);
    c.shadowColor = "#ffa30d";
    c.shadowBlur = 9;
    for (let x = 0; x < 276; x += 8) {
      const y = 50 + Math.sin(x / 18) * 9;
      const h = 3 + 29 * Math.pow(Math.cos(x / 24), 4) * Math.abs(Math.sin(x / 4));
      c.fillStyle = "#f39f20";
      c.fillRect(x, y - h, 5, 2 * h);
      c.fillStyle = "#ffdb70";
      c.fillRect(x, y, 5, 3);
    }
    c.shadowBlur = 0;
    c.fillStyle = "#251600bc";
    for (let y = 0; y < 105; y += 5) c.fillRect(0, y, 276, 1);
  }, undefined, true);
  for (const x of [-61, 61]) {
    for (const y of [56, 75, 140]) {
      const z = y === 56 ? 56 : 62;
      a.cylinder([x, y, z], 3.6, 1, ebony, "metal", face);
      a.cylinder([x, y, z + 1], 2.8, 1.5, bronze, "metal", face);
      a.box([x, y, z + 2], [3.6, .7, .5], ebony, 0, "matte", [0, 0, x * y]);
    }
    a.box([x, 116, 61], [5, 28, 4], ebony, 1);
    a.box([x, 116 + x * .09, 64], [6, 10, 5], "#75614e", 1, "metal");
  }
  for (let x = -62; x <= 62; x += 7) a.box([x, 34, 55], [4, 38, 2], ebony, 1);
  for (const x of [-47, 47]) dial(a, x, 85, 63, 8, gold);
  for (const x of [-21, 0, 21]) {
    a.box([x, 95, 63], [13, 5, 4], "#2a211d", 1);
    a.box([x, 95, 65], [7, 1, 1], x === -21 ? "#ffc066" : "#ac9c81", 0, "bulb");
    a.box([x, 85, 63], [13, 10, 5], "#201b19", 1);
    a.box([x, 85, 66], [10, 6, 4], x ? "#554838" : bronze, 1, "metal");
  }
  a.cylinder([29, 159, -25], 7, 25, ebony, "silk");
  a.cylinder([29, 183, -25], 4, 44, iron, "metal");
  for (const x of [-44, 44]) a.cylinder([x, 158, 12], 5, 22, darkMetal, "metal");
  a.box([0, 169, 12], [97, 8, 10], ebony, 3);
  a.box([87, 116, 23], [17, 17, 39], iron, 2, "metal");
  a.at([102, 125, 35], [0, -.25, -.13], () => {
    a.box([0, 0, 0], [41, 76, 33], "#3d3734", 10, "silk");
    a.box([0, 1, 4], [40, 72, 20], "#66584a", 7, "silk");
    a.box([19, 7, 0], [6, 29, 14], ebony, 2);
    a.box([21, 8, 0], [5, 19, 10], iron, 2, "metal");
    for (const x of [-9, 9]) a.cylinder([x, -16, 17], 1.4, 1, bronze, "metal", face);
    for (let i = 0; i < 4; i++) a.box([0, 24 - i * 9, 16], [26, 4, 3], ebony, 1);
    a.cylinder([0, -38, 0], 7, 16, ebony);
    for (let i = 0; i < 4; i++) a.cylinder([0, -38 - i * 3, 0], 7.6, 1.3, iron, "metal");
  });
  const coil: Vector3[] = [];
  for (let i = 0; i < 113; i++) {
    const u = i / 112;
    coil.push(new Vector3(97 + 90 * u ** 3 + 6.5 * Math.cos(i * 1.07), 79 * (1 - u) ** 2 + 9 + 5 * u * Math.sin(i * 1.07), 35 + 8 * u + Math.sin(i * 1.07) * 6));
  }
  a.add(new TubeGeometry(new CatmullRomCurve3(coil), 160, 3.1, 6), [0, 0, 0], "#231c1b", "silk");
}

const darkMetal = "#504339";

function mug(a: Assembly) {
  const outline = [[0, 0], [30, 0], [34, 1], [36, 5], [36, 8], [36, 78], [35.9, 80], [35, 81],
    [34, 81], [33, 80], [33, 77], [33, 13]];
  const satin = surface(512, 256, c => {
    const random = randomStream();
    const patina = c.createLinearGradient(0, 0, 0, 256);
    patina.addColorStop(0, "#9f7240");
    patina.addColorStop(.14, "#d7ab70");
    patina.addColorStop(.35, "#e9b978");
    patina.addColorStop(.7, "#d9a564");
    patina.addColorStop(.87, "#ab773f");
    patina.addColorStop(1, "#61411f");
    c.fillStyle = patina;
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = i % 2 ? "#70421d20" : "#ffefdd26";
      c.fillRect(random() * 600 - 88, random() * 256, random() * 98, .8);
    }
    // Touched edges and the darker, rolled underside of the lip.
    for (let i = 0; i < 180; i++) {
      c.fillStyle = "#6c381040";
      c.fillRect(random() * 512, 18 + random() * 214, random() * 2, 1.2);
    }
  });
  const spun = new MeshStandardMaterial({ map: satin, metalness: .85, roughness: .45, bumpMap: satin, bumpScale: .000025 });
  const cup = new LatheGeometry(outline.map(([x, y]) => new Vector2(x, y)), 64);
  const uv = cup.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setY(i, .03 + cup.getAttribute("position").getY(i) * .0114);
  a.add(cup, [0, 0, 0], "#fff", spun);
  a.cylinder([0, 74, 0], 33, 1, "#301206", "matte");
  a.add(new TorusGeometry(34.6, 1.2, 8, 48), [0, 80.5, 0], "#f4cc94", "metal", face);
  for (const height of [17, 64]) {
    a.bar([34, height, 0], [40, height, 0], 6.4, bronze, "metal");
    a.bar([39, height, 0], [42, height, 0], 5.7, "#ebc181", "metal");
  }
  const handle = [[39, 17], [51, 17], [61, 24], [64, 40], [61, 56], [51, 64], [39, 64]];
  a.add(new TubeGeometry(new CatmullRomCurve3(handle.map(([x, y]) => new Vector3(x, y, 0))), 32, 4, 10),
    [0, 0, 0], "#dba963", "metal");
  a.label([0, 40, 0], [51, 16], [180, 56], c => {
    c.fillStyle = "#130f0a";
    c.font = "bold 42px Arial";
    c.fillText("AceDZN", 10, 42);
  }, undefined, false, new CylinderGeometry(36.16, 36.16, 16, 28, 1, true, -.67, 1.34));
}

function clipboard(a: Assembly) {
  a.box([0, 3, 0], [169, 6, 257], "#794322", 2, "silk");
  a.box([0, 6, 0], [166, 1.3, 254], "#945d37", .5);
  for (const x of [-77, 77]) {
    for (const z of [-121, 121]) a.cylinder([x, 6.7, z], 1.8, .6, bronze, "metal");
    a.box([x, 6.7, 0], [.8, .2, 230], "#673c23");
  }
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
  a.box([0, 13, -110], [81, 9, 19], "#c29153", 2, "metal");
  a.bar([-40, 12, -101], [40, 12, -101], 2.5, "#ffcf81", "metal");
  for (const x of [-36, 36]) a.cylinder([x, 17, -114], 2.1, 1.4, "#efbe74", "metal");
  for (let i = -2; i <= 2; i++) a.shadow(46 - i * 7, 11 + i * 27, 17, 64, 8.96);
  a.shadow(0, -105, 129, 43, 8.94);
  a.add(new TorusGeometry(10, 3, 8, 20), [0, 19, -114], gold, "metal");
  a.at([46, 14, 11], [Math.PI / 2, 0, .24], () => pen(a, ebony));
}

function pen(a: Assembly, barrel: string) {
  a.cylinder([0, 0, 0], 4.7, 132, barrel, barrel === bronze ? "metal" : "silk");
  a.ball([0, -65, 0], 4.5, "#b78348");
  for (const y of [-65, -40, -35, 50, 53, 63]) {
    a.cylinder([0, y, 0], 5, 2.5, "#edc483", "metal");
    a.cylinder([0, y - 1.5, 0], 5, .6, "#4c3421", "metal");
  }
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
  a.shadow(212, 173, 153, 128, 299);
  a.shadow(207, 173, 99, 95, 299);
  a.shadow(207, 173, 90, 90, 299);
  a.shadow(253, 173, 76, 56, 299);
  a.shadow(207, 173, 195, 111, 299);
  a.shadow(372, 161, 208, 62);
  a.shadow(498, 80, 225, 72);
  a.shadow(215, 354, 276, 328, 299);
  a.shadow(192, 394, 246, 315, 296);
  a.at([374, 295, 107], [0, -.39, 0], () => printer(a));
  a.at([518, 295, 24], [0, -.44, 0], () => radio(a));
  a.at([207, 299, 173], [0, -.18, 0], () => mug(a));
  a.at([213, 299, 353], [0, -.256, 0], () => {
    for (const x of [-53, 0, 53]) a.shadow(x, 97, 118, 141, -3.5);
    clipboard(a);
  });
}
