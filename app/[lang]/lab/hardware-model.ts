import {
  CatmullRomCurve3, ExtrudeGeometry, LatheGeometry, Mesh, MeshStandardMaterial,
  Path, Shape, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from "three";

import { Assembly, type Point, randomStream, workshopMaterials } from "./workshop-model";
import type { hardwareMaterials } from "./hardware-finish";

type Finishes = ReturnType<typeof workshopMaterials>;
type Ink = CanvasRenderingContext2D;
const brass = "#e6aa60", lightBrass = "#ffdca1", bronze = "#875132";
const black = "#19131a", dark = "#30282a", steel = "#d6b293";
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

export function switchBar(paints: Finishes, he: boolean) {
  const a = new Assembly(paints);
  a.shadow(0, 0, 460, 210, 3.1);
  a.shadow(0, 27, 422, 157, 3.2);
  for (const x of [-110, 110]) a.shadow(x, 50, 156, 66, 2.8);
  a.shadow(0, 57, 381, 74, 3.25);
  a.box([0, 5, 0], [283, 8, 136], bronze, 4, "metal");
  a.box([0, 8, 0], [287, 9, 144], brass, 4, "metal");
  a.box([0, 12, 0], [285, 2, 143], lightBrass, .9, "metal");
  a.box([0, 14, 73], [269, 1, 1.6], lightBrass, .5, "metal");

  // One continuous folded face from the collars down to the lamp row.
  const side = new Shape();
  side.moveTo(-66, 14);
  side.lineTo(-54, 29);
  side.lineTo(4, 48);
  side.lineTo(63, 48);
  side.lineTo(63, 14);
  side.closePath();
  const body = new ExtrudeGeometry(side, {
    depth: 274, bevelSize: 3, bevelThickness: 3, bevelSegments: 6,
  });
  body.rotateY(Math.PI / 2).translate(-137, 0, 0);
  a.add(body, [0, 0, 0], "#534646", "silk");
  const plate = paints.metal.clone();
  plate.onBeforeCompile = paints.metal.onBeforeCompile;
  plate.metalness = .52;
  plate.roughness = .38;
  a.box([0, 9, 72], [270, 10, 3.5], "#e8b16b", 1.7, plate);
  a.bar([-133, 13.5, 73.4], [133, 13.5, 73.4], .95, lightBrass, "metal");
  a.bar([-133, 4, 73], [133, 4, 73], .8, bronze, "metal");
  a.box([0, 51, -34], [261, 1, 54], "#40393a", .5, plate);
  for (const x of [-64, 0, 64]) {
    a.box([x, 51, -34], [4, 1.5, 45], "#292124", .7, "matte");
    for (const z of [-52, -15]) {
      a.at([x, 52, z], [-Math.PI / 2, 0, 0], () => screw(a, [0, 0, 0], 2.3));
    }
  }
  for (const x of [-135, 135]) {
    a.at([x, 51, -55], [-Math.PI / 2, 0, 0], () => screw(a, [0, 0, 0], 2.5));
    for (const z of [-64, 64]) {
      a.cylinder([x, 7, z], 11, 13, "#f3b965", "metal");
      a.add(new TorusGeometry(10.65, .95, 6, 32), [x, 3.4, z], brass, "metal", front);
      a.add(new TorusGeometry(10.25, 1, 6, 32), [x, 13, z], lightBrass, "metal", front);
      a.cylinder([x, 2, z], 11.5, 2, bronze, "metal");
      a.cylinder([x, 14, z], 6, 4, lightBrass, "metal");
    }
    a.at([x, 41.8, 24], [-1.254, 0, 0], () => {
      for (const y of [-23, 23]) screw(a, [0, y, .2], 2.4);
    });
  }
  const grain = randomStream();
  const labels = he ? ["פיתוח אתרים", "הובלת צוותים", "טכנולוגיות למידה", "בינה מלאכותית"]
    : ["Web Developer", "Tech Leader", "EdTech Builder", "AI Tinkerer"];
  const levers = labels.map((title, i) => {
    const x = (i - 1.5) * 64;
    a.shadow(x, -38, 64, 60, 51.77);
    a.cylinder([x, 52, -39], 19, 3, black, "metal");
    a.cylinder([x, 54, -39], 17.5, 3, brass, "metal", undefined, 18);
    a.add(new TorusGeometry(16, 1, 6, 36), [x, 55, -39], steel, "metal", front);
    a.add(new TorusGeometry(11, .8, 6, 32), [x, 63, -39], lightBrass, "metal", front);
    a.cylinder([x, 59, -39], 11, 8, brass, "metal", undefined, 14);
    a.cylinder([x, 63, -39], 9, 2, black, "metal");
    a.ball([x, 61, -39], 7, steel);
    a.at([x, 24, 62], [-.675, 0, 0], () => {
      bezel(a, [0, 0, 0], 4.3);
      a.ball([0, 0, .1], 4.1, "#847570", "metal");
    });

    const lever = new Assembly(paints);
    const profile = [[3, 0], [3, 21], [4.2, 28], [6.7, 41], [7.2, 45], [7.1, 47], [6.3, 49.6], [4.8, 51.2], [2.5, 52.5], [0, 53]];
    lever.add(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 40), [0, 0, 0], steel, "metal");
    const stem = lever.build();
    stem.position.set(x, 60, -39);

    a.at([x, 40.2, 31], [-1.218, 0, 0], () => {
      a.box([0, 0, 0], [61, 50, 3], "#402114", 1.5, "metal");
      a.box([0, 0, .8], [60, 49, 3], "#e9c399", 1.5, "metal");
      const [line1, line2] = title.split(" ");
      a.label([0, 0, 2.4], [55, 46], [216, 168], c => {
        const g = c.createLinearGradient(0, 0, 174, 122);
        g.addColorStop(0, "#79573a");
        g.addColorStop(.14 + .04 * i, "#ae8862");
        g.addColorStop(.49 + .07 * i, "#c4a583");
        g.addColorStop(1, "#a57d54");
        c.fillStyle = g;
        c.fillRect(0, 0, 216, 168);
        // Long scuffs catch the light along the direction of brushing.
        for (let row = 0; row < 168; row++) {
          c.fillStyle = grain() > .5 ? "#ffedd617" : "#54271015";
          c.fillRect(0, row, 216, 1);
        }
        for (const x of [6, 210]) for (const y of [11, 157]) {
          const inset = c.createRadialGradient(x, y, 3, x, y + 2, 15);
          inset.addColorStop(0, "#492611ab");
          inset.addColorStop(1, "#49261100");
          c.fillStyle = inset;
          c.fillRect(x - 15, y - 13, 30, 30);
        }
        c.translate(108, 0); c.scale(.73, 1);
        c.strokeStyle = "#0d0909"; c.lineWidth = 1.4;
        text(c, line1, 0, 49, 46, "#0d0909");
        c.strokeText(line1, 0, 49);
        text(c, line2, 0, 115, 46, "#0d0909");
        c.strokeText(line2, 0, 115);
      });
      for (const sx of [-26, 26]) {
        for (const sy of [-20, 20]) screw(a, [sx, sy, 2.45], 1.85);
      }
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
    color: "#ffe9dc", roughness: .23, metalness: .08, transparent: true, opacity: .16, depthWrite: false,
  });
  acrylic.onBeforeCompile = (shader) => {
    // Acrylic reflects far more of the studio at grazing angles.
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
      diffuseColor.a = .055 + .39 * rim;
      outgoingLight += vec3(1., .88, .71) * rim;
      #include <opaque_fragment>
    `);
  };
  // Follow the curved mould with two polished edges at the hinge and lip.
  const arch = new Shape();
  arch.moveTo(-49, 0);
  arch.quadraticCurveTo(-47, 56, -32, 56);
  arch.lineTo(32, 56);
  arch.quadraticCurveTo(47, 56, 49, 0);
  arch.closePath();
  const canopy = new ExtrudeGeometry(arch, {
    depth: 80, bevelSegments: 6, bevelSize: 2, bevelThickness: 2,
  });
  shield.add(canopy, [0, 0, 3], "white", acrylic);
  const edge = arch.getPoints(18).slice(0, -1);
  for (const z of [2, 84]) {
    const path = new CatmullRomCurve3(edge.map(pt => new Vector3(pt.x, pt.y, z)));
    shield.add(new TubeGeometry(path, 64, .76, 8), [0, 0, 0], steel, "metal");
  }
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
  a.box([0, 18, 55], [257, 2, 96], "#282022", 1, "matte");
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

// A raised lip surrounds the dark inset, so the deck catches a highlight
// around the opening and leaves a shadow along the edge of the cartridge.
function trimRing() {
  const outline = new Shape();
  const hole = new Path();
  function rounded(path: Path, x: number, y: number, r: number) {
    path.moveTo(-x + r, -y);
    path.lineTo(x - r, -y);
    path.quadraticCurveTo(x, -y, x, -y + r);
    path.lineTo(x, y - r);
    path.quadraticCurveTo(x, y, x - r, y);
    path.lineTo(-x + r, y);
    path.quadraticCurveTo(-x, y, -x, y - r);
    path.lineTo(-x, -y + r);
    path.quadraticCurveTo(-x, -y, -x + r, -y);
  }
  rounded(outline, 110, 56, 9);
  rounded(hole, 104, 49, 7);
  outline.holes.push(hole);
  return new ExtrudeGeometry(outline, {
    depth: 2, bevelSize: 1.25, bevelThickness: 1, bevelSegments: 4, curveSegments: 6,
  });
}

export function player(paints: Finishes, he: boolean) {
  const a = new Assembly(paints);
  const bone = "#dfcbb1";
  a.shadow(0, 0, 424, 298, 3.05);
  a.shadow(0, 77, 382, 115, 2.7);
  a.box([0, 5, 4], [255, 8, 177], black, 3, "silk");
  a.box([0, 11, 7], [274, 10, 197], "#a48064", 4, "metal");
  a.box([5, 20, 7], [289, 21, 199], bone, 5, "silk");
  a.box([60, 19, 107], [111, 15, 1.5], "#785e4a", .75, "matte");
  a.box([60, 19, 107.5], [109, 13.5, 1], "#cdb69e", .5, "matte");
  a.label([60, 19, 108.6], [99, 11], [312, 36], c => {
    text(c, he ? "מעבדת פיתוח בתלת־ממד" : "3D   ENGINEERING   LAB", 156, 20, 22);
  });
  a.add(housing(240, 1), [0, 0, 0], dark, "silk");
  // Rear saddle under the rotating magazine.
  a.box([-31, 72, -110], [210, 136, 57], dark, 9, "silk");
  a.bar([-128, 139, -125], [73, 139, -125], 9, bronze, "metal");
  for (const side of [-1, 1]) {
    const extra = side === 1 ? 10 : 0;
    a.add(housing(14 + extra, 0), [125 * side + extra / 2, 0, 0], bone, "silk");
    a.add(housing(6, 2), [133 * side + extra, 0, 0], "#373034", "silk");
    a.at([137.8 * side + extra, 0, 0], [0, side * Math.PI / 2, 0], () => {
      for (let i = -2; i <= 2; i++) {
        a.box([i * 8 - 36, 59, 1], [4, 31, 1], "#201c1f", .5, "matte");
      }
      for (const x of [-76, 76]) {
        for (const y of [32, 109]) screw(a, [x, y, 1], 2.5);
      }
    });
  }
  a.at([0, 151, -3], [-1.25, 0, 0], () => {
    a.box([0, 0, -1], [233, 184, 4], "#5f5655", 2, "silk");
    a.box([0, -7, 1], [220, 112, 2], "#100d10", 1, "matte");
    a.add(trimRing(), [0, -7, 1.9], "#897773", "silk");
    // A dark keyed opening stays visible when browsing the empty player.
    a.box([4, 0, 2.4], [196, 56, 1.6], "#342c29", .8);
    a.box([4, 0, 3.4], [190, 52, 1.2], "#080709", .6);
    for (const side of [-1, 1]) {
      a.box([4 + 97 * side, 0, 4], [6, 54, 4], "#746565", 2, "silk");
    }
    a.box([4, 0, 4.4], [144, 14, 1.5], "#271f1d", .7);
    for (let pin = -9; pin <= 9; pin++) {
      a.box([4 + pin * 7, 0, 5.6], [4, 11, 1.2], bronze, 0, "metal");
    }
    for (const x of [-108, 108]) {
      for (const y of [-81, 81]) screw(a, [x, y, 1.2], 2.3);
    }
  });
  // The spring latch seats against the label with a visible dark gasket.
  a.box([4, 147, 31], [141, 16, 11], "#112a18", 2, "matte");
  a.box([4, 147, 32], [138, 15, 11], "#245329", 2, "silk");
  a.box([4, 147, 38], [46, 5, 1.5], "#171518", .7, "metal");
  a.at([0, 74, 100], [-.143, 0, 0], () => {
    a.box([0, 0, -1], [236, 97, 6], "#241a16", 3, "metal");
    a.box([0, 0, -.6], [233, 96, 7], "#514342", 3.5, "silk");
    for (let i = 0; i < 7; i++) {
      a.box([-100 + i * 9, 27, 3], [4, 16, 1.5], "#261d20", .7, "matte", [0, 0, -.34]);
    }
    a.box([88, 7, 4], [36, 45, 6], "#513223", 3, "metal");
    a.box([88, 7, 6], [34, 43, 6], brass, 3, "metal");
    a.box([88, 7, 8.2], [32, 41, 2], "#be8244", 1, "silk");
    a.add(new TorusGeometry(12, 1.2, 8, 36), [88, 7, 9], lightBrass, "metal");
    for (const x of [75, 101]) {
      for (const y of [-10, 24]) screw(a, [x, y, 9], 1.8);
    }
    a.label([88, 37, 3], [34, 10], [152, 40], c => {
      text(c, he ? "הפעלה" : "POWER", 76, 23, 36, "#f4e9db");
    });
    a.label([88, -26, 3], [45, 10], [200, 40], c => {
      text(c, he ? "פועל      כבוי" : "OFF     ON", 100, 22, he ? 29 : 35, "#f4e9db");
    });
    bezel(a, [88, 7, 9], 10);
    a.ball([88, 7, 10], 7, steel);
    bezel(a, [49, 33, 3], 5);
    a.ball([49, 33, 2.5], 3.3, "#6b7925", "silk");
  });
  const activity = new Assembly(paints);
  activity.box([4, 147, 39], [41, 3.2, 2], "#edffd5", 1, "bulb");
  activity.ball([49, 107, 102], 3.4, "#efffe0", "bulb");
  const toggle = new Assembly(paints);
  toggle.cylinder([0, 13, 0], 4.5, 27, brass, "metal", undefined, 3);
  toggle.cylinder([0, 20, 0], 5, 14, brass, "metal", undefined, 4);
  toggle.ball([0, 27, 0], 5, brass);
  const handle = toggle.build();
  handle.position.set(88, 81, 110);
  return { base: a.build(), handle, activity: activity.build(), ...foldedPlayer(paints) };
}

// A cartridge always returns to its own bay, including after a direct
// link or a string of swaps. Bay zero is just above the reader.
const rackPitch = 80;
export const bayCenter = (bay: number) => -125 + (bay + .5) * rackPitch;

export function rack(paints: ReturnType<typeof hardwareMaterials>, he: boolean) {
  const a = new Assembly(paints);
  a.box([0, 17, -39], [213, 398, 22], dark, 10, "silk");
  a.box([0, -165, -36], [206, 68, 20], dark, 7, "silk");
  a.box([0, 40, -24], [188, 339, 9], black, 4, "matte");
  a.box([0, 205, -8], [205, 20, 69], "#453b3c", 6, "silk");
  for (const side of [-1, 1]) {
    a.box([101 * side, 40, -5], [16, 358, 80], "#362d2c", 7, "silk");
    a.box([101 * side, 40, 33], [12, 356, 9], "#e5af62", 4, "metal");
    a.box([101 * side, 40, 36], [9, 349, 4], "#ba7f3f", 2, "metal");
    for (const y of [-125, 205]) screw(a, [101 * side, y, 37], 2.5);
    a.box([side * 94, -171, -9], [22, 84, 32], dark, 5, "metal");
  }
  for (const { bay } of cartridges) {
    const center = bayCenter(bay);
    const y = center - rackPitch / 2;
    a.box([0, y, -5], [195, 9, 52], "#261e20", 4, "silk");
    for (const side of [-1, 1]) {
      a.bar([side * 95, y, 24], [side * 71, y, 24], 5, brass, "metal");
      a.bar([side * 97, center, 15], [side * 80, center, 15], 5, brass, "metal");
    }
    // Contacts and guides are only exposed in the vacant bay.
    a.box([0, center, -19], [141, 35, 4], "#2d2625", 2, "silk");
    a.box([0, center, -16], [126, 21, 4], "#110e10", 2);
    for (let pin = -9; pin <= 9; pin++) {
      a.box([pin * 6, center, -13], [3, 11, 2], bronze, 0, "metal");
    }
  }
  // A rolled edge behind the ivory face and four inset fasteners on each pin.
  a.at([146, -35, -5], [0, .07, 0], () => {
    a.box([0, 0, -5], [80, 270, 27], "#96785d", 12, "silk");
    a.box([0, 0, 1], [79, 269, 24], "#dfc4a4", 10, "silk");
    for (const x of [-26, 26]) {
      for (const y of [-118, 118]) screw(a, [x, y, 13.2], 4.2);
    }
    a.box([0, 84, 13], [68, 48, 3], "#987358", 1.5);
    a.box([0, 84, 13.7], [66, 46, 3], "#d6b798", 1.5);
    a.label([0, 84, 15.6], [58, 39], [182, 135], c => {
      text(c, he ? "עבודות" : "PAST", 91, 47, 36);
      text(c, he ? "קודמות" : "WORK", 91, 91, 36);
    });
    ["magisto", "wibbitz", "initial-rewards"].forEach((name, i) => {
      const y = 27 - 52 * i;
      a.box([0, y, 14], [66, 46, 9], "#604332", 4, "metal");
      a.box([0, y, 17], [64, 44, 9], "#efd6b9", 4, "silk");
      a.label([0, y, 22], [60, 32], [228, 122], c => {
        paints.mark(c, name, 61, 8, 106, 106);
      });
      for (const side of [-24, 24]) for (const corner of [-16, 16]) {
        screw(a, [side, y + corner, 21.4], 2.35);
      }
    });
  });
  return a.build();
}

export const cartridges = [
  { slug: "fuzzbox", bay: 2, name: "FuzzBox", tag: "ANDROID PLAYER", tagHe: "נגן לאנדרואיד", color: "#52484d" },
  { slug: "tapecut", bay: 1, name: "Tapecut", tag: "WEB SAMPLER", tagHe: "דגימת שמע בדפדפן", color: "#b56828" },
  { slug: "workbook", bay: 3, name: "Workbook", tag: "LEARNING NETWORK", tagHe: "רשת למידה", color: "#31733e" },
  { slug: "goeddy", bay: 0, name: "GoEddy", tag: "AI TUTOR", tagHe: "מורה מבוסס AI", color: "#754886" },
] as const;

export function cartridge(paints: ReturnType<typeof hardwareMaterials>, index: number, he: boolean) {
  const a = new Assembly(paints);
  const { color, slug, name: brand, tag: english } = cartridges[index];
  const name = he && slug === "workbook" ? "החוברת" : brand;
  const tag = he ? cartridges[index].tagHe : english;
  const main = slug === "workbook";
  const height = main ? 91 : 68;
  const mid = main ? -4 : 4;
  if (main) {
    // Chamfered shoulders around the sliding thumb piece, with a split line
    // running around the two halves of the injection-moulded case.
    const outline = new Shape();
    outline.moveTo(-76, -42);
    outline.lineTo(-76, 33);
    outline.lineTo(-66, 43);
    outline.lineTo(66, 43);
    outline.lineTo(76, 33);
    outline.lineTo(76, -42);
    outline.closePath();
    const shell = new ExtrudeGeometry(outline, {
      depth: 34, bevelSize: 3, bevelThickness: 3, bevelSegments: 5,
    });
    a.add(shell, [0, 0, -17], color, "silk");
    const seam = new ExtrudeGeometry(outline, {
      depth: .5, bevelSize: 3.35, bevelThickness: .4, bevelSegments: 2,
    });
    a.add(seam, [0, 0, 0], "#193921", "matte");
    a.box([0, 36, 0], [113, 21, 41], "#132e1a", 1, "matte");
    a.box([0, 36, 0], [110, 22, 42], "#397d43", 2, "silk");
    for (const x of [-70, 70]) {
      a.box([x, -4, 18.5], [14, 68, 4], color, 2, "silk");
      a.box([x, 29, 19], [14, 1, 3], "#245029", .5, "matte");
      screw(a, [x, 23, 20.5], 1.85);
      for (const y of [-17, -12, -7]) {
        a.box([x, y, 20.6], [6, 1.6, 1], "#2d6938", .5, "silk");
      }
    }
  } else {
    a.box([0, 0, 0], [158, height, 41], color, 11, "silk");
    a.box([0, 1, 18.2], [130, height - 12, 7], color, 3, "silk");
    a.box([0, 25, 0], [118, 18, 42], color, 4, "silk");
    a.box([0, 0, 0], [159, height + .4, 2], "#23192d", .8, "silk");
    for (const x of [-60, 60]) {
      a.box([x, 29, 0], [1, 11, 41], "#4b2e23", .5, "matte");
      screw(a, [x, 13, -22], 2.1);
    }
  }
  a.box([0, mid, 20.7], [main ? 134 : 126, main ? 66 : 46, 2.5], main ? "#194225" : "#49342b", 1, "metal");
  const labelHeight = main ? 174 : 246;
  a.label([0, mid, 22.2], [main ? 132 : 124, main ? 65 : 44], [480, labelHeight], c => {
    const base = c.createLinearGradient(0, 0, 480, labelHeight);
    base.addColorStop(0, "#c4b1a1");
    base.addColorStop(.48, "#f6eee6");
    base.addColorStop(1, "#e4d5c7");
    c.fillStyle = base;
    c.beginPath();
    c.roundRect(0, 0, 480, labelHeight, 16);
    c.fill();
    if (!main) {
      c.fillStyle = ["#231424", "#221d21", "", "#f7f5f6"][index];
      c.beginPath();
      c.roundRect(0, 0, 157, labelHeight, [14, 0, 0, 14]);
      c.fill();
      c.translate(0, (labelHeight - 174) / 2);
    }
    if (main) {
      c.translate(0, 12);
      c.scale(1, .8);
      c.strokeStyle = black;
      c.lineWidth = 2.5;
      text(c, name, 298, 69, 63);
      c.strokeText(name, 298, 69);
      c.letterSpacing = "2.5px";
      text(c, tag, 298, 119, 23);
      paints.mark(c, slug, 23, 37, 90, 90);
    } else {
      c.save();
      c.translate(302, 0);
      c.scale(.87, 1);
      text(c, name, 0, 69, 71);
      c.strokeStyle = black;
      c.lineWidth = 2.4;
      c.strokeText(name, 0, 69);
      c.letterSpacing = "2px";
      text(c, tag, 0, 128, 29);
      c.restore();
      const size = index === 0 ? 140 : 107;
      paints.mark(c, slug, (157 - size) / 2, (174 - size * 1.18) / 2, size, size * 1.18);
    }
  });
  const back = ["#2559cf", "#e79f16", "#15844f", "#984fb2"][index];
  const inset = ["#1b4194", "#b5760d", "#136a45", "#753985"][index];
  // Rounded overmould, recessed printed field and a keyed connector.
  a.box([0, 0, -10], [158, height, 27], back, 9, "silk");
  a.box([0, 3, -22.8], [132, height - 19, 2], inset, 1, "matte");
  a.box([0, 3, -23.1], [128, height - 20, 2], back, 1, "matte");
  for (const x of [-61, 0, 61]) {
    a.box([x, -height / 2 + 6, -23.5], [3, 1.7, 1], inset, .5, "silk");
  }
  a.at([0, 3, -24.4], [0, Math.PI, 0], () => {
    a.label([0, 0, 0], [125, main ? 50 : index === 1 ? 41 : 35], [180, 96], c => {
      c.fillStyle = c.strokeStyle = "#fffdfa";
      c.lineWidth = 8;
      c.lineJoin = "round";
      if (index === 0) c.stroke(new Path2D("M65 28L29 48L65 68 M115 28L151 48L115 68 M103 15L77 80"));
      if (index === 1) {
        c.fill(new Path2D("M20 36L90 8L160 36L90 63ZM48 53L90 70L132 53L132 71Q90 86 48 71Z M149 42H155V76H149Z"));
      }
      if (index === 2) {
        c.lineWidth = 6;
        c.stroke(new Path2D("M32 36L90 16L148 36L90 56ZM32 49L90 69L148 49M32 62L90 82L148 62"));
      }
      if (index === 3) {
        c.fill(new Path2D("M90 9Q98 41 146 48Q98 55 90 87Q82 55 34 48Q82 41 90 9"));
        for (const x of [44, 136]) for (const y of [20, 76]) {
          c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fill();
        }
      }
    });
  });
  const end = -height / 2;
  a.box([0, end + 1, -9], [151, 6, 22], back, 3, "silk");
  a.box([0, end + 1, 9], [151, 6, 22], color, 3, "silk");
  a.box([0, end - 2, 0], [118, 2, 21], "#190d05", 1);
  for (let i = -9; i <= 9; i++) {
    a.box([i * 5.9, end - 3, 0], [4.3, 2, 13], "#ffb52d", .5, "silk");
    a.box([i * 5.9, end - 4, -1], [2.5, .4, 9], "#ffa731", 0, "bulb");
  }
  const shadow = new Assembly(paints);
  shadow.shadow(0, 0, 250, 152, .4);
  const shell = a.build();
  // The reader opens the cartridge to its full height. Reveal more of
  // the paper at either end without stretching the logo or type.
  const print = shell.children.find(part => part instanceof Mesh && part.material === paints.print) as Mesh;
  const uv = print.geometry.getAttribute("uv");
  const front = print.geometry.getAttribute("position");
  const label = Array.from({ length: uv.count }, (_, i) => i).filter(i => front.getZ(i) > 0);
  const center = label.reduce((sum, i) => sum + uv.getY(i), 0) / label.length;
  const original = label.map(i => uv.getY(i) - center);
  let aperture = 1;
  function fitLabel() {
    const next = Math.min(1, shell.scale.y / shell.scale.x * (main ? 1.19 / 1.02 : 1.08 / .88 * 174 / labelHeight));
    if (Math.abs(next - aperture) < .001) return;
    aperture = next;
    label.forEach((i, j) => uv.setY(i, center + original[j] * aperture));
    uv.needsUpdate = true;
  }
  return { shell, shadow: shadow.build(), slug, height, fitLabel };
}

// The cartridge rides a spring-loaded sled inside the player. Two brass
// rails join its lower corners to the dark elevator below the contacts.
export function sled(paints: Finishes) {
  const a = new Assembly(paints);
  a.box([0, -58, 0], [184, 19, 40], "#282127", 4, "silk");
  a.box([0, -82, 0], [154, 49, 34], "#242024", 4, "silk");
  a.box([0, -53, 17], [179, 6, 6], bronze, 2, "metal");
  for (const side of [-1, 1]) {
    a.box([side * 86, -76, 0], [17, 60, 33], "#463734", 3, "silk");
    a.box([side * 86, -75, 18], [12, 55, 4], steel, 1, "metal");
    a.box([side * 94, -51, 1], [6, 85, 38], brass, 2, "metal");
    a.box([side * 90, -20, 20], [13, 26, 8], brass, 3, "metal");
    screw(a, [side * 90, -16, 24], 2.7);
    screw(a, [side * 90, -26, 24], 2.2);
  }
  return a.build();
}
