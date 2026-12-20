import {
  AdditiveBlending, Color, CylinderGeometry, Float32BufferAttribute, LatheGeometry, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, RepeatWrapping, TorusGeometry, Vector2, Vector3,
} from "three";
import { Assembly, randomStream, surface, type Point } from "./workshop-model";

const brass = "#dea35a";
const dark = "#382b24";
const forward: Point = [Math.PI / 2, 0, 0];

function oakTexture() {
  const random = randomStream();
  return surface(1024, 512, c => {
    c.fillStyle = "#d7a06b";
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 1700; i++) {
      const y = random() * 524 - 6;
      const x = random() * 1300 - 400;
      const span = 8 + random() * 210;
      const ink = random() > .52 ? "255,225,182" : "111,49,17";
      const grain = c.createLinearGradient(x, 0, x + span, 0);
      grain.addColorStop(0, "rgba(0,0,0,0)");
      grain.addColorStop(.5, `rgba(${ink},${.08 + random() * .25})`);
      grain.addColorStop(1, "rgba(0,0,0,0)");
      c.strokeStyle = grain;
      c.lineWidth = .35 + 3.2 * random();
      c.beginPath();
      for (let u = x; u <= x + span; u += 8) {
        c.lineTo(u, y + Math.sin((u + y * .6) / 70) * 1.4 + Math.cos(y / 43 + u / 150) * 3.2 + random() * .35);
      }
      c.stroke();
    }
    // Follow the ripples of the growth rings and vary the pore density.
    const pixels = c.getImageData(0, 0, 1024, 512);
    const data = pixels.data;
    for (let y = 0; y < 512; y++) {
      const line = Math.sin(.022 * y + .036 * Math.sin(.077 * y));
      for (let x = 0; x < 1024; x++) {
        const grain = line * 6 + y + 2 * Math.sin(.019 * x + y * .024);
        const shift = line * 5 + Math.sin(.41 * grain) * 6 + (random() - .55) * 19;
        const i = (y * 1024 + x) * 4;
        data[i] += shift;
        data[i + 1] += shift;
        data[i + 2] += shift;
      }
    }
    c.putImageData(pixels, 0, 0);
  });
}

export function room(a: Assembly) {
  const wood = oakTexture();
  wood.wrapS = RepeatWrapping;
  wood.repeat.set(3, 1);
  const top = new MeshStandardMaterial({
    map: wood, roughness: .53, bumpMap: wood, bumpScale: .0009, color: "#fbeae2",
  });
  a.box([0, 270, 67], [3400, 50, 896], "#fff", 7, top);
  // Bright plaster with indirect light falling away towards the table.
  const plaster = surface(1024, 512, c => {
    const light = c.createRadialGradient(360, 232, 24, 360, 232, 430);
    light.addColorStop(0, "#fff6e9");
    light.addColorStop(.45, "#f5dfce");
    light.addColorStop(.84, "#debfab");
    light.addColorStop(1, "#b18a70");
    c.fillStyle = light;
    c.fillRect(0, 0, 1024, 512);
    const shade = c.createLinearGradient(0, 271, 0, 350);
    shade.addColorStop(0, "#70331c00");
    shade.addColorStop(1, "#70331c79");
    c.fillStyle = shade;
    c.fillRect(0, 271, 1024, 241);
    const random = randomStream();
    for (let i = 0; i < 20000; i++) {
      c.fillStyle = random() > .5 ? "#6f351204" : "#fff9f004";
      c.fillRect(random() * 1024, random() * 512, 1, 1);
    }
  });
  a.add(new PlaneGeometry(3400, 1700), [0, 575, -380], "#fff", new MeshBasicMaterial({ map: plaster }));
  a.box([0, 297, 158], [565, 3, 382], "#302727", 1);
  const cutting = surface(768, 512, c => {
    c.fillStyle = "#423d40";
    c.fillRect(0, 0, 768, 512);
    c.strokeStyle = "#d0baa664";
    for (let i = 0; i <= 36; i++) {
      c.lineWidth = i % 4 ? .8 : 1.7;
      c.strokeRect(6 + i * 21, 4, 0, 504);
      if (i <= 24) c.strokeRect(6, 4 + i * 21, 756, 0);
    }
    for (let i = 0; i < 144; i++) c.strokeRect(6 + i * 5.25, 507, 0, i % 2 ? -4 : -8);
    c.lineWidth = 2;
    c.strokeRect(4, 3, 760, 505);
  });
  a.add(new PlaneGeometry(562, 379), [0, 298.55, 158], "#fff", new MeshStandardMaterial({ map: cutting }), [-Math.PI / 2, 0, 0]);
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
      c.fillStyle = "#ffefd8";
      c.fillRect(0, 0, 454, 344);
      c.fillStyle = "#241a18";
      c.font = "900 88px Arial";
      c.fillText("AceDZN", 40, 121);
      c.font = "bold 45px Courier";
      ["3D", "Engineering", "Lab"].forEach((s, i) => c.fillText(s, 42, 174 + i * 50));
      c.fillRect(45, 296, 57, 6);
    });
    for (const x of [-105, 105]) for (const y of [-78, 78]) pin(x, y, 3);
  });
  a.at([106, 60, 16], [0, 0, -.025], () => {
    a.label([0, 0, 1], [162, 179], [324, 358], c => {
      c.fillStyle = "#ffe7c7";
      c.fillRect(0, 0, 324, 358);
      c.strokeStyle = "#a781617c";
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
      c.lineWidth = 2;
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
      sky.addColorStop(0, "#5074a9");
      sky.addColorStop(.55, "#ffc280");
      sky.addColorStop(1, "#393548");
      c.fillStyle = sky;
      c.fillRect(0, 0, 248, 178);
      c.fillStyle = "#fff8ca";
      c.beginPath();
      c.arc(62, 71, 19, 0, 2 * Math.PI);
      c.fill();
      c.fillStyle = "#383451";
      c.fill(new Path2D("M0 90L39 98 76 78 105 100 158 35 196 89 218 71 248 93V178H0Z"));
      c.fillStyle = "#fff4df";
      c.fill(new Path2D("M120 82L158 35 187 77 158 60 146 72 144 66Z"));
      c.fillStyle = "#ad7341";
      c.fill(new Path2D("M0 130L93 105 144 121 248 102V178H0Z"));
      c.fillStyle = "#2e3222";
      c.fill(new Path2D("M0 112L100 142 189 132 248 113V178H0Z"));
    });
    pin(49, 47, 4, "#a162bb");
  });
  a.at([10, -72, 22], [-.13, 0, -.105], () => {
    a.label([0, 0, 0], [87, 82], [174, 164], c => {
      c.fillStyle = "#ffbc48";
      c.fillRect(0, 0, 174, 164);
      c.strokeStyle = dark;
      c.lineWidth = 4;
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
      c.strokeStyle = dark;
      c.lineWidth = 3;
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
  const geometry = new PlaneGeometry(1, 1, 4, 8);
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
    const gain = (.52 + v * .62) * (u ? 1 : 1.52);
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
    const n = trailing && i < 3 ? [4, 5, 10][i] : 3;
    for (let j = 0; j < n; j++) {
      const down = trailing && i < 3;
      const end = down
        ? new Vector3(-79 + Math.cos(j * .75 + angle) * 37 - i * 61, 62 - j * (22 + i * 6), 78 + i * 25 + 23 * Math.sin(j))
        : new Vector3(radius * Math.cos(angle) * (j + 1) / 3, 69 + height * (j + 1) / 3, radius * Math.sin(angle) * (j + 1) / 3);
      a.bar(stem.toArray(), end.toArray(), 1.4, green[i % 5]);
      const sign = j % 2 ? -1 : 1;
      const tip = end.clone().add(new Vector3(sign * (22 + random() * 36), -20 - random() * 45, 12 + random() * 32));
      leaf(a, end, tip, 12 + random() * 10, green[(i + j) % 5], random() * 1.4 - .7);
      stem = end;
    }
  }
}

function taskLight(a: Assembly) {
  const shade = [[24, 68], [30, 65], [50, 46], [67, 15], [69, 0], [67, -3], [64, 0], [63, 7]];
  const profile = shade.map(([r, y]) => new Vector2(r, y)).reverse();
  a.add(new LatheGeometry(profile, 48), [0, 0, 0], "#302625", "silk");
  a.add(new TorusGeometry(67, 2, 8, 48), [0, -1, 0], brass, "metal", forward);
  a.cylinder([0, 83, 0], 21, 33, brass, "metal");
  a.cylinder([0, 104, 0], 17, 10, dark, "silk");
  for (const sign of [-1, 1]) {
    a.bar([30, 84 + 8 * sign, 1], [308, 44 + 8 * sign, -12], 5, dark, "silk");
    a.bar([308, 44 + 8 * sign, -12], [373, -122 + 8 * sign, -115], 5, dark, "silk");
  }
  a.cylinder([31, 85, 0], 19, 31, dark, "silk", forward);
  a.cylinder([31, 85, 17], 14, 12, brass, "metal", forward);
  a.cylinder([31, 85, 25], 8, 5, "#995223", "metal", forward);
  a.cylinder([308, 44, -11], 20, 33, brass, "metal", forward);
  a.cylinder([308, 44, 5], 12, 3, dark, "metal", forward);
  a.cylinder([308, 44, 8], 7, 4, brass, "metal", forward);
  a.cylinder([373, -133, -115], 18, 19, brass, "metal");
  a.cylinder([373, -157, -115], 11, 32, dark, "silk");
  a.add(new CylinderGeometry(64, 64, 2, 48), [0, 1, 0], "#ffe298", "bulb");
  a.add(new CylinderGeometry(56, 56, 2, 48), [0, .5, 0], "#fff4c6", "bulb");
  a.ball([0, 20, 0], 34, "#fffef6", "bulb");
  const glow = surface(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff7e2");
    g.addColorStop(.32, "#ffdc918b");
    g.addColorStop(.6, "#ffad4229");
    g.addColorStop(1, "#ffab4b00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  a.add(new PlaneGeometry(228, 118), [0, -23, 71], "#fff", new MeshBasicMaterial({
    map: glow, blending: AdditiveBlending, depthWrite: false, transparent: true,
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
  a.add(new PlaneGeometry(710, 645), [525, 566, -377], "#fff", new MeshBasicMaterial({
    transparent: true, depthWrite: false, map: falloff, color: "#8e5a40", opacity: .7,
  }), [0, 0, .04]);
  a.at([525, 566, -349], [0, -.04, .04], () => mount(a));
  a.at([816, 653, -320], [0, -.08, -.04], () => badge(a));
  a.box([815, 834, -292], [890, 24, 156], "#c48953", 4);
  a.box([815, 843, -216], [890, 3, 5], "#dead78", 1);
  for (const x of [444, 762, 1120]) {
    a.box([x, 779, -369], [15, 88, 10], dark, 2, "silk");
    a.bar([x, 757, -364], [x, 823, -265], 6, dark);
  }
  a.at([446, 848, -256], [0, 0, 0], () => pothos(a, true));
  a.at([1090, 846, -240], [0, 0, 0], () => pothos(a, true));
  const spines = ["#26262a", "#844b2b", "#aa845f", "#594e44", "#343030", "#423125", "#af997e"];
  let x = 509;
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
  a.at([552, 759, -118], [-.1, 0, -.26], () => taskLight(a));
}

export function chair(a: Assembly) {
  a.box([0, 421, -188], [377, 360, 98], "#3b2d27", 47, "silk", [-.13, 0, 0]);
  a.box([0, 492, -146], [341, 209, 56], "#45342e", 27, "silk", [-.13, 0, 0]);
  a.box([0, 551, -179], [283, 132, 95], "#50403a", 41, "silk");
  for (const sign of [-1, 1]) {
    a.box([sign * 192, 363, -109], [59, 226, 151], "#403631", 28, "silk", [-.26, 0, 0]);
  }
}
