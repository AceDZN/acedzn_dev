import {
  AdditiveBlending, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  ShaderMaterial, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, Vector4, type Texture,
} from "three";
import { brushedFinish, flat, surface } from "./workshop-model";

// Millimetres, standing on y = 0. The wax is a handful of soft balls that the
// glass marches through, so they merge and part like the real thing.
const base = [[0, 0], [29, 0], [31, 1.6], [31, 5], [29.6, 7], [19, 40], [17.4, 47], [18.4, 52], [23, 60], [24.4, 64], [23.6, 66.5], [21, 67]];
const glass = [[22, 65], [24.6, 74], [26, 86], [25.4, 102], [22.6, 126], [18.6, 150], [15.6, 169]];
const cap = [[17, 166], [17.6, 168], [17.2, 170.5], [15, 178], [12.6, 190], [11.4, 194], [8, 196.4], [0, 197]];
const collars = [[[31, 4], [32, 5.4], [31.4, 7.4], [29.8, 7.6]], [[17, 45], [19.2, 47.4], [17.8, 50]]];
const turned = (points: number[][]) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 48);
const count = 8;
// Height of the glass, for the page button and the camera.
export const lampGlass = { bottom: 65, middle: 104, top: 197, radius: 27 };

const vertexShader = `
varying vec3 at; varying vec3 eye; varying vec3 face;
void main() {
  at = position;
  face = normal;
  eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;
const fragmentShader = `
uniform vec4 wax[${count}]; uniform float heat, receiver;
varying vec3 at; varying vec3 eye; varying vec3 face;
float wall(float y) {
  float k = clamp((y - 65.) / 104., 0., 1.);
  return mix(22., 15.4, k) + 42. * k * (1. - k) * exp(-1.45 * k);
}
float field(vec3 p) {
  float f = 0.;
  for (int i = 0; i < ${count}; i++) { vec3 d = (p - wax[i].xyz) * vec3(1., .84, 1.); f += wax[i].w * wax[i].w / (dot(d, d) + 1.); }
  return f;
}
void main() {
  vec3 ray = normalize(at - eye), p = at, before = at;
  float hit = 0., thick = 0., near = 0.;
  for (int i = 0; i < 42; i++) {
    p += ray * 1.3;
    if (length(p.xz) > wall(p.y) + .7 || p.y < 64. || p.y > 170.) break;
    float f = field(p);
    near = max(near, f);
    if (f > 1.) { hit = 1.; break; }
    before = p; thick += 1.3;
  }
  for (int i = 0; i < 5; i++) if (hit > 0.) { vec3 m = (p + before) * .5; if (field(m) > 1.) p = m; else before = m; }
  float up = clamp((at.y - 65.) / 104., 0., 1.), lift = 1. + .9 * heat;
  // The bulb sits in the base, so everything is brighter and hotter low down.
  vec3 liquid = mix(vec3(.62, .085, .13), vec3(.11, .018, .15), smoothstep(0., .85, up));
  liquid *= .72 + .010 * thick;
  liquid += vec3(.9, .16, .03) * smoothstep(.45, 1., near) * .34;
  vec3 color = liquid * lift;
  if (hit > 0.) {
    vec2 e = vec2(1.2, 0.);
    vec3 n = -normalize(vec3(field(p + e.xyy) - field(p - e.xyy), field(p + e.yxy) - field(p - e.yxy), field(p + e.yyx) - field(p - e.yyx)));
    float h = clamp((p.y - 65.) / 104., 0., 1.);
    vec3 body = mix(vec3(1.5, .62, .10), vec3(.98, .15, .035), smoothstep(0., .9, h));
    float under = .5 - .5 * n.y, rim = pow(1. - max(0., dot(n, -ray)), 2.);
    color = body * (.56 + .62 * under) + vec3(1., .36, .07) * rim * .42;
    color = mix(color, liquid, .16) * lift;
  }
  // Clear glass over it all: a dark edge, the window and the desk lamp.
  vec3 n = normalize(face);
  float side = 1. - max(0., dot(n, -ray));
  color *= 1. - .42 * smoothstep(.5, 1., side);
  float around = atan(n.x, n.z);
  color += vec3(1., .95, .9) * (.62 * smoothstep(.085, .03, abs(around + .74)) * smoothstep(.05, .2, up) * smoothstep(.93, .7, up)
    + .2 * smoothstep(.06, .02, abs(around - .86)) * smoothstep(.2, .3, up) * smoothstep(.8, .6, up));
  gl_FragColor = vec4(color, receiver);
  #include <colorspace_fragment>
}`;

export function lavaLamp() {
  const root = new Group();
  root.scale.setScalar(.001);
  const powder = new MeshStandardMaterial({ color: "#3a3440", roughness: .36, metalness: .55, envMapIntensity: 1.2 });
  const brass = new MeshStandardMaterial({ color: "#cf9650", roughness: .25, metalness: .8, envMapIntensity: 1.34 });
  for (const paint of [powder, brass]) brushedFinish(paint);
  const wax = Array.from({ length: count }, () => new Vector4());
  const uniforms = { wax: { value: wax }, heat: { value: 0 }, receiver: { value: .2 } };
  const liquid = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, toneMapped: false });
  const put = (points: number[][], paint: MeshStandardMaterial | ShaderMaterial) => {
    const mesh = new Mesh(turned(points), paint);
    mesh.castShadow = true;
    mesh.receiveShadow = paint !== liquid;
    root.add(mesh);
  };
  put(base, powder); put(cap, powder); put(glass, liquid);
  for (const collar of collars) put(collar, brass);

  const pool = (stops: [number, string][]): Texture => surface(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, color] of stops) g.addColorStop(at, color);
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  const dark = pool([[0, "#2e1104e8"], [.42, "#2e1104a0"], [1, "#2e110400"]]);
  const warm = pool([[0, "#ff7a2ed0"], [.3, "#ff5a2470"], [1, "#ff401800"]]);
  warm.colorSpace = SRGBColorSpace;
  const contact = new MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false });
  const spill = new MeshBasicMaterial({ map: warm, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const halo = new SpriteMaterial({ map: warm, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const plane = new PlaneGeometry(1, 1);
  for (const [paint, size, y] of [[contact, 104, .5], [spill, 230, 1]] as const) {
    const disc = new Mesh(plane, paint);
    disc.rotation.set(...flat); disc.position.y = y; disc.scale.setScalar(size); root.add(disc);
  }
  // Behind the glass, so it lights the wall and never fogs the lamp.
  const glow = new Sprite(halo);
  glow.position.set(0, 112, -46); glow.scale.set(250, 300, 1); root.add(glow);
  root.traverse(part => { part.raycast = () => {}; });

  let clock = 11;
  const lamp = {
    root,
    // Heat is 0 at rest and 1 when it boils over.
    move(dt: number, heat: number, night: number) {
      clock += dt * (1 + 5 * heat);
      const t = clock * .23;
      wax[0].set(0, 60, 0, 17.5 + 2 * heat);
      wax[1].set(0, 176, 0, 8 + 6 * heat);
      for (let i = 2; i < count; i++) {
        // Slow at both ends, where the wax warms up and cools down again.
        const k = t * (.62 + .09 * i) + i * 2.4, rise = .5 - .5 * Math.cos(k), size = 7.2 + 1.5 * Math.sin(i * 4.7);
        wax[i].set(5.2 * Math.sin(k * .7 + i) * (1 - .5 * rise), 70 + 90 * rise, 5.2 * Math.cos(k * .53 + i * 2), size * (1 - .2 * rise + .25 * heat));
      }
      uniforms.heat.value = heat;
      halo.opacity = .2 + .3 * night + .5 * heat;
      spill.opacity = .3 + .3 * night + .4 * heat;
    },
    // For drawing it on its own, over nothing.
    solid() { uniforms.receiver.value = 1; glow.visible = false; },
    dispose() {
      root.traverse(part => { if (part instanceof Mesh) part.geometry.dispose(); });
      for (const paint of [powder, brass, liquid, contact, spill, halo]) paint.dispose();
      dark.dispose(); warm.dispose();
    },
  };
  lamp.move(0, 0, 0);
  return lamp;
}
