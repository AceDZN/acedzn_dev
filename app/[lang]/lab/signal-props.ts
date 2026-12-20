import { CatmullRomCurve3, EdgesGeometry, IcosahedronGeometry, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, TorusGeometry, TubeGeometry, Vector3 } from "three";
import { mugEmblem } from "./mug-emblem";
import { Assembly, randomStream, surface, type Point } from "./workshop-model";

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

export function radio(a: Assembly) {
  a.shadow(0, 0, 300, 208, .9);
  a.shadow(0, 5, 244, 145, 1);
  for (const x of [-54, 54]) for (const z of [-43, 43]) a.cylinder([x, 6, z], 12, 12, graphite, "silk");
  a.box([0, 74, 0], [166, 131, 122], "#776259", 13, "metal");
  a.box([0, 74, 29], [168, 133, 3], graphite, 2);
  a.box([0, 74, 55], [168, 133, 23], "#ac9480", 9, "metal");
  a.box([0, 74, 67], [159, 124, 4], "#68534a", 4, "silk");
  a.box([7, 97, 69], [105, 55, 8], brass, 4, "metal");
  a.box([7, 97, 72], [101, 51, 7], "#181719", 3, "silk");
  for (let i = 0; i < 7; i++) a.cylinder([-64, 32 + i * 14, 70], 3.4, 3, graphite, "metal", front);
  for (let i = 0; i < 10; i++) a.box([83, 37 + i * 8, 0], [1, 3, 54], graphite, .5);
  for (const x of [-30, 42]) {
    a.cylinder([x, 45, 70], 17, 6, graphite, "silk", front);
    a.cylinder([x, 45, 76], 15, 12, "#dcac78", "metal", front);
    a.cylinder([x, 45, 83], 12, 3, "#57483d", "metal", front);
  }
  for (const y of [44, 56]) a.box([7, y, 71], [16, 6, 5], "#94786a", 1, "metal");
  for (const x of [-3, 17]) a.ball([x, 27, 71], 3, "#ffca51", "bulb");
  aerial(a, 52, 140, 12, true);
  a.label([7, 97, 76], [96, 45], [288, 135], c => {
    c.fillStyle = "#18200b"; c.fillRect(0, 0, 288, 135);
    c.fillStyle = c.shadowColor = "#b4ff06"; c.shadowBlur = 12;
    c.fillRect(13, 67, 262, 3);
    [8, 24, 84, 20, 8, 30, 67, 103, 52, 26, 8, 21, 9].forEach((h, i) => c.fillRect(22 + i * 20, 68 - h / 2, 6, h));
  }, undefined, true);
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
  const x = notes ? (portrait ? 189 : -130) : -327;
  const z = notes ? 148 : 42;
  if (!notes && portrait) return;
  a.at([x, 307, z], [0, notes ? .08 : -.08, 0], () => {
    a.shadow(0, 0, 204, 174, .8);
    a.shadow(0, 0, 153, 122, 1);
    const silver = "#e0c4ae";
    a.cylinder([0, 58, 0], 54, 114, silver, "metal");
    a.cylinder([0, 116, 0], 51, 1, "#392621", "silk");
    a.add(new TorusGeometry(53, 2.5, 8, 42), [0, 115, 0], silver, "metal", front);
    const handle = a.add(new TorusGeometry(27, 6, 10, 32), [notes ? -62 : 62, 61, 0], silver, "metal");
    handle.scale.y = 1.27;
    mugEmblem(a, 54, notes ? 60 : 72);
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

export function note(a: Assembly, title: string, i: number, shadow: MeshBasicMaterial) {
  // Cast the penumbra from the moving card, including the spring at impact.
  a.add(new PlaneGeometry(342, 254), [0, 0, -3], "#fff", shadow);
  a.box([0, 0, 0], [276, 182, 4], "#e9cfaf", 1);
  a.label([0, 0, 2.25], [275, 181], [496, 328], c => {
    c.fillStyle = "#fff3da"; c.fillRect(0, 0, 496, 328);
    const random = randomStream();
    c.fillStyle = "#93561622";
    for (let k = 0; k < 5100; k++) c.fillRect(496 * random(), 328 * random(), 2, .8);
    c.fillStyle = tags[i];
    c.fill(new Path2D("M0 92L92 0H0Z"));
    c.font = "900 52px Arial";
    c.fillStyle = c.strokeStyle = "#181415";
    c.lineWidth = 5; c.lineJoin = c.lineCap = "round";
    const lines = title === "Procedural IK in R3F" ? ["Procedural", "IK in R3F"] : title.split(" ");
    lines.slice(0, 3).forEach((word, j) => c.fillText(word, 34, (i === 2 ? 120 : 165) + 52 * (j - (lines.length - 1) / 2) + 14, 282));
    if (i === 0) {
      for (const y of [194, 170, 146]) {
        const layer = new Path2D("M339 " + y + "l59 32 59 -32 -59 -32z");
        c.fillStyle = "#fff3da"; c.fill(layer); c.stroke(layer);
      }
    } else if (i === 1) {
      for (let j = 0; j < 4; j++) {
        c.beginPath(); c.ellipse(400, 92 + 12 * j, 31, 12, 0, 0, Math.PI); c.stroke();
      }
      c.stroke(new Path2D("M369 92v36M431 92v36M400 140v68M400 161l-49 25v28M400 161l49 25v28"));
      c.beginPath(); c.ellipse(400, 92, 31, 12, 0, 0, 2 * Math.PI); c.stroke();
      for (let j = 0; j < 3; j++) c.stroke(new Path2D("M" + (351 + j * 49) + " 215l18 10v20l-18 10 -18 -10v-20z"));
    } else if (i === 2) {
      for (const x of [140, 255, 370]) {
        c.beginPath(); c.roundRect(x, 215, 70, 50, 7); c.stroke();
        if (x < 370) c.stroke(new Path2D("M" + (x + 79) + " 240h25l-7 -7m7 7l-7 7"));
      }
    } else {
      c.stroke(new Path2D("M283 261L336 231L365 145L441 96"));
      c.fillStyle = "#fff3da";
      for (const [x, y] of [[283, 261], [336, 231], [365, 145], [441, 96]]) {
        c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); c.stroke();
      }
      c.setLineDash([9, 10]); c.stroke(new Path2D("M452 119Q498 216 390 247"));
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
    c.fillStyle = "#f7e3cb"; c.fillRect(0, 0, 344, 538);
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
