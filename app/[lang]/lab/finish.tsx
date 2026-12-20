import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import {
  DepthTexture, HalfFloatType, ShaderMaterial, Vector2, WebGLRenderTarget,
} from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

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
varying vec2 vUv;
vec3 positionAt(vec2 uv) {
  float z = clip.x / (clip.y - texture2D(depth, uv).x);
  return vec3((uv * 2. - 1.) * lens, -1.) * z;
}
void main() {
  vec3 p = positionAt(vUv);
  vec3 n = normalize(cross(dFdx(p), dFdy(p)));
  float rotation = 6.283185 * fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
  vec2 ray = vec2(cos(rotation), sin(rotation));
  float occlusion = 0.;
  for (int i = 0; i < 16; ++i) {
    float t = (float(i) + 1.) / 16.;
    vec2 offset = (.001 + .042 * t * t) * ray / (-p.z * lens * 2.);
    vec3 delta = positionAt(vUv + offset) - p;
    float r = length(delta);
    float contribution = max(0., dot(n,delta) / max(.0001, r) - .095);
    occlusion += contribution * (1. - smoothstep(.005, .075, r));
    ray = mat2(-.7374,.6755,-.6755,-.7374) * ray;
  }
  gl_FragColor = vec4(occlusion / 16., -p.z * .4, 0., 1.);
}
`;

const grade = `
varying vec2 vUv;
uniform sampler2D image;
uniform sampler2D shadows;
uniform vec2 stepSize;
void main() {
  vec2 center = texture2D(shadows, vUv).rg;
  float sum = 0., weights = 0.;
  for(int i=-1; i<=1; ++i) {
    for(int j=-1; j<=1; ++j) {
      vec2 sampleRG = texture2D(shadows, vUv + vec2(float(i), float(j)) * stepSize).rg;
      float w = 1. - smoothstep(.001, .018, abs(center.g - sampleRG.g));
      sum += sampleRG.r * w;
      weights += w;
    }
  }
  vec3 color = texture2D(image, vUv).rgb;
  // Keep the desk and eyes sharp while softening the more distant shelves.
  float blur = smoothstep(.53, .74, center.g) + 2.8 * (1. - smoothstep(.215,.315,center.g));
  if (blur > .01) {
    vec2 d = stepSize * blur * .75;
    color = color * .2 + .2 * (texture2D(image, vUv + d).rgb + texture2D(image, vUv - d).rgb
      + texture2D(image, vUv + vec2(-d.x,d.y)).rgb + texture2D(image, vUv + vec2(d.x,-d.y)).rgb);
  }
  color *= exp(-vec3(4.0, 4.3, 4.6) * sum / weights);
  // Roll off hot metal highlights and bring out detail in the darker finishes.
  color = mix(color, vec3(dot(color, vec3(.2126, .7152, .0722))), .035);
  float peak = max(max(color.r, color.g), color.b);
  vec3 excess = max(vec3(0.), color - .64);
  color = min(color, .64) + .36 * excess / (.36 + excess);
  color *= 1. + .09 * smoothstep(.26,.85,peak);
  color = pow(max(vec3(0.),color), vec3(1.145)) * vec3(1.065, 1.025, 1.015);
  vec2 pos = vUv - .5;
  color *= 1. - .33 * dot(pos, pos);
  gl_FragColor = vec4(color, 1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) - .5) * .022;
}
`;

function buffers() {
  const frame = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType, depthTexture: new DepthTexture(1, 1), samples: 4,
  });
  const ao = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  const size = new Vector2(), step = new Vector2(), lens = new Vector2(), clip = new Vector2();
  const shade = new FullScreenQuad(new ShaderMaterial({
    vertexShader, fragmentShader: ambient,
    uniforms: { depth: { value: frame.depthTexture }, lens: { value: lens }, clip: { value: clip } },
  }));
  const finish = new FullScreenQuad(new ShaderMaterial({
    vertexShader, fragmentShader: grade,
    uniforms: { image: { value: frame.texture }, shadows: { value: ao.texture }, stepSize: { value: step } },
  }));
  return {
    frame, ao, shade, finish, size, step, lens, clip,
    dispose() {
      frame.dispose();
      ao.dispose();
      shade.material.dispose();
      finish.material.dispose();
      finish.dispose();
    },
  };
}

export function Finish() {
  const target = useMemo(() => buffers(), []);
  useEffect(() => () => target.dispose(), [target]);
  useFrame(({ gl, scene, camera }) => {
    if (!gl.extensions.has("EXT_color_buffer_float")) {
      gl.render(scene, camera);
      return;
    }
    const { size, step, lens, clip, frame, ao, shade, finish } = target;
    gl.getDrawingBufferSize(size);
    frame.setSize(size.x, size.y);
    ao.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2));
    step.set(1 / ao.width, 1 / ao.height);
    const projection = camera.projectionMatrix.elements;
    lens.set(1 / projection[0], 1 / projection[5]);
    clip.set(camera.near * camera.far / (camera.far - camera.near), camera.far / (camera.far - camera.near));
    gl.setRenderTarget(frame);
    gl.render(scene, camera);
    gl.setRenderTarget(ao);
    shade.render(gl);
    gl.setRenderTarget(null);
    finish.render(gl);
  }, 1);
  return null;
}
