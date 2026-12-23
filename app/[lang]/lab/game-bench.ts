import {
  CanvasTexture, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace,
  TorusGeometry, Vector2, type Material, type Texture,
} from "three";
import { Assembly, brushedFinish, randomStream, surface, workshopMaterials, type Paint, type Point } from "./workshop-model";
import { deskLamp, walnut } from "./workshop-room";

// The corner of the workshop where Alex keeps the things nobody may touch.
// Millimetres, with the wall behind the bench at z = -335.
const light = "#ffdca1", bronze = "#7c4c2c", iron = "#2b2726", steel = "#b9ab9d";
const front: Point = [Math.PI / 2, 0, 0];
export const benchTop = .307;

export function texture(w: number, h: number, paint: Paint, linear = false) {
  const map = surface(w, h, paint);
  if (linear) map.colorSpace = "";
  map.anisotropy = 8;
  return map;
}

function plasterWall() {
  const random = randomStream();
  const map = texture(1536, 768, c => {
    c.fillStyle = "#a08a78";
    c.fillRect(0, 0, 1536, 768);
    for (let i = 0; i < 900; i++) {
      const x = random() * 1536, y = random() * 768, r = 20 + random() * 120;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const dark = random() > .5;
      g.addColorStop(0, dark ? "#5b40330d" : "#e6d3bd10");
      g.addColorStop(1, dark ? "#5b403300" : "#e6d3bd00");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Trowel marks, and the damp line every old workshop has.
    for (let i = 0; i < 1500; i++) {
      c.strokeStyle = random() > .5 ? "#4a322618" : "#fff0dc16";
      c.lineWidth = .5 + random() * 2;
      const x = random() * 1536, y = random() * 768, a = random() * 6.3, l = 10 + random() * 60;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * .5 + 8, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    c.strokeStyle = "#33201766";
    for (const start of [[310, 0], [1130, 768]]) {
      let [x, y] = start;
      const down = y ? -1 : 1;
      for (let i = 0; i < 26; i++) { c.lineWidth = 1.8 - i * .05; c.beginPath(); c.moveTo(x, y); x += (random() - .45) * 26; y += down * (6 + random() * 14); c.lineTo(x, y); c.stroke(); }
    }
    const g = c.createLinearGradient(0, 380, 0, 768);
    g.addColorStop(0, "#2a181000"); g.addColorStop(1, "#2a18109c");
    c.fillStyle = g; c.fillRect(0, 380, 1536, 388);
  });
  return new MeshStandardMaterial({ map, bumpMap: map, bumpScale: .9, roughness: .95, envMapIntensity: .5 });
}

export function gameBench() {
  const paints = workshopMaterials();
  paints.metal.roughness = .24;
  brushedFinish(paints.silk);
  const root = new Group();
  root.name = "game-bench";
  const own: Material[] = [];
  const keep = <T extends Material>(m: T) => { own.push(m); return m; };
  const build = (add: (a: Assembly) => void) => { const a = new Assembly(paints); add(a); const g = a.build(); root.add(g); return g; };

  const wall = keep(plasterWall()), wood = keep(walnut()), dark = keep(new MeshStandardMaterial({ color: "#1c1512", roughness: .9 }));
  wood.map!.repeat.set(1.5, 1);
  const plane = (w: number, h: number, at: Point, yaw: number, material: Material) => {
    const m = new Mesh(new PlaneGeometry(w, h), material);
    m.position.set(...at);
    m.rotation.y = yaw;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };
  plane(4, 2, [.7, .9, -.335], 0, wall);
  plane(4, 2, [2.35, .9, 1.2], -Math.PI / 2, wall);
  // Closes the corner behind a game. The way back to the desk runs through it.
  const screen = plane(4, 2, [-1.29, .9, 1.6], Math.PI / 2, wall);
  screen.visible = false;
  const floor = plane(6, 5, [.6, -.42, 1.5], 0, dark);
  floor.rotation.set(-Math.PI / 2, 0, 0);

  const views = [false, true].map(evening => texture(256, 256, c => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    for (const [at, color] of (evening ? [[0, "#35456b"], [.6, "#a5745f"], [1, "#5b3f45"]] : [[0, "#a9cfe6"], [.6, "#f3e2c8"], [1, "#e9cfae"]]) as [number, string][]) g.addColorStop(at, color);
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    const random = randomStream();
    c.fillStyle = evening ? "#241c29" : "#a9a5a4";
    for (let x = 0; x < 256; x += 22) c.fillRect(x, 150 + random() * 60, 21, 120);
    for (let i = 0; i < 90; i++) { c.fillStyle = evening ? random() > .4 ? "#ffcf7c" : "#8fc7ff" : "#8f9298"; c.fillRect(random() * 256, 165 + random() * 90, 3, 4); }
  }));
  const outside = keep(new MeshBasicMaterial({ map: views[0], toneMapped: false }));
  plane(.9, .72, [2.34, .86, .35], -Math.PI / 2, outside);

  build(a => {
    a.box([500, 282, 110], [3640, 50, 890], "white", 9, wood);
    a.box([500, 249, 100], [3620, 18, 870], "#4d2a18", 4);
    for (const x of [-1100, 900, 2100]) a.box([x, -60, 480], [90, 620, 90], "#4a2a1a", 6);
    // Window frame
    for (const z of [-110, 350, 810]) a.box([2325, 860, z], [36, 760, 30], iron, 3, "silk");
    for (const y of [490, 740, 990, 1230]) a.box([2325, y, 350], [36, 24, 940], iron, 3, "silk");
    // Conduit and a junction box feeding the machine
    a.bar([-1300, 930, -318], [2300, 930, -318], 8, steel, "metal");
    a.bar([980, 930, -318], [980, 560, -318], 8, steel, "metal");
    for (const x of [-900, -300, 300, 1500]) a.box([x, 930, -322], [26, 30, 10], bronze, 2, "metal");
    a.box([980, 520, -312], [96, 120, 40], "#5e6361", 6, "silk");
    for (const x of [944, 1016]) for (const y of [472, 568]) { a.cylinder([x, y, -291], 4, 4, light, "metal", front); a.box([x, y, -288.6], [6, 1.2, 1], "#3b2415", 0, "metal", [0, 0, .5]); }
  });

  // Parts drawers and manuals in the back corner
  build(a => {
    a.at([-1085, 307, -200], [0, .22, 0], () => {
      a.shadow(0, 0, 420, 320, 1);
      a.box([0, 165, 0], [330, 330, 190], "#3f4a47", 6, "silk");
      for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) {
        const x = -118 + k * 79, y = 38 + r * 63;
        a.box([x, y, 96], [71, 54, 10], (r * 4 + k) % 7 === 3 ? "#8d4a24" : "#59635e", 3, "silk");
        a.box([x, y - 10, 104], [26, 7, 9], light, 2, "metal");
        a.box([x, y + 13, 101.5], [42, 14, 1], "#e8d6b5", .3);
      }
    });
    for (const [i, [w, h, color]] of ([[250, 34, "#2d4250"], [235, 42, "#7d2f24"], [244, 28, "#c4b08c"]] as const).entries()) {
      const y = 308 + [0, 35, 78][i];
      a.at([-720, y, -215], [0, [.06, -.1, .15][i], 0], () => { a.box([0, h / 2, 0], [w, h - 6, 176], "#ddc7a0", 2); for (const e of [1.5, h - 2]) a.box([0, e, 0], [w + 8, 4, 184], color, 1.5, "silk"); a.box([-w / 2 - 2, h / 2, 0], [6, h, 184], color, 2, "silk"); });
    }
    a.at([-720, 414, -205], [0, 0, 0], () => { a.add(new LatheGeometry([[34, 0], [36, 3], [36, 78], [30, 86], [30, 94]].map(([x, y]) => new Vector2(x, y)), 32), [0, 0, 0], "#90a29c", "silk"); a.cylinder([0, 98, 0], 33, 14, bronze, "metal"); });
  });

  // A coil of wire
  build(a => {
    a.at([-1010, 307, 210], [0, 0, 0], () => { a.shadow(0, 0, 190, 190, 1); for (const y of [4, 60]) a.cylinder([0, y, 0], 62, 6, "#c39a62", "matte"); for (let i = 0; i < 9; i++) a.add(new TorusGeometry(44, 3.4, 8, 40), [0, 11 + i * 5.4, 0], i % 2 ? "#b95c2c" : "#c86a34", "metal", front); });
  });

  // The same lamp Alex has on his own desk, clamped over this one
  const lamp = build(a => { deskLamp(a, true); });
  lamp.position.set(-.86, .02, .02);
  lamp.rotation.y = .1;
  // Its bulb goes out with the light. The painted glow would hang in the dark.
  const glows = lamp.children.flatMap(part => {
    const material = part instanceof Mesh && part.material;
    return material instanceof MeshBasicMaterial && material !== paints.shade ? [{ material, full: material.color.clone() }] : [];
  });

  return {
    root, paints,
    shine(power: number) { for (const { material, full } of glows) material.color.copy(full).multiplyScalar(.03 + .97 * power); },
    close(shut: boolean) { screen.visible = shut; },
    night(evening: boolean) { outside.map = views[Number(evening)]; },
    dispose() {
      const textures = new Set<Texture>(views), finishes = new Set<Material>(own);
      root.traverse(part => {
        if (!(part instanceof Mesh)) return;
        part.geometry.dispose();
        for (const m of [part.material].flat() as MeshStandardMaterial[]) { finishes.add(m); if (m.map) textures.add(m.map); if (m.emissiveMap) textures.add(m.emissiveMap); if (m.bumpMap) textures.add(m.bumpMap); }
      });
      textures.forEach(map => map.dispose());
      finishes.forEach(material => material.dispose());
    },
  };
}
export type Bench = ReturnType<typeof gameBench>;

// A picture that can repaint itself.
export function liveCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return { c: canvas.getContext("2d")!, map };
}
export function enamel(color: string, seed = 1) {
  const random = randomStream();
  for (let i = 0; i < seed * 7; i++) random();
  const bump = texture(256, 256, c => {
    c.fillStyle = "#808080"; c.fillRect(0, 0, 256, 256);
    // Hammered paint: overlapping dimples.
    for (let i = 0; i < 1500; i++) { const x = random() * 256, y = random() * 256, r = 3 + random() * 6, g = c.createRadialGradient(x, y, 0, x, y, r); const up = random() > .5; g.addColorStop(0, up ? "#ffffff30" : "#00000030"); g.addColorStop(1, up ? "#ffffff00" : "#00000000"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  }, true);
  bump.wrapS = bump.wrapT = RepeatWrapping;
  bump.repeat.set(3, 2);
  const map = texture(512, 512, c => {
    c.fillStyle = color; c.fillRect(0, 0, 512, 512);
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#fff2d818"); g.addColorStop(.7, "#2a160a00"); g.addColorStop(1, "#2a160a5c"); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 220; i++) { c.strokeStyle = random() > .4 ? "#24140a2c" : "#fff6e03c"; c.lineWidth = .4 + random(); const x = random() * 512, y = random() * 512, a = random() * 6.3, l = 6 + random() ** 3 * 120; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    // Chips to bare metal along the edges, with rust around them.
    for (let i = 0; i < 90; i++) { const along = random() * 512, e = random() ** 3 * 16, side = i % 4, x = side < 2 ? along : side === 2 ? e : 512 - e, y = side === 0 ? e : side === 1 ? 512 - e : along, r = 1 + random() * 4; c.fillStyle = "#5b2f16b0"; c.beginPath(); c.ellipse(x, y, r * 1.5, r * 1.1, random() * 3, 0, 7); c.fill(); c.fillStyle = "#8b8078"; c.beginPath(); c.ellipse(x, y, r, r * .7, random() * 3, 0, 7); c.fill(); }
  });
  return new MeshStandardMaterial({ map, bumpMap: bump, bumpScale: .5, roughness: .46, metalness: .12, envMapIntensity: 1.2 });
}
