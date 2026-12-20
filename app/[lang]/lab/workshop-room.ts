import {
  AdditiveBlending, CatmullRomCurve3, Color, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, Shape, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from "three";
import { Assembly, randomStream, surface, type Point } from "./workshop-model";

const brass = "#dea35a";
const dark = "#382b24";
const forward: Point = [Math.PI / 2, 0, 0];

// Finished walnut. Bend the growth rings around the knots and layer the
// shorter dark pores over the figure. One bake shared by color and microrelief.
export function walnut() {
  const random = randomStream();
  const w = 1536, h = 768;
  const wood = surface(w, h, c => {
    const image = c.createImageData(w, h);
    const values = image.data;
    const grain = Float32Array.from({ length: 1800 }, () => (random() - .5) * 14);
    const { sin, cos } = Math;
    for (let y = 0; y < h; y++) {
      const wave = sin(y / 47) * 4, blend = cos(y / 66) * 3;
      for (let x = 0; x < w; x++) {
        const dx = (x - 1120) / 164, dy = (y - 688) / 26;
        const knot = 1 / (1 + dx * dx + dy * dy);
        const u = y + sin(x / 130 + y / 67) * wave + cos(x / 79 + y / 42) * blend - 60 * knot * dy;
        const v = u + sin(u / 24) * 11 + 3 * sin(u / 17 + x / 282);
        const seam = .5 + .5 * cos(v * .36 + 2 * sin(v / 7));
        const rays = grain[128 + Math.floor(u * 2)] + 3 * sin(u * 1.24 + sin(x / 118));
        const level = sin(u / 62 + x / 410) * 6 + 9 * sin(v / 17) - 17 * seam ** 5
          + rays - 41 * knot ** 3 + 20 * (random() - .5);
        const i = 4 * (y * w + x);
        values[i] = 178 + level;
        values[i + 1] = 125 + level;
        values[i + 2] = 86 + level * .84;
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
  });
  wood.wrapS = RepeatWrapping;
  wood.repeat.set(2.6, 1);
  wood.offset.x = -.8;
  return new MeshPhysicalMaterial({
    map: wood, roughness: .64, bumpMap: wood, bumpScale: .00023,
    clearcoat: .14, clearcoatRoughness: .54, envMapIntensity: .33,
  });
}

// The two leaves of the bench part as Alex turns towards the reader.
// Map the grain in bench space so the figuring crosses the join.
export function desktop(a: Assembly, left: boolean, finish: MeshPhysicalMaterial) {
  const outline = new Shape();
  if (left) {
    outline.moveTo(-1500, 370);
    outline.lineTo(-293, 370);
    outline.lineTo(-293, -128);
    outline.bezierCurveTo(-293, -190, -195, -144, -195, -200);
    outline.lineTo(-195, -315);
    outline.bezierCurveTo(-195, -423, 173, -447, 173, -510);
    outline.lineTo(-1500, -510);
  } else {
    // A curved return supports the forearm while leaving a sweep for the knee.
    outline.moveTo(180, 370);
    outline.lineTo(180, -77);
    outline.quadraticCurveTo(180, -168, 89, -168);
    outline.lineTo(-80, -168);
    outline.quadraticCurveTo(-185, -168, -185, -226);
    outline.lineTo(-185, -315);
    outline.bezierCurveTo(-185, -412, 183, -436, 183, -510);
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

export function room(a: Assembly) {
  // Bright plaster with indirect light falling away towards the table.
  const plaster = surface(1024, 512, c => {
    const light = c.createRadialGradient(360, 232, 24, 360, 232, 430);
    light.addColorStop(0, "#fff0e5");
    light.addColorStop(.45, "#f4d9c4");
    light.addColorStop(.84, "#debfab");
    light.addColorStop(1, "#b18a70");
    c.fillStyle = light;
    c.fillRect(0, 0, 1024, 512);
    const shade = c.createLinearGradient(0, 276, 0, 377);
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
  a.add(new PlaneGeometry(3400, 1700), [0, 575, -380], "#fff", new MeshBasicMaterial({ map: plaster }));
}

export function cuttingMat(a: Assembly) {
  a.box([0, 297, 236], [565, 3, 226], "#302727", 1);
  const cutting = surface(768, 512, c => {
    c.fillStyle = "#46444b";
    c.fillRect(0, 0, 768, 512);
    c.strokeStyle = "#d0baa664";
    for (let i = 0; i <= 36; i++) {
      c.lineWidth = i % 4 ? .8 : 1.7;
      c.strokeRect(6 + i * 21, 4, 0, 504);
      if (i <= 14) c.strokeRect(6, 4 + i * 35, 756, 0);
    }
    for (let i = 0; i < 144; i++) c.strokeRect(6 + i * 5.25, 507, 0, i % 2 ? -4 : -8);
    c.lineWidth = 2;
    c.strokeRect(4, 3, 760, 505);
  });
  a.add(new PlaneGeometry(562, 224), [0, 298.55, 236], "#fff", new MeshStandardMaterial({ map: cutting }), [-Math.PI / 2, 0, 0]);
}

function mount(a: Assembly) {
  const random = randomStream();
  const cork = surface(512, 384, c => {
    c.fillStyle = "#b6773e";
    c.fillRect(0, 0, 512, 384);
    const flakes = ["#6230174f", "#ffd99887", "#e5a85f91", "#7138198f"];
    for (let i = 0; i < 29500; i++) {
      c.fillStyle = flakes[i % 4];
      c.fillRect(random() * 512, random() * 384, random() * 4, random() * 4);
    }
    const g = c.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, "#582211a8");
    g.addColorStop(.22, "#58221100");
    g.addColorStop(1, "#58221118");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 384);
    // Bake soft pinboard shadows for the paper cutouts onto the cork.
    c.shadowColor = "#491b07ab";
    c.shadowBlur = 8;
    c.shadowOffsetY = 6;
    c.fillStyle = "#704019";
    for (const [x, y, angle, width, height] of [
      [-99, 66, .03, 226, 171], [106, 60, -.025, 160, 176], [-147, -87, .135, 132, 108],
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
    a.ball([x, y, z], 6, color);
    a.cylinder([x, y, z - 1], 7, 1, "#63350f", "metal", forward);
  }
  a.at([-99, 66, 17], [0, 0, .03], () => {
    a.box([0, 0, 0], [229, 174, 2], "#f4dec0", 1);
    a.label([0, 0, 1.2], [227, 172], [454, 344], c => {
      c.fillStyle = "#e2c6ab";
      c.fillRect(0, 0, 454, 344);
      for (let i = 0; i < 7000; i++) {
        c.fillStyle = random() < .48 ? "#66453814" : "#fffaf127";
        c.fillRect(random() * 454, random() * 344, random() * 7, 2);
      }
      c.fillStyle = "#241a18";
      c.font = "bold 91px Arial";
      c.fillText("AceDZN", 40, 121);
      c.font = "bold 51px Arial";
      ["3D", "Engineering", "Lab"].forEach((s, i) => c.fillText(s, 42, 174 + i * 50));
      c.fillRect(45, 296, 57, 6);
    });
    for (const x of [-105, 105]) for (const y of [-78, 78]) pin(x, y, 3);
  });
  a.at([106, 60, 16], [0, 0, -.025], () => {
    a.label([0, 0, 1], [162, 179], [324, 358], c => {
      c.fillStyle = "#edceb4";
      c.fillRect(0, 0, 324, 358);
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
      c.lineWidth = 3;
      cube(163, 181, 110);
      cube(163, 181, 93);
      cube(163, 181, 56);
      c.setLineDash([6, 5]);
      cube(163, 181, -110);
    });
    pin(-71, 80, 3);
    pin(71, 80, 3);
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
    pin(49, 47, 4, "#a162bb");
  });
  a.at([10, -72, 22], [-.13, 0, -.105], () => {
    a.label([0, 0, 0], [87, 82], [174, 164], c => {
      c.fillStyle = "#ffbc48";
      c.fillRect(0, 0, 174, 164);
      c.strokeStyle = "#28190e";
      c.lineWidth = 6;
      c.stroke(new Path2D("M75 107C75 88 55 86 55 66 C55 25 116 25 116 66 C116 86 96 88 96 107ZM73 115H98M76 122H94M80 129H90M86 107L81 76 92 76 86 107"));
      for (let i = -3; i < 4; i++) {
        c.strokeRect(86 + 45 * Math.sin(i * .54), 65 - 45 * Math.cos(i * .54), 10 * Math.sin(i * .54), -10 * Math.cos(i * .54));
      }
    });
    pin(-1, 37, 1);
  });
  a.at([126, -48, 24], [-.18, 0, .06], () => {
    a.label([0, 0, 0], [75, 87], [150, 174], c => {
      c.fillStyle = "#ffdf7c";
      c.fillRect(0, 0, 150, 174);
      c.strokeStyle = "#28190e";
      c.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        c.translate(0, 43);
        c.strokeRect(22, -10, 22, 22);
        c.stroke(new Path2D("M26 0L37 8 57 -21 M60 6H126"));
      }
    });
    pin(2, 40, 1, "#dc382e");
  });
}

function badge(a: Assembly) {
  a.box([0, 116, 0], [21, 196, 6], "#223973", 2);
  a.add(new TorusGeometry(12, 3, 8, 24), [0, 21, 3], brass, "metal");
  a.box([0, -79, 0], [90, 172, 10], dark, 5, "silk");
  a.box([0, 7, 6], [16, 19, 8], brass, 2, "metal");
  for (const x of [-36, 36]) a.ball([x, -2, 6], 3.4, brass);
  a.label([0, -85, 6], [80, 142], [160, 222], c => {
    c.fillStyle = "#fbead3";
    c.fillRect(0, 0, 160, 222);
    c.fillStyle = "#201916";
    c.font = "900 30px Arial";
    c.fillText("AceDZN", 18, 31);
    c.font = "bold 18px Arial";
    c.fillText("Alex", 17, 150);
    c.fillText("Sindalovsky", 17, 170);
    c.beginPath();
    c.arc(78, 81, 34, 0, Math.PI * 2);
    c.fill();
    c.fill(new Path2D("M48 61Q79 46 108 61L121 84Q78 64 35 84Z M57 100L78 130 100 100Z"));
    c.fillStyle = "#fbead3";
    c.fill(new Path2D("M54 81Q78 72 102 81Q100 108 78 113Q55 108 54 81Z"));
    c.fillRect(66, 60, 5, 6);
    c.fillRect(83, 57, 4, 5);
    c.fillRect(92, 66, 5, 5);
    c.strokeStyle = "#201916";
    c.lineWidth = 4;
    c.stroke(new Path2D("M63 85H71M85 85H94 M56 96Q60 103 78 95Q96 103 101 96"));
    c.fillStyle = "#221916";
    for (let i = 17; i < 141; i += 4) c.fillRect(i, 187, i % 5 ? 1.8 : 3, 22);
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
    const taper = Math.sqrt(Math.max(0, Math.sin(Math.PI * v))) * (1.9 - 1.83 * v);
    const p = stem.clone().lerp(end, v)
      .addScaledVector(side, width * u * taper)
      .addScaledVector(axis, -width * taper * span * .48 * (1 - v))
      .addScaledVector(normal, width * taper * (.62 - .56 * span ** 2 + .19 * span + .28 * u * (v - .5)));
    p.y += width * .58 * Math.sin(v * Math.PI);
    pos.setXYZ(i, p.x, p.y, p.z);
    const gain = (.78 + v * .63) * (1 - span * .15);
    colors.push(color.r * gain, color.g * gain, color.b * gain);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  a.add(geometry, [0, 0, 0], "#fff", surface);
}

export function pothos(a: Assembly, trailing: boolean, backlit = false) {
  const random = randomStream();
  const green = backlit
    ? ["#98ab21", "#b7b514", "#678c1e", "#86a00f", "#a4ba28"]
    : ["#617611", "#797710", "#415a15", "#52630b", "#7a8b1d"];
  const veins = surface(96, 160, c => {
    c.fillStyle = "#e4e6c0";
    c.fillRect(0, 0, 96, 160);
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        c.strokeStyle = "#fffed493";
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(48, i * 20);
        c.quadraticCurveTo(48 + sign * 38, i * 20 + 4, 48 + sign * 48, i * 20 + 35);
        c.stroke();
      }
    }
    c.fillStyle = "#ffffdf";
    c.fillRect(46, 0, 4, 160);
  });
  const blade = new MeshStandardMaterial({
    map: veins, roughness: .47, vertexColors: true, side: DoubleSide,
    emissive: backlit ? "#4b5606" : "#000",
  });
  a.cylinder([0, 34, 0], 47, 68, "#a2613f", "silk", undefined, 32);
  a.cylinder([0, 63, 0], 50, 14, "#c98158", "matte");
  a.cylinder([0, 70, 0], 46, 2, "#361c0d");
  for (let i = 0; i < 7; i++) {
    const path = [new Vector3(0, 69, 0)];
    const angle = i * 2.4;
    const height = 68 + random() * 63;
    const radius = 46 + random() * 34;
    const down = trailing && i < 4;
    const n = down ? [5, 7, 12, 9][i] : 4;
    if (down) path.push(new Vector3(-43, 89, 50));
    for (let j = 0; j < n; j++) {
      const phase = angle + j * .82;
      const end = down
        ? new Vector3(-52 - i * 38 - j * 6 + Math.cos(phase) * 23, 64 - j * (23 + i * 3), 90 + i * 15 + 23 * Math.sin(phase))
        : new Vector3(radius * Math.cos(angle) * (j + 1) / 3, 69 + height * (j + 1) / 4, radius * Math.sin(angle) * (j + 1) / 3);
      path.push(end);
      const sign = j % 2 ? -1 : 1;
      const tip = end.clone().add(new Vector3(sign * (14 + random() * 27), -15 - random() * 37, 9 + random() * 24));
      leaf(a, blade, end, tip, (down ? 10 : 13) + random() * 6, green[(i + j) % 5], random() * 1.7 - .85);
    }
    a.add(new TubeGeometry(new CatmullRomCurve3(path), n * 4, 1.25, 5), [0, 0, 0], green[i % 5]);
  }
}

function taskLight(a: Assembly) {
  a.at([-10, -3, 0], [-.013, 0, -.035], () => lampHead(a));
}

function lampHead(a: Assembly) {
  const shade = [[22, 88], [29, 85], [40, 74], [52, 54], [62, 27], [68, 0], [67, -3], [64, 0], [63, 7]];
  const profile = shade.map(([r, y]) => new Vector2(r, y)).reverse();
  a.add(new LatheGeometry(profile, 48), [0, 0, 0], "#302625", "silk");
  a.add(new TorusGeometry(67, 2, 8, 48), [0, -1, 0], brass, "metal", forward);
  a.cylinder([0, 108, 0], 22, 42, brass, "metal");
  a.cylinder([0, 132, 0], 17, 10, dark, "silk");
  for (const y of [90, 96, 126]) {
    a.add(new TorusGeometry(22, 1.8, 8, 36), [0, y, 0], "#fec279", "metal", forward);
  }
  a.bar([16, 110, 0], [42, 110, 0], 10, brass, "metal");
  for (const sign of [-1, 1]) {
    a.bar([32, 110 + 8 * sign, 1], [222, 64 + 8 * sign, -12], 5, dark, "silk");
    a.bar([222, 64 + 8 * sign, -12], [400, -122 + 8 * sign, -115], 5, dark, "silk");
  }
  a.cylinder([35, 110, 0], 19, 31, dark, "silk", forward);
  a.cylinder([35, 110, 17], 14, 12, brass, "metal", forward);
  a.cylinder([35, 110, 25], 8.2, 5, "#995223", "metal", forward);
  a.cylinder([35, 110, 28], 6.7, 2, "#ecd09f", "metal", forward);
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
  a.cylinder([400, -133, -115], 18, 19, brass, "metal");
  a.bar([400, -133, -115], [496, -207, -252], 9, dark, "silk");
  a.cylinder([496, -207, -252], 32, 13, brass, "metal", forward);
  const reflector = new LatheGeometry([new Vector2(64, 0), new Vector2(56, 11), new Vector2(28, 29), new Vector2(0, 30)].reverse(), 48);
  const colors = [];
  for (let i = 0; i < reflector.getAttribute("position").count; i++) {
    const t = reflector.getAttribute("position").getY(i) / 29;
    colors.push(1.35, .65 + t, .26 + .67 * t);
  }
  reflector.setAttribute("color", new Float32BufferAttribute(colors, 3));
  a.add(reflector, [0, 0, 0], "#fff", "bulb");
  a.ball([0, 19, 0], 34, "#fffef6", new MeshBasicMaterial({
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
  a.add(new PlaneGeometry(190, 95), [0, -14, 39], "#fff", new MeshBasicMaterial({
    map: glow, color: new Color(.8, .76, .68), blending: AdditiveBlending, depthWrite: false, transparent: true,
  }));
}

export function wallFurniture(a: Assembly) {
  const falloff = surface(512, 512, c => {
    c.shadowColor = "#531f09e0";
    c.shadowOffsetY = 10;
    c.shadowBlur = 16;
    c.fillRect(73, 101, 368, 309);

    c.fillRect(453, 207, 53, 113);
  });
  a.add(new PlaneGeometry(710, 645), [540, 566, -377], "#fff", new MeshBasicMaterial({
    transparent: true, depthWrite: false, map: falloff, color: "#8e5a40", opacity: .7,
  }), [0, 0, .04]);
  a.at([540, 566, -349], [0, -.04, .041], () => mount(a));
  a.at([816, 653, -320], [0, -.08, -.04], () => badge(a));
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
  a.at([422, 848, -291], [0, 0, 0], () => pothos(a, true));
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
}

export function deskLamp(a: Assembly) {
  a.at([552, 759, -118], [-.1, 0, -.26], () => taskLight(a));
}

export function chair(a: Assembly) {
  const random = randomStream();
  const hide = surface(384, 256, c => {
    c.fillStyle = "#30292a";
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
  const leather = new MeshStandardMaterial({ map: hide, bumpMap: hide, bumpScale: .0007, roughness: .56 });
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
    cushion.computeVertexNormals();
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
  a.at([0, 322, -208], [-.11, 0, 0], () => pad(392, 266, 51, 26, 27));
  a.at([0, 544, -197], [-.16, 0, 0], () => pad(243, 102, 38, 14, 17));
  for (const x of [-84, 84]) a.cylinder([x, 482, -171], 8, 47, "#8d7764", "metal");
}
