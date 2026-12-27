import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry } from "three";
import { heat } from "./materials";

export const cloudNoise = `
  float rnd(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + 1.), f.x), f.y); }
  float cloud(vec2 p) { float s = 0., w = .5; for (int i = 0; i < 5; i++) { s += w * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; w *= .5; } return s; }
`;

// One dome for both skies: a burning dusk, then deep space.
export const horizon = new Color("#e2705f");
export function skyDome() {
  const material = new ShaderMaterial({
    uniforms: { ...heat, uSpace: { value: 0 }, uHorizon: { value: horizon } }, side: BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `
      uniform float uTime, uSpace; uniform vec3 uHorizon; varying vec3 vDir;
      ${cloudNoise}
      vec3 dusk(vec3 d) {
        float h = max(d.y, 0.);
        vec3 c = mix(uHorizon, vec3(.58, .17, .3), smoothstep(0., .16, h));
        c = mix(c, vec3(.2, .09, .32), smoothstep(.1, .42, h)); c = mix(c, vec3(.045, .04, .15), smoothstep(.34, .95, h));
        vec3 sun = normalize(vec3(-.34, .075, -1.)); float s = max(dot(d, sun), 0.);
        c += vec3(1., .42, .12) * (pow(s, 7.) * .4 + pow(s, 60.) * .65);
        c = mix(c, vec3(7., 3.6, 1.3), smoothstep(.9982, .9989, s));
        // Long torn clouds, lit from below.
        vec2 q = d.xz / (h + .12);
        float body = smoothstep(.46, .78, cloud(q * vec2(.7, 1.9) + vec2(uTime * .008, 0.))) * smoothstep(.015, .16, h) * smoothstep(1.1, .3, h);
        float lit = cloud(q * vec2(.9, 2.6) + 4.);
        c = mix(c, mix(vec3(.24, .1, .27), vec3(1.5, .5, .3), smoothstep(.36, .7, lit) * (.35 + .65 * pow(s, 2.))), body * .78);
        c += vec3(.8, .85, 1.) * step(.9975, rnd(floor(d.xy * 260. + d.z * 90.))) * smoothstep(.35, .8, h) * .5;
        return d.y < 0. ? mix(c, vec3(.32, .09, .07), smoothstep(0., -.1, d.y)) : c;
      }
      vec3 space(vec3 d) {
        vec2 p = vec2(atan(d.x, -d.z), d.y * 1.6);
        vec2 w = vec2(cloud(p * 1.4 + 3.), cloud(p * 1.4 + 11.)) - .47;
        float a = cloud(p * 1.7 + w * 2.6 + uTime * .004), b = cloud(p * 2.6 - w * 3.2 + 9.), band = exp(-pow((d.y + .1 + .35 * w.x - p.x * .16) * 2.3, 2.));
        vec3 c = vec3(.006, .009, .03);
        c += vec3(.1, .04, .26) * smoothstep(.4, .85, a) * (.2 + band * .8) + vec3(.03, .17, .32) * smoothstep(.42, .85, b) * (.25 + band) + vec3(.34, .08, .2) * pow(smoothstep(.5, .86, a * b * 2.1), 2.) * band;
        c *= 1. - .55 * smoothstep(.5, .72, cloud(p * 5. + w * 5.)) * band;
        for (int i = 0; i < 3; i++) {
          float n = 70. + 90. * float(i); vec3 g = d * n, id = floor(g); float pick = rnd(id.xy + id.z * 7.3 + float(i) * 31.);
          vec3 o = fract(g) - .5; float glow = smoothstep(.34, .0, length(o)) * step(.965 - .02 * band, pick);
          c += glow * mix(vec3(1., .72, .5), vec3(.6, .8, 1.), fract(pick * 91.)) * (.4 + 2.2 * pow(fract(pick * 373.), 7.)) * (.75 + .25 * sin(uTime * 2. + pick * 900.));
        }
        return c;
      }
      void main() { vec3 d = normalize(vDir); gl_FragColor = vec4(uSpace > .5 ? space(d) : dusk(d), 1.); }`,
  });
  const mesh = new Mesh(new SphereGeometry(30, 48, 32), material);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return { mesh, space(value: boolean) { material.uniforms.uSpace.value = Number(value); } };
}
