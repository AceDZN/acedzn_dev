import {
  AdditiveBlending, Color, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, Shape, TorusGeometry, Vector2, Vector3,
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
        values[i] = 198 + level;
        values[i + 1] = 150 + level;
        values[i + 2] = 111 + level * .84;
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
    map: wood, roughness: .61, bumpMap: wood, bumpScale: .00035,
    clearcoat: .23, clearcoatRoughness: .53, envMapIntensity: .33,
  });
}

// The two leaves of the bench part as Alex turns towards the reader.
// Map the grain in bench space so the figuring crosses the join.
export function desktop(a: Assembly, left: boolean, finish: MeshPhysicalMaterial) {
  const outline = new Shape();
  if (left) {
    outline.moveTo(-1500, 370);
    outline.lineTo(-293, 370);
    outline.lineTo(-293, -78);
    outline.quadraticCurveTo(-293, -127, -244, -127);
    outline.lineTo(83, -127);
    outline.lineTo(83, -510);
    outline.lineTo(-1500, -510);
  } else {
    outline.moveTo(180, 370);
    outline.lineTo(180, -77);
    outline.quadraticCurveTo(180, -127, 130, -127);
    outline.lineTo(93, -127);
    outline.lineTo(93, -510);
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
    light.addColorStop(0, "#fff6e9");
    light.addColorStop(.45, "#f5dfce");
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
      c.fillStyle = "#f1e3d1";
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
      c.fillStyle = "#ffe7c7";
      c.fillRect(0, 0, 324, 358);
      c.strokeStyle = "#8c705eab";
      c.lineWidth = 1.7;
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
function leaf(a: Assembly, stem: Vector3, end: Vector3, width: number, tint: string, twist: number) {
  const geometry = new PlaneGeometry(1, 1, 6, 10);
  const pos = geometry.getAttribute("position");
  const axis = end.clone().sub(stem).normalize();
  const side = new Vector3(-axis.y, axis.x, 0).normalize().applyAxisAngle(axis, twist);
  const normal = side.clone().cross(axis);
  const color = new Color(tint);
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2, v = .5 - pos.getY(i);
    const taper = Math.pow(Math.max(0, Math.sin(Math.PI * v)), .65) * (1.54 - v);
    const p = stem.clone().lerp(end, v).addScaledVector(side, width * u * taper)
      .addScaledVector(normal, width * Math.abs(u) * taper * .37);
    p.y += width * Math.sin(v * Math.PI);
    pos.setXYZ(i, p.x, p.y, p.z);
    const gain = (.52 + v * .76) * (u ? 1 + .09 * Math.sin(27 * v - Math.abs(u) * 3) : 1.42);
    colors.push(color.r * gain, color.g * gain, color.b * gain);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  a.add(geometry, [0, 0, 0], "#fff", "silk");
}

export function pothos(a: Assembly, trailing: boolean) {
  const random = randomStream();
  const green = ["#4d6409", "#767410", "#384912", "#596c0f", "#738518"];
  a.cylinder([0, 34, 0], 47, 68, "#a2613f", "silk", undefined, 32);
  a.cylinder([0, 63, 0], 50, 14, "#c98158", "matte");
  a.cylinder([0, 70, 0], 46, 2, "#361c0d");
  for (let i = 0; i < 7; i++) {
    let stem = new Vector3(0, 69, 0);
    const angle = i * 2.4;
    const height = 58 + random() * 68;
    const radius = 55 + random() * 43;
    const n = trailing && i < 3 ? [4, 6, 10][i] : 4;
    for (let j = 0; j < n; j++) {
      const down = trailing && i < 3;
      const end = down
        ? new Vector3(-70 + Math.cos(j * .75 + angle) * 15 - i * 65, 63 - j * (21 + i * 6), 78 + i * 25 + 23 * Math.sin(j))
        : new Vector3(radius * Math.cos(angle) * (j + 1) / 3, 69 + height * (j + 1) / 4, radius * Math.sin(angle) * (j + 1) / 3);
      a.bar(stem.toArray(), end.toArray(), 1.1, green[i % 5]);
      const sign = j % 2 ? -1 : 1;
      const tip = end.clone().add(new Vector3(sign * (21 + random() * 26), -18 - random() * 38, 12 + random() * 24));
      leaf(a, end, tip, 10 + random() * 9, green[(i + j) % 5], random() * 1.4 - .7);
      stem = end;
    }
  }
}

function taskLight(a: Assembly) {
  a.at([0, -8, 0], [.1, 0, .024], () => lampHead(a));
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
  a.cylinder([35, 110, 25], 8, 5, "#995223", "metal", forward);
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
  a.bar([400, -133, -115], [440, -207, -252], 9, dark, "silk");
  a.cylinder([440, -207, -252], 32, 13, brass, "metal", forward);
  a.add(new CylinderGeometry(64, 64, 2, 48), [0, 1, 0], "#ffe298", "bulb");
  a.add(new CylinderGeometry(56, 56, 2, 48), [0, .5, 0], "#fff4c6", "bulb");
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
  a.add(new PlaneGeometry(190, 95), [0, -15, 71], "#fff", new MeshBasicMaterial({
    map: glow, color: new Color(1.7, 1.5, 1.28), blending: AdditiveBlending, depthWrite: false, transparent: true,
  }));
}

export function wallFurniture(a: Assembly) {
  const falloff = surface(512, 512, c => {
    c.shadowColor = "#531f09e0";
    c.shadowOffsetY = 10;
    c.shadowBlur = 16;
    c.fillRect(73, 101, 368, 309);
    c.fillRect(149, 36, 363, 7);
    c.fillRect(453, 207, 53, 113);
  });
  a.add(new PlaneGeometry(710, 645), [540, 566, -377], "#fff", new MeshBasicMaterial({
    transparent: true, depthWrite: false, map: falloff, color: "#8e5a40", opacity: .7,
  }), [0, 0, .04]);
  a.at([540, 566, -349], [0, -.04, .04], () => mount(a));
  a.at([816, 653, -320], [0, -.08, -.04], () => badge(a));
  a.box([815, 834, -292], [890, 24, 156], "#c48953", 4);
  a.box([815, 843, -216], [890, 3, 5], "#dead78", 1);
  for (const x of [444, 762, 1120]) {
    a.box([x, 779, -369], [15, 88, 10], dark, 2, "silk");
    a.bar([x, 757, -364], [x, 823, -265], 6, dark);
  }
  a.at([457, 848, -291], [0, 0, 0], () => pothos(a, true));
  a.at([1230, 846, -260], [0, 0, 0], () => pothos(a, true));
  const spines = ["#26262a", "#844b2b", "#aa845f", "#594e44", "#343030", "#423125", "#af997e"];
  let x = 528;
  for (let i = 0; i < 16; i++) {
    const w = 21 + i * 13 % 15;
    const h = 125 + i * 37 % 65;
    const d = 91 + i * 47 % 29;
    a.box([x + w / 2, 846 + h / 2, -290], [w, h, d], spines[i % 7], 2);
    for (const y of [860, 871, 906]) {
      a.box([x + w / 2, y, -290 + d / 2], [w * .65, 2, 1], brass, 0, "metal");
    }
    x += w + 1;
  }
}

export function deskLamp(a: Assembly) {
  a.at([552, 759, -118], [-.1, 0, -.26], () => taskLight(a));
}

export function chair(a: Assembly) {
  const random = randomStream();
  const hide = surface(256, 256, c => {
    c.fillStyle = "#3b3332";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 14000; i++) {
      c.fillStyle = i % 2 ? "#150b0959" : "#9a796433";
      c.fillRect(random() * 256, random() * 256, 1 + 2 * random(), 1 + 2 * random());
    }
  });
  const leather = new MeshStandardMaterial({ map: hide, bumpMap: hide, bumpScale: .003, roughness: .48 });
  a.box([0, 334, -179], [438, 290, 108], "#fff", 51, leather, [-.11, 0, 0]);
  a.box([0, 528, -184], [296, 159, 94], "#fff", 46, leather, [-.13, 0, 0]);
  a.box([0, 527, -154], [283, 148, 48], "#fff", 24, leather, [-.13, 0, 0]);
  for (const sign of [-1, 1]) {
    const seam: Point = [sign * 124, 527, -131];
    a.box(seam, [3, 105, 3], "#221b19", 1, "silk", [-.13, 0, 0]);
    for (let i = -7; i <= 7; i++) {
      a.box([seam[0] - sign * 4, 527 + i * 6, -130 - .79 * i], [1.1, 3.5, 1.2], "#896552");
    }
  }
}
