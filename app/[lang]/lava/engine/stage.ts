import {
  ACESFilmicToneMapping, BackSide, Color, DirectionalLight, HalfFloatType, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  PointLight, Scene, SphereGeometry, SpotLight, Vector2, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { heat } from "./materials";
import { horizon } from "./sky";

// A tiny painted room for reflections: a glowing floor, a cold skylight, a
// strip lamp and dark walls. Metal and glass read nothing else.
function surroundings(gl: WebGLRenderer, space = false) {
  const scene = new Scene(), pmrem = new PMREMGenerator(gl);
  const panel = (color: string, power: number, w: number, h: number, at: [number, number, number]) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }));
    mesh.position.set(...at); mesh.lookAt(0, 0, 0); scene.add(mesh);
  };
  scene.add(new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: "#080b0e", side: BackSide })));
  if (space) { panel("#ffb070", 7, 5, 3, [0, 1, -8]); panel("#6a5cff", 1.6, 14, 9, [-9, 4, 3]); panel("#2f8fd0", 1.5, 9, 9, [9, -2, 4]); panel("#c9b8ff", 2.4, 6, 2, [0, 9, 2]); panel("#3a1d70", 1, 14, 14, [0, -8, 0]); }
  else {
    panel("#ff4a10", 1.9, 13, 13, [0, -5, 0]);
    for (let i = 0; i < 9; i++) panel("#ffb35a", 7, .5, 2.2 + i % 3, [Math.sin(i * 2.4) * 5, -4.6, Math.cos(i * 1.7) * 5]);
    panel("#5fa9c6", 5.5, 4.4, 2.6, [-1.5, 7, -2]); panel("#5fa9c6", 2.6, .5, 5, [6, 5, 4]); panel("#3b6e8c", 1.6, 9, 2, [-8, 3, 0]);
  }
  const { texture } = pmrem.fromScene(scene, .035);
  scene.traverse(node => { if (node instanceof Mesh) { node.geometry.dispose(); (node.material as MeshBasicMaterial).dispose(); } });
  pmrem.dispose();
  return texture;
}

// How each place is lit. Neighbours are blended as he walks through the door.
type Mood = { sun: string; power: number; from: readonly [number, number, number]; rim: string; rimPower: number; sky: string; ground: string; fill: number; haze: string; air: number; far: number; glow: string; glowPower: number; shine: number; pools: number; key: number };
const moods: Mood[] = [
  { sun: "#6fb4d2", power: 3, from: [-3.2, 9, 3.4], rim: "#4a8cab", rimPower: 2.4, sky: "#5c9ab8", ground: "#8f3a18", fill: 1.15, haze: "#260d06", air: .042, far: .009, glow: "#ff5a14", glowPower: 1.75, shine: .42, pools: 1, key: 1 },
  { sun: "#ffbd70", power: 6.4, from: [-7, 6.6, -5], rim: "#8f7df0", rimPower: 1.1, sky: "#7d7fd6", ground: "#d9683c", fill: 1.45, haze: "#c9694f", air: .0045, far: .0036, glow: "#ff5a14", glowPower: 1.2, shine: .5, pools: 1, key: .55 },
  { sun: "#ffcf9e", power: 4.4, from: [5, 8, -5], rim: "#a9b4ff", rimPower: 1.5, sky: "#6a78d8", ground: "#5a2f8f", fill: 1.55, haze: "#0b0c22", air: 0, far: .0016, glow: "#7a4cff", glowPower: 0, shine: .55, pools: 0, key: .8 },
  // The living room, for a moment.
  { sun: "#fff0d8", power: 2.4, from: [4, 8, -3], rim: "#dfe8ff", rimPower: .8, sky: "#eef0ea", ground: "#b99a78", fill: 2.1, haze: "#d8cfc0", air: 0, far: 0, glow: "#ff5a14", glowPower: 0, shine: .5, pools: 0, key: .5 },
  // The metro: cold tubes above, melt between the platforms.
  { sun: "#c4ece2", power: 2.7, from: [-2.4, 9, 3], rim: "#5fb8a8", rimPower: 1.9, sky: "#8fc4ba", ground: "#a8441c", fill: 1.35, haze: "#1f120e", air: .012, far: .0085, glow: "#ff5a14", glowPower: 1.35, shine: .42, pools: 1, key: .9 },
  // Inside the volcano, under a red sky.
  { sun: "#ffc08a", power: 4.2, from: [-5, 8, -3.4], rim: "#8a7cf0", rimPower: 1.5, sky: "#a06a8c", ground: "#e0561c", fill: 1.5, haze: "#7d2a1c", air: .009, far: .0062, glow: "#ff5a14", glowPower: 1.5, shine: .45, pools: 1, key: .8 },
  // The safe room at night: one warm bulb, and cold concrete all round.
  { sun: "#ffe2c0", power: .42, from: [1.6, 9, 4.4], rim: "#7fa4cc", rimPower: .4, sky: "#b3a696", ground: "#6b5a4a", fill: .46, haze: "#07090c", air: 0, far: 0, glow: "#ff5a14", glowPower: 0, shine: .3, pools: 0, key: .5 },
];

export function makeStage(host: HTMLElement, still: boolean) {
  const gl = new WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap;
  gl.toneMapping = ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
  host.append(gl.domElement);
  const scene = new Scene(), camera = new PerspectiveCamera(54, 1, .12, 1900);
  scene.background = new Color("#05080a");
  const near = surroundings(gl), distant = surroundings(gl, true); scene.environment = near; scene.environmentIntensity = .42;

  // Cold moonlight through the roof: the only light that throws shadows.
  const moon = new DirectionalLight("#6fb4d2", 3.6);
  moon.position.set(-3.2, 9, 3.4); moon.target.position.set(0, 0, -.6); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048); moon.shadow.radius = 4; moon.shadow.bias = -.0004; moon.shadow.normalBias = .03;
  Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
  // Rim from behind, so silhouettes come off the walls.
  const rim = new DirectionalLight("#4a8cab", 2.6); rim.position.set(4, 5, -7);
  const fill = new HemisphereLight("#4f8aa8", "#ff5a14", 1);
  // Three wandering pools of lava light for highlights and direction.
  const pools = [0, 1, 2].map(i => { const light = new PointLight(i === 1 ? "#ff8a3a" : "#ff5a14", 0, 8, 1.7); scene.add(light); return light; });
  const lamp = new SpotLight("#ffc98a", 9, 3.2, .75, .7, 1.6);
  // Two small lamps travel with him: a neutral key by the lens, and a cold
  // one behind his shoulders that cuts him out of the background.
  const key = new PointLight("#ffe6cf", 5.2, 3.4, 1.5), edge = new PointLight("#6cc4e6", 7, 2.6, 1.6);
  scene.add(key, edge, moon, moon.target, rim, fill, lamp, lamp.target, rim.target);

  // A phone has few points and packs three pixels into each, so it needs, and
  // can afford, a denser picture than a desk screen. Its pixels are too small
  // to show the difference between two and four samples.
  const phone = Math.min(window.screen.width, window.screen.height) < 500, most = Math.min(window.devicePixelRatio || 1, phone ? 2.25 : 1.5), least = Math.min(most, phone ? 1.5 : .7);
  const size = new Vector2(), target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: phone ? 2 : 4 });
  const composer = new EffectComposer(gl, target), bloom = new UnrealBloomPass(size, .3, .42, 1.35);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());

  // limit: the longest frame that still counts as smooth, in milliseconds.
  let ratio = most, slow = 0, fast = 0, limit = 19.5, mean = 16, before = 0;
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    gl.setPixelRatio(ratio); gl.setSize(w, h); composer.setPixelRatio(ratio); composer.setSize(w, h);
  };
  const watch = new ResizeObserver(resize); watch.observe(host); resize();
  const mix = new Color(), blend = (into: Color, pick: "sun" | "rim" | "sky" | "ground" | "haze" | "glow", a: Mood, b: Mood, t: number) => into.set(a[pick]).lerp(mix.set(b[pick]), t);
  const now = { from: [0, 9, 3] as [number, number, number], fill: 1, pools: 1, key: 1 }, snap = 26 / 2048;
  return {
    // Blend two moods. 0 lab, 1 street, 2 space, 3 living room,
    // 4 metro, 5 volcano, 6 the safe room of another game.
    mood(from: number, to: number, t: number) {
      scene.environment = to === 2 ? distant : near;
      const a = moods[from], b = moods[to], at = (pick: "power" | "rimPower" | "fill" | "air" | "far" | "glowPower" | "shine" | "pools" | "key") => a[pick] + (b[pick] - a[pick]) * t;
      blend(moon.color, "sun", a, b, t); moon.intensity = at("power"); blend(rim.color, "rim", a, b, t); rim.intensity = at("rimPower"); blend(fill.color, "sky", a, b, t); blend(fill.groundColor, "ground", a, b, t);
      blend(heat.uHaze.value, "haze", a, b, t); horizon.copy(heat.uHaze.value).multiplyScalar(1.05); heat.uAir.value = at("air"); heat.uFar.value = at("far"); blend(heat.uGlow.value, "glow", a, b, t).multiplyScalar(at("glowPower"));
      scene.environmentIntensity = at("shine"); now.fill = at("fill"); now.pools = at("pools"); now.key = at("key"); for (const i of [0, 1, 2]) now.from[i] = a.from[i] + (b.from[i] - a.from[i]) * t;
    },
    gl, scene, camera, lamp, edge, resize,
    get ratio() { return ratio; },
    // Give up pixels before giving up frames, and take them back slowly.
    pace(ms: number) {
      mean += (ms - mean) * .05; slow = ms > limit ? slow + 1 : Math.max(0, slow - .5); fast = ms < limit * .88 ? fast + 1 : 0;
      if (slow > 40 && ratio > least) { if (ratio === most) before = mean; ratio = Math.max(least, ratio - (phone ? .25 : .15)); slow = fast = 0; resize(); }
      // Fewer pixels bought nothing: the phone is saving power and holds every
      // page to 30 frames. Take the sharp picture back and accept that pace.
      else if (slow > 40 && before && mean > before * .9) { limit = before * 1.2; before = 0; ratio = most; slow = fast = 0; resize(); }
      else if (fast > 1500 && ratio < most) { ratio = Math.min(most, ratio + .1); fast = 0; resize(); }
    },
    render(t: number, lava: number, focus: { x: number; y: number; z: number }) {
      key.position.set(focus.x + (camera.position.x - focus.x) * .36 - .5, focus.y + 1.7, focus.z + (camera.position.z - focus.z) * .36); key.intensity = 5.2 * now.key;
      // The shadow box moves in whole texels, so edges do not crawl.
      const sx = Math.round(focus.x / snap) * snap, sz = Math.round((focus.z - 4) / snap) * snap; moon.target.position.set(sx, 0, sz); moon.position.set(sx + now.from[0] * 2.6, now.from[1] * 2.6, sz + now.from[2] * 2.6); rim.position.set(focus.x + (now.pools ? 4 : -5), now.pools ? 5 : 7, focus.z + (now.pools ? -7 : 9)); rim.target.position.set(focus.x, 0, focus.z);
      edge.position.set(focus.x + .55, focus.y + 1.75, focus.z - .85);
      const flicker = still ? 1 : 1 + .07 * Math.sin(t * 5.1) * Math.sin(t * 2.3) + .045 * Math.sin(t * 13.7 + Math.sin(t * 3)) + .03 * Math.sin(t * 23);
      heat.uFlicker.value = flicker;
      pools.forEach((light, i) => {
        const a = t * .13 + i * 2.1, near = i === 0;
        light.position.set(near ? focus.x * .8 + Math.sin(t * .4) * .5 : (i === 1 ? -2.9 : 2.9) + Math.sin(a) * .6, lava + .42, near ? focus.z + .9 : focus.z - 3.6 * i + Math.cos(a * 1.3) * 1.5);
        light.intensity = now.pools * (near ? 3.4 : 9) * (flicker + .12 * Math.sin(t * 7 + i * 2));
      });
      fill.intensity = now.fill * (now.pools ? flicker : 1);
      composer.render();
    },
    dispose() { watch.disconnect(); near.dispose(); distant.dispose(); composer.dispose(); bloom.dispose(); target.dispose(); gl.dispose(); gl.domElement.remove(); },
  };
}
export type Stage = ReturnType<typeof makeStage>;
