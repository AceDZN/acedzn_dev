import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector4 } from "three";
import { context, texture } from "./textures";
import { hazeCode, heat } from "./materials";

const noise = `
  vec2 hash2(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy);
  }
  float hash1(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float value(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
    return mix(mix(hash1(i), hash1(i + vec2(1, 0)), f.x), mix(hash1(i + vec2(0, 1)), hash1(i + 1.), f.x), f.y);
  }
  const mat2 turn = mat2(1.6, 1.2, -1.2, 1.6);
  float fbm(vec2 p, int octaves) {
    float sum = 0., weight = .5;
    for (int i = 0; i < octaves; i++) { sum += weight * value(p); p = turn * p + 3.1; weight *= .5; }
    return sum;
  }
`;
export const bubbleCount = 7;

// A soft picture of everything that stands in the lava, the whole course
// long. The shader reads it to light up a ring around each thing.
export type Contact = readonly [x: number, z: number, w: number, d?: number];
// The far half of the course gets a picture of its own.
const reachX = 28, stretches = [{ near: 8, reachZ: 500 }, { near: -880, reachZ: 730 }];
function contactMap(things: readonly Contact[], { near, reachZ }: (typeof stretches)[number]) {
  const w = 512, h = 6144, c = context(w, h), sx = w / reachX, sz = h / reachZ;
  c.fillStyle = "#000"; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "lighten";
  for (const [x, z, a, d] of things) {
    const wide = d === undefined ? a * 2 : a, long = d ?? a * 2, px = (x + reachX / 2) * sx, py = (z + reachZ - near) * sz;
    for (const [out, tone] of [[.42, "#1c1c1c"], [.3, "#363636"], [.2, "#5c5c5c"], [.12, "#868686"], [.05, "#b0b0b0"]] as const) {
      c.fillStyle = tone; c.beginPath(); const W = (wide + out * 2) * sx, H = (long + out * 2) * sz;
      if (d === undefined) c.ellipse(px, py, W / 2, H / 2, 0, 0, 7); else c.roundRect(px - W / 2, py - H / 2, W, H, 6);
      c.fill();
    }
  }
  return texture(c, false, false);
}

export function lavaPool(things: readonly Contact[]) {
  const contacts = stretches.map(stretch => contactMap(things, stretch)), contact = contacts[0], range = new Vector2(stretches[0].near, stretches[0].reachZ);
  // Fine cells around him, long ones towards the horizon.
  const geometry = new PlaneGeometry(1, 1, 110, 170).rotateX(-Math.PI / 2), { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) { const u = position.getX(i) * 2, v = .5 - position.getZ(i); position.setXYZ(i, Math.sign(u) * (Math.abs(u) * 9 + Math.abs(u) ** 4 * 34), 0, 13 - v * 34 - v ** 4 * 330); }
  const bubbles = Array.from({ length: bubbleCount }, () => new Vector4(0, 0, .3, 2));
  const material = new ShaderMaterial({
    uniforms: {
      ...heat, uContact: { value: contact }, uRange: { value: range }, uBubbles: { value: bubbles }, uSurge: { value: 0 },
      uCrust: { value: new Color("#180b08") }, uDeep: { value: new Color("#d92600") }, uHot: { value: new Color("#ff7b00") }, uCore: { value: new Color("#fff2b2") },
    },
    vertexShader: `
      uniform float uTime, uSurge;
      uniform vec4 uBubbles[${bubbleCount}];
      varying vec3 vAt; varying float vDome;
      ${noise}
      void main() {
        vec3 p = (modelMatrix * vec4(position, 1.)).xyz;
        float home = p.y; p.y = 0.;
        // Slow, thick swell. A surge makes it heave.
        float swell = (fbm(p.xz * .55 + vec2(uTime * .06, -uTime * .045), 3) - .44) * (.17 + .22 * uSurge);
        swell += .018 * sin(p.x * 1.7 + uTime * .8) * sin(p.z * 1.3 - uTime * .6);
        vDome = 0.;
        for (int i = 0; i < ${bubbleCount}; i++) {
          vec4 b = uBubbles[i];
          float d = length(p.xz - b.xy) / b.z, age = b.w;
          float grow = smoothstep(0., .8, age) * step(age, .84);
          float skin = sqrt(max(0., 1. - d * d));
          float ring = age > .84 ? exp(-pow((d - (age - .84) * 9.) * 3.4, 2.)) * (1. - smoothstep(.84, 1.15, age)) : 0.;
          swell += skin * grow * b.z * .62 + ring * b.z * .22;
          vDome = max(vDome, max(smoothstep(1.15, .75, d) * grow * age, ring));
        }
        p.y = home + swell;
        vAt = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.);
      }
    `,
    fragmentShader: `
      uniform float uTime, uLava, uFlicker, uSurge;
      uniform vec3 uCrust, uDeep, uHot, uCore;
      uniform sampler2D uContact; uniform vec2 uRange;
      varying vec3 vAt; varying float vDome;
      ${noise}
      ${hazeCode}
      // Distance to the border between two plates of crust, and the plate's number.
      vec3 plates(vec2 p) {
        vec2 n = floor(p), f = fract(p), id = n; float a = 8., b = 8.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(x, y), o = hash2(n + g);
          vec2 r = g + .5 + .42 * sin(uTime * .14 + 6.2831 * o) - f;
          float d = dot(r, r);
          if (d < a) { b = a; a = d; id = n + g; } else if (d < b) b = d;
        }
        return vec3(sqrt(b) - sqrt(a), hash1(id), sqrt(a));
      }
      // Ropes and wrinkles in the cooled skin.
      float ropes(vec2 q) { return fbm(vec2(q.x * 5.4 + .6 * sin(q.y * 2.3), q.y * 11.), 3) * .62 + value(q * 26.) * .14; }
      void main() {
        vec2 p = vAt.xz, drift = vec2(uTime * .045, uTime * .02);
        vec2 warp = vec2(fbm(p * .7 + uTime * .035, 4), fbm(p * .7 + 7.3 - uTime * .03, 4)) - .47;
        vec2 q = p + warp * 1.5 + drift;
        float rough = fbm(q * 5.2, 5), broad = fbm(p * .42 - drift * .7 + 11., 3);
        // Plates jostle on two scales. Fine noise breaks their edges up.
        vec3 big = plates(q * .92 + (rough - .5) * .3), small = plates(q * 2.7 + 4.7 + (rough - .5) * .55);
        float open = smoothstep(.4, .66, broad) + uSurge * .35;
        float crack = 1. - smoothstep(.0, .035 + .17 * open + .05 * big.y, big.x + (rough - .5) * .13);
        // Only some plates have split again, and those cracks stay dull.
        float fine = (1. - smoothstep(.0, .03 + .09 * open, small.x + (rough - .5) * .12)) * smoothstep(.42, .75, big.y * .5 + open * .6) * .62;
        float touch = texture2D(uContact, vec2(p.x / ${reachX.toFixed(1)} + .5, (uRange.x - p.y) / uRange.y)).r;
        // Where a leg goes in, the crust breaks up in teeth, not in a neat disc.
        touch = smoothstep(.1, .62, touch * (.35 + 1.5 * rough) + touch * crack * .5);
        float melt = clamp(max(crack, fine) + touch * .84 + vDome * .7, 0., 1.25);
        // Skin forms on the open melt: streaks along the flow, then flakes.
        float skin = fbm(vec2(q.x * 3.1 + warp.y * 4., q.y * 9. - warp.x * 5.) - uTime * .05, 4), flake = value(q * 21.) * .5 + value(q * 43.) * .5;
        melt *= .84 + .32 * fbm(q * 1.6 - uTime * .12, 3);
        melt -= smoothstep(.42, .7, skin) * .42 * smoothstep(.2, .7, melt) + smoothstep(.62, .85, flake) * .16;
        // Red at the rim of a fissure, white only where it is widest.
        vec3 glow = uDeep * smoothstep(.06, .42, melt) * .85;
        glow = mix(glow, uHot * 1.5, smoothstep(.4, .82, melt));
        glow = mix(glow, uCore * 2.7, smoothstep(.86, 1.12, melt + (rough - .5) * .2));
        glow *= uFlicker;
        // The crust has relief, soot and a cold sheen from the skylight.
        // Sampled at real offsets: screen derivatives come in blocks of four
        // pixels and draw dotted rings.
        float far = length(cameraPosition - vAt), reach = max(.02, far * .0035), here = ropes(q);
        vec2 slope = vec2(ropes(q + vec2(reach, 0.)) - here, ropes(q + vec2(0., reach)) - here) / reach * .062 * smoothstep(12., 3., far);
        vec3 n = normalize(vec3(-slope.x, 1., -slope.y));
        vec3 crust = uCrust * (.5 + 1.9 * rough) * (.55 + .9 * big.y) * (.7 + .5 * flake);
        vec3 eye = normalize(cameraPosition - vAt);
        float sheen = pow(max(dot(n, normalize(eye + vec3(-.25, 1., -.35))), 0.), 34.);
        crust += vec3(.045, .11, .15) * (sheen * 1.1 + .24 * pow(max(dot(n, normalize(vec3(-.45, .8, .35))), 0.), 3.)) * rough;
        crust += uDeep * .07 * uFlicker * (1. - big.z);
        vec3 color = crust * (1. - smoothstep(.1, .6, melt)) + glow;
        gl_FragColor = vec4(haze(color, vAt), 1.);
      }
    `,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, bubbles, stretch(i: 0 | 1) { material.uniforms.uContact.value = contacts[i]; range.set(stretches[i].near, stretches[i].reachZ); }, surge(amount: number) { material.uniforms.uSurge.value = amount; }, dispose() { geometry.dispose(); material.dispose(); contacts.forEach(one => one.dispose()); } };
}
