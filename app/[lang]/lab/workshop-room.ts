import {
  AdditiveBlending, CatmullRomCurve3, Color, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, Shape, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from "three";
import { Assembly, paperStock, randomStream, surface, type Point } from "./workshop-model";

const brass = "#dea35a";
const dark = "#382b24";
const forward: Point = [Math.PI / 2, 0, 0];

// Bake once alongside the rig download. Yield between scanline batches
// so the poster, skip button and navigation can respond during setup.
let walnutGrain: ImageData | undefined;
export async function prepareWalnut() {
  if (walnutGrain) return;
  const canvas = document.createElement("canvas");
  const w = canvas.width = 1536;
  const h = canvas.height = 768;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  const random = randomStream();
  const image = c.createImageData(w, h);
  const values = image.data;
  const grain = Float32Array.from({ length: 1800 }, () => (random() - .5) * 14);
  const { sin, cos } = Math;
  let deadline = performance.now() + 6;
  for (let y = 0; y < h; y++) {
    if (performance.now() >= deadline) {
      await new Promise<void>(resume => setTimeout(resume, 0));
      deadline = performance.now() + 6;
    }
    const wave = sin(y / 47) * 4, blend = cos(y / 66) * 3;
    for (let x = 0; x < w; x++) {
      const dx = (x - 1120) / 164, dy = (y - 688) / 26;
      const knot = 1 / (1 + dx * dx + dy * dy);
      const u = y + sin(x / 130 + y / 67) * wave + cos(x / 79 + y / 42) * blend - 60 * knot * dy;
      const v = u + sin(u / 24) * 11 + 3 * sin(u / 17 + x / 282);
      const seam = .5 + .5 * cos(v * .36 + 2 * sin(v / 7));
      const rays = grain[128 + Math.floor(u * 2)] + 3 * sin(u * 1.24 + sin(x / 118));
      const level = sin(u / 62 + x / 410) * 7 + 10 * sin(v / 17) - 21 * seam * seam * seam * seam * seam
        + rays - 41 * knot * knot * knot + 20 * (random() - .5);
      const i = 4 * (y * w + x);
      values[i] = 177 + level * .92;
      values[i + 1] = 133 + level * .88;
      values[i + 2] = 98 + level * .79;
      values[i + 3] = 255;
    }
  }
  c.putImageData(image, 0, 0);
  for (let i = 0; i < 4400; i++) {
    const y = random() * h;
    const x = random() * (w + 150) - 150;
    const span = 5 + random() ** 2 * 155;
    c.strokeStyle = random() > .58 ? "#f8e5cd33" : "#55291136";
    c.lineWidth = .45 + 1.6 * random() ** 3;
    c.beginPath();
    for (let u = x; u <= x + span; u += 5) {
      c.lineTo(u, y + Math.sin((u + y * .6) / 70) * 1.4 + Math.cos(y / 43 + u / 150) * 3.2 + random() * .35);
    }
    c.stroke();
  }
  walnutGrain = c.getImageData(0, 0, w, h);
}

// Keep texture lifetimes independent when a station is disposed.
export function walnut() {
  const grain = walnutGrain!;
  const wood = surface(grain.width, grain.height, c => c.putImageData(grain, 0, 0));
  wood.wrapS = wood.wrapT = RepeatWrapping;
  wood.repeat.set(2.6, 1);
  wood.offset.x = -.8;
  const finish = new MeshPhysicalMaterial({
    name: "walnut", map: wood, roughness: .47, bumpMap: wood, bumpScale: .00024,
    clearcoat: .19, clearcoatRoughness: .31, envMapIntensity: .68,
  });
  // Open pores scatter light more widely than the polished ridges.
  // Reuse the linear albedo sample already fetched by the surface shader.
  finish.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      roughnessFactor += .19 * (.5 - smoothstep(.29, .57, sampledDiffuseColor.r));
    `);
  };
  return finish;
}

// The two leaves of the bench part as Alex turns towards the reader.
// Map the grain in bench space so the figuring crosses the join.
export function desktop(a: Assembly, left: boolean, finish: MeshPhysicalMaterial) {
  const outline = new Shape();
  if (left) {
    outline.moveTo(-1500, 370);
    outline.lineTo(-293, 370);
    outline.lineTo(-293, -99);
    outline.bezierCurveTo(-293, -156, 3, -130, 5, -168);
    outline.bezierCurveTo(12, -255, 38, -248, 88, -300);
    outline.bezierCurveTo(177, -392, 382, -467, 425, -510);
    outline.lineTo(-1500, -510);
  } else {
    // The leaves share a curved seam. As the left leaf slides out,
    // the knee passes in front of the exposed edge of the right leaf.
    outline.moveTo(180, 370);
    outline.lineTo(180, -45);
    outline.bezierCurveTo(180, -126, 12, -87, 15, -168);
    outline.bezierCurveTo(22, -255, 48, -248, 98, -300);
    outline.bezierCurveTo(187, -392, 392, -467, 435, -510);
    outline.lineTo(1600, -510);
    outline.lineTo(1600, 370);
  }
  outline.closePath();
  const geo = new ExtrudeGeometry(outline, {
    depth: 42, bevelThickness: 4, bevelSize: 5, bevelSegments: 5,
  });
  const pos = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, .49 + pos.getX(i) / 3400, (pos.getY(i) + 516 - (46 - pos.getZ(i))) / 896);
  }
  a.add(geo, [0, 249, 0], "#fff", finish, [-Math.PI / 2, 0, 0]);
}

export function plaster(wide: boolean) {
  // Bright plaster with indirect light falling away towards the table.
  return surface(1024, 512, c => {
    const center = wide ? 558 : 360;
    const light = c.createRadialGradient(center, 232, 24, center, 232, wide ? 580 : 430);
    light.addColorStop(0, "#fff0e5");
    light.addColorStop(.45, "#f4d9c4");
    light.addColorStop(.84, "#debfab");
    light.addColorStop(1, "#b18a70");
    c.fillStyle = light;
    c.fillRect(0, 0, 1024, 512);
    const shade = c.createLinearGradient(0, wide ? 309 : 276, 0, wide ? 404 : 377);
    shade.addColorStop(0, "#70331c00");
    shade.addColorStop(.6, "#6f44318e");
    shade.addColorStop(1, "#432719c4");
    c.fillStyle = shade;
    c.fillRect(0, 271, 1024, 241);
    // Diffuse shadows of window mullions across the limewash.
    const daylight = c.createLinearGradient(267, 175, 599, 365);
    daylight.addColorStop(0, "#b1683f14");
    daylight.addColorStop(.29, "#fff8ef07");
    daylight.addColorStop(.4, "#c080570c");
    daylight.addColorStop(.59, "#ffe9d426");
    daylight.addColorStop(.88, "#974e2b0d");
    daylight.addColorStop(1, "#854b2f1f");
    c.fillStyle = daylight;
    c.fillRect(0, 0, 1024, 512);
    const random = randomStream();
    for (let i = 0; i < 20000; i++) {
      c.fillStyle = random() > .5 ? "#6f351204" : "#fff9f004";
      c.fillRect(random() * 1024, random() * 512, 1, 1);
    }
  });
}

export function cuttingMat(a: Assembly) {
  a.box([0, 297, 236], [565, 3, 226], "#302727", 1);
  const cutting = surface(768, 512, c => {
    c.fillStyle = "#33313e";
    c.fillRect(0, 0, 768, 512);
    c.strokeStyle = "#eadcca90";
    for (let i = 0; i <= 36; i++) {
      c.lineWidth = i % 4 ? 1.2 : 2;
      c.strokeRect(6 + i * 21, 4, 0, 504);
      if (i <= 14) c.strokeRect(6, 4 + i * 35, 756, 0);
    }
    for (let i = 0; i < 144; i++) c.strokeRect(6 + i * 5.25, 507, 0, i % 2 ? -4 : -8);
    c.lineWidth = 2;
    c.strokeRect(4, 3, 760, 505);
  });
  a.add(new PlaneGeometry(562, 224), [0, 298.55, 236], "#fff", new MeshStandardMaterial({ map: cutting }), [-Math.PI / 2, 0, 0]);
}

function mount(a: Assembly, he: boolean) {
  const random = randomStream();
  const cork = surface(512, 384, c => {
    c.fillStyle = "#b67943";
    c.fillRect(0, 0, 512, 384);
    const flakes = ["#6230174f", "#ffd99887", "#e5a85f91", "#7138198f"];
    for (let i = 0; i < 29500; i++) {
      c.fillStyle = flakes[i % 4];
      const x = random() * 512, y = random() * 384;
      const r = 1 + random() * 3;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + r, y - 2);
      c.lineTo(x + random() * 3, y + r);
      c.fill();
    }
    const g = c.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, "#582211a8");
    g.addColorStop(.22, "#58221100");
    g.addColorStop(1, "#58221118");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 384);
    // Bake soft pinboard shadows for the paper cutouts onto the cork.
    c.shadowColor = "#491b07ab";
    c.shadowBlur = 11;
    c.shadowOffsetY = 6;
    c.fillStyle = "#704019";
    for (const [x, y, angle, width, height] of [
      [92, 66, .03, 226, 171], [-122, 60, -.025, 160, 176], [-147, -87, .135, 132, 108],
      [10, -72, -.105, 86, 81], [126, -48, .06, 74, 85],
    ]) {
      c.save();
      c.translate(256 + x, 192 - y);
      c.rotate(-angle);
      c.fillRect(-width / 2, -height / 2, width, height);
      c.restore();
    }
  });
  a.box([0, 0, 0], [510, 394, 14], "#8b4d22", 3);
  const trim = surface(512, 64, c => {
    c.fillStyle = "#c48b54";
    c.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 2100; i++) {
      c.fillStyle = random() < .6 ? "#ffc58741" : "#7f41113c";
      c.fillRect(random() * 530 - 18, random() * 64, 5 + random() * 45, 1 + random());
    }
  });
  const rails = new MeshStandardMaterial({ map: trim, roughness: .44 });
  a.add(new PlaneGeometry(504, 384), [0, 0, 8], "#fff", new MeshStandardMaterial({ map: cork, bumpMap: cork, bumpScale: .004 }));
  for (const sign of [-1, 1]) {
    a.box([0, sign * 189, 7], [510, 17, 24], "#c48852", 2, rails);
    a.box([sign * 246, 0, 7], [364, 17, 24], "#ac6332", 2, rails, [0, 0, Math.PI / 2]);
    a.box([0, sign * 181, 18], [475, 2, 2], "#ffcd84", 1, "silk");
  }
  function pin(x: number, y: number, z: number, color = brass) {
    a.cylinder([x, y, z - 1], 6.8, 1.2, "#714118", "metal", forward);
    a.ball([x, y, z + 1], 6, color);
    a.ball([x - 1.8, y + 3, z + 5.5], 1.45, "#efd69d", "silk");
  }
  a.at([92, 66, 17], [0, 0, .03], () => {
    a.box([0, 0, 0], [229, 174, 2], "#f4dec0", 1);
    a.label([0, 0, 1.2], [227, 172], [454, 344], c => {
      paperStock(c, 454, 344, "#e6cbb0");
      c.fillStyle = "#7856342e";
      for (let y = 30; y < 335; y += 15) c.fillRect(21, y, 411, 1);
      c.fillStyle = "#201817";
      c.font = "bold 64px Arial";
      if (he) c.textAlign = "right";
      c.fillText(he ? "אלכס" : "Alex", he ? 406 : 47, 111);
      c.fillText(he ? "סינדלובסקי" : "Sindalovsky", he ? 406 : 47, 174, 354);
      c.fillRect(he ? 343 : 51, 199, 60, 5);
      c.font = he ? "35px Arial" : "35px Courier";
      c.fillText(he ? "מעבדת פיתוח" : "3D Engineering", he ? 404 : 49, 251);
      c.fillText(he ? "בתלת־ממד" : "Lab", he ? 404 : 49, 291);
    });
    for (const x of [-105, 105]) for (const y of [-78, 78]) pin(x, y, 3);
  });
  a.at([-122, 60, 16], [0, 0, -.025], () => {
    a.label([0, 0, 1], [150, 179], [324, 358], c => {
      paperStock(c, 324, 358, "#dfc1a1");
      c.strokeStyle = "#8c705e85";
      c.lineWidth = 1.2;
      for (let i = 20; i < 340; i += 14) {
        c.strokeRect(12, i, 300, 0);
        if (i < 307) c.strokeRect(i, 12, 0, 334);
      }
      c.strokeStyle = "#513822";
      function cube(x: number, y: number, r: number) {
        c.beginPath();
        for (let i = 0; i <= 6; i++) {
          const angle = Math.PI * i / 3;
          c.lineTo(x + r * Math.sin(angle), y + r * Math.cos(angle));
          if (i % 2 === 0) {
            c.lineTo(x, y);
            c.lineTo(x + r * Math.sin(angle), y + r * Math.cos(angle));
          }
        }
        c.stroke();
      }
      // Axonometric study with offsets and construction lines.
      c.strokeStyle = "#47301f98";
      c.lineWidth = 1.2;
      c.stroke(new Path2D("M26 118L298 275M26 275L298 118M163 36V315 M52 241V120L163 56 274 120V244"));
      for (let i = 0; i < 6; i++) {
        c.stroke(new Path2D("M67 181H96M78 168V195"));
        c.translate(163, 181);
        c.rotate(Math.PI / 3);
        c.translate(-163, -181);
      }
      c.strokeStyle = "#493328";
      c.lineWidth = 2.5;
      cube(163, 181, 110);
      cube(163, 181, 97);
      cube(163, 181, 63);
      c.lineWidth = 1.4;
      cube(163, 147, 31);
      c.font = "16px Courier";
      c.fillStyle = "#583625";
      c.fillText("128", 92, 81);
      c.fillText("64", 279, 193);
      c.fillText("A–A", 32, 309);
      c.setLineDash([6, 5]);
      cube(163, 181, -110);
    });
    pin(-66, 80, 3);
    pin(66, 80, 3);
    pin(17, 86, 4, "#ffcc48");
  });
  a.at([-147, -87, 18], [0, 0, .135], () => {
    a.box([0, 0, 0], [135, 111, 3], "#fff6dc", 1);
    a.label([0, 4, 2], [124, 89], [248, 178], c => {
      const sky = c.createLinearGradient(0, 0, 0, 178);
      sky.addColorStop(0, "#47578a");
      sky.addColorStop(.46, "#cdb0a7");
      sky.addColorStop(.6, "#f1cab1");
      sky.addColorStop(1, "#464b61");
      c.fillStyle = sky;
      c.fillRect(0, 0, 248, 178);
      for (let i = 0; i < 100; i++) {
        c.fillStyle = i % 3 ? "#ffead639" : "#ca868422";
        c.fillRect(random() * 248, 24 + random() * 43, 5 + random() * 37, random() * 4);
      }
      // Snow line and scree on the miniature alpine print.
      for (let x = 0; x < 248; x++) {
        const ridge = 8 * Math.sin(x / 11) + 3 * Math.cos(x * .56) + random() * 5;
        const height = 23 + Math.abs(x - 151) * .94 + ridge;
        const slope = 103 + 8 * Math.sin(x / 32) - Math.abs(x - 135) * .22;
        c.fillStyle = "#62566a";
        c.fillRect(x, 79 + ridge, 1, 44);
        c.fillStyle = "#e6d3bf";
        c.fillRect(x, height, 1, 76);
        c.fillStyle = x > 153 ? "#605464" : "#8d786f";
        c.fillRect(x, height + 8 + 22 * random(), 1, 65);
        c.fillStyle = "#2f3444";
        c.fillRect(x, slope - random() * 8, 1, 25);
        c.fillStyle = "#9a7b52";
        c.fillRect(x, slope + random() * 13, 1, 60);
        c.fillStyle = "#25292b";
        c.fillRect(x, 158 - Math.abs(x - 94) * .21 - 12 * random(), 1, 80);
      }
      for (let i = 0; i < 300; i++) {
        c.fillStyle = i % 3 ? "#f0d7b1b5" : "#353121ab";
        c.fillRect(random() * 248, 113 + random() * 33, random() * 17, 1);
      }
    });
    pin(-58, 45, 3);
    pin(56, 51, 4, "#a162bb");
  });
  a.at([10, -72, 22], [-.13, 0, -.105], () => {
    a.label([0, 0, 0], [87, 82], [174, 164], c => {
      const honey = c.createLinearGradient(0, 0, 164, 164);
      honey.addColorStop(0, "#e79934");
      honey.addColorStop(1, "#ffbd50");
      c.fillStyle = honey;
      c.fillRect(0, 0, 174, 164);
      c.strokeStyle = "#28190e";
      c.lineWidth = 4;
      c.stroke(new Path2D("M75 107C75 88 55 86 55 66 C55 25 116 25 116 66 C116 86 96 88 96 107ZM73 115H98M76 122H94M80 129H90M86 107L81 76 92 76 86 107"));
      for (let i = -3; i < 4; i++) {
        const dx = Math.sin(i * .54), dy = -Math.cos(i * .54);
        c.beginPath();
        c.moveTo(86 + 45 * dx, 65 + 45 * dy);
        c.lineTo(86 + 56 * dx, 65 + 56 * dy);
        c.stroke();
      }
    });
    pin(-1, 37, 1);
  });
  a.at([126, -48, 24], [-.18, 0, .06], () => {
    a.label([0, 0, 0], [75, 87], [150, 174], c => {
      c.fillStyle = "#ebc763";
      c.fillRect(0, 0, 150, 174);
      c.strokeStyle = "#28190e";
      c.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        c.translate(0, 43);
        c.fillStyle = "#86682c60";
        c.fillRect(14, 19, 117, 1);
        c.strokeRect(22, -10, 22, 22);
        c.stroke(new Path2D("M26 0L37 8 57 -21 M60 6H126"));
      }
    });
    pin(2, 40, 1, "#dc382e");
  });
}

// A two-ink portrait for the small photo on the wall pass. Draw at atlas
// creation time so even the first rendered frame has its ID photograph.
function portrait(c: CanvasRenderingContext2D) {
  const ink = "#28212a", paper = "#fff1dd";
  function fill(color: string, path: string) {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  }
  // Shoulders, collar and ponytail.
  fill(ink, "M17 111Q10 89 35 87L37 78H63L64 89Q89 90 85 111Q51 125 17 111Z M31 79Q9 76 9 102L28 94Z");
  fill(paper, "M25 113L23 101L32 94L42 99L50 118L32 114Z M55 117L60 101L69 94L80 101L78 113Z");
  // Hair and jaw.
  fill(ink, "M17 47H84L79 69Q80 81 63 91L56 107L40 102L34 89Q20 84 19 66Z");
  fill(paper, "M24 63L24 46Q44 29 76 44L76 67Q85 58 82 71L74 75Q72 83 60 88L53 84H44L39 88Q29 85 25 74L18 69L18 63Z");
  fill(ink, "M19 50H25Q21 77 38 82Q18 79 19 50Z M75 50H81Q81 79 62 82Q79 77 75 50Z");
  // Irises, eyebrows and the turned-up moustache.
  fill(ink, "M27 53Q33 43 45 50L46 54Q35 50 27 53Z M54 50Q66 43 74 53L54 54Z M28 59Q37 52 44 59L40 58Q37 67 33 58Z M55 59Q64 52 73 59L67 58Q64 67 60 58Z M47 55L46 66L55 65L48 70L44 67Z");
  fill(ink, "M22 66C26 79 37 63 50 72C62 63 74 79 79 66Q78 81 65 76Q51 92 35 76Q22 81 22 66Z");
  fill(paper, "M38 75Q50 73 62 75Q50 84 38 75Z");
  fill("#695449", "M38 87L44 97L42 89L50 108L58 88L55 104L49 111L40 101Z");
  // Bucket hat, contrast stitching and a few large print marks.
  fill(ink, "M20 16Q48 -3 80 16L86 34L97 46Q103 54 78 57L75 45Q44 36 25 47L22 56Q-1 56 3 47L14 34Z");
  fill(paper, "M14 39Q47 24 87 38Q48 29 14 39Z M22 21L30 14L27 23L32 21L22 32L25 23Z M41 13L54 14L44 23Z M64 15L74 19L73 23L63 20Z M54 24H61V29H54Z");
}

function badge(a: Assembly, he: boolean) {
  // Folded woven ribbon, keeper and brass swivel.
  a.box([5, 94, -3], [17, 124, 4], "#12204f", 1, "silk", [0, 0, -.09]);
  a.box([-2, 94, 1], [19, 124, 4], "#223b89", 2, "silk", [0, 0, .044]);
  a.box([1, 46, 5], [22, 16, 4], "#17275b", 2, "silk");
  a.cylinder([1, 46, 8], 3.5, 2, brass, "metal", forward);
  a.add(new TorusGeometry(14, 2.7, 10, 32), [1, 26, 2], brass, "metal");
  a.box([1, 36, 5], [18, 9, 4], "#243c81", 2, "silk");
  a.box([0, -83, 0], [104, 185, 13], "#34282a", 6, "silk");
  a.box([0, -92, 6], [94, 157, 3], "#bda287", 1.5, "metal");
  a.box([0, -2, 7], [29, 9, 2], "#181216", 1, "matte");
  a.add(new TorusGeometry(10, 4, 10, 32), [0, 6, 6], brass, "metal", [0, 1.34, 0]);
  for (const x of [-41, 41]) a.ball([x, -2, 6], 3.7, brass);
  a.label([0, -92, 8], [90, 153], [180, 306], c => {
    c.fillStyle = "#fbead6";
    c.beginPath();
    c.roundRect(0, 0, 180, 306, 8);
    c.fill();
    c.fillStyle = "#181318";
    c.textAlign = "center";
    c.font = "bold 35px Arial";
    c.fillText("AceDZN", 90, 50);
    c.save();
    c.translate(39, 59);
    portrait(c);
    c.restore();
    c.textAlign = "left";
    c.font = "bold 24px Arial";
    c.fillText(he ? "אלכס" : "Alex", 20, 211);
    c.fillText(he ? "סינדלובסקי" : "Sindalovsky", 20, 238, 146);
    for (let i = 30; i < 149; i += 4) c.fillRect(i, 263, i % 3 ? 2 : 3, 27);
  });
}

// Fold each blade about its central rib, curling the tip towards the ground.
function leaf(a: Assembly, surface: MeshStandardMaterial, stem: Vector3, end: Vector3,
  width: number, tint: string, twist: number) {
  // Cup the blades about a curved midrib, with a pair of lobes at the stem.
  const geometry = new PlaneGeometry(1, 1, 8, 10);
  const pos = geometry.getAttribute("position");
  const axis = end.clone().sub(stem).normalize();
  const side = new Vector3(-axis.y, axis.x, 0).normalize().applyAxisAngle(axis, twist);
  const normal = axis.clone().cross(side);
  const color = new Color(tint);
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2, v = .5 - pos.getY(i);
    const span = Math.abs(u);
    const taper = Math.sqrt(Math.max(0, Math.sin(Math.PI * v))) * (1.67 - 1.31 * v);
    const p = stem.clone().lerp(end, v)
      .addScaledVector(side, width * u * taper)
      .addScaledVector(axis, -width * taper * span * .72 * (1 - v))
      .addScaledVector(normal, width * taper * (.39 - .29 * span ** 2 + .28 * span + .44 * u * (v - .5)));
    p.y += width * .41 * Math.sin(v * Math.PI) + .09 * width * u * Math.sin(v * 7 + twist);
    pos.setXYZ(i, p.x, p.y, p.z);
    const gain = (.72 + v * .49) * (1 - span * .22);
    colors.push(color.r * gain, color.g * gain, color.b * gain);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  a.add(geometry, [0, 0, 0], "#fff", surface);
}

export function pothos(a: Assembly, trailing: boolean, backlit = false) {
  const random = randomStream();
  const green = backlit
    ? ["#69841c", "#989619", "#51691a", "#677f12", "#8e9d1e"]
    : ["#75851a", "#877a19", "#495b0f", "#697b18", "#839119"];
  const veins = surface(96, 160, c => {
    const mottled = c.createLinearGradient(0, 0, 96, 0);
    mottled.addColorStop(0, "#bab473");
    mottled.addColorStop(.49, "#f6f7cf");
    mottled.addColorStop(.56, "#ccd08f");
    mottled.addColorStop(1, "#e1e49c");
    c.fillStyle = mottled;
    c.fillRect(0, 0, 96, 160);
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        c.strokeStyle = "#fffed493";
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(48, i * 20);
        c.quadraticCurveTo(48 + sign * 38, i * 20 + 4, 48 + sign * 48, i * 20 + 35);
        c.stroke();
      }
    }
    c.fillStyle = "#ffffdf";
    c.fillRect(46, 0, 4, 160);
    const speckle = randomStream();
    for (let i = 0; i < 300; i++) {
      c.fillStyle = i % 3 ? "#fffde33c" : "#44540f29";
      c.fillRect(96 * speckle(), 160 * speckle(), 3, 1 + 5 * speckle());
    }
  });
  const blade = new MeshStandardMaterial({
    map: veins, bumpMap: veins, bumpScale: .00014, roughness: .52, vertexColors: true, side: DoubleSide,
    emissive: backlit ? "#303704" : "#171601",
  });
  a.cylinder([0, 34, 0], 47, 68, "#a2613f", "silk", undefined, 32);
  a.cylinder([0, 63, 0], 50, 14, "#c98158", "matte");
  a.cylinder([0, 70, 0], 46, 2, "#361c0d");
  a.add(new TorusGeometry(48, 2.6, 6, 36), [0, 69, 0], "#cf9466", "matte", forward);
  a.cylinder([0, 54, 0], 46, 3, "#87472b", "silk");
  a.cylinder([0, 3, 0], 34, 6, "#8f4f30", "matte");
  for (let i = 0; i < 7; i++) {
    const path = [new Vector3(0, 69, 0)];
    const angle = i * 2.4;
    const height = (trailing || backlit ? 68 : 58) + random() * 63;
    const radius = 44 + random() * 33;
    const down = trailing && i < 4;
    const n = down ? [7, 9, 13, 8][i] : 4;
    if (down) path.push(new Vector3(-43, 89, 50));
    for (let j = 0; j < n; j++) {
      const phase = angle + j * .82;
      const end = down
        ? new Vector3(-29 - i * 41 - j * 8 + Math.cos(phase) * 23, 77 - j * (20 + i * 3), 93 + i * 16 + 26 * Math.sin(phase))
        : new Vector3(radius * Math.cos(angle) * (j + 1) / 3, 69 + height * (j + 1) / 4, radius * Math.sin(angle) * (j + 1) / 3);
      path.push(end);
      const sign = j % 2 ? -1 : 1;
      const tip = end.clone().add(new Vector3(sign * (21 + random() * 29), -16 - random() * 42, 9 + random() * 24));
      leaf(a, blade, end, tip, (down ? 16 : 14) + random() * 7, green[(i + j) % 5], random() * 1.7 - .85);
    }
    a.add(new TubeGeometry(new CatmullRomCurve3(path), n * 4, 1.05, 5), [0, 0, 0], green[i % 5]);
  }
}

function taskLight(a: Assembly, bronze: boolean) {
  a.at([-10, -8, 0], [-.02, 0, -.062], () => lampHead(a, bronze));
}

function lampHead(a: Assembly, bronze: boolean) {
  const shade = [[22, 88], [29, 85], [40, 74], [52, 54], [62, 27], [68, 0], [67, -3], [64, 0], [63, 7]];
  const profile = shade.map(([r, y]) => new Vector2(r, y)).reverse();
  const spun = surface(512, 256, c => {
    const random = randomStream();
    c.fillStyle = bronze ? "#4d3c38" : "#403736";
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 6000; i++) {
      c.fillStyle = i % 3 ? "#1a101220" : "#f7c79d1c";
      c.fillRect(random() * 540 - 28, random() * 256, random() * 27, .8);
    }
  });
  a.add(new LatheGeometry(profile, 64), [0, 0, 0], "#fff", new MeshStandardMaterial({
    map: spun, bumpMap: spun, bumpScale: .00017, metalness: .39, roughness: .39, side: DoubleSide,
  }));
  a.add(new TorusGeometry(67, 2, 8, 48), [0, -1, 0], brass, "metal", forward);
  a.cylinder([0, 108, 0], 22, 42, brass, "metal");
  a.cylinder([0, 132, 0], 17, 10, dark, "silk");
  for (const y of [90, 96, 126]) {
    a.add(new TorusGeometry(22, 1.8, 8, 36), [0, y, 0], "#fec279", "metal", forward);
  }
  a.bar([16, 110, 0], [42, 110, 0], 10, brass, "metal");
  for (const sign of [-1, 1]) {
    a.bar([32, 110 + 8 * sign, 1], [222, 64 + 8 * sign, -12], 5, dark, "silk");
    a.bar([222, 64 + 8 * sign, -12], [487, -122 + 8 * sign, -93], 5, dark, "silk");
  }
  a.cylinder([35, 110, 0], 19, 31, dark, "silk", forward);
  a.cylinder([35, 110, 17], 14, 12, brass, "metal", forward);
  a.cylinder([35, 110, 25], 8.2, 5, "#995223", "metal", forward);
  a.cylinder([35, 110, 28], 6.7, 2, "#ecd09f", "metal", forward);
  // The hinge turns with the lamp: finish its reverse face as well.
  a.cylinder([35, 110, -19], 15, 8, brass, "metal", forward);
  a.cylinder([35, 110, -24], 8, 3, "#74451f", "metal", forward);
  a.cylinder([35, 110, -26], 6, 3, "#f7ce8d", "metal", forward);
  a.box([35, 110, -27.5], [9, 1.4, .8], dark, 0, "matte", [0, 0, -.56]);
  a.box([35, 110, 29], [9, 1.6, .6], dark, 0, "matte", [0, 0, .67]);
  const cable = [[0, 136], [5, 154], [29, 160], [51, 145], [61, 121], [137, 96], [225, 81]];
  a.add(new TubeGeometry(new CatmullRomCurve3(cable.map(([x, y]) => new Vector3(x, y, -6))),
    44, 3.1, 6), [0, 0, 0], "#211e1e", "silk");
  for (const t of [.18, .25, .81]) {
    for (const sign of [-1, 1]) {
      const start: Point = [32 + t * 190, 110 + sign * 8 - 46 * t, 1 - t * 13];
      a.bar(start, [start[0] + 9, start[1] - 2.2, start[2] - .6], 6, brass, "metal");
    }
  }
  a.cylinder([222, 64, -11], 20, 33, brass, "metal", forward);
  a.cylinder([222, 64, 5], 12, 3, dark, "metal", forward);
  a.cylinder([222, 64, 8], 7, 4, brass, "metal", forward);
  a.cylinder([487, -133, -93], 18, 19, brass, "metal");
  a.bar([487, -133, -93], [658, -207, -252], 9, dark, "silk");
  a.cylinder([658, -207, -252], 32, 13, brass, "metal", forward);
  const reflector = new LatheGeometry([new Vector2(64, 0), new Vector2(56, 11), new Vector2(28, 29), new Vector2(0, 30)].reverse(), 48);
  const colors = [];
  for (let i = 0; i < reflector.getAttribute("position").count; i++) {
    const t = reflector.getAttribute("position").getY(i) / 29;
    colors.push(1.85, .86 + t, .5 + .75 * t);
  }
  reflector.setAttribute("color", new Float32BufferAttribute(colors, 3));
  a.add(reflector, [0, 0, 0], "#fff", "bulb");
  a.ball([0, 24, 0], 22, "#fffef6", new MeshBasicMaterial({
    color: new Color(5, 4.1, 3.2), toneMapped: false,
  }));
  const glow = surface(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff7e2");
    g.addColorStop(.32, "#ffdc918b");
    g.addColorStop(.6, "#ffad4229");
    g.addColorStop(1, "#ffab4b00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  a.add(new PlaneGeometry(172, 63), [0, -6, 39], "#fff", new MeshBasicMaterial({
    map: glow, color: new Color(2.4, 2.2, 1.85), blending: AdditiveBlending, depthWrite: false, transparent: true,
  }));
}

export function wallFurniture(a: Assembly, he: boolean, center = 402) {
  const falloff = surface(512, 512, c => {
    c.shadowColor = "#531f09e0";
    c.shadowOffsetY = 10;
    c.shadowBlur = 16;
    c.fillRect(73, 101, 368, 309);
  });
  a.add(new PlaneGeometry(710, 645), [center, 570, -377], "#fff", new MeshBasicMaterial({
    transparent: true, depthWrite: false, map: falloff, color: "#8e5a40", opacity: .7,
  }), [0, 0, .04]);
  a.at([center, 570, -349], [0, -.04, .041], () => mount(a, he));
  a.at([center + 294, 678, -223], [0, -.28, .038], () => badge(a, he));
}

export function shelf(a: Assembly) {
  const random = randomStream();
  const oak = surface(512, 64, c => {
    c.fillStyle = "#c08955";
    c.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = i % 2 ? "#f0ca9960" : "#753e1844";
      c.fillRect(random() * 584 - 72, random() * 64, random() * 72, 2 * random());
    }
  });
  a.add(new PlaneGeometry(884, 17), [815, 834, -213.9], "#fff", new MeshStandardMaterial({ map: oak }));
  a.box([815, 834, -292], [890, 24, 156], "#c48953", 4);
  a.box([815, 843, -216], [890, 3, 5], "#dead78", 1);
  for (const x of [444, 762, 1120]) {
    a.box([x, 779, -369], [15, 88, 10], dark, 2, "silk");
    a.bar([x, 757, -364], [x, 823, -265], 6, dark);
  }
  a.at([406, 846, -291], [0, -.3, 0], () => pothos(a, true));
  a.at([1203, 846, -260], [0, 0, 0], () => pothos(a, true));
  // Folded shelf brackets, flush screws, and a recessed work light.
  for (const x of [444, 762, 1120]) {
    for (const y of [742, 800]) a.cylinder([x, y, -363], 3, 2, "#705442", "metal", forward);
    a.box([x, 819, -301], [15, 6, 137], dark, 2);
  }
  a.box([475, 820, -242], [64, 8, 30], brass, 2, "metal");
  a.box([475, 816, -242], [58, 4, 28], "#ffd77e", 1, "bulb");
  const spines = ["#26262a", "#844b2b", "#aa845f", "#594e44", "#343030", "#423125", "#af997e"];
  let x = 528;
  for (let i = 0; i < 16; i++) {
    const w = 21 + i * 13 % 15;
    const h = 125 + i * 37 % 65;
    const d = 91 + i * 47 % 29;
    a.box([x + w / 2, 846 + h / 2, -290], [w, h, d], spines[i % 7], 2);
    const front = -290 + d / 2;
    a.box([x + w - 3, 846 + h / 2, front], [1, h - 4, 1], "#2b211e");
    if (i % 3) {
      a.box([x + w / 2, 860, front], [w * .62, 9, 1], i % 2 ? "#c2ac92" : "#675748", 1);
      a.cylinder([x + w / 2, 877, front], 2.5, 1.5, brass, "metal", forward);
    } else {
      for (const y of [853, 857, 905]) a.box([x + w / 2, y, front], [w - 4, 1.5, 1], brass, 0, "metal");
    }
    x += w + 1;
  }
  // Linen archive box, overlapping lid and a brass card holder.
  a.at([1068, 846, -287], [0, -.06, 0], () => {
    a.box([0, 27, 0], [140, 54, 120], "#625445", 3);
    a.box([0, 54, 0], [146, 12, 125], "#786a5d", 2);
    a.box([0, 25, 61], [71, 24, 4], brass, 2, "metal");
    a.box([0, 25, 63], [56, 16, 1], dark, 1);
    a.box([0, 25, 64], [54, 14, 1], "#e2cfb7", 1);
    for (const x of [-32, 32]) a.cylinder([x, 25, 63], 1.5, 2, "#e6bd7b", "metal", forward);
  });
}

export function deskLamp(a: Assembly, bronze = false) {
  a.at([552, 759, -118], [-.1, 0, -.26], () => taskLight(a, bronze));
}

export function chair(a: Assembly) {
  const random = randomStream();
  const hide = surface(384, 256, c => {
    c.fillStyle = "#322928";
    c.fillRect(0, 0, 384, 256);
    for (let i = 0; i < 17000; i++) {
      const x = random() * 384, y = random() * 256;
      const w = 1 + 2 * random(), h = 1 + random();
      c.fillStyle = "#100e0d54";
      c.fillRect(x, y, w, h + .65);
      c.fillStyle = "#886e5e3b";
      c.fillRect(x, y, w, h);
    }
  });
  const leather = new MeshStandardMaterial({ map: hide, bumpMap: hide, bumpScale: .001, roughness: .48 });
  // A rolled bolster curls forward at the sides. Follow its perimeter
  // with the welt so the piping hugs the leather all the way around.
  function pad(width: number, height: number, depth: number, bevel: number, bend: number) {
    const w = width / 2, h = height / 2;
    const outline = new Shape();
    outline.moveTo(0, -h);
    for (const sign of [1, -1]) {
      outline.bezierCurveTo(sign * w, -sign * h, sign * w, -sign * h, sign * w, 0);
      outline.bezierCurveTo(sign * w, sign * h, sign * w, sign * h, 0, sign * h);
    }
    const cushion = new ExtrudeGeometry(outline, {
      depth, curveSegments: 22, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6,
    });
    const pos = cushion.getAttribute("position"), uv = cushion.getAttribute("uv");
    const curve = (x: number) => bend * (x / w) ** 2;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      pos.setZ(i, z + curve(x));
      uv.setXY(i, .5 + .46 * x / (w + bevel), .5 + .46 * y / (h + bevel));
    }
    // Three triangulates these broad caps diagonally. Use the derivative
    // of the rolled profile for continuous lighting across the hide.
    const normals = cushion.getAttribute("normal");
    const normal = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      normal.fromBufferAttribute(normals, i);
      normal.x -= normal.z * 2 * bend * pos.getX(i) / (w * w);
      normal.normalize();
      normals.setXYZ(i, normal.x, normal.y, normal.z);
    }
    a.add(cushion, [0, 0, 0], "#fff", leather);
    const border = outline.getSpacedPoints(80).slice(0, -1).map(({ x, y }) =>
      new Vector3(x, y, depth + bevel + curve(x)));
    const piping = new CatmullRomCurve3(border, true);
    a.add(new TubeGeometry(piping, 100, 2.2, 6, true), [0, 0, 0], "#1b1414", "silk");
    const stitch = (t: number): Point => {
      const p = piping.getPointAt(t);
      p.z += .5;
      return [p.x * .978, p.y * .94, p.z];
    };
    for (let i = 0; i < 64; i++) {
      const t = .25 + i / 128;
      a.bar(stitch(t), stitch(t + .004), .53, "#785941");
    }
  }
  a.at([0, 322, -208], [-.11, 0, 0], () => pad(415, 289, 51, 27, 46));
  a.at([0, 544, -197], [-.16, 0, 0], () => pad(256, 114, 38, 17, 22));
  for (const x of [-84, 84]) a.cylinder([x, 482, -171], 8, 47, "#8d7764", "metal");
}
