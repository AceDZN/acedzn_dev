import {
  BoxGeometry, CatmullRomCurve3, Color, CylinderGeometry, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Plane,
  PlaneGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry, type Material, type Raycaster, type Texture,
} from "three";
import { benchTop, enamel, liveCanvas, texture } from "./game-bench";
import type { Outing } from "./outing";
import { paintScope, type SignalLock } from "./signal-lock";
import { Assembly, workshopMaterials, type Point } from "./workshop-model";

const { damp, clamp, lerp, smoothstep, degToRad } = MathUtils;
const steel = "#c2b8ab", brass = "#c99a55", black = "#141211", cream = "#e9d9b8";
const front: Point = [Math.PI / 2, 0, 0];
const mono = "ui-monospace, Menlo, Consolas, monospace";

// The face of the receiver in millimetres, measured from the middle of its foot.
const face = 24, screen = { x: -108, y: 314, w: 316, h: 158 }, tape = { x: 0, y: 185, w: 560, h: 52 };
const dials = { pitch: { x: -196, y: 90 }, gain: { x: 196, y: 90 } }, power = { x: 0, y: 73 };
export type Control = "pitch" | "gain" | "scope" | "power";
const turned = (value: number) => degToRad(140 - value * 280);

function knob(own: <T extends { dispose(): void }>(item: T) => T) {
  const root = new Group();
  const add = (geometry: BufferGeometry, material: Material, z: number) => {
    const mesh = new Mesh(own(geometry), material);
    mesh.position.z = z;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  };
  // A skirt with an engraved scale turns behind the mark on the panel.
  const scale = own(texture(512, 512, c => {
    c.fillStyle = "#1b1917"; c.fillRect(0, 0, 512, 512);
    c.translate(256, 256); c.strokeStyle = c.fillStyle = cream; c.textAlign = "center"; c.font = `700 34px ${mono}`;
    for (let i = 0; i <= 50; i++) {
      c.save(); c.rotate(degToRad(-140 + i * 5.6)); c.lineWidth = i % 5 ? 2.5 : 5;
      c.beginPath(); c.moveTo(0, -250); c.lineTo(0, i % 5 ? -234 : -224); c.stroke();
      if (i % 5 === 0) c.fillText(String(i / 5), 0, -192);
      c.restore();
    }
  }));
  const disc = own(new CylinderGeometry(.06, .061, .006, 96).rotateX(Math.PI / 2));
  add(disc, own(new MeshStandardMaterial({ color: "#1b1917", roughness: .42 })), .003);
  // Lay the square print over the disc.
  const plate = new Mesh(own(new CylinderGeometry(.0595, .0595, .0004, 96, 1).rotateX(Math.PI / 2)), own(new MeshStandardMaterial({ map: scale, roughness: .45 })));
  const { position, uv } = plate.geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + position.getX(i) / .12, .5 + position.getY(i) / .12);
  plate.position.z = .0063;
  plate.receiveShadow = true;
  root.add(plate);
  // Fluted grip: eighteen finger grooves, a chamfer and a spun metal cap.
  const grip = new CylinderGeometry(.0385, .0415, .03, 216, 6).rotateX(Math.PI / 2), at = grip.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), r = Math.hypot(x, y);
    if (r < .02) continue;
    const groove = 1 - .055 * Math.max(0, Math.cos(Math.atan2(y, x) * 18)) ** 2;
    at.setXY(i, x * groove, y * groove);
  }
  grip.computeVertexNormals();
  add(grip, own(new MeshStandardMaterial({ color: "#211d1b", roughness: .34, envMapIntensity: 1.3 })), .021);
  const spun = own(texture(256, 256, c => {
    c.fillStyle = "#b9ada0"; c.fillRect(0, 0, 256, 256);
    for (let r = 2; r < 180; r += 1.4) { c.strokeStyle = r * 7.3 % 3 < 1.5 ? "#ffffff30" : "#3b302a38"; c.lineWidth = 1; c.beginPath(); c.arc(128, 128, r, 0, 7); c.stroke(); }
    for (let i = 0; i < 4; i++) { const g = c.createConicGradient(i * Math.PI / 2, 128, 128); g.addColorStop(0, "#ffffff66"); g.addColorStop(.09, "#ffffff00"); g.addColorStop(.91, "#ffffff00"); g.addColorStop(1, "#ffffff66"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
  }));
  add(new CylinderGeometry(.0305, .0325, .004, 72).rotateX(Math.PI / 2), own(new MeshStandardMaterial({ map: spun, metalness: .75, roughness: .3, envMapIntensity: 1.4 })), .037);
  const line = new Mesh(own(new BoxGeometry(.0034, .019, .003)), own(new MeshBasicMaterial({ color: "#ffb347", toneMapped: false })));
  line.position.set(0, .0275, .0378);
  root.add(line);
  return root;
}

// A communications receiver from a listening post, with its aerial, a desk
// microphone and a Morse key. Everything on it answers to the two knobs.
export function signalStage(game: SignalLock) {
  const root = new Group(), paints = workshopMaterials(), owned: { dispose(): void }[] = [];
  root.name = "signal-stage";
  root.position.y = benchTop;
  const own = <T extends { dispose(): void }>(item: T) => { owned.push(item); return item; };
  const builds: Group[] = [];
  const build = (parent: Group, add: (a: Assembly) => void) => { const a = new Assembly(paints); add(a); const g = a.build(); parent.add(g); builds.push(g); return g; };
  // Hammered paint outside, black crackle on the panel. Looked after, so no chips.
  const paint = (color: string, seed: number, roughness: number) => {
    const material = own(enamel(color, seed));
    material.map!.dispose();
    own(material.bumpMap!);
    return Object.assign(material, { map: null, color: new Color(color), roughness });
  };
  const shell = paint("#46574b", 3, .4), plate = paint("#24221f", 8, .55);
  const he = game.he;

  const word = (a: Assembly, x: number, y: number, w: number, text: string, size = 30) => a.label([x, y, face + .8], [w, 14], [w * 3, 42], c => {
    c.fillStyle = cream; c.font = `800 ${size}px ui-sans-serif, system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, w * 1.5, 22);
  });
  const screwHead = (a: Assembly, x: number, y: number, turn: number) => { a.cylinder([x, y, face + 1], 6, 4, steel, "metal", front); a.box([x, y, face + 3.2], [9, 1.5, .6], "#2b211b", 0, "metal", [0, 0, turn]); };
  const frame = (a: Assembly, { x, y, w, h }: typeof screen, rim: number, deep: number) => {
    for (const s of [-1, 1]) {
      a.box([x + s * (w + rim) / 2, y, face + deep / 2], [rim, h + rim * 2, deep], black, 3, "silk");
      a.box([x, y + s * (h + rim) / 2, face + deep / 2], [w + rim * 2, rim, deep], black, 3, "silk");
    }
  };
  build(root, a => {
    a.shadow(0, -90, 800, 470, 1);
    a.box([0, 226, -112], [668, 424, 262], "white", 12, shell);
    a.box([0, 226, 19], [636, 396, 9], "white", 3, plate);
    for (const x of [-260, 260]) for (const z of [-200, -10]) a.cylinder([x, 7, z], 20, 14, black, "matte", undefined, 24);
    // Louvres on the lid and the sides
    for (let i = 0; i < 13; i++) a.box([-216 + i * 36, 438.4, -120], [20, 2, 150], "#12100f", .8);
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) a.box([s * 334.2, 170 + i * 20, -120], [2, 8, 150], "#12100f", .8);
    // Rack handles
    for (const s of [-1, 1]) {
      a.bar([s * 298, 172, 58], [s * 298, 372, 58], 7, steel, "metal");
      for (const y of [172, 372]) { a.bar([s * 298, y, 18], [s * 298, y, 58], 7, steel, "metal"); a.ball([s * 298, y, 58], 7, steel); a.cylinder([s * 298, y, face + 1], 13, 5, steel, "metal", front); }
    }
    for (const x of [-304, 304]) for (const y of [40, 412]) screwHead(a, x, y, x * y);
    frame(a, screen, 14, 16);
    frame(a, tape, 9, 11);
    // Meter housing and loudspeaker
    frame(a, { x: 170, y: 350, w: 168, h: 92 }, 10, 12);
    a.box([170, 262, face - 1], [184, 50, 4], "#0b0a09", 2);
    for (let i = 0; i < 8; i++) a.box([170, 241 + i * 6, face + 3], [184, 2.6, 7], steel, 1, "metal", [.5, 0, 0]);
    for (const x of [74, 266]) a.box([x, 262, face + 3], [8, 58, 8], black, 2, "silk");
    // Lamp sockets, switch plate and index marks over the dials
    for (let i = 0; i < 5; i++) {
      a.cylinder([-88 + i * 44, 130, face + 2], 12, 6, steel, "metal", front);
      a.label([-88 + i * 44, 108, face + .8], [20, 13], [40, 26], c => { c.fillStyle = cream; c.font = `800 24px ${mono}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(i + 1), 20, 14); });
    }
    a.box([power.x, power.y, face + 1.5], [46, 50, 4], steel, 2, "metal");
    a.cylinder([power.x, power.y, face + 6], 13, 8, steel, "metal", front, 15);
    for (const { x, y } of Object.values(dials)) a.box([x, y + 66, face + 1], [3, 9, 2], "#ff9d2e", .5);
    word(a, -86, 40, 100, he ? "תדר" : "FREQUENCY"); word(a, 86, 40, 100, he ? "עוצמה" : "STRENGTH"); word(a, 0, 38, 60, he ? "הפעלה" : "POWER");
    a.label([-108, 415.5, face + .8], [260, 13], [780, 39], c => { c.fillStyle = "#c9b48e"; c.font = "700 26px ui-sans-serif, system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ACEDZN LAB  ·  RECEIVER R-1337", 390, 21); });
  });

  // Desk microphone
  build(root, a => a.at([-458, 0, 96], [0, .5, 0], () => {
    a.shadow(0, 0, 200, 190, 1);
    a.add(new LatheGeometry([[0, 0], [62, 0], [64, 4], [60, 14], [26, 24], [13, 34], [11, 40]].map(([x, y]) => new Vector2(x, y)), 48), [0, 0, 0], "#24201e", "silk");
    a.add(new TorusGeometry(61, 1.8, 8, 64), [0, 11, 0], brass, "metal", front);
    a.bar([0, 36, 0], [0, 156, 0], 6, steel, "metal");
    a.box([0, 25, 46], [26, 8, 16], "#a62d18", 3, "silk", [.32, 0, 0]);
    a.at([0, 196, 4], [-.24, 0, 0], () => {
      a.box([0, 0, 0], [74, 92, 44], steel, 20, "metal");
      for (let i = 0; i < 7; i++) a.box([0, -30 + i * 10, 0], [77, 4.4, 47], i === 3 ? brass : "#2a2523", 2, i === 3 ? "metal" : "silk");
      a.box([0, 0, 0], [9, 95, 48], steel, 4, "metal"); a.cylinder([0, -47, 0], 12, 14, black, "silk");
    });
  }));
  // Morse key on a walnut coloured block
  build(root, a => a.at([430, 0, 172], [0, -.35, 0], () => {
    a.shadow(0, 0, 230, 130, 1);
    a.box([0, 9, 0], [168, 18, 78], "#5a301a", 4, "silk");
    a.box([14, 20, 0], [104, 4, 52], brass, 1, "metal");
    for (const z of [-19, 19]) { a.box([14, 34, z], [14, 28, 6], brass, 2, "metal"); a.cylinder([14, 40, z * 1.25], 6, 8, steel, "metal", front); }
    a.box([6, 40, 0], [140, 7, 11], brass, 2, "metal"); a.cylinder([-58, 49, 0], 5, 14, brass, "metal"); a.cylinder([-58, 58, 0], 19, 7, black, "silk", undefined, 22); a.cylinder([-58, 63, 0], 13, 4, black, "silk", undefined, 17);
    a.cylinder([64, 32, 0], 5, 22, steel, "metal"); a.cylinder([-30, 27, 0], 5, 12, steel, "metal");
  }));
  // The aerial on its rotator
  build(root, a => a.at([478, 0, -92], [0, 0, 0], () => {
    a.shadow(0, 0, 250, 250, 1);
    a.cylinder([0, 9, 0], 72, 18, "#2a2624", "silk", undefined, 80); a.cylinder([0, 36, 0], 40, 38, "#4d5b50", "silk", undefined, 46); a.cylinder([0, 57, 0], 44, 5, brass, "metal"); a.cylinder([0, 110, 0], 12, 110, steel, "metal");
    for (let i = 0; i < 6; i++) a.cylinder([Math.cos(i * 1.047) * 58, 19, Math.sin(i * 1.047) * 58], 5, 4, steel, "metal");
  }));
  const dish = new Group(), tilt = new Group();
  dish.position.set(.478, .172, -.092);
  dish.add(tilt);
  root.add(dish);
  build(tilt, a => {
    a.box([0, 0, -22], [34, 46, 34], "#2a2624", 5, "silk");
    a.at([0, 0, 0], [Math.PI / 2, 0, 0], () => {
      a.add(new LatheGeometry(Array.from({ length: 22 }, (_, i) => new Vector2(i / 21 * 138, (i / 21) ** 2 * 46)), 72), [0, 0, 0], "#d9cfbf", "silk");
      a.add(new TorusGeometry(138, 3, 10, 90), [0, 46, 0], steel, "metal", front);
      for (const r of [48, 94]) a.add(new TorusGeometry(r, 1, 6, 72), [0, (r / 138) ** 2 * 46 + .8, 0], "#8f8577", "metal", front);
      for (let i = 0; i < 12; i++) { const u = i * Math.PI / 6; for (let k = 0; k < 6; k++) { const p = (j: number): Point => [Math.cos(u) * j * 23, (j / 6) ** 2 * 46 + .8, Math.sin(u) * j * 23]; a.bar(p(k), p(k + 1), 1, "#8f8577", "metal"); } }
      for (let i = 0; i < 3; i++) { const u = i * 2.094 + .5; a.bar([Math.cos(u) * 112, 30, Math.sin(u) * 112], [0, 118, 0], 2.4, steel, "metal"); }
      a.cylinder([0, 116, 0], 13, 26, brass, "metal", undefined, 9); a.cylinder([0, 133, 0], 7, 10, "#2a2624", "silk");
    });
  });
  const beacon = new Mesh(own(new SphereGeometry(.0065, 16, 12)), own(new MeshBasicMaterial({ toneMapped: false })));
  beacon.position.z = .14;
  tilt.add(beacon);

  // Cables from the back of the set
  const rubber = own(new MeshStandardMaterial({ color: "#15110f", roughness: .5 }));
  for (const [path, r] of [
    [[[.33, .09, -.14], [.375, .03, -.15], [.4, .006, -.09], [.425, .012, -.03], [.45, .03, -.05]], .005],
    [[[-.33, .08, -.02], [-.375, .012, .01], [-.4, .006, .1], [-.42, .008, .11]], .0042],
    [[[.33, .06, .0], [.37, .008, .03], [.4, .006, .1], [.44, .01, .14]], .0032],
  ] as const) {
    const cable = new Mesh(own(new TubeGeometry(new CatmullRomCurve3(path.map(p => new Vector3(...p))), 60, r, 10)), rubber);
    cable.castShadow = cable.receiveShadow = true;
    root.add(cable);
  }

  // The live parts of the panel
  const flat = (x: number, y: number, w: number, h: number, z: number, material: Material) => {
    const mesh = new Mesh(own(new PlaneGeometry(w / 1000, h / 1000)), material);
    mesh.position.set(x / 1000, y / 1000, (face + z) / 1000);
    root.add(mesh);
    return mesh;
  };
  const scope = liveCanvas(1024, 512), strip = liveCanvas(1680, 156), meter = liveCanvas(512, 280);
  for (const live of [scope, strip, meter]) own(live.map);
  const lit = (map: Texture) => own(new MeshBasicMaterial({ map, toneMapped: false }));
  flat(screen.x, screen.y, screen.w, screen.h, 1.5, lit(scope.map));
  flat(tape.x, tape.y, tape.w, tape.h, 1.5, lit(strip.map));
  flat(170, 350, 168, 92, 1.5, lit(meter.map));
  const glass = own(new MeshPhysicalMaterial({ color: "#000000", transparent: true, opacity: .1, roughness: .06, envMapIntensity: 1.2, depthWrite: false }));
  flat(screen.x, screen.y, screen.w, screen.h, 10, glass);
  flat(170, 350, 168, 92, 8, glass);
  const needle = new Group();
  needle.position.set(.17, .312, (face + 4) / 1000);
  const pin = new Mesh(own(new BoxGeometry(.0016, .072, .001)), own(new MeshStandardMaterial({ color: "#b3200f", roughness: .4 })));
  pin.position.y = .036;
  needle.add(pin);
  root.add(needle);
  const lamps = Array.from({ length: 5 }, (_, i) => {
    const material = own(new MeshStandardMaterial({ color: "#1f4a33", roughness: .16, emissive: "#4dff9a", emissiveIntensity: 0, envMapIntensity: 1.5 }));
    const lamp = new Mesh(own(new SphereGeometry(.0092, 24, 16)), material);
    lamp.scale.z = .7;
    lamp.position.set((-88 + i * 44) / 1000, .13, (face + 5) / 1000);
    root.add(lamp);
    return material;
  });
  const lever = new Group();
  lever.position.set(power.x / 1000, power.y / 1000, (face + 8) / 1000);
  build(lever, a => { a.cylinder([0, 0, 15], 3.6, 30, steel, "metal", front, 5); a.ball([0, 0, 31], 6.5, steel); });
  root.add(lever);
  const knobs = { pitch: knob(own), gain: knob(own) };
  for (const key of ["pitch", "gain"] as const) {
    knobs[key].position.set(dials[key].x / 1000, dials[key].y / 1000, face / 1000);
    root.add(knobs[key]);
  }

  // The meter face never changes, only its lamp does.
  function paintMeter(power: number) {
    const { c } = meter;
    c.fillStyle = `hsl(38 ${30 + 40 * power}% ${9 + 67 * power}%)`; c.fillRect(0, 0, 512, 280);
    const g = c.createRadialGradient(256, 300, 40, 256, 240, 330);
    g.addColorStop(0, `rgba(255,214,130,${.55 * power})`); g.addColorStop(1, "rgba(60,25,5,.6)");
    c.fillStyle = g; c.fillRect(0, 0, 512, 280);
    c.textAlign = "center"; c.font = `800 26px ${mono}`;
    for (let i = 0; i <= 20; i++) {
      const a = -Math.PI / 2 + lerp(-.85, .85, i / 20), r = i % 5 ? 208 : 200, x = Math.cos(a), y = Math.sin(a);
      c.strokeStyle = c.fillStyle = i > 14 ? "#0c7a45" : "#2b1a0e"; c.lineWidth = i % 5 ? 3 : 5;
      c.beginPath(); c.moveTo(256 + x * r, 256 + y * r); c.lineTo(256 + x * 222, 256 + y * 222); c.stroke();
      if (i % 5 === 0) c.fillText(String(i * 5), 256 + x * 172, 264 + y * 172);
    }
    c.lineWidth = 9; c.strokeStyle = "#0c7a45"; c.beginPath(); c.arc(256, 256, 228, -Math.PI / 2 + lerp(-.85, .85, .72), -Math.PI / 2 + .85); c.stroke();
    c.fillStyle = "#2b1a0e"; c.font = "800 26px ui-sans-serif, system-ui, sans-serif"; c.fillText(he ? "קליטה" : "SIGNAL", 256, 176);
    meter.map.needsUpdate = true;
  }
  // Two lines of amber letters. Break the finished sentence once, so the
  // letters stay where they are while they settle.
  function paintStrip(t: number, still: boolean) {
    const { c } = strip, live = game.phase === "tune" || game.phase === "heard";
    c.fillStyle = "#120a04"; c.fillRect(0, 0, 1680, 156);
    c.direction = he ? "rtl" : "ltr"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 58px ${mono}`;
    if (live) {
      const { line } = game, half = line.length / 2, gaps = [...line.matchAll(/ /g)].map(m => m.index);
      const cut = c.measureText(line).width < 1600 ? line.length : gaps.reduce((best, at) => Math.abs(at - half) < Math.abs(best - half) ? at : best, gaps[0]);
      const now = [...game.scramble(still ? 0 : t)].join(""), rows = [now.slice(0, cut), now.slice(cut + 1)].filter(Boolean);
      c.fillStyle = game.phase === "heard" ? "#8dffb9" : "#ffb347"; c.shadowColor = c.fillStyle; c.shadowBlur = 16;
      rows.forEach((row, i) => c.fillText(row, 840, rows.length > 1 ? 44 + i * 70 : 80));
    } else if (game.phase === "done") {
      c.fillStyle = "#8dffb9"; c.shadowColor = c.fillStyle; c.shadowBlur = 16; c.fillText(he ? "כל חמשת השידורים נקלטו" : "ALL FIVE SIGNALS RECEIVED", 840, 80);
    }
    c.shadowBlur = 0;
    c.fillStyle = "#0000002e"; for (let y = 0; y < 156; y += 4) c.fillRect(0, y, 1680, 1.5);
    strip.map.needsUpdate = true;
  }

  const panel = new Plane(), point = new Vector3(), normal = new Vector3();
  let painted = -1, warm = 0, metered = -1, swing = -.85, thrown = 0;
  const seen = { pitch: .5, gain: .5 };
  return {
    root,
    // What is under the pointer, and for the screen where on it.
    grab(ray: Raycaster): { part: Control; u: number; v: number } | undefined {
      root.updateWorldMatrix(true, false);
      point.set(0, 0, (face + 20) / 1000).applyMatrix4(root.matrixWorld);
      panel.setFromNormalAndCoplanarPoint(normal.set(0, 0, 1).transformDirection(root.matrixWorld), point);
      if (!ray.ray.intersectPlane(panel, point)) return;
      const { x, y } = root.worldToLocal(point).multiplyScalar(1000);
      const u = (x - screen.x) / screen.w + .5, v = (y - screen.y) / screen.h + .5;
      for (const part of ["pitch", "gain"] as const) if (Math.hypot(x - dials[part].x, y - dials[part].y) < 74) return { part, u, v };
      if (Math.abs(x - power.x) < 40 && Math.abs(y - power.y) < 44) return { part: "power", u, v };
      if (u > 0 && u < 1 && v > 0 && v < 1) return { part: "scope", u, v };
    },
    render(t: number, dt: number, still: boolean, out: Outing, aspect: number) {
      game.step(dt, t, still);
      const on = game.phase !== "ready", { clear, phase } = game;
      const ease = (from: number, to: number, speed: number) => still ? to : damp(from, to, speed, dt);
      warm = ease(warm, Number(on), 3);
      thrown = ease(thrown, on ? 1 : -1, 18);
      lever.rotation.x = -.42 * thrown;
      for (const key of ["pitch", "gain"] as const) {
        seen[key] = ease(seen[key], game.mine[key], 22);
        knobs[key].rotation.z = turned(seen[key]);
      }
      // The needle never quite rests while there is noise.
      const level = !on ? 0 : phase === "tune" ? clamp(.06 + .86 * clear + (still ? 0 : .035 * Math.sin(t * 23) * Math.sin(t * 7.1) * (1.4 - clear)), 0, 1) : .95;
      swing = ease(swing, lerp(-.85, .85, level), 9);
      needle.rotation.z = -swing;
      dish.rotation.y = lerp(-1.15, .45, seen.pitch);
      tilt.rotation.x = lerp(.02, -.75, seen.gain);
      (beacon.material as MeshBasicMaterial).color.set(on && (still || Math.sin(t * 5) > .2) ? "#ff3b1f" : "#4a0d06");
      lamps.forEach((lamp, i) => {
        const done = i < game.locked, now = phase === "tune" && i === game.station;
        lamp.emissive.set(done ? "#3dff8f" : "#ff9a2e");
        lamp.emissiveIntensity = done ? 2.1 : now ? still ? 1.4 : .9 + .7 * Math.sin(t * 6) : 0;
      });
      if (Math.abs(warm - metered) > .02 || (metered !== Number(on) && Math.abs(warm - Number(on)) < .01)) { metered = Math.abs(warm - Number(on)) < .01 ? Number(on) : warm; paintMeter(metered); }
      if (t - painted > .032 || t < painted) {
        painted = t;
        paintScope(scope.c, 1024, 512, game, t, still);
        scope.map.needsUpdate = true;
        paintStrip(t, still);
      }

      // The set lights the bench: amber while searching, green once it is found.
      out.glow.setRGB(lerp(1, .36, clear), lerp(.62, 1, clear), lerp(.24, .62, clear));
      out.glowPower = warm * (.55 + .9 * clear);
      out.light = 1 - .42 * warm * (phase === "done" ? 0 : 1 - .3 * clear);
      out.mood.setRGB(1, 1, 1);

      // Sit in front of it, and lean in as a voice comes through. Tall
      // screens step back and widen the lens.
      const tall = clamp(1.26 / aspect, 1, 3.4), back = 1 + .12 * (tall - 1), near = still ? 0 : .05 * smoothstep(clear, .3, 1);
      out.fov = 2 * Math.atan(.29 * tall / back) * 180 / Math.PI;
      out.look.set(.012 * (seen.pitch - .5), .2, .02);
      out.eye.set(.1 * (seen.pitch - .5), .3 + .03 * (seen.gain - .5), .02 + (1.02 - near) * back);
      root.localToWorld(out.look);
      root.localToWorld(out.eye);
    },
    dispose() {
      const maps = new Set<Texture>();
      for (const set of builds) set.children.forEach(part => { (part as Mesh).geometry.dispose(); });
      for (const paint of Object.values(paints)) if (typeof paint !== "function") { if (paint.map) maps.add(paint.map); paint.dispose(); }
      maps.forEach(map => map.dispose());
      owned.forEach(item => item.dispose());
    },
  };
}
export type SignalStage = ReturnType<typeof signalStage>;
