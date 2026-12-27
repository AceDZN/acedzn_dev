import { AdditiveBlending, BoxGeometry, BufferAttribute, Color, DoubleSide, Euler, Group, IcosahedronGeometry, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, RingGeometry, ShaderMaterial, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3 } from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bumps, marks, spot } from "./course";
import { chair } from "./furniture";
import { Kit, placed, repeat, type Paint, type Sheet, type V3 } from "./kit";
import { heat, type Finishes } from "./materials";
import { slabGeometry } from "./props";
import { cloudNoise } from "./sky";
import { stream } from "./textures";

// Level 3: the things he has made, adrift in front of a black hole. Tops at 0.
const plum = "#3a1437", lime = "#d6ff1f", amber = "#ffb84d", teal = "#0f766e", leather = "#7a3f26", gold = "#d2a24a";

export function couch(k: Kit, w: number, d: number) {
  for (const s of [-1, 0, 1]) k.box("fabric", [s * (w - 1) / 3, -.16, -.06], [(w - 1.04) / 3, .32, d - .5], { r: .1, soft: 4, color: leather });
  k.box("fabric", [0, -.5, 0], [w - .2, .42, d - .2], { r: .08, soft: 3, color: "#5f2f1c" });
  for (const s of [-1, 1]) { k.box("fabric", [s * (w / 2 - .26), -.12, 0], [.5, 1.05, d - .06], { r: .2, soft: 5, color: leather }); k.drum("alloy", [s * (w / 2 - .26), .12, -d / 2 + .02], .03, .02, { turn: [Math.PI / 2, 0, 0] }); }
  // The low back stands behind him, tufted.
  for (const s of [-1, 0, 1]) { k.box("fabric", [s * (w - 1) / 3, .34, d / 2 - .22], [(w - 1.04) / 3, .82, .36], { r: .13, soft: 4, color: leather, turn: [.12, 0, 0] }); for (const x of [-.25, .25]) k.drum("alloy", [s * (w - 1) / 3 + x, .4, d / 2 - .42], .025, .02, { turn: [Math.PI / 2, 0, 0], color: gold }); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.lathe("wood", [x * (w / 2 - .3), -.9, z * (d / 2 - .3)], [[0, 0], [.04, 0], [.07, .22], [0, .22]], { color: "#3b2416" });
  k.box("fabric", [-1.25, .12, .3], [.6, .52, .2], { r: .1, soft: 4, color: "#c98a2f", turn: [.5, .3, .1] });
  return k.build();
}
export function throne(k: Kit) {
  const { root, seat } = chair(k), group = new Group();
  // Turned aside, so its back frames the way instead of blocking it.
  root.rotation.y = 1.9; void seat; group.add(root); root.scale.setScalar(5.1);
  return group;
}

const pages = [0, 1].map((n): Paint => (c, w, h) => {
  c.fillStyle = "#f6f1e2"; c.fillRect(0, 0, w, h); c.strokeStyle = "#9fc4c0"; c.lineWidth = 1.5;
  for (let y = 74; y < h - 24; y += 26) { c.beginPath(); c.moveTo(26, y); c.lineTo(w - 26, y); c.stroke(); }
  c.fillStyle = teal; c.fillRect(26, 24, w - 52, 34); c.fillStyle = "#fff"; c.font = "bold 24px 'Arial Hebrew', Arial, sans-serif"; c.textAlign = "center"; c.fillText(n ? "החוברת" : "WORKBOOK", w / 2, 50); c.textAlign = "left";
  c.fillStyle = "#234"; c.font = "bold 30px 'Chalkboard SE', 'Comic Sans MS', cursive";
  if (n) { ["7 x 8 = 56", "a² + b² = c²", "3/4 + 1/8 = 7/8"].forEach((line, i) => c.fillText(line, 40, 116 + i * 52)); c.strokeStyle = "#d9742a"; c.lineWidth = 5; c.beginPath(); c.moveTo(60, 350); c.lineTo(250, 350); c.lineTo(60, 240); c.closePath(); c.stroke(); }
  else { c.strokeStyle = "#2d6cb0"; c.lineWidth = 5; c.beginPath(); c.arc(150, 180, 74, 0, 7); c.stroke(); c.beginPath(); c.ellipse(150, 180, 30, 74, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(76, 180); c.lineTo(224, 180); c.stroke(); ["hot", "hotter", "lava"].forEach((line, i) => c.fillText(line, 250, 140 + i * 52)); c.fillStyle = "#c2341d"; c.fillText("10/10", 270, 350); }
});
export function book(k: Kit, w: number, d: number) {
  k.box("fabric", [0, -.5, 0], [w + .3, .12, d + .3], { r: .05, soft: 2, color: teal });
  k.box("fabric", [0, -.44, 0], [.5, .16, d + .3], { r: .07, soft: 3, color: "#0b5a54" });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.box("wall", [s * (w / 4 + .02 - i * .012), -.4 + i * .04, 0], [w / 2 - .12 - i * .02, .034, d - .04 - i * .012], { r: .008, color: i % 2 ? "#e6dfcb" : "#d6cdb4" });
  const root = k.build(), sheets: Mesh[] = [];
  // Loose top sheets whose free edges lift in the solar wind.
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    const geometry = new PlaneGeometry(w / 2 - .1, d - .1, 22, 10).rotateX(-Math.PI / 2).translate(s * w / 4, 0, 0);
    k.print([s * w / 4, 0, 0], [1, 1], [460, 400], pages[s > 0 ? 1 : 0]);
    const sheet = k.build(false).children[0] as Mesh, from = sheet.geometry.attributes.uv, { uv } = geometry.attributes;
    let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (let j = 0; j < from.count; j++) { u0 = Math.min(u0, from.getX(j)); u1 = Math.max(u1, from.getX(j)); v0 = Math.min(v0, from.getY(j)); v1 = Math.max(v1, from.getY(j)); }
    for (let j = 0; j < uv.count; j++) uv.setXY(j, u0 + (u1 - u0) * uv.getX(j), v0 + (v1 - v0) * uv.getY(j));
    geometry.setAttribute("color", geometry.attributes.position.clone()); (geometry.attributes.color.array as Float32Array).fill(1);
    const one = new Mesh(geometry, sheet.material); one.receiveShadow = true; one.userData = { s, i, rest: Float32Array.from(geometry.attributes.position.array) }; sheets.push(one); root.add(one);
  }
  return {
    root,
    update(t: number) {
      for (const mesh of sheets) {
        const { s, i, rest } = mesh.userData as { s: number; i: number; rest: Float32Array }, { position } = mesh.geometry.attributes;
        for (let j = 0; j < position.count; j++) {
          const x = rest[j * 3], z = rest[j * 3 + 2], out = MathUtils.smoothstep(Math.abs(x), w * .3, w * .5), wave = .5 + .5 * Math.sin(t * (2.6 + i * .7) + z * .9 + i * 2 + s);
          position.setXYZ(j, x - s * out * wave * .5, i * .012 + out * wave * (.9 + i * .5), z);
        }
        position.needsUpdate = true; mesh.geometry.computeVertexNormals();
      }
    },
  };
}

export function fuzzbox(k: Kit, w: number, d: number) {
  // A boombox on its back: he runs across its face.
  k.box("gloss", [0, -.9, 0], [w, 1.76, d], { r: .3, soft: 5, color: plum });
  k.box("steel", [0, -.05, 0], [w - .5, .08, d - .5], { r: .04, soft: 2, color: "#1c0a1c" });
  for (const s of [-1, 1]) {
    for (const [r, q, color] of [[1.18, .07, "#b7c0c4"], [1.02, .035, lime], [.62, .02, "#2a2230"]] as const) k.ring("alloy", [s * 1.85, .0, .25], r, q, { turn: [Math.PI / 2, 0, 0], color });
    // The guard over each cone is what carries him.
    k.drum("rubber", [s * 1.85, -.05, .25], 1.1, .06, { color: "#0c080d", sides: 48 });
    for (let i = -5; i <= 5; i++) { const x = i * .2, l = Math.sqrt(1.16 - x * x) || .1; k.rod("alloy", [s * 1.85 + x, -.004, .25 - l], [s * 1.85 + x, -.004, .25 + l], .016, { color: "#59505c", sides: 6 }); k.rod("alloy", [s * 1.85 - l, -.01, .25 + x], [s * 1.85 + l, -.01, .25 + x], .016, { color: "#59505c", sides: 6 }); }
    k.lathe("alloy", [s * 1.85, -.02, .25], [[0, .06], [.2, .05], [.34, .01], [.36, 0]], { color: lime, sides: 32 });
    for (const z of [-1, 1]) k.drum("alloy", [s * (w / 2 - .4), 0, z * (d / 2 - .4)], .07, .05, { sides: 6 });
    k.cable("steel", [[s * (w / 2 - .5), -.9, -d / 2], [s * (w / 2 - .5), -.7, -d / 2 - .7], [s * (w / 2 - 1), -.6, -d / 2 - .95], [0, -.6, -d / 2 - .95]], .1, { color: "#8e969b", sides: 12 });
  }
  k.print([0, .012, -1.45], [2.7, .82], [520, 158], (c, cw, ch) => { c.fillStyle = "#1c0a1c"; c.fillRect(0, 0, cw, ch); c.fillStyle = lime; c.font = "italic bold 116px Georgia, serif"; c.textAlign = "center"; c.fillText("FuzzBox", cw / 2, 116, cw - 24); }, { turn: [-Math.PI / 2, 0, 0] });
  // Tape window, equaliser and transport keys down the middle.
  k.box("gloss", [0, -.01, .2], [.95, .05, 1.3], { r: .04, soft: 2, color: "#0d1014" });
  for (let i = 0; i < 7; i++) k.box("led", [-.36 + i * .12, .022, .55 - (.12 + .1 * (i * 5 % 4)) / 2], [.07, .012, .3 + .16 * (i * 5 % 4)], { r: .004, color: i % 3 ? "#8fb81a" : lime });
  for (let i = 0; i < 6; i++) k.box("gloss", [-.5 + i * .2, .0, 1.45], [.16, .14, .34], { r: .035, soft: 2, color: i === 2 ? lime : "#cfc8cf" });
  k.rod("alloy", [w / 2 - .5, -.4, -d / 2 + .3], [w / 2 + .9, 2.8, -d / 2 - .4], .035);
  k.ball("alloy", [w / 2 + .9, 2.8, -d / 2 - .4], .07);
  return k.build();
}
export function cassette(k: Kit, w: number, d: number) {
  k.box("plastic", [0, -.34, 0], [w, .68, d], { r: .14, soft: 4, color: "#1d1a17" });
  k.box("plastic", [0, .0, d * .36], [w * .62, .1, d * .24], { r: .04, soft: 2, color: "#25211d" });
  k.print([0, .003, -.3], [w - .7, d * .62], [620, 280], (c, cw, ch) => {
    c.fillStyle = "#efe3c4"; c.fillRect(0, 0, cw, ch); ["#d9742a", amber, "#a33424"].forEach((color, i) => { c.fillStyle = color; c.fillRect(0, ch - 66 + i * 22, cw, 22); });
    c.fillStyle = "#1a1512"; c.font = "bold 70px 'Arial Narrow', Impact, sans-serif"; c.fillText("tapecut", 30, 74); c.font = "26px 'Chalkboard SE', cursive"; c.fillText("escape mix  side A", 330, 66, 270);
  }, { turn: [-Math.PI / 2, 0, 0] });
  k.box("gloss", [0, .002, -.1], [2.5, .03, .95], { r: .12, soft: 3, color: "#120f0d" });
  for (const s of [-1, 1]) { k.ring("gloss", [s * 1.55, .01, -.1], .4, .05, { turn: [Math.PI / 2, 0, 0], color: "#f4efe2" }); for (let i = 0; i < 6; i++) k.box("gloss", [s * 1.55 + Math.cos(i * 1.047) * .3, .01, -.1 + Math.sin(i * 1.047) * .3], [.14, .05, .07], { r: .015, turn: [0, -i * 1.047, 0], color: "#f4efe2" }); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.drum("alloy", [x * (w / 2 - .28), .004, z * (d / 2 - .28)], .1, .03, { sides: 24 }); k.box("rubber", [x * (w / 2 - .28), .021, z * (d / 2 - .28)], [.13, .006, .025], { r: 0, color: "#111" }); }
  // A loop of tape that got away.
  k.cable("rubber", [[-1.6, -.3, d / 2], [-2.4, -.9, d / 2 + .8], [-.6, -1.5, d / 2 + 1.5], [1.2, -.7, d / 2 + 1], [2.6, -1.4, d / 2 + .4], [1.5, -.3, d / 2]], .05, { color: "#2c1a10", steps: 70, sides: 4 });
  return k.build();
}
export function reel(k: Kit, w: number) {
  const r = w / 2;
  k.lathe("alloy", [0, 0, 0], [[r - .42, .0], [r - .05, 0], [r, -.03], [r - .04, -.09], [r - .42, -.09]], { sides: 96, color: "#cfd4d6" });
  k.lathe("alloy", [0, 0, 0], [[0, .02], [.95, .02], [1, -.02], [.95, -.09], [0, -.09]], { sides: 64, color: "#cfd4d6" });
  // Three broad arms with the wound tape showing in between.
  for (let i = 0; i < 3; i++) k.at([0, 0, 0], [0, i * Math.PI * 2 / 3, 0], () => { k.box("alloy", [r * .52, -.045, 0], [r * .94, .09, 1.25], { r: .03, soft: 2, color: "#c4cacc" }); k.box("led", [r * .56, .003, 0], [r * .5, .006, .05], { r: 0, color: "#b8741c" }); for (const x of [.36, .78]) k.drum("alloy", [r * x, .006, .42], .06, .03, { sides: 6 }); });
  k.lathe("rubber", [0, 0, 0], [[.9, -.1], [r - .5, -.12], [r - .5, -1.05], [.9, -1.05]], { sides: 96, color: "#5a3216" });
  for (let i = 0; i < 14; i++) k.ring("gloss", [0, -.112, 0], 1.05 + i * .145, .012, { turn: [Math.PI / 2, 0, 0], color: i % 3 ? "#6d3d1a" : amber });
  k.lathe("alloy", [0, -1.1, 0], [[0, .08], [r - .05, .08], [r, .04], [r - .05, 0], [0, 0]], { sides: 96, color: "#aab0b3" });
  k.ring("alloy", [0, .03, 0], .42, .06, { turn: [Math.PI / 2, 0, 0], color: amber });
  k.lathe("rubber", [0, .02, 0], [[0, .01], [.3, .01], [.34, 0]], { color: "#17130f" });
  return k.build();
}
export function stairs(k: Kit, w: number, d: number, slope: number) {
  const n = 20, tread = d / n, rise = tread * -slope;
  for (let i = 0; i < n; i++) {
    const z = d / 2 - tread * (i + .5), y = -slope * -z;
    k.box("stone", [0, y - .3, z], [w, .6, tread + .06], { r: .035, soft: 2, color: "#d8cdbd" });
    // Red carpet over every tread and riser, held by a brass rod.
    k.box("fabric", [0, y - .005, z], [w * .56, .03, tread + .02], { r: .012, color: "#a3161c" }); k.box("fabric", [0, y - rise / 2, z + tread / 2 + .035], [w * .56, rise, .03], { r: .01, color: "#8d1218" });
    k.rod("alloy", [-w * .3, y - rise + .03, z + tread / 2 + .06], [w * .3, y - rise + .03, z + tread / 2 + .06], .018, { color: gold, sides: 6 });
    for (const s of [-1, 1]) if (i % 2 === 0) k.lathe("stone", [s * (w / 2 - .2), y, z], [[0, 0], [.1, 0], [.1, .06], [.05, .12], [.095, .34], [.045, .62], [.08, .72], [.08, .78], [0, .78]], { color: "#e6dccb", sides: 14 });
  }
  for (const s of [-1, 1]) {
    k.rod("wood", [s * (w / 2 - .2), slope * d / 2 + .86, d / 2], [s * (w / 2 - .2), -slope * d / 2 + .86, -d / 2], .075, { color: "#5a2e1a", sides: 14 });
    for (const e of [-1, 1]) { const y = -slope * e * -d / 2 * -1; k.lathe("stone", [s * (w / 2 - .2), -y, -e * d / 2 * -1], [[0, -.3], [.18, -.3], [.18, .1], [.13, .16], [.13, .9], [.2, .96], [.2, 1.04], [0, 1.04]], { color: "#d8cdbd", sides: 20 }); k.ball("alloy", [s * (w / 2 - .2), -y + 1.18, e * d / 2], .17, { color: gold }); }
  }
  // Broken stringer underneath, where it was torn out of its hall.
  k.at([0, -.75, 0], [Math.atan(slope) * -1, 0, 0], () => { k.box("stone", [0, 0, 0], [w - .5, .5, d - .4], { r: .1, soft: 2, color: "#8f857a" }); for (let i = 0; i < 5; i++) k.add("stone", slabGeometry(1.4, 1.1, .7, 700 + i, 1), [(k.random() - .5) * 3, -.5, (k.random() - .5) * d * .8], { color: "#7d746a" }); });
  return k.build();
}
export function portal(k: Kit, w: number, d: number) {
  k.add("stone", slabGeometry(w, d, 1.1, 812, .6), [0, 0, 0], { color: "#8d86a0" });
  const z = -.4;
  for (const s of [-1, 1]) { k.box("wood", [s * 1.12, 1.62, z], [.26, 3.3, .42], { r: .04, soft: 2, grain: 1, color: "#b98a62" }); k.box("wood", [s * 1.32, 1.6, z + .1], [.14, 3.2, .3], { r: .03, soft: 2, grain: 1, color: "#8f6644" }); k.box("led", [s * .98, 1.6, z], [.03, 3.16, .3], { r: .01, color: "#ffb45a" }); }
  k.box("wood", [0, 3.32, z], [2.8, .28, .46], { r: .04, soft: 2, grain: 0, color: "#b98a62" }); k.box("wood", [0, 3.54, z], [3.1, .16, .56], { r: .05, soft: 2, grain: 0, color: "#8f6644" }); k.box("led", [0, 3.16, z], [1.94, .03, .3], { r: .01, color: "#ffb45a" });
  k.box("plastic", [0, 3.86, z + .05], [1.5, .4, .12], { r: .05, soft: 3, color: "#120d1c" }); k.print([0, 3.86, z + .115], [1.38, .3], [300, 66], (c, cw, ch) => { c.fillStyle = "#120d1c"; c.fillRect(0, 0, cw, ch); c.fillStyle = "#ffd9a0"; c.font = "bold 44px 'Helvetica Neue', Arial, sans-serif"; c.textAlign = "center"; c.fillText("WHAT NEXT?", cw / 2, 49, cw - 16); });
  const root = k.build(), sheet = new Mesh(new PlaneGeometry(1.96, 3.16), new ShaderMaterial({ uniforms: heat, side: DoubleSide, transparent: true, blending: AdditiveBlending, depthWrite: false, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `uniform float uTime; varying vec2 vUv; ${cloudNoise} void main() { vec2 p = (vUv - .5) * vec2(1., 1.6); float d = length(p), a = atan(p.y, p.x) + 1.6 / (d + .15) - uTime * 1.1; float n = cloud(vec2(cos(a), sin(a)) * 2.2 + d * 3.); float rim = smoothstep(.22, .5, max(abs(vUv.x - .5), abs(vUv.y - .5))); vec3 c = mix(vec3(.5, .18, 1.1), vec3(2.6, 1.25, .4), smoothstep(.35, .7, n)); gl_FragColor = vec4(c * (n * n * 1.5 * smoothstep(.05, .4, d) + rim * .5), 1.); }` }));
  sheet.position.set(0, 1.6, z); root.add(sheet);
  return root;
}

// A tumbled rock: a ball pushed in and out, with a few flat breaks.
function boulder(seed: number) {
  const geometry = new IcosahedronGeometry(1, 5), { position } = geometry.attributes, random = stream(seed), cuts = Array.from({ length: 9 }, () => [new Vector3(random() - .5, random() - .5, random() - .5).normalize(), .6 + random() * .3] as const), waves = Array.from({ length: 7 }, () => new Vector3(random() - .5, random() - .5, random() - .5).multiplyScalar(5 + random() * 9)), p = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).normalize(); let r = 1; waves.forEach((w, j) => { r += Math.sin(p.dot(w) + j) * .055; });
    for (const [n, d] of cuts) { const reach = p.dot(n); if (reach * r > d) r = d / reach; }
    position.setXYZ(i, p.x * r, p.y * r, p.z * r);
  }
  const smooth = mergeVertices(geometry.deleteAttribute("normal").deleteAttribute("uv")); smooth.computeVertexNormals(); smooth.setAttribute("uv", new BufferAttribute(new Float32Array(smooth.attributes.position.count * 2), 2));
  return smooth;
}

// The living room he wakes up in. Every pane of it is a tile that can leave.
function livingRoom(finishes: Finishes, sheet: Sheet) {
  const root = new Group(), [cx, , cz] = spot("couch").at, W = 9, D = 9, H = 3, floor = -.9, size = .5, random = stream(515), z0 = cz - 1.4;
  const places: { at: Vector3; turn: Euler; push: Vector3; spin: Vector3; delay: number }[] = [], shades: Color[] = [], source = new Vector3(cx, .8, cz);
  const cover = (nu: number, nv: number, where: (u: number, v: number) => V3, turn: V3, tone: (u: number, v: number) => string) => {
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const at = new Vector3(...where((i + .5) * size, (j + .5) * size)), push = at.clone().sub(source); const far = push.length();
      push.normalize().multiplyScalar(7 + random() * 9); push.y += (random() - .4) * 4;
      places.push({ at, turn: new Euler(...turn), push, spin: new Vector3(random() - .5, random() - .5, random() - .5).multiplyScalar(7), delay: far * .035 + random() * .16 }); shades.push(new Color(tone((i + .5) * size, (j + .5) * size)));
    }
  };
  const wood = ["#a9805a", "#b48a62", "#9c7450", "#ad8560"], wall = (_: number, v: number) => v < .5 ? "#efe8da" : v < 1.5 ? "#7f9a94" : "#cfd6cb";
  cover(W / size, D / size, (u, v) => [cx - W / 2 + u, floor, z0 - D / 2 + v], [0, 0, 0], u => wood[Math.floor(u / size) % 4]);
  cover(W / size, D / size, (u, v) => [cx - W / 2 + u, floor + H, z0 - D / 2 + v], [0, 0, 0], () => "#e9e5da");
  for (const s of [-1, 1]) {
    cover(D / size, Math.floor(H / size), (u, v) => [cx + s * W / 2, floor + v, z0 - D / 2 + u], [0, 0, Math.PI / 2], wall);
    cover(W / size, Math.floor(H / size), (u, v) => [cx - W / 2 + u, floor + v, z0 + s * D / 2], [Math.PI / 2, 0, 0], wall);
  }
  const tiles = new InstancedMesh(new BoxGeometry(size, .05, size), new MeshStandardMaterial({ roughness: .85 }), places.length);
  tiles.frustumCulled = false; tiles.receiveShadow = true; places.forEach((_, i) => tiles.setColorAt(i, shades[i])); root.add(tiles);
  // Quiet things that leave last.
  const k = new Kit(finishes, sheet, 520), loose: { group: Group; push: Vector3; spin: Vector3; from: Vector3 }[] = [];
  const add = (at: V3, turn = 0) => { const group = k.build(); group.position.set(cx + at[0], floor + at[1], cz + at[2]); group.rotation.y = turn; root.add(group); loose.push({ group, from: group.position.clone(), push: group.position.clone().sub(source).normalize().multiplyScalar(5 + random() * 4), spin: new Vector3(random() - .5, random() - .5, random() - .5).multiplyScalar(3) }); };
  k.lathe("steel", [0, 0, 0], [[0, .04], [.17, .03], [.18, 0], [.02, .05], [.016, 1.5], [0, 1.5]], { color: "#2e3236" }); k.lathe("fabric", [0, 1.42, 0], [[.27, 0], [.17, .34]], { color: "#f3dfb4" }); k.ball("led", [0, 1.56, 0], .07, { color: "#ffcf8a" }); add([2.75, .03, .5]);
  k.lathe("stone", [0, 0, 0], [[0, 0], [.17, 0], [.23, .38], [.2, .38], [.18, .3], [0, .3]], { color: "#b9674a" }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .28 + i % 3 * .1; k.cable("fabric", [[0, .3, 0], [Math.cos(a) * r * .5, .85 + i % 4 * .1, Math.sin(a) * r * .5], [Math.cos(a) * r, 1.05 + i % 4 * .12, Math.sin(a) * r]], .016, { color: "#3f6b3c", sides: 5 }); k.ball("fabric", [Math.cos(a) * r, 1.05 + i % 4 * .12, Math.sin(a) * r], .13, { color: i % 2 ? "#4c7d45" : "#5d8f50" }); } add([-2.9, .03, .7]);
  k.box("wood", [0, 0, 0], [1.7, 1.05, .06], { r: .015, grain: 0, color: "#3b2a1d" }); k.print([0, 0, -.034], [1.56, .92], [300, 176], (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#f1c98a"); g.addColorStop(1, "#d98a6a"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#fbeec9"; c.beginPath(); c.arc(w * .68, 66, 24, 0, 7); c.fill(); for (let i = 0; i < 3; i++) { c.fillStyle = ["#a8806f", "#6f6a6e", "#3f5a5c"][i]; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 6) c.lineTo(x, 104 + i * 24 - 26 * Math.sin(x * .013 + i * 1.8)); c.lineTo(w, h); c.fill(); } }, { turn: [0, Math.PI, 0] }); add([0, 2.15, 2.98]);
  k.box("fabric", [0, 0, 0], [4.4, .03, 2.6], { r: .012, color: "#8a4b3b" }); k.box("fabric", [0, .006, 0], [4, .03, 2.2], { r: .012, color: "#d9c7a4" }); add([0, .05, -1.6]);
  k.lathe("wood", [0, 0, 0], [[0, .42], [.62, .42], [.64, .4], [.62, .37], [0, .37]], { color: "#8d6242", sides: 40 }); for (const a of [0, 2.1, 4.2]) k.rod("wood", [Math.cos(a) * .4, .38, Math.sin(a) * .4], [Math.cos(a) * .5, 0, Math.sin(a) * .5], .026, { color: "#6d4a31" }); k.lathe("gloss", [.1, .43, 0], [[0, 0], [.05, 0], [.055, .1], [.048, .1], [.044, .01], [0, .01]], { color: "#c8503a" }); add([1.5, .03, -2.1]);
  const at = new Vector3(), q = new Quaternion(), base = new Quaternion(), e = new Euler(), scale = new Vector3(), m = new Matrix4();
  let last = -1;
  return {
    root,
    // t: seconds since the walls gave way.
    update(t: number) {
      root.visible = t < 3.4; if (!root.visible || (t <= 0 && last <= 0 && last !== -1)) return;
      last = t;
      places.forEach(({ at: from, turn, push, spin, delay }, i) => {
        const go = Math.max(0, t - delay), ease = go > 0 ? .55 * (1 - Math.exp(-go * 2.6)) + go * .35 : 0;
        at.copy(from).addScaledVector(push, ease); base.setFromEuler(turn); q.setFromEuler(e.set(spin.x * go, spin.y * go, spin.z * go)).multiply(base);
        const s = go > 0 ? Math.max(0, 1 - go / 2.5) ** 1.3 : 1; tiles.setMatrixAt(i, m.compose(at, q, scale.set(s, s, s)));
      });
      tiles.instanceMatrix.needsUpdate = true;
      for (const { group, push, spin, from } of loose) { const go = Math.max(0, t - .25); group.position.copy(from).addScaledVector(push, go * .8); group.rotation.set(spin.x * go * .5, spin.y * go * .5, spin.z * go * .5); group.scale.setScalar(Math.max(.001, 1 - MathUtils.smoothstep(go, 1.4, 3))); }
    },
  };
}

export function spaceZone(finishes: Finishes, sheet: Sheet) {
  const root = new Group(), random = stream(88), hole = new Vector3(0, -46, -1440);
  // The black hole: a shadow, its photon ring, the disk in front, and the far
  // side of that disk bent up and over by the light's own path.
  const disk = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({ uniforms: { ...heat, uPull: { value: 0 } }, transparent: true, premultipliedAlpha: true, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform float uTime, uPull; varying vec2 vUv; ${cloudNoise}
      vec3 fire(float v) { return v < .5 ? mix(vec3(.05, .006, .03), vec3(.8, .16, .035), v * 2.) : mix(vec3(.8, .16, .035), vec3(1.45, .82, .4), v * 2. - 1.); }
      float swirl(float r, float a) { float w = uTime * (.5 + uPull) / pow(r, 1.4); float x = a + w; vec2 c = vec2(cos(x), sin(x)); return cloud(c * r * 1.3 + r * 2.4) * .6 + cloud(vec2(r * 9., cos(x * 1.) * 1.4 + sin(x * 2.))) * .5; }
      void main() {
        vec2 p = (vUv - .5) * 11.; float tilt = .16; p = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * p;
        float d = length(p); vec2 q = vec2(p.x, p.y / .17); float r = length(q);
        vec3 c = vec3(0.); float shade = 1. - smoothstep(.985, 1.02, d);
        // Bent image over the top and, thinner, underneath.
        float top = smoothstep(-.5, .9, p.y / d), arc = smoothstep(1.05, 1.16, d) * smoothstep(2.15 - .6 * (1. - top), 1.2, d);
        c += fire(clamp(.95 - (d - 1.1) * .75, 0., 1.) * (.45 + .9 * swirl(d * 1.5, atan(p.y, p.x)))) * arc * (.2 + .62 * top);
        c += vec3(1.7, 1.15, .75) * exp(-pow((d - 1.045) * 34., 2.));
        c *= 1. - shade;
        float band = smoothstep(1.35, 1.75, r) * smoothstep(5.2, 2.2, r), front = p.y < 0. ? 1. : smoothstep(1., 1.06, d);
        float beam = 1. - .5 * p.x / max(r, 1.);
        c += fire(clamp((1.12 - (r - 1.5) * .27) * (.08 + 1.35 * swirl(r, atan(q.y, q.x))), 0., 1.)) * band * front * beam * .92;
        // Glow that fades to nothing at the edge of the quad.
        float glow = smoothstep(5.4, 1., d); c += (vec3(.3, .09, .05) * pow(glow, 4.) + vec3(.05, .03, .12) * glow * glow) * (1. - shade) * .45;
        gl_FragColor = vec4(c, max(shade * (1. - band * front * .9), clamp(band * front * .75, 0., 1.)));
      }` }));
  disk.position.copy(hole); disk.scale.setScalar(1250); disk.renderOrder = -8; disk.frustumCulled = false; root.add(disk);

  // A ringed giant, lit from the side the disk is on.
  const giant = new Group(), sun = new Vector3(.75, .25, .1).normalize(), look = `varying vec3 vN, vP; void main() { vN = mat3(modelMatrix) * normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  giant.add(new Mesh(new SphereGeometry(1, 72, 48), new ShaderMaterial({ uniforms: { ...heat, uSun: { value: sun } }, vertexShader: look, fragmentShader: `uniform float uTime; uniform vec3 uSun; varying vec3 vN, vP; ${cloudNoise}
    void main() { vec3 n = normalize(vN), v = normalize(vP); float a = atan(v.z, v.x), w = cloud(vec2(a * 3. + uTime * .01, v.y * 7.)); float b = cloud(vec2(v.y * 13. + w * 1.6, 3.)), f = cloud(vec2(a * 6., v.y * 34. + w * 4.));
      vec3 c = mix(vec3(.2, .13, .42), vec3(.86, .5, .46), smoothstep(.3, .7, b)); c = mix(c, vec3(.96, .8, .66), smoothstep(.55, .8, f) * .5); c = mix(c, vec3(.1, .16, .4), smoothstep(.55, .95, abs(v.y)));
      float l = dot(n, uSun), lit = smoothstep(-.12, .85, l); float ring = smoothstep(.05, .0, abs(v.y - .13 - .1 * v.x)) * .45;
      vec3 eye = vec3(0., 0., 1.); float rim = pow(1. - max(n.z, 0.), 3.);
      gl_FragColor = vec4(c * (lit * 1.25 * (1. - ring) + .02) + vec3(.35, .3, .9) * rim * smoothstep(-.3, .5, l) * .7, 1.); }` })));
  const ring = new Mesh(new RingGeometry(1.32, 2.35, 160, 1), new ShaderMaterial({ uniforms: { ...heat, uSun: { value: sun } }, side: DoubleSide, transparent: true, depthWrite: false, vertexShader: look, fragmentShader: `uniform vec3 uSun; varying vec3 vN, vP; ${cloudNoise}
    void main() { float r = length(vP.xy), g = cloud(vec2(r * 26., 1.)), f = cloud(vec2(r * 90., 5.)); float a = smoothstep(1.32, 1.4, r) * smoothstep(2.35, 2.25, r) * (.25 + .9 * smoothstep(.3, .65, g)) * (.6 + .6 * f); a *= 1. - .85 * smoothstep(.03, .0, abs(r - 1.93));
      gl_FragColor = vec4(mix(vec3(.75, .55, .5), vec3(.6, .62, .95), smoothstep(1.4, 2.3, r)) * (.5 + .5 * f), a * .85); }` }));
  ring.rotation.x = 1.32; giant.add(ring); giant.position.set(-420, 95, -1270); giant.scale.setScalar(150); giant.rotation.set(.12, 0, .3); giant.traverse(node => { node.renderOrder = -7; }); root.add(giant);
  const moon = new Mesh(new SphereGeometry(20, 32, 24), (giant.children[0] as Mesh).material); moon.position.set(330, 120, -1160); moon.renderOrder = -7; root.add(moon);

  // Rubble from the lab, keeping him company.
  for (let i = 0; i < 4; i++) { const rock = new Kit(finishes, sheet, 830 + i); rock.add("stone", boulder(840 + i)); root.add(repeat(rock.build(false), Array.from({ length: 92 }, () => { const s = random() > .5 ? 1 : -1, out = 9 + random() ** 1.5 * 70, big = .16 + random() ** 4 * (out > 26 ? 5 : 1.1); return placed([s * out, -14 + random() * 26 - out * .1, 7 - marks.space - random() * 300], [random() * 6, random() * 6, random() * 6], [big, big * (.6 + random()), big]); }), ["#5a5470", "#77708c", "#3c3850", "#8a7a86"])); }
  const stray = new Kit(finishes, sheet, 846); stray.add("stone", boulder(847)); root.add(repeat(stray.build(), bumps.filter(({ level }) => level === 3).map(({ x, z }) => placed([x * 1.12, 2.2, z], [x, z, 0], 1.15)), ["#8d86a0", "#77708c"]));
  const bits = new Kit(finishes, sheet, 850), drift: { group: Group; at: Vector3; spin: V3 }[] = [];
  for (let i = 0; i < 18; i++) {
    const s = i % 2 ? 1 : -1; if (i % 3 === 0) bits.lathe("gloss", [0, 0, 0], [[0, 0], [.5, 0], [.56, .85], [.5, .85], [.46, .06], [0, .06]], { color: "#d9d2c3" }); else if (i % 3 === 1) { bits.box("plastic", [0, 0, 0], [1, .4, 1], { r: .12, soft: 3, color: "#d8d4c8" }); bits.box("plastic", [0, .24, 0], [.78, .16, .78], { r: .09, soft: 3, color: "#eeeadf" }); } else bits.lathe("alloy", [0, 0, 0], [[.18, 0], [.9, 0], [.92, .02], [.9, .04], [.18, .04]], { color: "#c9b8ff", sides: 48 });
    const group = bits.build(false), at = new Vector3(s * (5.4 + random() * 4), 2.5 + random() * 5, -marks.space - 6 - i * 12.4); group.position.copy(at); root.add(group); drift.push({ group, at, spin: [random() - .5, random() - .5, random() - .5] });
  }
  // The work itself, on panels along the way. Fetched while he plays the lab.
  const loader = new TextureLoader(), panels = ["fuzzbox", "tapecut", "workbook", "goeddy", "dictation", "geography-games"].map((name, i) => {
    const material = new MeshBasicMaterial({ color: "#1b1730" }), s = i % 2 ? 1 : -1, group = new Group(), picture = new Mesh(new PlaneGeometry(5.6, 3.5), material);
    loader.load(`/projects/${name}.webp`, map => { map.colorSpace = SRGBColorSpace; const wide = (map.image as HTMLImageElement).width / (map.image as HTMLImageElement).height / 1.6; if (wide > 1) { map.repeat.x = 1 / wide; map.offset.x = (1 - 1 / wide) / 2; } else { map.repeat.y = wide; map.offset.y = 1 - wide; } material.map = map; material.color.setScalar(.62); material.needsUpdate = true; }, undefined, () => {});
    bits.plate("steel", [0, 0, -.06], [5.9, 3.8, .12], [], { r: .16, bevel: .03, color: "#2a2540" }); group.add(bits.build(false), picture); picture.position.z = .012;
    group.position.set(s * (9.6 + i % 3), 4.6 + i % 2 * 1.4, -marks.space - 19 - i * 27); group.rotation.y = -s * .62; root.add(group);
    return { group, y: group.position.y };
  });
  const room = livingRoom(finishes, sheet); root.add(room.root);
  return {
    root, disk, hole,
    pull(value: number) { (disk.material as ShaderMaterial).uniforms.uPull.value = value; },
    update(t: number, shatter: number, eye: Vector3) {
      room.update(shatter); disk.lookAt(eye); const visible = shatter > 0; disk.visible = giant.visible = moon.visible = visible;
      if (!visible) return;
      drift.forEach(({ group, at, spin }, i) => { group.position.y = at.y + .5 * Math.sin(t * .4 + i); group.rotation.set(spin[0] * t, spin[1] * t, spin[2] * t); });
      panels.forEach(({ group, y }, i) => { group.position.y = y + .35 * Math.sin(t * .5 + i * 1.7); group.rotation.z = .03 * Math.sin(t * .37 + i); });
    },
  };
}
