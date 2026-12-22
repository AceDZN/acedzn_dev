import { CatmullRomCurve3, EdgesGeometry, IcosahedronGeometry, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, TubeGeometry, Vector3 } from "three";
import { stoneware } from "./stoneware";
import { Assembly, paperStock, randomStream, surface, type Point } from "./workshop-model";

export const brass = "#e5aa54", graphite = "#292326", espresso = "#54443f";
export const front: Point = [Math.PI / 2, 0, 0];

export function screw(a: Assembly, x: number, y: number, z: number, r = 5) {
  a.cylinder([x, y, z], r + 1, 2, "#1b1010", "silk", front);
  a.cylinder([x, y, z + 1], r, 3, brass, "metal", front);
  for (const sign of [-1, 1]) a.box([x, y, z + 2.5], [r * 1.4, .21 * r, .4], "#372016", 0, "matte", [0, 0, sign * .785]);
}

export function aerial(a: Assembly, x: number, y: number, z: number, slim: boolean) {
  a.at([x, y, z], [0, 0, slim ? -.084 : 0], () => {
    const r = slim ? 6 : 12;
    a.cylinder([0, 7, 0], 1.7 * r, 16, graphite, "metal");
    a.cylinder([0, 20, 0], 1.38 * r, 20, espresso, "metal");
    a.cylinder([0, 30, 0], 1.4 * r, 2, brass, "metal");
    a.cylinder([0, 62, 0], r, 67, graphite, "metal");
    a.ball([0, 95, 0], r, graphite);
  });
}

// The cabinet is veneered on every face. A small local grain tile avoids
// loading another worktop-sized texture for a pocket radio.
function veneer() {
  const map = surface(384, 192, c => {
    const random = randomStream();
    c.fillStyle = "#924727";
    c.fillRect(0, 0, 384, 192);
    for (let j = 0; j < 510; j++) {
      const y = random() * 208 - 8;
      c.beginPath();
      c.strokeStyle = j % 3 ? "#3e1c1073" : "#efaa6c77";
      c.lineWidth = .3 + random() * 1.25;
      for (let x = 0; x <= 384; x += 8) {
        c.lineTo(x, y + 3 * Math.sin(y * .1 + x / 50) + 2 * Math.sin(x / 33) + random());
      }
      c.stroke();
    }
  });
  return new MeshStandardMaterial({ map, roughness: .42 });
}

function grille(c: CanvasRenderingContext2D) {
  c.fillStyle = "#251914";
  c.fillRect(0, 0, 180, 300);
  for (let i = 0; i < 36; i++) {
    c.fillStyle = i % 2 ? "#9e7b52" : "#815937";
    c.fillRect(i * 5, 0, 2, 300);
    for (let j = 0; j < 32; j++) {
      const y = j * 10 + i % 2 * 5;
      c.fillStyle = "#cbab7d";
      c.fillRect(i * 5, y, 7, 3);
      c.fillStyle = "#644735";
      c.fillRect(i * 5, y + 3, 7, 1);
    }
  }
  const driver = c.createRadialGradient(90, 147, 0, 90, 147, 86);
  driver.addColorStop(0, "#180f06a1");
  driver.addColorStop(.85, "#170c02ab");
  driver.addColorStop(1, "#1b0f0300");
  c.fillStyle = driver;
  c.fillRect(0, 0, 180, 300);
}

export function radio(a: Assembly) {
  a.shadow(5, 0, 336, 220, .9);
  a.shadow(5, 5, 265, 151, 1);
  for (const x of [-65, 80]) for (const z of [-36, 36]) {
    a.cylinder([x, 6, z], 12, 12, graphite, "silk");
    a.cylinder([x, 9, z], 12.5, 3, brass, "metal");
  }
  a.box([8, 73, 0], [196, 128, 114], "white", 14, veneer());
  a.box([8, 73, 53], [181, 115, 10], "#362118", 6, "silk");
  a.box([8, 73, 56], [178, 112, 7], "#dcae72", 5, "metal");
  a.box([8, 73, 57], [174, 108, 7], "#302422", 4, "silk");
  a.label([-45, 73, 61], [60, 100], [180, 300], grille);
  a.box([-12, 73, 61], [2, 104, 2], brass, 1, "metal");
  a.box([-45, 35, 62], [27, 8, 2], brass, 1, "metal");
  for (let i = -2; i <= 2; i++) a.box([-45 + 3 * i, 35, 63], [1.5, 6 - 1.7 * Math.abs(i), 1], graphite);
  for (let i = 0; i < 8; i++) a.box([106, 43 + i * 8, 0], [1, 3, 49], graphite, .5);
  a.box([38, 96, 61], [106, 55, 5], brass, 3, "metal");
  a.box([38, 96, 62], [103, 52, 5], "#160e09", 3, "silk");
  a.label([38, 96, 65], [96, 45], [288, 135], c => {
    c.fillStyle = "#122015";
    c.fillRect(0, 0, 288, 135);
    c.fillStyle = "#c7d588";
    for (let x = 0; x <= 50; x++) c.fillRect(18 + x * 5, 18, 2, x % 5 ? 9 : 16);
    c.fillStyle = c.shadowColor = "#bfff63";
    c.shadowBlur = 8;
    c.fillRect(16, 80, 256, 2);
    [7, 19, 47, 18, 8, 29, 58, 74, 37, 16, 7, 21, 9].forEach((h, i) => c.fillRect(21 + i * 20, 80 - h / 2, 6, h));
    c.fillStyle = "#ff753e";
    c.fillRect(186, 7, 4, 120);
  }, undefined, true);
  for (const [x, radius, angle] of [[10, 14, -.66], [66, 18, .54]]) {
    a.cylinder([x, 45, 61], radius + 3, 3, "#140e0b", "matte", front);
    a.cylinder([x, 45, 64], radius + 1, 5, "#c69353", "metal", front);
    a.cylinder([x, 45, 69], radius, 10, "#271e1b", "silk", front);
    a.cylinder([x, 45, 74], radius - 2, 2, "#e1c19c", "metal", front);
    a.at([x, 45, 75], [0, 0, angle], () => {
      a.box([0, radius - 5, 0], [2, 7, 1], graphite);
    });
  }
  a.ball([36, 53, 62], 3, "#ffb934", "bulb");
  a.box([36, 38, 63], [13, 6, 5], "#e3ba8b", 1, "metal");
  aerial(a, 67, 137, -10, true);
}

export function bookReturn(a: Assembly, portrait: boolean) {
  // A rear return supports the books and clears the seat in front.
  const edge = portrait ? -396 : -463;
  a.box([(edge - 1120) / 2, 282, -268], [1120 + edge, 50, 384], "#985735", 7);
  a.box([-1030, 113, -148], [44, 300, 50], "#643922", 5);
  a.at([portrait ? -853 : -914, 307, -231], [0, .25, 0], () => {
    books(a);
    a.cylinder([-32, 57, 96], 41, 114, "#b78b62", "metal");
    a.cylinder([-32, 115, 96], 40, 2, graphite, "silk");
    for (const i of [-1, 0, 1]) {
      a.at([-32 + i * 18, 145, 97], [.1 * i, 0, -.22 * i], () => {
        a.cylinder([0, 0, 0], 6, 149, i === 1 ? brass : graphite, "metal");
        a.cylinder([0, 61, 0], 6.5, 5, brass, "metal");
        a.box([0, 41, 6], [3, 37, 2], brass, 1, "metal");
        a.ball([0, 74, 0], 5.8, "#c69251");
      });
    }
    a.shadow(14, 85, 231, 172, 1);
  });
}

export function stationery(a: Assembly, portrait: boolean, notes: boolean) {
  const x = notes ? (portrait ? 107 : -148) : -327;
  const z = notes ? 148 : 42;
  if (!notes && portrait) return;
  a.at([x, notes ? 310.6 : 307, z], [0, notes ? .08 : -.08, 0], () => {
    a.shadow(0, 0, 204, 174, .8);
    a.shadow(0, 0, 153, 122, 1);
    stoneware(a, 55, notes ? -1 : 1);
  });
}

export function pinboard(a: Assembly) {
  const random = randomStream();
  const cork = surface(768, 526, c => {
    c.fillStyle = "#a6632f"; c.fillRect(0, 0, 768, 526);
    const flakes = ["#743e2577", "#ffca8a99", "#76391688", "#f2915088", "#f8c8825e"];
    for (let i = 0; i < 45000; i++) {
      const x = random() * 768, y = random() * 526;
      c.fillStyle = flakes[i % 5];
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6, y - 5); c.lineTo(x + 7 * random(), y + 3); c.fill();
    }
  });
  a.box([0, 0, 0], [720, 548, 22], espresso, 6);
  a.add(new PlaneGeometry(687, 513), [0, 0, 12], "#fff", new MeshStandardMaterial({ map: cork, roughness: .89 }));
  const grain = surface(512, 32, c => {
    c.fillStyle = "#cb9264"; c.fillRect(0, 0, 512, 32);
    for (let i = 0; i < 650; i++) {
      c.fillStyle = i % 2 ? "#6d391520" : "#f6d6be29";
      c.fillRect(random() * 565 - 53, random() * 32, random() * 95, .9);
    }
  });
  const oak = new MeshStandardMaterial({ map: grain, roughness: .67 });
  for (const side of [-1, 1]) {
    a.box([side * 343, 0, 8], [548, 34, 41], "#fff", 4, oak, [0, 0, Math.PI / 2]);
    a.box([0, side * 257, 8], [656, 34, 41], "#fff", 4, oak);
    a.box([side * 326, 0, 19], [5, 486, 8], "#87471f", 1);
    a.box([0, side * 240, 19], [655, 5, 8], "#87471f", 1);
  }
}

export const tags = ["#842ad3", "#f39605", "#0b9a64", "#2052ce"];

export function paperShadow() {
  const map = surface(342, 254, c => {
    c.shadowColor = "#291000ce"; c.shadowBlur = 18; c.shadowOffsetY = 8;
    c.fillStyle = "#30170d";
    c.fillRect(36, 39, 270, 176);
  });
  return new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
}

export function note(a: Assembly, color: string, i: number, shadow: MeshBasicMaterial) {
  // Cast the penumbra from the moving card, including the spring at impact.
  a.add(new PlaneGeometry(342, 254), [0, 0, -3], "#fff", shadow);
  a.box([0, 0, 0], [276, 182, 4], "#e9cfaf", 1);
  a.label([0, 0, 2.25], [275, 181], [496, 328], c => {
    paperStock(c, 496, 328, "#ffeed7");
    c.fillStyle = color;
    c.fill(new Path2D("M0 92L92 0H0Z"));
    // Four ink sketches stay the same across languages and editions.
    c.strokeStyle = "#302336";
    c.lineWidth = 10;
    c.lineJoin = c.lineCap = "round";
    const ink = (path: string) => c.stroke(new Path2D(path));
    const wash = (path: string) => {
      c.globalAlpha = .32;
      c.fill(new Path2D(path));
      c.globalAlpha = 1;
    };
    if (i === 0) {
      // Two voices.
      wash("M242 167Q243 124 325 129Q407 134 385 214L402 270L343 243Q239 266 242 167Z");
      ink("M191 212L124 252L136 203Q77 175 113 119Q156 65 260 93Q335 116 290 182Q262 220 191 212Z");
      ink("M313 134Q390 134 388 187Q390 214 370 225L390 268L330 241Q252 257 231 213");
      for (const x of [163, 205, 247]) {
        c.beginPath(); c.arc(x, 150, 10, 0, Math.PI * 2); c.fill();
      }
    } else if (i === 1) {
      // A light bulb.
      wash("M217 220Q213 196 188 166C132 57 355 32 316 163Q291 194 284 218Z");
      ink("M214 219C208 194 172 178 177 138C186 45 339 55 318 155C314 177 283 199 281 219ZM216 241L279 237M234 262L263 261");
      ink("M238 211L222 148L248 165L276 141L260 211M117 151L142 148M145 80L160 96M344 98L366 76M350 150L381 154M323 208L344 226M159 210L139 232");
    } else if (i === 2) {
      // A sharpened pencil.
      wash("M183 197L338 66L382 117L221 245Z");
      ink("M162 260L180 195L338 64Q356 48 381 86Q397 102 378 120L222 244ZM180 195L212 206L222 244M211 206L339 100M310 87L350 140M171 238L186 252");
      ink("M105 268Q138 248 132 264T220 264T352 266");
    } else {
      // A paper plane taking off.
      wash("M173 161L402 73L329 247L264 197L220 248L217 187Z");
      ink("M161 159L399 70L327 248L247 187L399 70L207 186ZM207 186L218 249L265 202M218 249L247 187");
      c.setLineDash([14, 19]);
      ink("M69 216C110 179 180 269 100 262C71 245 140 202 185 232");
    }
  });
  a.cylinder([0, 79, 6], 9, 12, espresso, "metal", front);
  a.ball([0, 79, 13], 13, brass);
  a.ball([0, 79, 17], 10, "#ffd282");
}

function books(a: Assembly) {
  const colours = ["#2d2525", "#19332e", "#3f3226", "#262538", "#473227", "#ce9151", "#31211d"];
  let offset = -87;
  colours.forEach((colour, i) => {
    const w = 27 + 9 * Math.sin(i * 2);
    const h = 219 + 27 * Math.cos(i * 3);
    a.box([offset, h / 2, 0], [w, h, 137], colour, 3, "silk");
    a.box([offset, h - 3, 0], [w - 8, 5, 127], "#dfc39c", 2);
    for (const y of [14, 19, h - 19, h - 14]) a.box([offset, y, 68.5], [w - 3, 2, 1], brass, .4, "metal");
    offset += w + 1;
  });
}

export function engineeringPrint(a: Assembly) {
  a.box([0, 0, 0], [196, 296, 13], "#966136", 3, "silk");
  a.label([0, 0, 7], [172, 269], [344, 538], c => {
    paperStock(c, 344, 538, "#f3dbbc");
    c.strokeStyle = "#66513c33";
    for (let i = 0; i < 28; i++) {
      c.strokeRect(0, i * 20, 344, 0);
      if (i < 18) c.strokeRect(i * 20, 0, 0, 538);
    }
    c.strokeStyle = "#69513f"; c.lineWidth = 3;
    for (const [x, y] of [[172, 82], [103, 213], [241, 213]]) {
      c.stroke(new Path2D("M" + x + " " + y + "l68 42v86l-68 42 -68 -42v-86zM" + x + " " + y + "m68 42l-68 44v84m0 -84l-68 -44"));
    }
    c.setLineDash([2, 5]); c.strokeRect(21, 54, 302, 363);
    c.strokeStyle = "#836345"; c.strokeRect(34, 473, 268, 28);
  });
  for (const x of [-73, 73]) for (const y of [-118, 118]) screw(a, x, y, 8, 4);
}

export function fabrication(a: Assembly) {
  a.box([0, 0, 0], [525, 22, 201], "#a06a42", 4, "silk");
  a.at([-140, 316, 3], [0, -.11, 0], () => books(a));
  a.box([-54, 157, -56], [271, 305, 13], "#3d3029", 4, "silk");
  a.box([-54, 179, -45], [250, 166, 11], "#5a3f27", 3, "metal");
  for (const x of [-141, 33]) {
    a.cylinder([x, 154, -27], 4, 186, "#998575", "metal");
    a.box([x, 248, 50], [22, 16, 9], brass, 2, "metal");
    a.box([x, 93, 57], [12, 24, 19], graphite, 1, "metal");
    a.cylinder([x, 83, 67], 8, 10, brass, "metal");
  }
  a.box([-54, 46, 81], [157, 55, 22], "#876c5b", 4, "metal", [-.41, 0, 0]);
  a.box([-54, 46, 94], [124, 41, 8], "#221a16", 3, "silk", [-.41, 0, 0]);
  const lead = new CatmullRomCurve3([
    new Vector3(-54, 250, 35), new Vector3(-124, 288, 43),
    new Vector3(-193, 228, 86), new Vector3(-181, 70, 25),
  ]);
  a.add(new TubeGeometry(lead, 24, 4, 8), [0, 0, 0], graphite);
  a.box([-54, 40, 0], [239, 60, 155], graphite, 7, "silk");
  a.box([-54, 103, 12], [170, 12, 148], espresso, 3, "metal");
  a.box([-54, 110, 14], [156, 3, 134], "#ffae37", 1, "bulb");
  for (const x of [-198, 90]) {
    a.box([x, 159, 0], [33, 300, 114], graphite, 4, "silk");
    for (const dx of [-7, 7]) a.cylinder([x + dx, 159, 64], 5, 300, "#a79e8c", "metal");
    a.box([x, 32, 0], [48, 45, 159], graphite, 3, "silk");
  }
  a.box([-54, 306, 0], [381, 19, 186], "#a9764b", 4, "silk");
  a.box([-54, 249, 0], [241, 30, 92], graphite, 4, "silk");
  // Twin spool guides above the belt and a lit nozzle beneath it.
  for (const x of [-147, 39]) {
    a.cylinder([x, 249, 47], 9, 4, espresso, "metal", front);
    a.cylinder([x, 249, 50], 6, 3, brass, "metal", front);
    screw(a, x, 249, 52, 3);
    a.cylinder([x, 160, 18], 2.4, 211, "#d9b48c", "metal");
  }
  a.box([-54, 242, 54], [48, 36, 22], "#7a6253", 4, "metal");
  for (let i = 0; i < 4; i++) a.box([-54, 231 + i * 7, 65], [32, 3, 2], graphite, .8);
  a.cylinder([-54, 219, 14], 9, 11, brass, "metal", undefined, 3);
  a.box([-54, 229, 3], [64, 12, 27], "#ffe8ab", 2, "bulb");
  const solid = new IcosahedronGeometry(55);
  const wire = new EdgesGeometry(solid);
  const vertices = wire.getAttribute("position");
  const point = new Vector3();
  const at = (i: number): Point => {
    point.fromBufferAttribute(vertices, i);
    return [point.x - 54, point.y + 160, point.z + 12];
  };
  for (let i = 0; i < vertices.count; i += 2) a.bar(at(i), at(i + 1), 2.8, "#ffcd76", "bulb");
  wire.dispose(); solid.dispose();
  for (const y of [54, 130]) {
    a.box([177, y, 8], [125, 76, 108], espresso, 4, "silk");
    a.box([177, y, 60], [117, 69, 8], "#43312a", 3, "silk");
    for (const x of [128, 226]) screw(a, x, y, 64, 3);
    a.box([177, y, 67], [75, 27, 5], brass, 2, "metal");
    a.box([177, y, 70], [64, 15, 3], "#edcb94", 1);
  }
}
