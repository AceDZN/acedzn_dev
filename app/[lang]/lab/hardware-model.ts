import { LatheGeometry, MeshStandardMaterial, TorusGeometry, Vector2 } from "three";

import { Assembly, type Point, workshopMaterials } from "./workshop-model";

type Finishes = ReturnType<typeof workshopMaterials>;
type Ink = CanvasRenderingContext2D;
const brass = "#e8ad5d", lightBrass = "#ffd796", bronze = "#875132";
const black = "#19131a", dark = "#30282a", steel = "#e1d6c4";
const front: Point = [Math.PI / 2, 0, 0];

function text(c: Ink, line: string, x: number, y: number, size: number, color = black) {
  c.font = `bold ${size}px Arial`;
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(line, x, y);
}

function screw(a: Assembly, p: Point, r = 2) {
  const [x, y, z] = p;
  a.cylinder(p, r * 1.2, .8, bronze, "metal", front);
  a.cylinder([x, y, z + .65], r, 1.6, lightBrass, "metal", front, r * 1.12);
  a.box([x, y, z + 1.5], [r * 1.6, .65, .3], "#472614", 0, "metal", [0, 0, .7]);
}

function bezel(a: Assembly, p: Point, r: number) {
  a.add(new TorusGeometry(r, r * .13, 8, 32), p, brass, "metal");
  a.cylinder(p, r, 1, "#181310", "metal", front);
}

export function switchBar(paints: Finishes) {
  const a = new Assembly(paints);
  a.shadow(0, 0, 460, 195, 3.1);
  for (const x of [-110, 110]) a.shadow(x, 50, 156, 66, 2.8);
  a.box([0, 5, 0], [306, 8, 134], bronze, 4, "metal");
  a.box([0, 8, 0], [310, 7, 136], brass, 3, "metal");
  a.box([0, 19, 0], [304, 20, 130], dark, 5, "silk");
  a.box([0, 37, -29], [304, 35, 72], "#40383b", 6, "silk");
  for (const x of [-147, 147]) {
    for (const z of [-61, 61]) {
      a.cylinder([x, 6, z], 10, 11, brass, "metal");
      a.cylinder([x, 2, z], 10.5, 2, bronze, "metal");
    }
  }
  a.at([0, 41, 31], [-1.16, 0, 0], () => {
    a.box([0, 0, -8], [304, 78, 16], "#493e3a", 5, "silk");
    for (const x of [-145, 145]) {
      for (const y of [-26, 26]) screw(a, [x, y, .2], 3);
    }
  });
  const levers = ["Web Developer", "Tech Leader", "EdTech Builder", "AI Tinkerer"].map((title, i) => {
    const x = (i - 1.5) * 64;
    a.cylinder([x, 55, -35], 19, 2, black, "metal");
    a.cylinder([x, 58, -35], 17.5, 4, brass, "metal", undefined, 19);
    a.cylinder([x, 62, -35], 12, 6, brass, "metal", undefined, 14);
    a.cylinder([x, 65, -35], 10, 3, black, "metal");
    a.ball([x, 68, -35], 9, steel);
    bezel(a, [x, 20, 66], 4.3);

    const lever = new Assembly(paints);
    lever.cylinder([0, 18, 0], 4.8, 30, steel, "metal", undefined, 2.5);
    lever.ball([0, 35, 0], 7.3, steel);
    const stem = lever.build();
    stem.position.set(x, 70, -35);

    a.at([x, 42, 32], [-1.16, 0, 0], () => {
      a.box([0, 0, 0], [61, 54, 4], "#402114", 2, "metal");
      a.box([0, 0, 1], [60, 53, 4], "#e9c399", 2, "metal");
      const [line1, line2] = title.split(" ");
      a.label([0, 0, 3.1], [55, 49], [216, 168], c => {
        const g = c.createLinearGradient(0, 0, 216, 168);
        g.addColorStop(0, "#ecc49a");
        g.addColorStop(.35, "#fff1d9");
        g.addColorStop(1, "#ddb78c");
        c.fillStyle = g;
        c.fillRect(0, 0, 216, 168);
        text(c, line1, 108, 49, 42);
        text(c, line2, 108, 115, 40);
      });
      for (const side of [-1, 1]) screw(a, [side * 26, side * 23, 3.3], 1.7);
    });
    return stem;
  });
  return { base: a.build(), levers };
}

export function alarm(paints: Finishes) {
  const a = new Assembly(paints);
  a.shadow(0, 0, 200, 170, .45);
  a.box([0, 5, 0], [124, 10, 102], bronze, 4, "metal");
  a.box([0, 7, 0], [124, 6, 102], brass, 3, "metal");
  a.box([0, 17, 0], [118, 17, 95], dark, 5, "silk");
  for (const x of [-55, 55]) {
    for (const z of [-44, 44]) {
      a.cylinder([x, 8, z], 8.5, 15, brass, "metal");
      a.cylinder([x, 19, z], 5, 10, bronze, "metal");
      a.cylinder([x, 24, z], 4.6, 1, lightBrass, "metal");
    }
    a.bar([x * .7, 28, -43], [x * .91, 28, -43], 5, brass);
  }
  a.label([0, 17.5, 47.7], [102, 14], [384, 54], c => {
    c.fillStyle = "#2f241e";
    c.fillRect(0, 0, 384, 54);
    c.fillStyle = "#ffb826";
    c.transform(1, 0, -.8, 1, 0, 0);
    for (let x = 0; x < 480; x += 94) c.fillRect(x, 0, 47, 54);
  });
  a.cylinder([0, 27, 0], 32, 4, brass, "metal", undefined, 34);
  a.cylinder([0, 32, 0], 29, 7, black, "silk", undefined, 31);
  a.cylinder([0, 37, 0], 27, 3, bronze, "metal");
  const b = new Assembly(paints);
  b.cylinder([0, 40, 0], 20, 16, "#630f14", "silk");
  const profile = [[18, 43], [25, 43], [26, 45], [26, 54], [25, 57], [23, 59], [20, 60], [0, 61]];
  const cap = new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), 48);
  b.add(cap, [0, 0, 0], "#ee0010", "silk");
  for (let i = 0; i < 40; i++) {
    const theta = Math.PI * i / 20;
    b.cylinder([26 * Math.sin(theta), 49, 26 * Math.cos(theta)], .25, 7, "#a10d16", "silk");
  }
  const shield = new Assembly(paints);
  const acrylic = new MeshStandardMaterial({
    color: "#ffe9dc", roughness: .13, metalness: .18, transparent: true, opacity: .16, depthWrite: false,
  });
  acrylic.onBeforeCompile = (shader) => {
    // Acrylic reflects far more of the studio at grazing angles.
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
      diffuseColor.a = .075 + .55 * rim;
      outgoingLight += vec3(1., .88, .71) * rim;
      #include <opaque_fragment>
    `);
  };
  shield.box([0, 28, 43], [102, 62, 86], "white", 9, acrylic);
  for (const x of [-48, 48]) {
    shield.bar([x, 0, 83], [x, 52, 83], .8, steel);
    shield.bar([x, 53, 83], [x, 53, 3], .8, steel);
    shield.bar([x, 53, 3], [x, 0, 3], .8, steel);
  }
  shield.bar([-48, 57, 78], [48, 57, 78], .75, steel);
  shield.bar([-38, 0, 0], [38, 0, 0], 4, brass);
  const cover = shield.build();
  cover.position.set(0, 28, -43);
  return { base: a.build(), cap: b.build(), cover };
}

export function player(paints: Finishes) {
  const a = new Assembly(paints);
  a.shadow(0, 0, 417, 298, 3.05);
  a.shadow(0, 77, 378, 91, 2.7);
  a.box([0, 9, 0], [252, 16, 174], black, 6, "silk");
  a.box([0, 17, 0], [271, 12, 191], "#8b6651", 5, "metal");
  a.label([0, 16, 96], [80, 8], [292, 30], c => {
    text(c, "3 D    E N G I N E E R I N G    L A B", 146, 16, 16, "#f1dac6");
  });
  a.box([0, 72, 0], [272, 108, 190], "#efd6bd", 12, "silk");
  for (let i = -3; i <= 3; i++)
    a.box([135.8, 59, -6 + 13 * i], [2, 58, 6], "#5c4130", 1, "metal");
  a.at([0, 152, -3], [-1.32, 0, 0], () => {
    a.box([0, 2, -32], [272, 186, 63], "#efd6bd", 13, "silk");
    a.box([0, 0, -3], [235, 168, 7], "#997969", 3, "metal");
    a.box([0, 0, -2], [229, 162, 8], "#514143", 4, "silk");
    a.box([0, -1, 2], [194, 76, 3], bronze, 1.5, "metal");
    a.box([0, -1, 4], [190, 71, 4], black, 2, "matte");
    a.box([0, -1, 6], [170, 53, 2], "#0b0809", 1);
    for (const x of [-104, 104]) {
      for (const y of [-70, 70]) screw(a, [x, y, 2.5], 3.3);
    }
    a.box([0, -54, 4], [65, 16, 3], black, 1.5, "silk");
    a.box([0, -54, 5.5], [51, 7, 2], "#161219", .9, "silk");
  });
  a.box([0, 74, 96], [240, 97, 7], "#a2856e", 3.5, "metal");
  a.box([0, 74, 98], [234, 92, 7], "#393032", 3.5, "silk");
  a.label([-47, 96, 101.7], [89, 25], [360, 102], c => {
    text(c, "AceDZN", 180, 55, 83, "#fff0dc");
  });
  a.box([88, 81, 103], [33, 70, 6], brass, 3, "metal");
  bezel(a, [88, 81, 106], 10);
  a.ball([88, 81, 108], 7, steel);
  a.label([88, 105, 106.2], [21, 10], [96, 42], c => {
    text(c, "ON", 48, 22, 39);
  });
  a.label([88, 56, 106.2], [23, 10], [96, 42], c => {
    text(c, "OFF", 48, 22, 37);
  });
  bezel(a, [49, 107, 102], 6);
  for (const x of [-109, 109]) {
    for (const y of [37, 110]) screw(a, [x, y, 102], 2.5);
  }
  for (let x = 0; x < 7; x++) a.box([-93 + 7 * x, 46, 102], [2.8, 10, 2], black, 1);
  const activity = new Assembly(paints);
  activity.box([0, 145, 50.85], [51, 3, 7], "#a3ff66", 1, "bulb", [.25, 0, 0]);
  const toggle = new Assembly(paints);
  toggle.cylinder([0, 13, 0], 4, 27, brass, "metal", undefined, 3);
  toggle.cylinder([0, 20, 0], 5, 14, brass, "metal", undefined, 4);
  toggle.ball([0, 27, 0], 5, brass);
  const handle = toggle.build();
  handle.position.set(88, 81, 110);
  return { base: a.build(), handle, activity: activity.build() };
}

export function rack(paints: Finishes) {
  const a = new Assembly(paints);
  a.box([0, -17, -36], [216, 305, 25], dark, 10, "silk");
  a.box([0, -168, -36], [208, 68, 20], dark, 7, "silk");
  a.box([0, 0, -21], [188, 259, 9], black, 4, "matte");
  for (const side of [-1, 1]) {
    a.box([104 * side, 0, -5], [16, 273, 80], "#48363a", 7, "silk");
    a.box([104 * side, 0, 33], [15, 272, 7], brass, 3, "metal");
    for (const y of [-125, 125]) screw(a, [104 * side, y, 37], 3);
    a.box([side * 94, -171, -9], [22, 84, 32], dark, 5, "metal");
  }
  for (const y of [-125, -44, 37, 118]) {
    a.box([0, y, -1], [195, 10, 63], bronze, 5, "metal");
    a.bar([-98, y, 29], [98, y, 29], 5, brass);
  }
  return a.build();
}

const colors = ["#2258dd", "#e99224", "#21aa54", "#863ba7"];
const names = ["FuzzBox", "Tapecut", "Workbook", "GoEddy"];
const tags = ["AUDIO PLAYER", "CASSETTE EDITOR", "LEARNING NETWORK", "VOICE AGENT"];

function mark(c: Ink, index: number) {
  if (index === 2) {
    for (let i = 0; i < 3; i++) {
      c.fillStyle = ["#f22795", "#3c76ef", "#482788"][i];
      const off = 18 * i;
      c.fill(new Path2D(`M0 ${off}L45 ${off + 21}L90 ${off}v14L45 ${off + 35}L0 ${off + 14}Z`));
    }
  } else if (index === 1) {
    c.fillStyle = "#e69d3c"; c.fillRect(0, 4, 90, 62);
    c.fillStyle = dark; c.beginPath(); c.roundRect(10, 16, 70, 34, 17); c.fill();
    for (const x of [29, 61]) {
      c.fillStyle = "#ffde9e"; c.beginPath(); c.arc(x, 33, 9, 0, Math.PI * 2); c.fill();
    }
  } else {
    c.fillStyle = index === 3 ? "#c94381" : dark;
    const levels = index === 3 ? [12, 33, 68, 49, 25, 42, 18] : [9, 17, 29, 42, 47, 55, 66];
    levels.forEach((h, i) => c.fillRect(i * 13, index === 3 ? (68 - h) / 2 : 68 - h, 9, h));
  }
}

export function cartridge(paints: Finishes, index: number) {
  const a = new Assembly(paints);
  const color = colors[index];
  const main = index === 2;
  const height = main ? 91 : 68;
  const mid = main ? 10 : 4;
  a.box([0, 0, 0], [158, height, 40], color, 9, "silk");
  a.box([0, 0, 0], [159, height + .4, 2], "#23192d", .8, "silk");
  for (const x of [-68, 68]) {
    a.box([x, 2, 0], [10, height - 6, 42], color, 3, "silk");
    screw(a, [x, height / 2 - 12, 21], 2.1);
    screw(a, [x, 13, -22], 2.1);
  }
  a.box([0, mid, 20], [126, 47, 3], "#846e58", 1, "metal");
  a.label([0, mid, 22], [124, 45], [480, 174], c => {
    const base = c.createLinearGradient(0, 0, 480, 174);
    base.addColorStop(0, "#e4cebd");
    base.addColorStop(.48, "#fff6ea");
    base.addColorStop(1, "#e4d5c7");
    c.fillStyle = base;
    c.beginPath();
    c.roundRect(0, 0, 480, 174, 16);
    c.fill();
    text(c, names[index], 295, 73, main ? 64 : 69);
    text(c, tags[index], 295, 130, 27);
    c.translate(20, 50);
    mark(c, index);
  });
  a.at([0, 1, -20.6], [0, Math.PI, 0], () => {
    a.label([0, 0, 0], [108, 56], [180, 96], c => {
      if (index === 0) text(c, "</>", 90, 48, 70, "white");
      if (index === 1) {
        c.fillStyle = "white";
        c.fill(new Path2D("M20 36L90 8L160 36L90 63ZM48 53L90 70L132 53L132 71Q90 96 48 71Z M149 42H155V80H149Z"));
      }
      if (index === 2) {
        c.translate(45, 12);
        mark(c, index);
      }
      if (index === 3) text(c, "✦", 90, 53, 90, "white");
    });
  });
  a.box([0, -height / 2 + 1, 0], [122, 4, 24], black, 2);
  for (let i = -8; i <= 8; i++) {
    a.box([i * 6, -height / 2 - 1, 0], [4, 5, 16], brass, 0, "metal");
  }
  const shadow = new Assembly(paints);
  shadow.shadow(0, 0, 250, 152, .4);
  return { shell: a.build(), shadow: shadow.build() };
}
