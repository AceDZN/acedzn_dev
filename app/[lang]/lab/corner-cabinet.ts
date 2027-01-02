import { AdditiveBlending, Color, CylinderGeometry, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3, type BufferGeometry, type Material } from "three";
import { enamel, liveCanvas, texture } from "./game-bench";
import { insects } from "./insects";
import { lavaLamp } from "./lava-lamp-model";
import { sirenLight } from "./siren-model";
import { Assembly, workshopMaterials, type Point } from "./workshop-model";
import { walnut } from "./workshop-room";

// Every game in the lab, each one on its own lit shelf. The cabinet stands
// on the game bench, next to the window. Millimetres from its bottom edge.
export const games = ["dare", "battle", "prod", "squash", "signal", "lava", "mamad"] as const;
export type Pick = typeof games[number];
export const cabinetAt = new Vector3(1.42, .307, .2);
const names: Record<Pick, [string, string]> = {
  dare: ["DO NOT PUSH", "לא ללחוץ"], battle: ["DREAM BATTLE", "קרב בחלום"], prod: ["DON’T TOUCH PROD", "לא לגעת בפרודקשן"],
  squash: ["BUG SQUASH", "מחץ באגים"], signal: ["SIGNAL LOCK", "נעילת תדר"], lava: ["THE FLOOR IS LAVA", "הרצפה היא לבה"],
  mamad: ["RED ALERT", "צבע אדום"],
};
export const blurbs: Record<Pick, [string, string]> = {
  dare: ["Cut 3 wires before the desk blows up", "לחתוך 3 חוטים לפני שהשולחן מתפוצץ"], battle: ["Beat or catch a legendary Pokémon", "להביס או לתפוס פוקימון אגדי"],
  prod: ["One strange machine, 24 endings", "מכונה מוזרה אחת, 24 סופים"], squash: ["Defend the board with a brass mallet", "להגן על הלוח עם פטיש פליז"],
  signal: ["Pull five hidden messages out of the static", "לחלץ חמישה מסרים מתוך הרעש"],
  lava: ["Five levels and one melting floor", "חמישה שלבים ורצפה אחת נמסה"],
  mamad: ["Ship a feature from the safe room", "לדחוף פיצ׳ר מתוך הממ״ד"],
};
// x, y of the shelf floor, width, height and the colour of its light.
const bays: Record<Pick, [number, number, number, number, string]> = {
  dare: [-139, 505, 262, 168, "#ff5a36"], battle: [139, 505, 262, 168, "#a06bff"],
  prod: [-139, 303, 262, 172, "#46f0a0"], squash: [139, 303, 262, 172, "#ffb545"],
  signal: [-95, 118, 350, 155, "#ff9d2e"], lava: [184, 118, 172, 155, "#ff4a1c"],
  // This one has no shelf. It stands on top of the cabinet, where a siren belongs.
  mamad: [196, 812, 196, 148, "#ff2b1c"],
};
const deep = 216, brass = "#dea35a", iron = "#262322", steel = "#b9ab9d", front: Point = [Math.PI / 2, 0, 0];
export const bayCentre = (id: Pick, to: Vector3) => to.set(bays[id][0], bays[id][1] + bays[id][3] / 2, deep / 2).multiplyScalar(.001).add(cabinetAt);

export function gameCabinet(he: boolean) {
  const root = new Group(), paints = workshopMaterials(), wood = walnut(), own: { dispose(): void }[] = [wood];
  const keep = <T extends { dispose(): void }>(item: T) => { own.push(item); return item; };
  root.name = "game-cabinet";
  root.position.copy(cabinetAt);
  paints.metal.roughness = .24;
  wood.map!.repeat.set(1, 1);
  wood.color.set("#8f6248");
  const build = (parent: Group, add: (a: Assembly) => void) => {
    const a = new Assembly(paints);
    add(a);
    const group = a.build();
    parent.add(group);
    return group;
  };
  const hebrew = (c: CanvasRenderingContext2D) => { c.direction = he ? "rtl" : "ltr"; c.textAlign = "center"; c.textBaseline = "middle"; };

  // Carcass
  build(root, a => {
    a.shadow(0, 40, 800, 430, 1);
    for (const x of [-298, 298]) a.box([x, 395, 0], [28, 790, 250], "white", 6, wood);
    for (const [y, h] of [[12, 24], [105, 22], [290, 22], [491, 22], [690, 24]]) a.box([0, y, 0], [572, h, 246], "white", 4, wood);
    a.box([0, 590, 0], [18, 176, 240], "white", 3, wood);
    a.box([0, 390, 0], [18, 180, 240], "white", 3, wood);
    a.box([89, 197, 0], [18, 164, 240], "white", 3, wood);
    // Stained lining, so the open shelves stay dark around their own lights
    for (const [y, h] of [[197, 162], [390, 178], [590, 176]]) for (const x of [-283.2, 283.2]) a.box([x, y, 2], [1.4, h, 236], "#2c170e", 0, "bulb");
    a.box([0, 395, -118], [580, 780, 12], "#1b1412");
    a.box([0, 800, 0], [650, 24, 276], "white", 8, wood);
    // Brass corners and feet
    for (const x of [-1, 1]) {
      for (const y of [30, 766]) { a.box([x * 298, y, 124], [30, 46, 5], brass, 2, "metal"); for (const d of [-13, 13]) a.cylinder([x * 298, y + d, 127.5], 3.4, 3, "#8d5a2c", "metal", front); }
      a.cylinder([x * 270, -2, 90], 17, 16, brass, "metal");
    }
    for (const id of games) {
      // The one on the roof carries its name on its own plinth.
      if (id === "mamad") continue;
      const [x, y, w] = bays[id];
      const plate = Math.min(w - 22, 232), wide = (plate - 8) * 2;
      a.box([x, y - 11, 124], [plate, 19, 4], brass, 2, "metal");
      a.label([x, y - 11, 126.4], [plate - 8, 16], [wide, 32], c => {
        c.fillStyle = "#c99653"; c.fillRect(0, 0, wide, 32); c.fillStyle = "#2a1609"; hebrew(c);
        c.font = "800 25px Arial"; if (!he) c.letterSpacing = "2px"; c.fillText(names[id][he ? 1 : 0], wide / 2, 18, wide - 12);
      });
    }
  });

  // The sign: glass letters over a dark panel, and a chasing row of bulbs
  const sign = keep(texture(1160, 160, c => {
    c.fillStyle = "#170c18"; c.fillRect(0, 0, 1160, 160);
    const g = c.createRadialGradient(580, 80, 10, 580, 80, 520); g.addColorStop(0, "#5a1d4a"); g.addColorStop(1, "#5a1d4a00"); c.fillStyle = g; c.fillRect(0, 0, 1160, 160);
    hebrew(c); c.lineJoin = "round"; c.font = he ? "900 100px Arial" : "italic 900 98px Arial";
    const text = he ? "הארקייד של אלכס" : "ALEX’S ARCADE";
    c.shadowColor = "#ff3d8b"; c.shadowBlur = 34; c.strokeStyle = "#ff5fa0"; c.lineWidth = 10; c.strokeText(text, 580, 86, 1040);
    c.shadowBlur = 0; c.fillStyle = "#fff0d9"; c.fillText(text, 580, 86, 1040);
  }));
  const signLight = keep(new MeshBasicMaterial({ map: sign, toneMapped: false })), glass = new Mesh(keep(new PlaneGeometry(.556, .077)), signLight);
  glass.position.set(0, .7455, .112);
  root.add(glass);
  build(root, a => { a.box([0, 745, 101], [570, 90, 12], iron, 4, "silk"); });
  const bulb = keep(new SphereGeometry(.0052, 12, 8)), bulbs = Array.from({ length: 24 }, (_, i) => {
    const light = new Mesh(bulb, keep(new MeshBasicMaterial({ color: "#ffd98c", toneMapped: false })));
    light.position.set(-.299 + i * .026, .812, .139);
    root.add(light);
    return light;
  });

  // Shelves
  const shelves = games.map(id => {
    const [x, y, w, h, color] = bays[id], group = new Group(), toy = new Group();
    group.position.set(x / 1000, y / 1000, 0);
    root.add(group);
    const back = keep(new MeshBasicMaterial({ toneMapped: false, map: keep(texture(256, 160, c => {
      c.fillStyle = "#140d0c"; c.fillRect(0, 0, 256, 160);
      const g = c.createRadialGradient(128, 20, 4, 128, 40, 150); g.addColorStop(0, color); g.addColorStop(.35, color + "8c"); g.addColorStop(1, color + "00"); c.fillStyle = g; c.fillRect(0, 0, 256, 160);
    })) }));
    const wall = new Mesh(keep(new PlaneGeometry(w / 1000, h / 1000)), back);
    wall.position.set(0, h / 2000, -.111);
    // A strip light under the shelf above
    const strip = keep(new MeshBasicMaterial({ color, toneMapped: false })), tube = new Mesh(keep(new CylinderGeometry(.0035, .0035, w / 1000 - .03, 10)), strip);
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0, h / 1000 - .008, .1);
    const pool = keep(new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false, map: keep(texture(128, 128, c => {
      const g = c.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, color); g.addColorStop(1, "#000000"); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    })) }));
    const floor = new Mesh(keep(new PlaneGeometry(w / 1000, .22)), pool);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = .0012;
    toy.position.y = .001;
    group.add(wall, tube, floor, toy);
    // Nothing behind or above the one on the roof.
    if (id === "mamad") wall.visible = tube.visible = false;
    return { id, back, strip, pool, toy, heat: 0, move: (() => {}) as (t: number, heat: number) => void };
  });
  const [dare, battle, prod, squash, signal, lava, mamad] = shelves;

  // Do Not Push: a red button under a glass dome
  build(dare.toy, a => {
    a.box([0, 13, 0], [168, 26, 146], iron, 7, "silk");
    a.label([0, 13, 73.6], [156, 18], [312, 36], c => { c.fillStyle = "#f3b51c"; c.fillRect(0, 0, 312, 36); c.fillStyle = "#17120d"; for (let x = -40; x < 340; x += 44) { c.beginPath(); c.moveTo(x, 36); c.lineTo(x + 22, 36); c.lineTo(x + 46, 0); c.lineTo(x + 24, 0); c.fill(); } });
    for (const x of [-72, 72]) for (const z of [-61, 61]) a.cylinder([x, 27, z], 4.5, 4, brass, "metal");
    a.cylinder([0, 32, 0], 55, 14, steel, "metal"); a.cylinder([0, 41, 0], 48, 10, "#2a2523", "silk"); a.add(new TorusGeometry(56, 3.4, 10, 48), [0, 30, 0], brass, "metal", front);
  });
  const push = new Group();
  dare.toy.add(push);
  const lacquer = keep(new MeshPhysicalMaterial({ color: "#c9140c", roughness: .2, clearcoat: 1, clearcoatRoughness: .08, emissive: "#ff1c08", emissiveIntensity: .12 }));
  push.add(new Mesh(keep(new LatheGeometry([[41, 40], [41, 56], [39, 62], [32, 67], [18, 70], [0, 71]].map(([x, y]) => new Vector2(x / 1000, y / 1000)), 48)), lacquer));
  const clear = keep(new MeshPhysicalMaterial({ color: "#eaf4ff", transparent: true, opacity: .13, roughness: .04, clearcoat: 1, envMapIntensity: 2.4, depthWrite: false }));
  const dome = new Mesh(keep(new SphereGeometry(.069, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2)), clear);
  dome.position.y = .038; dome.scale.y = 1.28;
  dare.toy.add(dome);
  dare.move = (t, heat) => { lacquer.emissiveIntensity = .12 + heat * (.55 + .45 * Math.sin(t * 9)); dome.position.y = .038 + .022 * heat; };

  // Dream Battle: the ball on a brass stand
  build(battle.toy, a => { a.cylinder([0, 7, 0], 50, 14, "#3b2114", "silk", undefined, 56); a.cylinder([0, 17, 0], 30, 8, brass, "metal", undefined, 40); a.add(new TorusGeometry(28, 3, 10, 40), [0, 26, 0], brass, "metal", front); });
  const ball = new Group();
  ball.position.set(0, .078, 0);
  battle.toy.add(ball);
  const paint = (color: string, roughness = .2) => keep(new MeshPhysicalMaterial({ color, roughness, clearcoat: 1, clearcoatRoughness: .12 }));
  const piece = (geometry: BufferGeometry, material: Material, parent: Group) => { const m = new Mesh(keep(geometry), material); parent.add(m); return m; };
  const dark = paint("#15151a", .35), spark = keep(new MeshStandardMaterial({ color: "#f5f3ee", emissive: "#fff2c0", emissiveIntensity: 0, roughness: .2 }));
  piece(new SphereGeometry(.0535, 40, 28), dark, ball);
  piece(new SphereGeometry(.0545, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2 - .075), paint("#d6101f"), ball);
  piece(new SphereGeometry(.0545, 48, 20, 0, Math.PI * 2, Math.PI / 2 + .075, Math.PI / 2 - .075), paint("#f1efe9"), ball);
  for (const [r, z, material] of [[.0175, .0515, dark], [.0125, .0545, paint("#e9e7e2")], [.0082, .0565, spark]] as const) { const cap = piece(new CylinderGeometry(r, r, .006, 36), material, ball); cap.rotation.x = Math.PI / 2; cap.position.z = z; }
  battle.move = (t, heat) => { ball.rotation.set(.1, -.32 + heat * .5 * Math.sin(t * 2.2), heat * .24 * Math.sin(t * 11) * Math.max(0, Math.sin(t * 2.6))); spark.emissiveIntensity = heat * 1.6; };

  // Don't Touch Prod: a pocket version of the machine on the bench
  const green = keep(enamel("#4c6455", 3)), screen = liveCanvas(256, 176);
  keep(screen.map);
  build(prod.toy, a => {
    a.box([0, 38, 4], [186, 62, 108], "white", 7, green); a.box([0, 6, 4], [192, 10, 114], steel, 3, "metal");
    a.box([0, 107, -10], [112, 78, 82], "white", 10, green); a.box([0, 107, 32], [100, 68, 6], "#17130f", 5, "silk");
    a.cylinder([-4, 38, 61], 25, 8, steel, "metal", front); a.cylinder([-4, 38, 66], 19, 8, "#c4170d", "silk", front);
    a.cylinder([-62, 42, 61], 14, 8, iron, "silk", front); a.box([-62, 49, 66], [3, 12, 3], "#f2e6cc");
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) a.box([44 + k * 15, 24 + r * 14, 60], [12, 11, 6], "#e9dcc0", 2, "silk");
    a.label([38, 151, 0], [30, 30], [80, 80], c => { c.fillStyle = "#ffd84a"; c.fillRect(0, 0, 80, 80); c.strokeStyle = "#5b4310"; c.lineWidth = 5; for (const y of [22, 40, 58]) { c.beginPath(); c.moveTo(12, y); c.lineTo(66, y - 3); c.stroke(); } }, [-.25, 0, -.12]);
  });
  const tube = new Mesh(keep(new PlaneGeometry(.088, .057)), keep(new MeshBasicMaterial({ map: screen.map, toneMapped: false })));
  tube.position.set(0, .107, .0355);
  prod.toy.add(tube);
  prod.toy.rotation.y = .16;
  let typed = -1;
  prod.move = (t, heat) => {
    const step = Math.floor(t * 10) + (heat > .5 ? 1e6 : 0);
    if (step === typed) return;
    typed = step;
    const { c } = screen;
    c.fillStyle = "#04140c"; c.fillRect(0, 0, 256, 176); c.fillStyle = c.strokeStyle = "#6bffb2"; c.textAlign = "center"; c.direction = he ? "rtl" : "ltr"; c.shadowColor = "#38ff96"; c.shadowBlur = 9;
    c.font = `900 ${he ? 38 : 34}px ui-monospace, Menlo, monospace`;
    const words = heat > .5 ? he ? ["לא", "לגעת!"] : ["DO NOT", "TOUCH!"] : he ? ["1,284", "ימים"] : ["1,284", "DAYS"];
    words.forEach((word, i) => c.fillText(word, 128, 52 + i * 40, 236));
    c.lineWidth = 4; c.beginPath();
    for (let x = 14; x < 242; x += 4) { const p = (x - t * 90 % 114 + 228) % 114; c.lineTo(x, 142 - (p > 48 && p < 60 ? Math.sin((p - 48) / 12 * Math.PI * 2) * 22 : 0)); }
    c.stroke(); c.shadowBlur = 0; screen.map.needsUpdate = true;
  };

  // Bug Squash: a board, a beetle and the brass mallet
  const swarm = keep(insects()), beetle = keep(swarm.make("scarab"));
  const tilt = new Group();
  squash.toy.add(tilt);
  tilt.position.set(-.012, .012, .004); tilt.rotation.set(.42, .1, 0);
  build(tilt, a => {
    a.box([0, 0, 0], [184, 5, 132], "#0e4a37", 1, "silk");
    a.label([0, 2.8, 0], [180, 128], [540, 384], c => {
      c.fillStyle = "#0d5a41"; c.fillRect(0, 0, 540, 384); c.strokeStyle = "#35b889"; c.lineWidth = 4;
      for (let i = 0; i < 15; i++) { const y = 20 + i * 25; c.beginPath(); c.moveTo(0, y); c.lineTo(120 + i % 4 * 26, y); c.lineTo(190 + i % 4 * 26, 192 + (i - 7) * 8); c.lineTo(330, 192 + (i - 7) * 8); c.lineTo(400 + i % 3 * 24, y); c.lineTo(540, y); c.stroke(); }
      c.fillStyle = "#f2c869"; for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(18 + i * 97 % 510, 16 + i * 61 % 356, 5, 0, 7); c.fill(); }
    }, [-Math.PI / 2, 0, 0]);
    a.box([-52, 9, -30], [44, 12, 44], "#1a1a1d", 2, "silk"); a.box([-52, 15.4, -30], [30, 1, 30], steel, .4, "metal");
    for (const x of [44, 58, 72]) a.box([x, 14, -24], [5, 24, 72], x === 58 ? "#1d5f8c" : "#17805a", 1, "silk");
    for (const x of [-76, -62]) a.cylinder([x, 11, 34], 6, 17, "#24407a", "silk");
  });
  const crawler = new Group();
  crawler.position.set(.002, .0055, .024); crawler.scale.setScalar(.05);
  crawler.add(beetle.root);
  tilt.add(crawler);
  const mallet = build(squash.toy, a => { a.at([0, 0, 0], [0, 0, 0], () => { a.cylinder([0, -52, 0], 6, 128, "#8a5228", "silk", undefined, 8); a.cylinder([0, 20, 0], 19, 56, brass, "metal", [0, 0, Math.PI / 2]); for (const x of [-29, 29]) a.cylinder([x, 20, 0], 21, 7, "#f0c079", "metal", [0, 0, Math.PI / 2]); }); });
  squash.move = (t, heat) => {
    beetle.walk(t * (3 + heat * 16), .35 + .65 * heat);
    crawler.rotation.y = -.7 + .3 * Math.sin(t * .8) + heat * .5 * Math.sin(t * 5);
    mallet.position.set(.083, .1 + .012 * heat, .066); mallet.rotation.set(-.2, -.3, -.42 + heat * .42 * Math.max(0, Math.sin(t * 7)));
  };

  // Signal Lock: a wide receiver with a live scope and a small dish
  signal.toy.scale.setScalar(.74);
  signal.toy.position.x = -.002;
  const scope = liveCanvas(512, 176);
  keep(scope.map);
  const cream = keep(enamel("#8a6b48", 5));
  build(signal.toy, a => {
    a.box([-62, 58, -8], [330, 108, 118], "white", 9, cream);
    for (const x of [-196, 72]) a.box([x, 3, -8], [30, 8, 100], iron, 2);
    a.box([-104, 62, 52], [202, 80, 8], "#17120f", 6, "silk");
    for (const [x, y, r] of [[36, 70, 23], [82, 82, 12], [82, 44, 12]] as const) { a.cylinder([x, y, 54], r + 3, 5, steel, "metal", front); a.cylinder([x, y, 62], r, 15, iron, "silk", front, r * 1.06); a.box([x, y + r * .55, 70.4], [2.4, r * .8, 1.4], "#ffd595"); }
    for (let i = 0; i < 5; i++) a.box([36, 20 + i * 5, 51.5], [70, 2, 2], "#17120f");
    a.bar([-205, 112, -30], [-150, 112, -30], 4, brass, "metal"); a.bar([80, 112, -30], [30, 112, -30], 4, brass, "metal"); a.bar([-205, 126, -30], [80, 126, -30], 5, brass, "metal");
    a.cylinder([174, 5, 0], 44, 10, iron, "silk", undefined, 48); a.cylinder([174, 34, 0], 6, 52, steel, "metal");
  });
  const wave = new Mesh(keep(new PlaneGeometry(.19, .068)), keep(new MeshBasicMaterial({ map: scope.map, toneMapped: false })));
  wave.position.set(-.104, .062, .0565);
  const dish = new Group();
  dish.position.set(.174, .066, 0);
  signal.toy.add(wave, dish);
  build(dish, a => {
    a.at([0, 0, 0], [1.02, 0, 0], () => {
      a.add(new LatheGeometry(Array.from({ length: 12 }, (_, i) => new Vector2(i / 11 * 60, (i / 11) ** 2 * 24)), 48), [0, 0, 0], "#ded5c5", "silk"); a.add(new TorusGeometry(60, 2, 8, 60), [0, 24, 0], brass, "metal", front);
      for (let i = 0; i < 3; i++) { const u = i * 2.094; a.bar([Math.cos(u) * 44, 13, Math.sin(u) * 44], [0, 52, 0], 1.5, steel, "metal"); } a.ball([0, 54, 0], 6, "#e0331d", "silk");
    });
  });
  let swept = -1;
  signal.move = (t, heat) => {
    dish.rotation.y = .55 * Math.sin(t * (.5 + heat * 2)) - .25;
    if (Math.floor(t * 24) === swept) return;
    swept = Math.floor(t * 24);
    const { c } = scope;
    c.fillStyle = "#130c06"; c.fillRect(0, 0, 512, 176); c.lineWidth = 1.5; c.strokeStyle = "#ffb64c30"; c.beginPath();
    for (let x = 0; x < 512; x += 43) { c.moveTo(x, 0); c.lineTo(x, 176); } for (let y = 0; y < 176; y += 44) { c.moveTo(0, y); c.lineTo(512, y); } c.stroke();
    c.shadowColor = "#ff8a1c"; c.shadowBlur = 14; c.strokeStyle = "#ffbc4d"; c.lineWidth = 7; c.beginPath();
    for (let x = 0; x <= 512; x += 5) c.lineTo(x, 88 + (34 + 26 * heat) * Math.sin(x / 26 + t * 4) * Math.sin(x / 88 - t * 1.3) + (1 - heat) * 7 * Math.sin(x * 7.3 + t * 50));
    c.stroke(); c.shadowBlur = 0; scope.map.needsUpdate = true;
  };

  // The Floor Is Lava: the lamp from his desk, on a floor that has cracked
  const crust = keep(texture(384, 256, c => {
    c.fillStyle = "#ffb03a"; c.fillRect(0, 0, 384, 256);
    const g = c.createRadialGradient(192, 128, 20, 192, 128, 210); g.addColorStop(0, "#ffd873"); g.addColorStop(.5, "#ff6a14"); g.addColorStop(1, "#b81f05"); c.fillStyle = g; c.fillRect(0, 0, 384, 256);
    // Slabs with their corners knocked about, so the seams run unevenly
    const corner = (i: number, k: number) => [i * 64 + 15 * Math.sin(i * 5.1 + k * 3.7), k * 64 + 15 * Math.cos(i * 2.9 + k * 6.3)];
    for (let i = -1; i < 7; i++) for (let k = -1; k < 5; k++) {
      const four = [corner(i, k), corner(i + 1, k), corner(i + 1, k + 1), corner(i, k + 1)], mx = four.reduce((sum, p) => sum + p[0], 0) / 4, my = four.reduce((sum, p) => sum + p[1], 0) / 4;
      c.fillStyle = ["#2a1c1a", "#34231f", "#221614"][(i * 5 + k * 3 + 9) % 3]; c.beginPath();
      for (const [x, y] of four) c.lineTo(mx + (x - mx) * .86, my + (y - my) * .86);
      c.closePath(); c.fill();
    }
  }));
  const seams = keep(new MeshBasicMaterial({ map: crust, toneMapped: false })), slab = new Mesh(keep(new PlaneGeometry(.17, .2)), seams);
  slab.rotation.x = -Math.PI / 2;
  slab.position.y = .0014;
  const lamp = keep(lavaLamp());
  lamp.root.scale.setScalar(.00072);
  lamp.root.position.y = .002;
  lava.toy.add(slab, lamp.root);
  let warmed = 0;
  lava.move = (t, heat) => {
    lamp.move(MathUtils.clamp(t - warmed, 0, .1), heat, 1);
    warmed = t;
    seams.color.setScalar(.72 + heat * (.5 + .2 * Math.sin(t * 6)));
  };

  // Red Alert: the siren from his radio, on a walnut step above the string of lights
  build(mamad.toy, a => {
    a.box([0, 24, 40], [196, 48, 112], "white", 5, wood); a.box([0, 50, 40], [172, 5, 92], iron, 2, "silk");
    a.box([0, 31, 97.5], [168, 23, 4], brass, 2, "metal");
    a.label([0, 31, 100], [160, 18], [320, 36], c => {
      c.fillStyle = "#c99653"; c.fillRect(0, 0, 320, 36); c.fillStyle = "#2a1609"; hebrew(c);
      c.font = "800 31px Arial"; if (!he) c.letterSpacing = "2px"; c.fillText(names.mamad[he ? 1 : 0], 160, 20, 304);
    });
    for (const x of [-90, 90]) a.cylinder([x, 31, 97.5], 3.4, 3, "#8d5a2c", "metal", front);
  });
  const siren = keep(sirenLight());
  siren.root.position.set(0, .0525, .04); mamad.toy.add(siren.root);
  let turned = 0;
  mamad.move = (t, heat) => { siren.move(MathUtils.clamp(t - turned, 0, .1), heat, .5); turned = t; };

  // The drawer front is a display. It names whatever he points at.
  const panel = liveCanvas(1080, 152), dots = document.createElement("canvas");
  keep(panel.map);
  dots.width = dots.height = 4;
  const ink = dots.getContext("2d")!;
  ink.fillStyle = "#0b0504"; ink.fillRect(0, 0, 4, 1); ink.fillRect(0, 0, 1, 4);
  const mesh = panel.c.createPattern(dots, "repeat")!;
  const display = new Mesh(keep(new PlaneGeometry(.54, .076)), keep(new MeshBasicMaterial({ map: panel.map, toneMapped: false })));
  display.position.set(0, .0595, .1125);
  root.add(display);
  build(root, a => { a.box([0, 59, 102], [560, 88, 16], iron, 3, "silk"); });
  let shown = "";
  function announce(hot: Pick | undefined, t: number, still: boolean) {
    const lit = !!hot || still || t % 1.4 < .95, key = (hot ?? "") + lit;
    if (key === shown) return;
    shown = key;
    const { c } = panel;
    c.shadowBlur = 0; c.fillStyle = "#160a06"; c.fillRect(0, 0, 1080, 152); hebrew(c);
    c.shadowColor = "#ff6a1a"; c.shadowBlur = 14;
    if (hot) {
      c.fillStyle = "#ffc46b"; c.font = "800 56px Arial"; c.fillText(names[hot][he ? 1 : 0], 540, 48, 1040);
      c.fillStyle = "#ff9a45"; c.font = "700 44px Arial"; c.fillText(blurbs[hot][he ? 1 : 0], 540, 110, 1040);
    } else {
      c.globalAlpha = lit ? 1 : .2; c.fillStyle = "#ffa445"; c.font = "800 70px Arial"; if (!he) c.letterSpacing = "10px";
      c.fillText(he ? "הכניסו מטבע" : "INSERT COIN", 540, 80, 1000); c.letterSpacing = "0px"; c.globalAlpha = 1;
    }
    c.shadowBlur = 0; c.fillStyle = mesh; c.fillRect(0, 0, 1080, 152);
    panel.map.needsUpdate = true;
  }
  announce(undefined, 0, true);

  root.traverse(part => {
    if (!(part instanceof Mesh) || !(part.material instanceof MeshStandardMaterial)) return;
    part.receiveShadow = true;
    if (!part.material.transparent && part.material !== paints.print) part.castShadow = true;
  });
  root.updateMatrixWorld(true);

  return {
    root,
    move(t: number, dt: number, hot: Pick | undefined, still: boolean) {
      const time = still ? 1.3 : t;
      announce(hot, t, still);
      shelves.forEach(shelf => {
        const target = Number(shelf.id === hot);
        shelf.heat = still ? target : MathUtils.damp(shelf.heat, target, 9, dt);
        const level = .5 + .5 * shelf.heat;
        shelf.back.color.setScalar(level); shelf.pool.color.setScalar(.5 * level); shelf.strip.color.set(bays[shelf.id][4]).lerp(white, .35 + .4 * shelf.heat);
        shelf.toy.position.z = .012 * shelf.heat;
        shelf.move(time, shelf.heat);
      });
      bulbs.forEach((light, i) => light.material.color.setHex((Math.floor(time * 5) - i) % 4 ? 0x9a5a1c : 0xffe6ac));
    },
    dispose() {
      const finishes = new Set<Material>(Object.values(paints).filter((p): p is Extract<typeof p, Material> => typeof p !== "function"));
      root.traverse(part => { if (part instanceof Mesh) part.geometry.dispose(); });
      paints.print.map?.dispose(); paints.shade.map?.dispose(); wood.map?.dispose();
      finishes.forEach(material => material.dispose());
      own.forEach(item => item.dispose());
    },
  };
}
const white = new Color("#fff4de");
export type Cabinet = ReturnType<typeof gameCabinet>;
// The front of each shelf with its name plate, in metres from the cabinet:
// left, right, bottom and top. They meet edge to edge, without gaps.
export const bayFronts = games.map(id => { const [x, y, w, h] = bays[id]; return { id, edges: [x - w / 2 - 8, x + w / 2 + 8, y - 22, y + h + 8].map(v => v / 1000) }; });
export const bayFace = deep / 2000;
