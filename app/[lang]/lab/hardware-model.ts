import { ExtrudeGeometry, Shape, LatheGeometry, MeshStandardMaterial, TorusGeometry, Vector2 } from "three";

import { Assembly, type Point, workshopMaterials } from "./workshop-model";

type Finishes = ReturnType<typeof workshopMaterials>;
type Ink = CanvasRenderingContext2D;
const brass = "#d9a667", lightBrass = "#ffe2ac", bronze = "#875132";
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
  a.shadow(0, 0, 460, 210, 3.1);
  a.shadow(0, 27, 422, 157, 3.2);
  for (const x of [-110, 110]) a.shadow(x, 50, 156, 66, 2.8);
  a.box([0, 5, 0], [306, 8, 134], bronze, 4, "metal");
  a.box([0, 8, 0], [310, 7, 136], brass, 3, "metal");
  a.box([0, 17, 0], [305, 14, 131], "#342e30", 4, "silk");
  a.box([0, 11, 0], [308, 1.4, 135], lightBrass, .6, "metal");
  a.box([0, 37, -29], [304, 34, 74], dark, 6, "silk");
  a.box([0, 54, -29], [299, 2, 66], "#403b39", 1, "silk");
  for (const x of [-64, 0, 64]) {
    a.box([x, 55, -26], [4, 1.5, 53], "#292124", .7, "matte");
    for (const z of [-47, -8]) {
      a.at([x, 56, z], [-Math.PI / 2, 0, 0], () => screw(a, [0, 0, 0], 2.3));
    }
  }
  for (const x of [-144, 144]) {
    a.at([x, 55, -55], [-Math.PI / 2, 0, 0], () => screw(a, [0, 0, 0], 3));
    a.box([x * 1.05, 31, -29], [5, 38, 70], "#393235", 2, "silk");
  }
  for (const x of [-147, 147]) {
    for (const z of [-61, 61]) {
      a.cylinder([x, 6, z], 10, 11, brass, "metal");
      a.cylinder([x, 2, z], 10.5, 2, bronze, "metal");
    }
  }
  a.at([0, 41, 31], [-1.16, 0, 0], () => {
    a.box([0, -2, -5], [305, 81, 11], "#403a3b", 4, "silk");
    a.box([0, -40, -1], [298, 2, 2], steel, 1, "metal");
    for (const x of [-145, 145]) {
      for (const y of [-26, 26]) screw(a, [x, y, .2], 3);
    }
  });
  const levers = ["Web Developer", "Tech Leader", "EdTech Builder", "AI Tinkerer"].map((title, i) => {
    const x = (i - 1.5) * 64;
    a.cylinder([x, 55, -35], 21, 3, black, "metal");
    a.cylinder([x, 58, -35], 17.5, 4, brass, "metal", undefined, 19);
    a.add(new TorusGeometry(15, 1.1, 6, 36), [x, 60, -35], steel, "metal", front);
    a.add(new TorusGeometry(11, 1, 6, 32), [x, 65, -35], lightBrass, "metal", front);
    a.cylinder([x, 62, -35], 12, 6, brass, "metal", undefined, 14);
    a.cylinder([x, 65, -35], 10, 3, black, "metal");
    a.ball([x, 68, -35], 9, steel);
    bezel(a, [x, 19, 66], 4.3);
    a.ball([x, 19, 65.4], 4, "#69646a", "silk");

    const lever = new Assembly(paints);
    const profile = [[3, 0], [3, 8], [3.4, 14], [5, 27], [7, 33], [7, 36], [6, 39], [4, 41], [0, 42]];
    lever.add(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 32), [0, 0, 0], steel, "metal");
    lever.add(new TorusGeometry(3.3, .75, 6, 20), [0, 9, 0], brass, "metal", front);
    const stem = lever.build();
    stem.position.set(x, 70, -35);

    a.at([x, 43, 32], [-1.16, 0, 0], () => {
      a.box([0, 0, 0], [61, 54, 4], "#402114", 2, "metal");
      a.box([0, 0, 1], [60, 53, 4], "#e9c399", 2, "metal");
      const [line1, line2] = title.split(" ");
      a.label([0, 0, 3.1], [55, 49], [216, 168], c => {
        const g = c.createLinearGradient(0, 0, 216, 168);
        g.addColorStop(0, "#ba9d85");
        g.addColorStop(.35, "#d4bda5");
        g.addColorStop(1, "#b29475");
        c.fillStyle = g;
        c.fillRect(0, 0, 216, 168);
        c.translate(108, 0); c.scale(.85, 1);
        text(c, line1, 0, 49, 44);
        text(c, line2, 0, 115, 42);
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
  b.add(cap, [0, 0, 0], "#b60412", "silk");
  for (let i = 0; i < 40; i++) {
    const theta = Math.PI * i / 20;
    b.cylinder([26 * Math.sin(theta), 49, 26 * Math.cos(theta)], .25, 7, "#6b0912", "silk");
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

// An extruded housing joins the slanted top deck and tilted front panel
// without the square seam a stack of separate boxes would leave behind.
function housing(width: number, inset: number) {
  const outline = new Shape();
  outline.moveTo(-102, 13);
  outline.lineTo(-87, 116);
  outline.lineTo(88, 174);
  outline.lineTo(88, 13);
  outline.closePath();
  const geometry = new ExtrudeGeometry(outline, {
    depth: width, bevelSize: 4 - inset, bevelThickness: 4 - inset, bevelSegments: 5,
  });
  geometry.rotateY(Math.PI / 2);
  geometry.translate(-width / 2, 0, 0);
  return geometry;
}

// The player starts folded, with a letterbox intake under its ivory hood.
// The black shelf is set back inside so the cards disappear under the lip.
function foldedPlayer(paints: Finishes) {
  const a = new Assembly(paints);
  const ivory = "#dfcebe";
  a.shadow(0, 5, 438, 306, 1.1);
  a.shadow(0, 76, 370, 136, 1.3);
  a.box([0, 6, 6], [263, 10, 188], dark, 4, "silk");
  a.box([0, 14, 8], [280, 9, 198], "#ad907a", 4, "silk");
  a.box([0, 40, -42], [274, 51, 92], "#291d1f", 5, "matte");
  for (const x of [-134, 134]) a.box([x, 39, 7], [11, 50, 198], ivory, 4, "silk");
  a.box([0, 86, 6], [280, 51, 202], ivory, 9, "silk");
  a.box([0, 112, 7], [276, 4, 197], "#5c4b48", 2, "silk");
  a.box([0, 129, 7], [279, 31, 201], "#fae9d5", 12, "silk");
  a.box([0, 145, -5], [222, 4, 138], "#ac9180", 2, "silk");
  a.box([0, 148, -5], [217, 5, 133], ivory, 2, "silk");
  a.box([0, 151, -15], [182, 5, 56], "#544646", 2, "silk");
  a.box([0, 168, -15], [166, 39, 38], "#302829", 7, "silk");
  a.box([0, 183, -15], [144, 12, 39], "#3d3636", 4, "silk");
  a.box([112, 84, 107], [26, 12, 3], bronze, 1, "metal");
  a.box([112, 84, 109], [22, 8, 2], "#ff9936", 1, "bulb");
  a.box([88, 151, 47], [31, 6, 18], bronze, 2, "metal");
  a.box([88, 153, 47], [26, 5, 13], "#ab4b30", 2, "silk");
  const shutter = new Assembly(paints);
  shutter.box([0, 41, 105], [257, 46, 6], "#bba491", 2, "silk");
  for (const y of [27, 34, 41, 48, 55]) {
    shutter.box([0, y, 108], [250, 2, 2], ivory, 1, "silk");
  }
  return { hood: a.build(), intake: shutter.build() };
}

export function player(paints: Finishes) {
  const a = new Assembly(paints);
  const bone = "#dfcbb1";
  a.shadow(0, 0, 424, 298, 3.05);
  a.shadow(0, 77, 382, 115, 2.7);
  a.box([0, 5, 4], [255, 8, 177], black, 3, "silk");
  a.box([0, 11, 7], [274, 10, 197], "#a48064", 4, "metal");
  a.box([0, 18, 7], [279, 17, 199], bone, 4, "silk");
  a.box([60, 18, 107], [109, 12, 2], "#bcab99", .8, "silk");
  a.label([60, 18, 108.1], [103, 11], [312, 36], c => {
    text(c, "3 D   E N G I N E E R I N G   L A B", 156, 20, 18);
  });
  a.add(housing(240, 1), [0, 0, 0], dark, "silk");
  for (const side of [-1, 1]) {
    a.add(housing(13, 0), [125 * side, 0, 0], bone, "silk");
    a.add(housing(6, 2), [133 * side, 0, 0], "#373034", "silk");
    a.at([137.8 * side, 0, 0], [0, side * Math.PI / 2, 0], () => {
      for (let i = -3; i <= 3; i++) {
        a.box([i * 9, 84, 1], [4.5, 44, 1], "#171215", .5, "matte");
      }
      for (const x of [-76, 76]) {
        for (const y of [32, 109]) screw(a, [x, y, 1], 2.5);
      }
    });
  }
  a.at([0, 151, -3], [-1.25, 0, 0], () => {
    a.box([0, 0, -1], [233, 184, 4], "#5f5655", 2, "silk");
    a.box([0, 0, .3], [211, 99, 3], "#2a1d1a", 1.5, "metal");
    a.box([0, 0, 1], [209, 97, 3], "#86736e", 1.5, "metal");
    a.box([0, 0, 1.6], [190, 78, 4], "#231d1c", 2, "silk");
    a.box([0, 0, 3.2], [184, 73, 1], "#070507", .5);
    for (const x of [-108, 108]) {
      for (const y of [-81, 81]) screw(a, [x, y, 1.2], 2.3);
    }
  });
  a.box([0, 154, 31], [122, 19, 10], "#25492b", 3, "silk");
  a.box([0, 154, 36], [46, 5, 1.5], "#171518", .7, "metal");
  a.at([0, 74, 100], [-.143, 0, 0], () => {
    a.box([0, 0, -1], [236, 97, 6], "#151111", 3, "metal");
    a.box([0, 0, .4], [233, 96, 5], "#3c3538", 2.5, "silk");
    a.label([-74, 28, 3.1], [64, 21], [256, 84], c => {
      text(c, "AceDZN", 128, 45, 62, "#f4e9db");
    });
    a.box([88, 7, 4], [36, 45, 6], "#513223", 3, "metal");
    a.box([88, 7, 6], [34, 43, 6], brass, 3, "metal");
    for (const x of [75, 101]) {
      for (const y of [-10, 24]) screw(a, [x, y, 9], 1.8);
    }
    a.label([88, 37, 3], [38, 10], [152, 40], c => {
      text(c, "POWER", 76, 23, 36, "#f4e9db");
    });
    a.label([88, -26, 3], [50, 10], [200, 40], c => {
      text(c, "OFF     ON", 100, 22, 35, "#f4e9db");
    });
    bezel(a, [88, 7, 9], 10);
    a.ball([88, 7, 10], 7, steel);
    bezel(a, [49, 33, 3], 5);
    a.ball([49, 33, 2.5], 3.3, "#6b7925", "silk");
  });
  const activity = new Assembly(paints);
  activity.box([0, 154, 37.8], [42, 3.5, 2], "#deffa3", 1, "bulb");
  const toggle = new Assembly(paints);
  toggle.cylinder([0, 13, 0], 4.5, 27, brass, "metal", undefined, 3);
  toggle.cylinder([0, 20, 0], 5, 14, brass, "metal", undefined, 4);
  toggle.ball([0, 27, 0], 5, brass);
  const handle = toggle.build();
  handle.position.set(88, 81, 110);
  return { base: a.build(), handle, activity: activity.build(), ...foldedPlayer(paints) };
}

export function rack(paints: Finishes) {
  const a = new Assembly(paints);
  a.box([0, -23, -39], [213, 318, 22], dark, 10, "silk");
  a.box([0, -165, -36], [206, 68, 20], dark, 7, "silk");
  a.box([0, 0, -22], [188, 259, 9], black, 4, "matte");
  a.box([0, 128, -8], [205, 20, 69], "#453b3c", 6, "silk");
  for (const side of [-1, 1]) {
    a.box([101 * side, 0, -5], [16, 278, 80], "#362d2c", 7, "silk");
    a.box([101 * side, 0, 33], [11, 276, 7], brass, 3, "metal");
    for (const y of [-125, 125]) screw(a, [101 * side, y, 37], 2.5);
    a.box([side * 94, -171, -9], [22, 84, 32], dark, 5, "metal");
    for (const y of [-125, -44, 37]) {
      a.bar([side * 95, y, 24], [side * 71, y, 24], 6, brass, "metal");
    }
    for (const y of [-85, -4, 77]) {
      a.bar([side * 97, y, 15], [side * 80, y, 15], 5, brass, "metal");
    }
  }
  for (const y of [-125, -44, 37]) {
    a.box([0, y, -5], [195, 10, 52], "#261e20", 5, "silk");
  }
  // Small enamel pins on the side record earlier employers in Alex's CV.
  a.box([144, -30, -7], [78, 269, 26], "#d5b89a", 10, "silk");
  for (const x of [118, 169]) {
    for (const y of [-147, 91]) screw(a, [x, y, 6.2], 4);
  }
  a.box([144, 55, 5], [58, 46, 5], "#b79d81", 2, "silk");
  a.label([144, 55, 8], [55, 40], [182, 135], c => {
    text(c, "PAST", 91, 47, 38);
    text(c, "WORK", 91, 91, 38);
  });
  ["Magisto", "Wibbitz", "Initial"].forEach((name, i) => {
    const y = 0 - 51 * i;
    a.box([144, y, 7], [63, 45, 7], bronze, 3, "metal");
    a.box([144, y, 9], [61, 43, 7], "#ead9cc", 3, "silk");
    a.label([144, y, 13.5], [58, 31], [228, 122], c => {
      text(c, ["▶", "W", "★"][i], 39, 65, 52, ["#439519", "#044ea1", "#ce8027"][i]);
      text(c, name, 139, 64, 39);
    });
    for (const side of [-1, 1]) screw(a, [144 + side * 25, y + side * 16, 13], 2);
  });
  return a.build();
}

const colors = ["#544b50", "#cc8a41", "#327644", "#704589"];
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
    c.fillStyle = index === 3 ? "#f084ad" : "#fce8d1";
    const levels = index === 3 ? [12, 33, 68, 49, 25, 42, 18] : [9, 17, 29, 42, 47, 55, 66];
    levels.forEach((h, i) => c.fillRect(i * 13, index === 3 ? (68 - h) / 2 : 68 - h, 9, h));
  }
}

export function cartridge(paints: Finishes, index: number) {
  const a = new Assembly(paints);
  const color = colors[index];
  const main = index === 2;
  const height = main ? 91 : 68;
  const mid = main ? 0 : 4;
  a.box([0, 0, 0], [158, height, 40], color, 11, "silk");
  a.box([0, 0, 0], [159, height + .4, 2], "#23192d", .8, "silk");
  for (const x of [-68, 68]) {
    a.box([x, 2, 0], [10, height - 6, 42], color, 3, "silk");
    screw(a, [x, height / 2 - 12, 21], 2.1);
    screw(a, [x, 13, -22], 2.1);
  }
  if (main) {
    a.box([0, 34, 0], [103, 25, 42], "#377740", 3, "silk");
    for (const x of [-54, 54]) {
      a.box([x, 38, 0], [2, 14, 41], "#1a311e", 1, "matte");
    }
  }
  a.box([0, mid, 20], [main ? 132 : 126, main ? 59 : 48, 3], "#49342b", 1, "metal");
  a.label([0, mid, 22], [main ? 130 : 124, main ? 58 : 46], [480, 174], c => {
    const base = c.createLinearGradient(0, 0, 480, 174);
    base.addColorStop(0, "#c4b1a1");
    base.addColorStop(.48, "#f6eee6");
    base.addColorStop(1, "#e4d5c7");
    c.fillStyle = base;
    c.beginPath();
    c.roundRect(0, 0, 480, 174, 16);
    c.fill();
    if (!main) {
      c.fillStyle = ["#595354", "#e8c186", "", "#6d4b80"][index];
      c.beginPath();
      c.roundRect(0, 0, 157, 174, [14, 0, 0, 14]);
      c.fill();
    }
    if (main) {
      c.strokeStyle = black;
      c.lineWidth = 1.4;
      text(c, names[index], 295, 73, 66);
      c.strokeText(names[index], 295, 73);
    } else text(c, names[index], 311, 73, 70);
    text(c, tags[index], main ? 295 : 311, 130, 27);
    c.translate(main ? 20 : 34, 50);
    mark(c, index);
  });
  const back = ["#204fbe", "#dda11c", "#118550", "#8c48aa"][index];
  a.box([0, 0, -19], [151, height - 4, 6], back, 3, "silk");
  for (const x of [-61, 61]) screw(a, [x, -height / 2 + 10, -25], 1.8);
  for (const x of [-70, 70]) {
    a.box([x, 1, -22], [5, height - 11, 2.5], back, 1, "silk");
  }
  a.box([0, 0, -22], [137, height - 12, 3], back, 1.5, "silk");
  a.at([0, 1, -23.6], [0, Math.PI, 0], () => {
    a.label([0, 0, 0], [108, 56], [180, 96], c => {
      if (index === 0) text(c, "</>", 90, 48, 70, "white");
      if (index === 1) {
        c.fillStyle = "white";
        c.fill(new Path2D("M20 36L90 8L160 36L90 63ZM48 53L90 70L132 53L132 71Q90 96 48 71Z M149 42H155V80H149Z"));
      }
      if (index === 2) {
        c.strokeStyle = "white"; c.lineWidth = 6;
        c.stroke(new Path2D("M26 41L88 18L155 41L88 63ZM27 52L88 75L154 52M27 63L88 86L154 63"));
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

export function carriage(paints: Finishes) {
  const a = new Assembly(paints);
  for (const z of [-38, 38]) {
    a.box([0, -15, z], [300, 20, 23], dark, 4, "silk");
    a.bar([-150, -6, z], [150, -6, z], 6, brass, "metal");
    a.box([0, -15, z + 12], [300, 4, 1], steel, .5, "metal");
  }
  return a.build();
}
