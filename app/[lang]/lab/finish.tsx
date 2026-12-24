import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  MathUtils,
  Color,
  Box3, DepthTexture, HalfFloatType, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget,
  Mesh, type Camera, type Matrix4, type Object3D, type Scene, type SkinnedMesh, type WebGLRenderer,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import type { Outing } from "./outing";
import type { Travel } from "./travel";
import type { Meltdown } from "./meltdown";
import { partyFor, type Quirks } from "./quirks";

// Under a bent knee or resting hand the occluder is often hidden from
// the camera. Track those volumes with tapered capsules on the rig.
const segments = [
  ["Arm", "ForeArm", .036, .029],
  ["ForeArm", "Hand", .029, .024],
  ["Hand", "HandMiddle1", .029, .032],
  ["UpLeg", "Leg", .06, .049],
  ["Leg", "Foot", .051, .044],
  ["Foot", "ToeBase", .045, .04],
] as const;
const sides = ["Left", "Right"];
const limbs: { name: string; radius: number }[] = sides.flatMap(side =>
  segments.flatMap(([start, end, r1, r2]) => [
    { name: "mixamorig" + side + start, radius: r1 },
    { name: "mixamorig" + side + end, radius: r2 },
  ])
);

const fingers = ["Thumb", "Index", "Middle", "Ring", "Pinky"];
const perHand = fingers.length * 3;
const endpoints = limbs.concat(sides.flatMap(side =>
  fingers.flatMap(finger => [.010, .008, .0065].map((radius, i) => ({
    name: `mixamorig${side}Hand${finger}${i + 1}`,
    radius: radius * (finger === "Thumb" ? 1.35 : finger === "Pinky" ? .9 : 1),
  })))
));

// Each hand has its own proportions. Estimate shadow centres once from
// the vertices controlled by each joint in the Blender skin.
function fitFingers(body: SkinnedMesh, centers: Vector3[], radii: number[]) {
  const { position, skinIndex, skinWeight, handPosition } = body.geometry.attributes;
  const { bones, boneInverses } = body.skeleton;
  const slots = bones.map(bone => endpoints.findIndex((point, i) => i >= limbs.length && point.name === bone.name));
  const counts = new Uint32Array(centers.length);
  const bounds = endpoints.slice(limbs.length).map(() => new Box3());
  const point = new Vector3();
  centers.forEach((center, i) => {
    center.setScalar(0);
    radii[i] = endpoints[i].radius;
  });
  for (let i = 0; i < position.count; ++i) {
    if (handPosition.getY(i) < .025) continue;
    for (let k = 0; k < 4; ++k) {
      if (skinWeight.getComponent(i, k) <= .5) continue;
      const bone = skinIndex.getComponent(i, k);
      const slot = slots[bone];
      if (slot < 0) break;
      point.fromBufferAttribute(position, i).applyMatrix4(body.bindMatrix).applyMatrix4(boneInverses[bone]);
      centers[slot].add(point);
      bounds[slot - limbs.length].expandByPoint(point);
      counts[slot]++;
      break;
    }
  }
  centers.forEach((center, i) => {
    if (!counts[i]) return;
    center.divideScalar(counts[i]);
    // Bones run along local Y. Fit the pad to the average transverse
    // diameter so the short fingers do not cast thumb-sized shadows.
    const span = bounds[i - limbs.length].getSize(point);
    radii[i] = .25 * (span.x + span.z);
  });
}

function contacts() {
  const points = endpoints.map(() => new Vector4(0, 0, 0, 0));
  const centers = endpoints.map(() => new Vector3());
  const radii = endpoints.map(point => point.radius);
  const bounds = () => [new Vector3(), new Vector3(), new Vector3()];
  const position = new Vector3(), low = bounds(), high = bounds();
  let rig: Object3D | undefined;
  let bones: (Object3D | undefined)[] = [];
  return {
    points, low, high,
    update(scene: Object3D, view: Matrix4) {
      const hips = scene.getObjectByName("mixamorigHips");
      if (hips !== rig) {
        rig = hips;
        bones = endpoints.map(({ name }) => hips?.getObjectByName(name));
        const body = scene.getObjectByName("Body") as SkinnedMesh | undefined;
        if (body?.geometry.attributes.handPosition) fitFingers(body, centers, radii);
      }
      for (const box of low) box.setScalar(Infinity);
      for (const box of high) box.setScalar(-Infinity);
      for (let i = 0; i < points.length; ++i) {
        const world = bones[i]?.matrixWorld;
        if (!world) {
          points[i].set(0, 0, 0, 0);
          continue;
        }
        position.copy(centers[i]).applyMatrix4(world).applyMatrix4(view);
        const radius = radii[i] * world.getMaxScaleOnAxis();
        points[i].set(position.x, position.y, position.z, radius);
        // Evaluate the finer capsules only in a small box around each hand.
        const box = i < limbs.length ? 0 : i < limbs.length + perHand ? 1 : 2;
        const reach = (box ? 7 : 3) * radius;
        low[box].min(position.addScalar(-reach));
        high[box].max(position.addScalar(2 * reach));
      }
    },
  };
}

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}
`;

// Estimate ambient occlusion from the existing depth buffer. A spiral of
// samples in view space keeps contact shadows consistent as the camera moves.
const ambient = `
uniform sampler2D depth;
uniform sampler2D image;
uniform vec2 clip;
uniform vec2 lens;
uniform vec2 shift;
uniform vec3 lamp;
uniform vec3 key;
uniform vec3 worldUp;
uniform vec4 limbs[${endpoints.length}];
uniform vec3 low[3], high[3];
varying vec2 vUv;
vec3 positionAt(ivec2 pixel) {
  ivec2 size = textureSize(depth, 0);
  pixel = clamp(pixel, ivec2(0), size - 1);
  float z = clip.x / (clip.y - texelFetch(depth, pixel, 0).x);
  vec2 center = (vec2(pixel) + .5) / vec2(size) + shift;
  return vec3((center * 2. - 1.) * lens, -1.) * z;
}
vec3 tangentAt(vec3 before, vec3 after, int pixel, int size) {
  // A clamped tap at the viewport edge can have zero length.
  if (pixel < 2) return after;
  if (pixel + 2 >= size) return before;
  return abs(before.z) < abs(after.z) ? before : after;
}
float capsule(vec3 p, vec3 n, int i, bool finger) {
  vec4 a = limbs[i], axis = limbs[i + 1] - a;
  float t = clamp(dot(p - a.xyz, axis.xyz) / max(.00001, dot(axis.xyz, axis.xyz)), 0., 1.);
  vec4 nearest = a + axis * t;
  vec3 delta = nearest.xyz - p;
  float inverseDistance = inversesqrt(max(.000001, dot(delta, delta)));
  float size = nearest.w * inverseDistance;
  // At contact a rounded pad fills the hemisphere. Farther away,
  // its projected area falls off with the square of the distance.
  float angularRadius = min(1., size);
  float area = angularRadius * angularRadius;
  vec3 direction = delta * inverseDistance;
  // Seen end-on a finger covers only the pad. From the side, blend in
  // the projected length of the phalanx, including half at each joint.
  if (finger) {
    float along = dot(axis.xyz, direction);
    float span = max(0., dot(axis.xyz, axis.xyz) - along * along);
    float strip = span / (span + dot(delta, delta) + .000001);
    area = mix(area, angularRadius, strip * (.42 + 1.48 * t * (1. - t)));
  }
  area *= finger ? smoothstep(1. / 7., .36, size) : smoothstep(1. / 3., .58, size);
  // Fade inside the capsule where a deep knee bend compresses the cloth.
  float fade = 1. - smoothstep(1.18, 2.4, size);
  area *= finger ? fade : fade * fade;
  float horizon = clamp(.22 * angularRadius + dot(n, direction), 0., 1.);
  // The window is partly covered sooner by a nearby joint. Keep the
  // penumbra narrow on the far side of a lifted wrist or bent knee.
  float window = smoothstep(.68 - .67 * angularRadius, .98, dot(direction, key));
  return horizon * area * (.9 + .74 * window);
}
float contact(vec3 p, vec3 n) {
  float coverage = 0.;
  if (all(greaterThan(p, low[0])) && all(lessThan(p, high[0]))) {
    for (int i = 0; i < ${limbs.length}; i += 2) {
      coverage = max(coverage, capsule(p, n, i, false));
    }
  }
  for (int side = 0; side < 2; ++side) {
    if (any(lessThan(p, low[side+1])) || any(greaterThan(p, high[side+1]))) continue;
    // Leave some bounced light in the webbing between curled fingers.
    float receiver = textureLod(image, vUv, 0.).a;
    // Combine the solid angles of adjacent fingers without counting
    // the shared joint twice or drawing a solid band between the pads.
    float openSky = 1.;
    for (int j = 0; j < ${perHand}; j += 3) {
      int i = ${limbs.length} + side * ${perHand} + j;
      float shade = max(capsule(p, n, i, true), capsule(p, n, i + 1, true));
      openSky *= 1. - min(1., shade);
    }
    // The tight core under a fingertip can sit inside the broader
    // palm shadow. Keep that extra occlusion where the two overlap.
    float digits = (1. - openSky) * mix(.79, 1.51, smoothstep(.54, .92, receiver));
    coverage = max(coverage, digits) + .31 * min(coverage, digits);
  }
  return coverage;
}
void main() {
  // Resolve half-resolution texel ties once. Centre the spiral on this
  // exact depth sample to avoid a diagonal bias at thin contact edges.
  vec2 size = vec2(textureSize(depth, 0));
  ivec2 pixel = ivec2(vUv * size + .25);
  vec3 p = positionAt(pixel);
  // Always build the tangent on the same side of a silhouette as the
  // centre pixel. Quad derivatives include the wall behind the brim.
  ivec2 dx = ivec2(2, 0);
  ivec2 dy = ivec2(0, 2);
  vec3 left = p - positionAt(pixel - dx), right = positionAt(pixel + dx) - p;
  vec3 down = p - positionAt(pixel - dy), up = positionAt(pixel + dy) - p;
  vec3 n = normalize(cross(tangentAt(left, right, pixel.x, int(size.x)),
                           tangentAt(down, up, pixel.y, int(size.y))));
  float rotation = 6.283185 * fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
  vec2 ray = vec2(cos(rotation), sin(rotation));
  float occlusion = 0.;
  float support = smoothstep(.58, .94, dot(n, worldUp));
  vec2 pixelsPerMeter = size / (-p.z * lens * 2.);
  // Nearby geometry on the window side cuts more light than the
  // same obstruction on the fill side. Reuse the spiral samples.
  for (int i = 0; i < 20; ++i) {
    float t = (float(i) + 1.) / 20.;
    vec2 offset = (.00135 + .089 * t * t) * ray * pixelsPerMeter;
    vec3 delta = positionAt(pixel + ivec2(round(offset))) - p;
    float r = length(delta);
    float contribution = max(0., dot(n,delta) / max(.0001, r) - .076);
    float blocker = smoothstep(.35, .93, dot(key, delta) / max(.0001, r));
    // Emphasize the first few millimetres under a base or sole
    // without extending its shadow out along the tabletop.
    float falloff = 1. - smoothstep(.016, .116, r);
    float detail = 1. - smoothstep(.003, .024, r);
    // At grazing angles a pen, switch foot or mug lip covers very few
    // samples. Reinforce just the innermost part of its footprint.
    float base = support * detail * detail;
    occlusion += contribution * falloff * (.94 + .42 * blocker + .86 * detail + 1.24 * base);
    ray = mat2(-.7374,.6755,-.6755,-.7374) * ray;
  }
  // Reuse the AO normals for grazing highlights from the moving lamp
  // and window. Store the result in the spare blue channel.
  vec3 view = normalize(-p);
  float grazing = 1. - max(0., dot(view, n));
  vec3 delta = lamp - p;
  float lambert = max(0., dot(n, normalize(delta)));
  float highlight = smoothstep(.237, .735, grazing);
  float window = max(0., dot(n, normalize(vec3(-.9, .42, -.11))));
  float rim = lambert * lambert * highlight
    / (1. + 3.2 * dot(delta,delta));
  float sky = window * highlight;
  // Catch the sliver of warm window light at a discontinuity on the
  // illuminated side, even where the nearby normal faces the camera.
  float edge = smoothstep(.013, .118, max(left.z, -up.z));
  sky = max(sky, edge * smoothstep(.04, .36, grazing));
  float shade = contact(p, n);
  gl_FragColor = vec4(occlusion / 20., -p.z * .4, rim + sky * sky * .44, shade);
}
`;

const grade = `
varying vec2 vUv;
uniform sampler2D image;
uniform sampler2D depth;
uniform vec2 clip;
uniform sampler2D shadows;
uniform vec2 stepSize;
uniform float library; uniform vec3 mood; uniform float seated; uniform float crisp;
void main() {
  float z = clip.x / (clip.y - texture2D(depth, vUv).x);
  vec2 uv = (floor(vUv / stepSize) + .5) * stepSize;
  vec3 sum = vec3(0.);
  float weights = 0.;
  for(int i=-1; i<=1; ++i) {
    for(int j=-1; j<=1; ++j) {
      vec2 tap = uv + vec2(float(i), float(j)) * stepSize;
      vec4 sampleAO = texture2D(shadows, tap);
      vec2 gap = (tap - vUv) / stepSize;
      float w = (1. - smoothstep(.0006, .006, abs(z * .4 - sampleAO.g))) / (1. + dot(gap,gap));
      sum += sampleAO.rba * w;
      weights += w;
    }
  }
  vec4 sceneColor = texture2D(image, vUv);
  vec3 color = sceneColor.rgb;
  // The two wide library shots need a deeper field for the CRT and drawings.
  float farBlur = mix(3.56, 1.12, library) * (1. - crisp) * smoothstep(1.4, 1.86, z);
  float blur = farBlur + 8.7 * (1. - smoothstep(.38, .689, z));
  if (blur > .01) {
    vec2 radius = stepSize * blur * .77;
    vec2 ray = vec2(1., 0.);
    float taps = 1.;
    for (int i = 0; i < 12; i++) {
      vec2 tap = vUv + radius * ray * sqrt((float(i) + 1.) / 12.);
      float d = clip.x / (clip.y - texture2D(depth, tap).x);
      float w = smoothstep(-.08, 0., d-z);
      color += texture2D(image, tap).rgb * w;
      taps += w;
      ray = mat2(-.7374,.6755,-.6755,-.7374) * ray;
    }
    color /= taps;
  }
  // Restore the weave, fine hairs and small lettering after multisampling.
  // Clamp local contrast so silhouettes do not acquire a bright fringe.
  if (blur < .5) {
    vec2 dx = vec2(stepSize.x * 1.65, 0.);
    vec2 dy = vec2(0., stepSize.y * 1.65);
    vec3 low = .25 * (texture2D(image, vUv + dx).rgb + texture2D(image, vUv - dx).rgb
          + texture2D(image, vUv + dy).rgb + texture2D(image, vUv - dy).rgb);
    color += clamp(.16 * (color - low), -.15 * color, .148 * color);
  }
  vec3 light = sum / max(weights, .01);
  float hero = 1. - smoothstep(1.36, 1.68, z);
  // Only the elbow uses receiver values below .14. The grazing light
  // from the depth buffer would draw a bright ring around its crease.
  float edge = smoothstep(0., .14, sceneColor.a) * light.g * (1. - .74 * smoothstep(.11, .86, color.r));
  color += seated * hero * edge * max(0., 1. - light.b) * vec3(1.26, .77, .42);
  sceneColor.a = max(.14, sceneColor.a);
  float density = sceneColor.a * light.r * mix(.53, 1., hero);
  // Ease off where the depth spiral already picked up a crease.
  density += .211 * light.b * mix(.6, 1., sceneColor.a) / (1. + 5. * density);
  color *= exp(-vec3(7.29, 8.14, 8.98) * density);
  color *= mood;
  // Roll off hot metal highlights and bring out detail in the darker finishes.
  color = mix(color, vec3(dot(color, vec3(.2126, .7152, .0722))), -.089);
  float peak = max(max(color.r, color.g), color.b);
  vec3 excess = max(vec3(0.), color - .64);
  color = min(color, .64) + .36 * excess / (.36 + excess);
  color *= 1. + .09 * smoothstep(.26,.85,peak);
  color = pow(max(vec3(0.),color), vec3(1.14)) * vec3(1.073, 1.043, 1.023);
  // The warm grade can push one channel past white on brass and paper.
  vec3 shoulder = max(color - .89, vec3(0.));
  color = min(color, .89) + .122 * shoulder / (.122 + shoulder);
  vec2 pos = vUv - .5;
  color *= 1. - .40 * dot(pos, pos);
  gl_FragColor = vec4(color, 1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) - .5) * .014;
}
`;

function buffers() {
  const frame = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType, depthTexture: new DepthTexture(1, 1), samples: 4,
  });
  // Eight-bit depth rounds away the gap between a fingertip and its
  // support. Preserve millimetre differences during bilateral upsampling.
  const ao = new WebGLRenderTarget(1, 1, { depthBuffer: false, type: HalfFloatType });
  const size = new Vector2(), step = new Vector2(), lens = new Vector2(), clip = new Vector2();
  const shift = new Vector2(), lamp = new Vector3(), key = new Vector3(), worldUp = new Vector3();
  const rig = contacts();
  const shade = new FullScreenQuad(new ShaderMaterial({
    vertexShader, fragmentShader: ambient,
    uniforms: {
      depth: { value: frame.depthTexture }, clip: { value: clip },
      image: { value: frame.texture }, lamp: { value: lamp }, key: { value: key }, shift: { value: shift }, lens: { value: lens },
      worldUp: { value: worldUp },
      limbs: { value: rig.points }, low: { value: rig.low }, high: { value: rig.high },
    },
  }));
  const library = { value: 0 }, seated = { value: 1 }, crisp = { value: 0 };
  const mood = new Color(1, 1, 1);
  const finish = new FullScreenQuad(new ShaderMaterial({
    vertexShader, fragmentShader: grade,
    uniforms: {
      depth: { value: frame.depthTexture }, clip: { value: clip },
      image: { value: frame.texture }, shadows: { value: ao.texture }, stepSize: { value: step }, library, mood: { value: mood }, seated, crisp,
    },
  }));
  // Submit every shader variant while the HTML poster is still visible. The
  // driver links them on its own threads. Drawing any sooner blocks the page
  // for as long as the slowest one takes, which is seconds on some GPUs.
  function link(gl: WebGLRenderer, scene: Scene, camera: Camera) {
    gl.setRenderTarget(frame);
    const jobs = [gl.compileAsync(scene, camera)];
    gl.setRenderTarget(ao);
    jobs.push(gl.compileAsync(new Mesh(undefined, shade.material), camera));
    gl.setRenderTarget(null);
    jobs.push(gl.compileAsync(new Mesh(undefined, finish.material), camera));
    return Promise.all(jobs);
  }
  return {
    link, frame, ao, shade, finish, size, step, lens, clip, shift, lamp, key, worldUp, rig, mood,
    setSeated(value: number) { seated.value = value; },
    // The arcade cabinet stands further back than anything on the desk.
    setCrisp(value: number) { crisp.value = value; },
    setLibraryFocus(weight: number) {
      library.value = weight;
    },
    dispose() {
      frame.dispose();
      ao.dispose();
      shade.material.dispose();
      finish.material.dispose();
      finish.dispose();
    },
  };
}

// The alarm grades the whole frame, including the unlit wall. One slow
// swell a second, well under the rate that can trigger a seizure.
const mood = new Color(), white = new Color(1, 1, 1);
function alarmGrade(control: Meltdown, quirks: Quirks, reduced: boolean) {
  const party = quirks.since("party");
  if (party < partyFor && !reduced) {
    const level = Math.min(1, party * 3, (partyFor - party) * 2);
    return mood.setHSL(party * .27 % 1, .95, .62).lerp(white, 1 - .72 * level);
  }
  const { phase, t } = control;
  const swell = reduced ? .5 : .5 - .5 * Math.cos(t * Math.PI * 2 / 1.1);
  if (phase === "armed" || phase === "defuse") {
    const enter = phase === "armed" && !reduced ? Math.min(1, t * 5) : 1;
    mood.setRGB(1 - .06 * enter, 1 - (.72 - .2 * swell) * enter, 1 - (.76 - .18 * swell) * enter);
  } else if (phase === "boom") {
    const glow = reduced ? 0 : Math.exp(-1.6 * t);
    mood.setRGB(.72 + 1.5 * glow, .62 + .8 * glow, .58 + .25 * glow);
  } else if (phase === "saved") {
    const glow = reduced || t < 1.55 ? 0 : Math.exp(-1.1 * (t - 1.55));
    mood.setRGB(.98 + .5 * glow, .85 + .22 * glow, .7);
  } else mood.setRGB(1, 1, 1);
  return mood;
}

export function Finish({ travel, control, quirks, reduced, outing, onDrawn, waiting = false }: { onDrawn?: () => void; waiting?: boolean; outing?: Outing; quirks: Quirks; travel: Travel; control: Meltdown; reduced: boolean }) {
  const target = useMemo(() => buffers(), []);
  // While the character downloads, link and draw the empty room once behind
  // the poster. That uploads its textures and leaves only him for later.
  const linking = useRef(false);
  const linked = useRef<"nothing" | "room" | "everything">("nothing");
  const rehearsed = useRef(false);
  const drawn = useRef(false);
  const patience = useRef(0);
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => () => {
    window.clearTimeout(patience.current);
    target.dispose();
  }, [target]);
  const present = () => {
    if (waiting) rehearsed.current = true;
    if (waiting || drawn.current) return;
    drawn.current = true;
    onDrawn?.();
  };
  useFrame(({ gl, scene, camera }) => {
    if (linking.current || (waiting && rehearsed.current)) return;
    if (!gl.extensions.has("EXT_color_buffer_float")) {
      gl.render(scene, camera);
      present();
      return;
    }
    const { size, step, lens, clip, shift, lamp, frame, ao, shade, finish } = target;
    target.setLibraryFocus(travel.weights.archive + travel.weights.resume);
    target.mood.copy(alarmGrade(control, quirks, reduced));
    // The painted lamp light on his shirt only suits the seated pose.
    target.setSeated(outing?.onBench ? 1 : 1 - MathUtils.smoothstep(outing?.leave ?? 0, 0, .16));
    target.setCrisp(outing ? outing.pan * (1 - outing.near) : 0);
    gl.getDrawingBufferSize(size);
    frame.setSize(size.x, size.y);
    ao.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2));
    step.set(1 / ao.width, 1 / ao.height);
    const projection = camera.projectionMatrix.elements;
    lens.set(1 / projection[0], 1 / projection[5]);
    clip.set(camera.near * camera.far / (camera.far - camera.near), camera.far / (camera.far - camera.near));
    const cast = waiting ? "room" : "everything";
    if (!drawn.current && linked.current !== cast && gl.extensions.has("KHR_parallel_shader_compile")) {
      linking.current = true;
      const draw = () => {
        window.clearTimeout(patience.current);
        if (linked.current === cast) return;
        linking.current = false;
        linked.current = cast;
        invalidate();
      };
      patience.current = window.setTimeout(draw, 4000);
      target.link(gl, scene, camera).then(draw, draw);
      return;
    }
    gl.setRenderTarget(frame);
    gl.render(scene, camera);
    target.rig.update(scene, camera.matrixWorldInverse);
    target.key.set(-1.32, 2.28, .81).transformDirection(camera.matrixWorldInverse);
    target.worldUp.setFromMatrixColumn(camera.matrixWorldInverse, 1);
    // Include the off-axis projection used to compose the portrait and console.
    shift.set(projection[8] * .5, projection[9] * .5);
    const practical = scene.getObjectByName("deskLampLight");
    if (practical) lamp.setFromMatrixPosition(practical.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    gl.setRenderTarget(ao);
    shade.render(gl);
    gl.setRenderTarget(null);
    finish.render(gl);
    present();
  }, 1);
  return null;
}
