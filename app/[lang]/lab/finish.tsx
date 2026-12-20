import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import {
  DepthTexture, HalfFloatType, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import type { Travel } from "./travel";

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
uniform vec2 clip;
uniform vec2 lens;
uniform vec2 shift;
uniform vec3 lamp;
uniform vec2 stepSize;
varying vec2 vUv;
vec3 positionAt(vec2 uv) {
  // The AO grid is half resolution, so a centre often lands exactly on
  // a depth texel boundary. Resolve ties consistently, and reconstruct
  // from the actual sample centre so normals stay stable on slopes.
  ivec2 size = textureSize(depth, 0);
  ivec2 pixel = clamp(ivec2(uv * vec2(size) + .25), ivec2(0), size - 1);
  float z = clip.x / (clip.y - texelFetch(depth, pixel, 0).x);
  vec2 center = (vec2(pixel) + .5) / vec2(size) + shift;
  return vec3((center * 2. - 1.) * lens, -1.) * z;
}
void main() {
  vec3 p = positionAt(vUv);
  // Always build the tangent on the same side of a silhouette as the
  // centre pixel. Quad derivatives include the wall behind the brim.
  vec2 dx = vec2(stepSize.x, 0.);
  vec2 dy = vec2(0., stepSize.y);
  vec3 left = p - positionAt(vUv - dx), right = positionAt(vUv + dx) - p;
  vec3 down = p - positionAt(vUv - dy), up = positionAt(vUv + dy) - p;
  vec3 n = normalize(cross(abs(left.z) < abs(right.z) ? left : right,
                           abs(down.z) < abs(up.z) ? down : up));
  float rotation = 6.283185 * fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
  vec2 ray = vec2(cos(rotation), sin(rotation));
  float occlusion = 0.;
  // Nearby geometry on the window side cuts more light than the
  // same obstruction on the fill side. Reuse the spiral samples.
  vec3 key = normalize(vec3(-.58, 1., .36));
  for (int i = 0; i < 20; ++i) {
    float t = (float(i) + 1.) / 20.;
    vec2 offset = (.00135 + .089 * t * t) * ray / (-p.z * lens * 2.);
    vec3 delta = positionAt(vUv + offset) - p;
    float r = length(delta);
    float contribution = max(0., dot(n,delta) / max(.0001, r) - .076);
    float blocker = smoothstep(.35, .93, dot(key, delta) / max(.0001, r));
    occlusion += contribution * (1. - smoothstep(.016, .116, r)) * (.94 + .42 * blocker);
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
  gl_FragColor = vec4(occlusion / 20., -p.z * .4, rim + sky * sky * .44, 1.);
}
`;

const grade = `
varying vec2 vUv;
uniform sampler2D image;
uniform sampler2D depth;
uniform vec2 clip;
uniform sampler2D shadows;
uniform vec2 stepSize;
uniform float library;
void main() {
  float z = clip.x / (clip.y - texture2D(depth, vUv).x);
  vec2 uv = (floor(vUv / stepSize) + .5) * stepSize;
  vec2 sum = vec2(0.);
  float weights = 0.;
  for(int i=-1; i<=1; ++i) {
    for(int j=-1; j<=1; ++j) {
      vec2 tap = uv + vec2(float(i), float(j)) * stepSize;
      vec4 sampleAO = texture2D(shadows, tap);
      vec2 gap = (tap - vUv) / stepSize;
      float w = (1. - smoothstep(.001, .012, abs(z * .4 - sampleAO.g))) / (1. + dot(gap,gap));
      sum += sampleAO.rb * w;
      weights += w;
    }
  }
  vec4 sceneColor = texture2D(image, vUv);
  vec3 color = sceneColor.rgb;
  // The two wide library shots need a deeper field for the CRT and drawings.
  float farBlur = mix(3.56, 1.12, library) * smoothstep(1.4, 1.86, z);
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
  vec2 light = sum / max(weights, .01);
  float hero = 1. - smoothstep(1.36, 1.68, z);
  float edge = light.g * (1. - .74 * smoothstep(.11, .86, color.r));
  color += hero * edge * vec3(1.26, .77, .42);
  color *= exp(-vec3(7.29, 8.14, 8.98) * sceneColor.a * light.r * mix(.53, 1., hero));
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
  const ao = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  const size = new Vector2(), step = new Vector2(), lens = new Vector2(), clip = new Vector2();
  const shift = new Vector2(), lamp = new Vector3();
  const shade = new FullScreenQuad(new ShaderMaterial({
    vertexShader, fragmentShader: ambient,
    uniforms: {
      stepSize: { value: step }, depth: { value: frame.depthTexture }, clip: { value: clip },
      lamp: { value: lamp }, shift: { value: shift }, lens: { value: lens },
    },
  }));
  const library = { value: 0 };
  const finish = new FullScreenQuad(new ShaderMaterial({
    vertexShader, fragmentShader: grade,
    uniforms: {
      depth: { value: frame.depthTexture }, clip: { value: clip },
      image: { value: frame.texture }, shadows: { value: ao.texture }, stepSize: { value: step }, library,
    },
  }));
  return {
    frame, ao, shade, finish, size, step, lens, clip, shift, lamp,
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

export function Finish({ travel }: { travel: Travel }) {
  const target = useMemo(() => buffers(), []);
  useEffect(() => () => target.dispose(), [target]);
  useFrame(({ gl, scene, camera }) => {
    if (!gl.extensions.has("EXT_color_buffer_float")) {
      gl.render(scene, camera);
      return;
    }
    const { size, step, lens, clip, shift, lamp, frame, ao, shade, finish } = target;
    target.setLibraryFocus(travel.weights.archive + travel.weights.resume);
    gl.getDrawingBufferSize(size);
    frame.setSize(size.x, size.y);
    ao.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2));
    step.set(1 / ao.width, 1 / ao.height);
    const projection = camera.projectionMatrix.elements;
    lens.set(1 / projection[0], 1 / projection[5]);
    clip.set(camera.near * camera.far / (camera.far - camera.near), camera.far / (camera.far - camera.near));
    gl.setRenderTarget(frame);
    gl.render(scene, camera);
    // Include the off-axis projection used to compose the portrait and console.
    shift.set(projection[8] * .5, projection[9] * .5);
    const practical = scene.getObjectByName("deskLampLight");
    if (practical) lamp.setFromMatrixPosition(practical.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    gl.setRenderTarget(ao);
    shade.render(gl);
    gl.setRenderTarget(null);
    finish.render(gl);
  }, 1);
  return null;
}
