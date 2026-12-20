import { MeshPhysicalMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry } from "three";
import type { Assembly } from "./workshop-model";
import { aerial, brass, espresso, front, graphite, screw } from "./signal-props";

export function housing(a: Assembly, phone: boolean) {
  const shell = phone ? "#dec7ad" : "#846f62";
  a.shadow(0, 0, 702, 313, 1);
  for (const x of [-201, -100, 0, 100, 201]) {
    a.shadow(x, 9, 220, 304, 1);
    if (Math.abs(x) === 201) for (const z of [-60, 60]) a.cylinder([x, 11, z], 17, 21, graphite, "silk");
  }
  a.box([0, 141, -9], [486, 256, 190], shell, 23, "silk");
  a.box([0, 141, 35], [487, 257, 4], "#49352c", 2, "metal");
  for (const sign of [-1, 1]) {
    a.box([sign * 239, 143, 72], [6, 223, 9], "#ad8a72", 2, "metal");
    for (let i = 0; i < 3; i++) a.box([185 + i * 10, 269, -20], [5, 1, 61], graphite, .5, "silk");
  }
  a.box([0, 141, 44], [486, 256, 3], brass, 1, "metal");
  a.box([0, 139, 88], [477, 242, 61], shell, 20, "metal", [-.127, 0, 0]);
  for (let i = 0; i < 12; i++) a.box([243, 66 + i * 12, -29], [2, 6, 95], "#180f0e", 1, "silk");
  for (const x of [-222, 222]) for (const y of [43, 241]) screw(a, x, y, 119 - .127 * (y - 139), 6);
  if (phone) {
    a.box([0, 409, -6], [393, 320, 62], shell, 18, "silk", [-.12, 0, 0]);
    for (const side of [-1, 1]) a.bar([180 * side, 274, 5], [207 * side, 274, 5], 19, brass, "metal");
    a.box([0, 167, 116], [436, 167, 12], espresso, 6, "silk", [-.127, 0, 0]);
    a.label([-85, 61, 132], [183, 42], [366, 84], c => {
      c.fillStyle = graphite; c.font = "bold 38px Arial"; c.fillText("Alex Sindalovsky", 6, 44, 342);
      c.font = "bold 18px Arial"; c.fillText("3D   ENGINEERING   LAB", 8, 76);
    }, [-.127, 0, 0]);
  } else aerial(a, 169, 268, 0, false);
  for (let i = 0; i < 3; i++) a.box([24 + 10 * i, 61, 130], [4, 20, 4], "#190d09", 2, "silk");
}

export function display(a: Assembly, email: string, phone: boolean) {
  a.box([0, 0, 0], [260, 141, 21], "#b1977f", 9, "metal");
  a.box([0, 0, 3], [255, 137, 18], "#1c1615", 8, "silk");
  a.box([0, 0, 8], [245, 124, 12], "#131910", 6, "silk");
  a.label([0, 0, 14.1], [239, 120], [717, 360], c => {
    const glow = c.createRadialGradient(360, 167, 8, 360, 167, 390);
    glow.addColorStop(0, phone ? "#32304c" : "#343816");
    glow.addColorStop(1, "#08090a");
    c.fillStyle = glow; c.fillRect(0, 0, 717, 360);
    c.lineWidth = 4; c.strokeStyle = c.fillStyle = "#fff4cc";
    c.stroke(new Path2D("M36 81V36H81M636 36H681V81M36 279V324H81M636 324H681V279"));
    c.shadowColor = phone ? "#6746ff" : "#e8d478"; c.shadowBlur = 15;
    c.stroke(new Path2D("M317 38h84v55h-84zM317 38l42 33 42 -33"));
    c.font = "bold 71px Arial"; c.textAlign = "center";
    c.fillText(email, 358, 183, 635);
    c.shadowBlur = 0; c.fillStyle = phone ? "#4136fe" : "#ffe1ba";
    c.beginPath(); c.roundRect(123, 231, 471, 93, 24); c.fill();
    c.font = "bold 55px Arial"; c.fillStyle = c.strokeStyle = phone ? "white" : "#18110f";
    c.fillText("Copy", 392, 295);
    c.stroke(new Path2D("M246 279v-26h35M261 269h37v35h-37z"));
    c.fillStyle = "#0000001a";
    for (let y = 0; y < 360; y += 7) c.fillRect(0, y, 717, 2);
  }, undefined, true);
}

export function base(a: Assembly) {
  a.box([0, 0, 0], [143, 143, 21], "#33281e", 10, "silk");
  a.box([0, 0, 9], [137, 137, 12], "#cf9967", 6, "metal");
  a.box([0, 0, 14], [133, 133, 4], "#f2dabb", 2, "silk");
  for (const x of [-59, 59]) for (const y of [-59, 59]) screw(a, x, y, 17, 4);
  a.label([0, -42, 16.1], [101, 33], [303, 99], c => {
    c.textAlign = "center"; c.font = "900 46px Arial"; c.fillStyle = "#1c1510";
    c.fillText("DO NOT PUSH", 151, 45, 299); c.fillText("(PROD)", 151, 89);
  });
  a.cylinder([0, 20, 20], 46, 15, "#231e19", "silk", front);
  a.cylinder([0, 20, 28], 40, 3, espresso, "metal", front);
  a.bar([-48, 84, 14], [48, 84, 14], 10, brass, "metal");
  for (const x of [-36, 36]) a.box([x, 74, 15], [17, 32, 17], brass, 4, "metal");
}

export function keycap(a: Assembly) {
  a.cylinder([0, 0, 0], 35, 16, "#ae0714", "silk", front);
  const enamel = new MeshPhysicalMaterial({
    color: "#d7080b", roughness: .24, metalness: .19, clearcoat: .94, clearcoatRoughness: .12,
  });
  a.cylinder([0, 0, 10], 31, 9, "#d0000a", enamel, front, 35);
  const crown = a.add(new SphereGeometry(32, 40, 20), [0, 0, 13], "#ed0813", enamel);
  crown.scale.z = .21;
  a.add(new TorusGeometry(31, 1.4, 8, 40), [0, 0, 13], "#e43c38", "silk");
}

export function guard(a: Assembly) {
  const acrylic = new MeshStandardMaterial({ color: "#ffe7d1", roughness: .15, transparent: true, opacity: .23, depthWrite: false });
  a.box([0, -61, 54], [127, 132, 5], "white", 2, acrylic);
  a.box([0, -128, 33], [125, 4, 44], "white", 2, acrylic);
  for (const x of [-60, 60]) {
    a.box([x, -60, 32], [5, 130, 48], "white", 2, acrylic);
    a.bar([x, 0, 55], [x, -125, 55], 1, "#f1dfce", "metal");
    a.box([x * .68, 0, 23], [19, 17, 54], brass, 4, "metal");
  }
  a.bar([-60, -125, 55], [60, -125, 55], 1.4, "#f1dfce", "metal");
  a.bar([-60, -125, 13], [60, -125, 13], 1.6, "#f1dfce", "metal");
  for (const x of [-60, 60]) a.bar([x, -125, 55], [x, -125, 13], 1.7, "#f1dfce", "metal");
}

export function selector(a: Assembly) {
  a.box([0, 0, 0], [157, 38, 11], "#302522", 5, "silk");
  a.cylinder([0, 0, 9], 17, 9, brass, "metal", front);
  a.cylinder([0, 0, 14], 13, 9, espresso, "metal", front);
  a.label([-35, 0, 6], [210, 21], [420, 42], c => {
    c.fillStyle = "#fff2e1"; c.font = "bold 23px Arial"; c.fillText("AGENTS", 3, 30);
    c.font = "32px Arial"; c.fillText("x1", 165, 33); c.fillText("x4", 355, 33);
  });
}

export function phoneSelector(a: Assembly) {
  a.label([0, 32, 6], [114, 20], [228, 40], c => {
    c.fillStyle = "#fff4dc"; c.font = "bold 25px Arial"; c.fillText("A G E N T S", 24, 30);
  });
  a.box([0, -7, 0], [156, 50, 14], "#ecd3b4", 6, "silk");
  // The actual selection lamp on the portrait is drawn by the touch control.
  a.label([0, -7, 12], [140, 42], [280, 84], c => {
    c.fillStyle = "#211717"; c.font = "bold 52px Arial";
    c.fillText("x1", 45, 63); c.fillText("x4", 180, 63);
  });
}

export function strapLoop(a: Assembly) {
  const strap = a.add(new TorusGeometry(89, 6, 8, 64), [-53, 15, -95], "#292120", "silk", front);
  strap.scale.set(1.53, .49, 2.7);
  for (const [i, tint] of ["#48b499", "#8527ad", "#ef9a10"].entries()) {
    a.box([-140 - 12 * i, 16, -57 - 5 * i], [11, 24, 8], tint, 1, "matte", [0, -.4, .31]);
  }
  a.bar([48, 16, -68], [40, 66, -42], 5, brass, "metal");
}

export function pass(a: Assembly) {
  let paintPortrait: ((image: HTMLImageElement) => void) | undefined;
  a.at([44, 34, 0], [-.925, -.095, .078], () => {
    a.box([0, 0, 0], [203, 92, 8], "#bc987d", 4, "metal");
    a.box([0, 0, 3], [195, 85, 5], "#e4ccac", 2);
    a.box([0, 40, 6], [43, 9, 2], graphite, 1, "silk");
    a.add(new TorusGeometry(10, 3.5, 10, 32), [0, 50, 0], brass, "metal", [0, 1.4, 0]);
    a.box([0, 49, 9], [20, 22, 5], brass, 2, "metal");
    a.label([0, 0, 6], [186, 76], [465, 190], c => {
      c.fillStyle = "#ffe9cc"; c.fillRect(0, 0, 465, 190);
      c.font = "bold 39px Arial"; c.fillStyle = graphite;
      c.fillText("ALEX", 142, 50); c.fillText("SINDALOVSKY", 142, 95, 306);
      c.fillStyle = "#b4977e"; c.fillRect(142, 115, 312, 2); c.fillStyle = graphite;
      c.font = "bold 32px Arial"; c.fillText("VP R&D", 142, 163);
      // Capture this rectangle in the shared print atlas while the
      // assembly is being drawn. Only Contact loads the portrait.
      const panel = c.getTransform();
      paintPortrait = image => {
        c.save();
        c.setTransform(panel);
        c.beginPath();
        c.roundRect(7, 10, 122, 170, 12);
        c.clip();
        c.fillStyle = "#e8c6a2";
        c.fillRect(7, 10, 122, 170);
        c.drawImage(image, image.width * .335, image.height * .032,
          image.width * .318, image.height * .49, 7, 10, 122, 170);
        c.restore();
      };
      ["#ae22cb", "#4044cb", "#139787"].forEach((color, i) => {
        c.fillStyle = color; c.fill(new Path2D("M19 " + (56 + 27 * i) + "l45 20 45 -20v20l-45 20 -45 -20z"));
        c.fill(new Path2D("M" + (321 + i * 43) + " 190l41 -46h45l-41 46z"));
      });
    });
  });
  return paintPortrait;
}
