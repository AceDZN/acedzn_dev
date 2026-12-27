import {
  AdditiveBlending, BufferAttribute, Color, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, NormalBlending, Object3D, PlaneGeometry, ShaderMaterial, Vector3, type Blending,
} from "three";
import type { Sheet } from "./kit";
import { heat, scorched, type Finishes } from "./materials";
import { sheetOfPaper, note } from "./props";
import { context, stream, texture } from "./textures";

// Quads that face the camera, one instance per particle.
function sprites(count: number, attributes: Record<string, [Float32Array, number]>, blending: Blending, vertexShader: string, fragmentShader: string) {
  const geometry = new InstancedBufferGeometry(), quad = new PlaneGeometry(1, 1);
  geometry.index = quad.index; geometry.setAttribute("position", quad.attributes.position); geometry.setAttribute("uv", quad.attributes.uv);
  geometry.instanceCount = count;
  for (const [name, [data, size]] of Object.entries(attributes)) geometry.setAttribute(name, new InstancedBufferAttribute(data, size));
  const material = new ShaderMaterial({ uniforms: { ...heat }, vertexShader, fragmentShader, blending, transparent: true, depthWrite: false });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false; mesh.renderOrder = 5;
  return mesh;
}
const billboard = `
  void face(vec3 at, vec2 size, float spin) {
    float c = cos(spin), s = sin(spin);
    vec4 view = viewMatrix * vec4(at, 1.);
    view.xy += mat2(c, s, -s, c) * (position.xy * size);
    gl_Position = projectionMatrix * view;
  }
`;
const seeds = (count: number, seed: number) => { const random = stream(seed); return Float32Array.from({ length: count * 4 }, random); };
// A box of air that he carries along. Whatever is in it stays put in the
// world and wraps around at the edges.
const around = `
  uniform vec3 uHome;
  const vec2 area = vec2(26., 40.);
  vec3 near(vec2 spot) { vec2 home = uHome.xz + vec2(0., -11.); return vec3(home + (fract(spot - home / area) - .5) * area, 0.).xzy; }
`;

// Embers ride the updraft: quick at first, then they wander and go out.
export const embers = (count = 1100) => sprites(count, { seed: [seeds(count, 5), 4] }, AdditiveBlending, `
  attribute vec4 seed; uniform float uTime, uLava; varying vec2 vUv; varying float vHeat;
  ${billboard}${around}
  void main() {
    float life = fract(seed.w + uTime * (.09 + .13 * seed.z)), turn = floor(seed.w + uTime * (.09 + .13 * seed.z));
    vec2 spot = fract(seed.xy + turn * vec2(.618, .377));
    vec3 at = near(spot);
    at.y = uLava + life * (1.4 + 2.8 * seed.z);
    float loose = life * (.3 + .5 * seed.x);
    at.x += sin(uTime * (.9 + seed.y) + seed.z * 40.) * loose; at.z += cos(uTime * (.7 + seed.x) + seed.w * 40.) * loose;
    vUv = uv;
    vHeat = smoothstep(0., .05, life) * pow(1. - life, 1.6) * (.65 + .35 * sin(uTime * 17. * (.5 + seed.x) + seed.y * 30.));
    float size = mix(.012, .034, seed.y * seed.y);
    face(at, vec2(size, size * (1. + .8 * (1. - life))), sin(uTime + seed.x * 9.) * .5);
  }`, `
  varying vec2 vUv; varying float vHeat;
  void main() {
    float d = length(vUv - .5) * 2.; if (d > 1.) discard;
    float core = pow(1. - d, 1.6);
    gl_FragColor = vec4(mix(vec3(2.4, .38, .03), vec3(4.2, 1.9, .5), core * vHeat) * core * vHeat, 1.);
  }`);

// Wisps rather than puffs. Lit orange from below, dark once they are up.
export const smoke = (count = 90) => sprites(count, { seed: [seeds(count, 9), 4] }, NormalBlending, `
  attribute vec4 seed; uniform float uTime, uLava; varying vec2 vUv; varying float vLife, vSeed;
  ${billboard}${around}
  void main() {
    float t = seed.w + uTime * (.045 + .05 * seed.z), life = fract(t);
    vec2 spot = fract(seed.xy + floor(t) * vec2(.618, .377));
    vec3 at = near(spot);
    at.y = uLava + .1 + life * (2. + seed.x * 1.4);
    at.x += sin(uTime * .3 + seed.y * 20.) * .4 * life + life * .25;
    vUv = uv; vLife = life; vSeed = seed.x * 17.;
    // Thin out right in front of the lens.
    float near = length(cameraPosition - at);
    vLife = near < 2.2 ? 1. : life;
    face(at, vec2(.5 + life * .9, 1. + life * 1.5), (seed.y - .5) * .9 + life * .4);
  }`, `
  uniform float uTime, uFlicker; varying vec2 vUv; varying float vLife, vSeed;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float value(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  void main() {
    vec2 p = vUv - .5;
    p.x += (value(vec2(vUv.y * 3. - uTime * .3, vSeed)) - .5) * .5 * vUv.y;
    float body = smoothstep(.5, .05, length(p * vec2(1.5, 1.)));
    float wisp = value(vUv * vec2(4., 3.) + vec2(vSeed, -uTime * .35)) * .6 + value(vUv * vec2(9., 6.) + vec2(vSeed, -uTime * .6)) * .4;
    float alpha = body * smoothstep(.36, .8, wisp) * smoothstep(0., .18, vLife) * (1. - smoothstep(.45, 1., vLife)) * .34;
    vec3 color = mix(vec3(.42, .13, .045) * uFlicker, vec3(.055, .06, .068), smoothstep(0., .55, vLife));
    gl_FragColor = vec4(color, alpha);
  }`);

// Steam from the mug on the desk.
export const steam = (at: Vector3, count = 9) => {
  const mesh = sprites(count, { seed: [seeds(count, 13), 4] }, NormalBlending, `
    attribute vec4 seed; uniform float uTime; varying vec2 vUv; varying float vLife;
    ${billboard}
    void main() {
      float life = fract(seed.w + uTime * .28); vec3 at = vec3(sin(life * 6. + seed.x * 9.) * .02 * (1. + life * 2.), life * .34, cos(life * 5. + seed.y * 9.) * .02);
      vUv = uv; vLife = life; face((modelMatrix * vec4(at, 1.)).xyz, vec2(.04 + life * .07, .07 + life * .1), seed.z * 6.);
    }`, `varying vec2 vUv; varying float vLife; void main() { float d = smoothstep(.5, 0., length(vUv - .5)); gl_FragColor = vec4(vec3(.5, .42, .38), d * d * .2 * smoothstep(0., .2, vLife) * (1. - vLife)); }`);
  mesh.position.copy(at);
  return mesh;
};

// Sparks, dust and gold share one pool that the game throws into.
// 0 sparks, 1 dust, 2 gold, 3 steam, 4 star dust.
type Kind = 0 | 1 | 2 | 3 | 4;
export function bursts(size = 700) {
  const at = new Float32Array(size * 4), speed = new Float32Array(size * 4), random = stream(3);
  const mesh = sprites(size, { spot: [at, 4], speed: [speed, 4] }, NormalBlending, `
    attribute vec4 spot, speed; varying vec2 vUv; varying float vLife, vKind;
    void main() {
      vUv = uv; vLife = spot.w; vKind = speed.w;
      vec4 view = viewMatrix * vec4(spot.xyz, 1.);
      vec2 along = (viewMatrix * vec4(speed.xyz, 0.)).xy; float fast = length(along);
      vec2 dir = fast > .01 ? along / fast : vec2(0., 1.), size;
      if (vKind == 1.) { size = vec2(.1 + .34 * (1. - vLife)); dir = vec2(0., 1.); }
      else if (vKind == 3.) { size = vec2(.22 + 1.15 * (1. - vLife)); dir = vec2(cos(spot.x * 9.), sin(spot.x * 9.)); }
      else size = vec2(vKind == 2. ? .03 : .014, (vKind == 2. ? .03 : .03) + fast * .028) * (.35 + .65 * vLife);
      view.xy += vec2(dir.y, -dir.x) * position.x * size.x + dir * position.y * size.y;
      gl_Position = vLife > 0. ? projectionMatrix * view : vec4(2., 2., 2., 1.);
    }`, `
    varying vec2 vUv; varying float vLife, vKind;
    void main() {
      float d = length(vUv - .5) * 2.; if (d > 1.) discard;
      if (vKind == 3.) { float puff = 1. - d; puff *= .75 + .25 * sin(vUv.x * 9. + vLife * 7.) * sin(vUv.y * 8.); gl_FragColor = vec4(mix(vec3(.62, .62, .64), vec3(1.05, 1., .96), vLife), puff * puff * .5 * vLife); }
      else if (vKind == 1.) gl_FragColor = vec4(vec3(.16, .1, .075), (1. - d) * (1. - d) * .55 * vLife);
      else { vec3 hot = vKind == 4. ? vec3(1.6, 1.8, 3.6) : vKind == 2. ? vec3(3.4, 2.2, .5) : mix(vec3(2.6, .3, .02), vec3(5., 2.6, .8), vLife); gl_FragColor = vec4(hot, (1. - d) * min(1., vLife * 2.)); }
    }`);
  const attributes = [mesh.geometry.getAttribute("spot"), mesh.geometry.getAttribute("speed")] as InstancedBufferAttribute[];
  attributes.forEach(a => a.setUsage(DynamicDrawUsage));
  let next = 0, alive = 0;
  return {
    mesh,
    throw(kind: Kind, count: number, x: number, y: number, z: number, power: number, spread = .12) {
      for (let i = 0; i < count; i++, next = (next + 1) % size) {
        const a = random() * Math.PI * 2, out = power * (.35 + .65 * random()), k = next * 4;
        at.set([x + Math.cos(a) * spread, y + .02, z + Math.sin(a) * spread, .6 + .4 * random()], k);
        speed.set([Math.cos(a) * out, kind === 1 || kind === 3 ? .25 * random() * power : power * (.4 + 1.1 * random()), Math.sin(a) * out, kind], k);
      }
      alive = 2.4;
    },
    update(dt: number) {
      if (alive <= 0) return;
      alive -= dt;
      for (let k = 0; k < size * 4; k += 4) {
        if (at[k + 3] <= 0) continue;
        const what = speed[k + 3], steam = what === 3, dust = what === 1 || steam, drag = Math.exp(-dt * (dust ? 4 : 1.3));
        speed[k] *= drag; speed[k + 2] *= drag; speed[k + 1] = speed[k + 1] * drag - (steam ? -1.5 : dust ? -.4 : what === 4 ? .3 : 7.5) * dt;
        for (let c = 0; c < 3; c++) at[k + c] += speed[k + c] * dt;
        at[k + 3] -= dt * (steam ? .5 : dust ? 1.5 : what === 4 ? .7 : 1.25);
      }
      attributes.forEach(a => { a.needsUpdate = true; });
    },
  };
}

// Paper caught in the updraft over the desk. Each sheet has its own loop.
export function papers(finishes: Finishes, sheet: Sheet, count = 16) {
  const kinds = [[.15, .21, sheet.place(110, 154, sheetOfPaper)], [.09, .09, sheet.place(96, 96, note("hot hot", "#f4d94c"))], [.09, .09, sheet.place(96, 96, note("fly away", "#8fd8e8"))]] as const;
  const root = new Group(), random = stream(23), dummy = new Object3D();
  const sets = kinds.map(([w, h, [x, y, sw, sh]], kind) => {
    const geometry = new PlaneGeometry(w, h, 6, 6), { position, uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); position.setZ(i, .035 * Math.sin(u * 4.4 + v * 1.7) * (w / .15)); uv.setXY(i, x + sw * u, 1 - y - sh * (1 - v)); }
    geometry.computeVertexNormals();
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(position.count * 3).fill(1), 3));
    const each = kind ? 4 : count - 8, mesh = new InstancedMesh(geometry, finishes.print, each);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.frustumCulled = false; mesh.castShadow = false;
    root.add(mesh);
    return { mesh, flights: Array.from({ length: each }, () => ({ x: (random() - .5) * 3.4, z: -1.5 + (random() - .5) * 1.5, phase: random() * 9, rate: .05 + random() * .05, wide: .2 + random() * .4, spin: (random() - .5) * 2 })) };
  });
  return {
    root,
    update(t: number) {
      for (const { mesh, flights } of sets) {
        flights.forEach(({ x, z, phase, rate, wide, spin }, i) => {
          const life = (t * rate + phase) % 1, a = t * spin + phase * 5, flutter = Math.sin(t * 2.3 + phase * 7);
          dummy.position.set(x + Math.sin(a) * wide + .1 * flutter, 1.05 + 2.2 * life + .1 * Math.sin(t * 1.7 + phase), z + Math.cos(a * .8) * wide);
          dummy.rotation.set(-1.2 + .6 * flutter, a * .7, .5 * Math.cos(t * 1.9 + phase * 3));
          dummy.scale.setScalar(Math.min(1, life * 9, (1 - life) * 6));
          dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

// Die-cut golden stickers. Three are out at any time.
export function chipModel() {
  const face = context(256, 256), g = face.createRadialGradient(100, 84, 10, 128, 128, 138);
  g.addColorStop(0, "#fffbe0"); g.addColorStop(.45, "#ffdc6b"); g.addColorStop(1, "#f0a020"); face.fillStyle = g; face.fillRect(0, 0, 256, 256);
  face.strokeStyle = "#7a4306"; face.lineWidth = 7; face.beginPath(); face.arc(128, 128, 103, 0, 7); face.stroke();
  // His hat and moustache, in three strokes.
  face.fillStyle = "#54290a"; face.beginPath(); face.moveTo(78, 112); face.quadraticCurveTo(84, 54, 128, 54); face.quadraticCurveTo(172, 54, 178, 112); face.lineTo(206, 134); face.quadraticCurveTo(128, 112, 50, 134); face.fill();
  face.beginPath(); face.moveTo(128, 158); face.bezierCurveTo(104, 138, 78, 160, 60, 184); face.bezierCurveTo(92, 200, 118, 188, 128, 172); face.bezierCurveTo(138, 188, 164, 200, 196, 184); face.bezierCurveTo(178, 160, 152, 138, 128, 158); face.fill();
  const map = texture(face, true, false);
  const root = new Group(), gold = scorched(new MeshStandardMaterial({ map, color: "#ffe2a0", metalness: .45, roughness: .24, emissive: "#ffb43a", emissiveMap: map, emissiveIntensity: .85, side: DoubleSide }), 0);
  const shape = new PlaneGeometry(.38, .38, 40, 40), { position, uv } = shape.attributes;
  // Wrap a plane onto a scalloped badge with a soft dome.
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * 2 - 1, v = uv.getY(i) * 2 - 1, square = Math.max(Math.abs(u), Math.abs(v)), l = Math.hypot(u, v) || 1, a = Math.atan2(v, u);
    const r = square * (.93 + .07 * Math.cos(a * 12) * square), x = u / l * r, y = v / l * r;
    position.setXYZ(i, x * .19, y * .19, .022 * Math.sqrt(1 - Math.min(1, r * r * .98)) + .006 * (square < 1 ? 1 : 0));
    uv.setXY(i, x * .5 + .5, y * .5 + .5);
  }
  shape.computeVertexNormals();
  const front = new Mesh(shape, gold), back = new Mesh(shape, gold);
  back.rotation.y = Math.PI; root.add(front, back); front.castShadow = back.castShadow = true;
  const soft = context(128, 128), s = soft.createRadialGradient(64, 64, 0, 64, 64, 64);
  s.addColorStop(0, "#ffffff70"); s.addColorStop(.4, "#ffffff3c"); s.addColorStop(.53, "#ffffff30"); s.addColorStop(.56, "#ffffff78"); s.addColorStop(.6, "#ffffff1c"); s.addColorStop(1, "#ffffff00"); soft.fillStyle = s; soft.fillRect(0, 0, 128, 128);
  const halo = new MeshBasicMaterial({ map: texture(soft, true, false), color: new Color("#ffb52e").multiplyScalar(.8), blending: AdditiveBlending, transparent: true, depthWrite: false });
  // A shaft of light, soft on every side.
  const line = context(64, 128), rays = line.createImageData(64, 128);
  for (let i = 0; i < 64 * 128; i++) { const x = (i % 64 - 31.5) / 32, y = Math.floor(i / 64) / 127; rays.data.set([255, 255, 255, 255 * Math.exp(-x * x * 7) * (1 - Math.abs(x)) * y * y * Math.min(1, (1 - y) * 6)], i * 4); }
  line.putImageData(rays, 0, 0);
  const beam = new MeshBasicMaterial({ map: texture(line, true, false), color: new Color("#ffb347").multiplyScalar(.55), blending: AdditiveBlending, transparent: true, depthWrite: false, side: DoubleSide });
  return { root, halo, beam };
}

// Motes that hang in the dark of space.
export const motes = (count = 520) => sprites(count, { seed: [seeds(count, 41), 4] }, AdditiveBlending, `
  attribute vec4 seed; uniform float uTime; varying vec2 vUv; varying float vHeat;
  ${billboard}${around}
  void main() {
    vec3 at = near(seed.xy); at.y = uHome.y + (seed.z - .42) * 17. + sin(uTime * .3 + seed.w * 30.) * .4; at.x += sin(uTime * .2 + seed.z * 40.) * .5;
    vUv = uv; vHeat = .35 + .65 * pow(.5 + .5 * sin(uTime * (.6 + seed.x) + seed.w * 40.), 3.); float size = mix(.014, .05, pow(seed.w, 4.)); face(at, vec2(size), 0.);
  }`, `varying vec2 vUv; varying float vHeat; void main() { float d = max(0., 1. - length(vUv - .5) * 2.); gl_FragColor = vec4(vec3(1.1, 1.3, 2.4) * d * d * vHeat, 1.); }`);

// Rising streaks over the wide gaps: warm air one can lean on.
export const streaks = (zones: readonly { from: number; to: number; x: number; width: number; low: number }[], each = 46) => {
  const spots = new Float32Array(zones.length * each * 4), random = stream(61);
  zones.forEach(({ from, to, x, width, low }, i) => { for (let j = 0; j < each; j++) spots.set([x + (random() - .5) * width, low, -(from + random() * (to - from)), random()], (i * each + j) * 4); });
  return sprites(zones.length * each, { spot: [spots, 4] }, AdditiveBlending, `
    attribute vec4 spot; uniform float uTime; varying vec2 vUv; varying float vLife;
    void main() {
      float rate = .28 + .3 * fract(spot.w * 7.3), life = fract(spot.w + uTime * rate); vec3 at = spot.xyz; at.y += .2 + life * 7.; at.x += .3 * sin(life * 5. + spot.w * 30.);
      vUv = uv; vLife = life; vec3 side = normalize(vec3(cameraPosition.z - at.z, 0., at.x - cameraPosition.x));
      at += side * position.x * .05 + vec3(0., position.y * (1.1 + 1.6 * fract(spot.w * 3.1)), 0.); gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
    }`, `varying vec2 vUv; varying float vLife; void main() { float x = 1. - abs(vUv.x - .5) * 2., y = sin(vUv.y * 3.14159); gl_FragColor = vec4(vec3(1.3, 1.12, .92) * x * x * y * y * .55 * sin(vLife * 3.14159), 1.); }`);
};

// The ring on a thing he can swing from, and the marks under his feet.
const flat = (name: string, blending: Blending, body: string) => new ShaderMaterial({ name, uniforms: { ...heat, uPower: { value: 0 }, uWarm: { value: 0 } }, transparent: true, depthWrite: false, blending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `uniform float uTime, uPower, uWarm; varying vec2 vUv; void main() { float d = length(vUv - .5) * 2.; ${body} }` });
export function guides() {
  const ring = new Mesh(new PlaneGeometry(1.15, 1.15), flat("ring", AdditiveBlending, "float r = .62 + .05 * sin(uTime * 4.), line = exp(-pow((d - r) * 34., 2.)), wide = exp(-pow((d - r) * 6., 2.)) * .22, call = fract(uTime * .8), out_ = exp(-pow((d - mix(.95, r, call)) * 22., 2.)) * call * .5; gl_FragColor = vec4(mix(vec3(1.2, .85, .4), vec3(1.7, 1.5, 1.15), uWarm) * (line + wide * .7 + out_) * uPower * .8, 1.);"));
  ring.material.depthTest = false; ring.renderOrder = 6;
  const shadow = new Mesh(new PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), flat("shadow", NormalBlending, "float dark = smoothstep(.6, .3, d) * .72; float line = exp(-pow((d - .72) * 17., 2.)); vec3 tone = mix(vec3(1.), vec3(3., .95, .15), uWarm); float ink = line * uPower; gl_FragColor = vec4(tone * ink / max(ink + dark, .001), max(dark * (1. - uWarm * .5), 0.) + ink * .75);"));
  shadow.renderOrder = 3;
  return { ring, shadow };
}
