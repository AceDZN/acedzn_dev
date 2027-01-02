import {
  AdditiveBlending, CustomBlending, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, OneFactor, PlaneGeometry,
  ShaderMaterial, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector2, type BufferGeometry, type Material, ZeroFactor,
} from "three";
import { brushedFinish, flat, surface } from "./workshop-model";

// Millimetres, standing on y = 0. A turning beacon from an old fire engine:
// iron foot, brass collar, ribbed red glass and a mirror that goes round.
const foot = [[0, 0], [37, 0], [39, 1.6], [39, 6], [37, 8.4], [33, 10], [31.6, 13], [31.6, 21], [33, 22.4], [33, 25], [0, 25]];
const collar = [[31, 24.6], [34.6, 24.8], [35.4, 26.6], [34.6, 29.2], [31.4, 30]];
const glass = [[30, 26], [30.6, 30], [30.6, 64], ...Array.from({ length: 16 }, (_, i) => { const a = (i + 1) / 16 * Math.PI / 2; return [30.6 * Math.cos(a) ** .8, 64 + 29.6 * Math.sin(a)]; })];
export const sirenGlass = { radius: 39, top: 95, middle: 58 };
const turned = (points: number[][]) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 56);

const vertexShader = `
varying vec3 at; varying vec3 eye; varying vec3 face;
void main() {
  at = position; face = normal;
  eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;
// The glass is painted solid. What is behind it is worked out along the ray:
// a bulb on the axis, and half a mirror turning around it.
const fragmentShader = `
uniform float angle, power, receiver;
varying vec3 at; varying vec3 eye; varying vec3 face;
void main() {
  vec3 ray = normalize(at - eye), n = normalize(face);
  float around = atan(at.x, at.z), up = clamp((at.y - 29.) / 64., 0., 1.);
  // Every rib of the lens bends the view a little.
  float rib = sin(around * 44.), ring = sin(at.y * 1.55);
  float wall = smoothstep(.98, .8, up);
  vec3 r = normalize(ray + vec3(cos(around), 0., -sin(around)) * rib * .085 * wall + vec3(0., ring * .07 * wall, 0.));
  vec2 beam = vec2(sin(angle), cos(angle));
  vec3 color = mix(vec3(.30, .012, .010), vec3(.50, .030, .016), up);
  // The mirror: a half pipe of chrome, open towards the beam.
  float a = dot(r.xz, r.xz), b = dot(at.xz, r.xz), k = b * b - a * (dot(at.xz, at.xz) - 225.);
  bool hidden = false;
  if (k > 0.) {
    float root = sqrt(k);
    vec3 first = at + r * ((-b - root) / a), last = at + r * ((-b + root) / a);
    if (abs(first.y - 54.) < 19. && dot(first.xz, beam) < 0.) { hidden = true; color = mix(vec3(.17, .012, .012), vec3(.42, .06, .04), pow(.5 + .5 * sin(atan(first.x, first.z) * 3.), 3.)); }
    else if (abs(last.y - 54.) < 19. && dot(last.xz, beam) < 0.) color = mix(vec3(.95, .13, .04), vec3(1.5, .62, .24), power * smoothstep(20., 0., abs(last.y - 54.)));
  }
  if (!hidden) {
    vec3 to = vec3(0., 54., 0.) - at; float near = length(to - r * dot(to, r));
    color += vec3(1.5, .95, .55) * smoothstep(8., 3., near) * (.5 + .9 * power) + vec3(1., .2, .05) * exp(-near * .085) * .55 * (.4 + power);
  }
  // The side the beam leaves through burns, and the light runs round the ribs.
  float lit = pow(max(0., dot(normalize(at.xz + 1e-4), beam)), 5.);
  color += vec3(1.3, .30, .09) * lit * power * (.75 + .35 * rib) * wall;
  color *= 1. + (.15 * rib + .10 * ring) * wall;
  float side = 1. - max(0., dot(n, -ray));
  color *= 1. - .55 * smoothstep(.45, 1., side);
  color += vec3(1., .2, .12) * pow(side, 4.) * .3;
  // The window and the desk lamp, on top of it all.
  color += vec3(1., .94, .9) * (.5 * smoothstep(.11, .04, abs(around + .72)) * smoothstep(.06, .2, up) * smoothstep(.86, .66, up)
    + .15 * smoothstep(.07, .02, abs(around - .9)) * smoothstep(.15, .3, up) * smoothstep(.75, .55, up)
    + .42 * smoothstep(.18, .05, length(vec2(around + .6, (up - .9) * 2.4))));
  gl_FragColor = vec4(color, receiver);
  #include <colorspace_fragment>
}`;
// Light in the air: strongest at the glass, gone at the far end.
const rayFragment = `
uniform float strength; varying vec2 at;
void main() {
  gl_FragColor = vec4(vec3(1., .22, .09) * strength * pow(max(0., 1. - at.y), 2.2), 1.);
  #include <colorspace_fragment>
}`;

export function sirenLight() {
  const root = new Group(), own: { dispose(): void }[] = [];
  root.scale.setScalar(.001);
  const keep = <T extends { dispose(): void }>(item: T) => { own.push(item); return item; };
  const iron = keep(new MeshStandardMaterial({ color: "#33302f", roughness: .42, metalness: .6, envMapIntensity: 1.2 }));
  const brass = keep(new MeshStandardMaterial({ color: "#d39a52", roughness: .24, metalness: .82, envMapIntensity: 1.34 }));
  for (const paint of [iron, brass]) brushedFinish(paint);
  const uniforms = { angle: { value: 0 }, power: { value: .6 }, receiver: { value: .2 } };
  const red = keep(new ShaderMaterial({ vertexShader, fragmentShader, uniforms, toneMapped: false }));
  const put = (shape: BufferGeometry, paint: Material, x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(keep(shape), paint); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = paint !== red; root.add(mesh); return mesh;
  };
  put(turned(foot), iron); put(turned(collar), brass); put(turned(glass), red);
  put(new CylinderGeometry(2.6, 4.2, 3.4, 20), brass, 0, 94.6);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; put(new CylinderGeometry(2.3, 2.3, 2.4, 6), brass, Math.sin(a) * 35.4, 9.6, Math.cos(a) * 35.4); }
  put(new TorusGeometry(31.8, .9, 8, 48), brass, 0, 17).rotation.x = Math.PI / 2;

  // Two beams, as on the real thing one lens throws one and the glass the other.
  const strength = { value: 0 }, air = keep(new ShaderMaterial({
    vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: rayFragment, uniforms: { strength }, transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide,
    // Adds light and leaves alpha alone: the lab keeps its shadow mask there.
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
  }));
  const beams = new Group(), cone = keep(new CylinderGeometry(46, 15, 150, 28, 1, true));
  cone.translate(0, 75 + 27, 0); cone.rotateX(Math.PI / 2);
  const shaft = new Mesh(cone, air); beams.add(shaft); beams.position.y = 54; root.add(beams);

  const warm = keep(surface(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, color] of [[0, "#ff3a20d8"], [.3, "#ff241470"], [1, "#ff100000"]] as const) g.addColorStop(at, color);
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  }));
  warm.colorSpace = SRGBColorSpace;
  const halo = keep(new SpriteMaterial({ map: warm, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  const glow = new Sprite(halo); glow.position.set(0, 58, -44); glow.scale.set(300, 260, 1); root.add(glow);
  const spill = keep(new MeshBasicMaterial({ map: warm, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  const pool = new Mesh(keep(new PlaneGeometry(210, 210)), spill); pool.rotation.set(...flat); pool.position.y = 1; root.add(pool);
  root.traverse(part => { part.raycast = () => {}; });

  let angle = .9;
  const siren = {
    root,
    // Heat is 0 at rest, where it only idles, and 1 when it is going off.
    move(dt: number, heat: number, night: number) {
      angle = (angle + dt * (1.5 + 6.5 * heat)) % (Math.PI * 2);
      const toUs = Math.max(0, Math.cos(angle)), away = Math.max(0, -Math.cos(angle));
      uniforms.angle.value = angle; uniforms.power.value = .6 + .5 * heat;
      beams.rotation.y = angle; strength.value = (.10 + .10 * night + .26 * heat) * (1 - .8 * toUs ** 4);
      halo.opacity = .12 + .14 * night + .2 * away + heat * (.25 + .35 * away); spill.opacity = .2 + .2 * night + .35 * heat;
    },
    // For drawing it on its own, over nothing.
    solid() { uniforms.receiver.value = 1; glow.visible = pool.visible = beams.visible = false; },
    dispose() { for (const item of own) item.dispose(); },
  };
  siren.move(0, 0, 0);
  return siren;
}
