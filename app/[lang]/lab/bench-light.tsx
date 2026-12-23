"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, DataTexture, EquirectangularReflectionMapping, FloatType, MathUtils, RGBAFormat, Vector3, type DirectionalLight, type HemisphereLight, type PointLight, type Scene } from "three";
import { benchAt, onBenchAt, type Outing } from "./outing";

// Broad softboxes and warm wood bounce for the metal and enamel highlights.
export function studioMap() {
  const w = 512, h = 256;
  const pixels = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      // Lat-long panorama. Keep gaps between the window panes so small
      // curved details reflect distinct edges, even on brushed brass.
      const left = u > .83 && u < .971 && v > .435 && v < .84;
      const sash = Math.abs(u - .9) < .005 || Math.abs(v - .675) < .009;
      const strip = u > .525 && u < .564 && v > .41 && v < .8;
      const skylight = v > .8 && v < .92 && u < .45;
      const practical = Math.abs(u - .274) < .046 && Math.abs(v - .61) < .142;
      const floor = Math.max(0, 1 - v * 2);
      const room = .067 + floor * .53;
      const daylight = left && !sash ? 13 : strip ? 21 : skylight ? 5.4 : 0;
      const amber = practical ? 22 : 0;
      const i = (y * w + x) * 4;
      pixels[i] = daylight * .95 + room + amber;
      pixels[i + 1] = daylight + room * .59 + amber * .69;
      pixels[i + 2] = daylight * 1.09 + room * .29 + amber * .47;
      pixels[i + 3] = 1;
    }
  }
  const map = new DataTexture(pixels, w, h, RGBAFormat, FloatType);
  map.mapping = EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}


// Only one place is ever in the frame, so the corner borrows the lights from
// Alex's desk once the camera has turned away. No extra lights to shade for.
export type Lamps = Record<"practical" | "key" | "glow", RefObject<PointLight | null>> & Record<"sun" | "rim" | "fill", RefObject<DirectionalLight | null>> & { sky: RefObject<HemisphereLight | null> };
const warm = new Color("#ffc78a"), white = new Color("#fff1de"), cool = new Color("#8fb8ff"), dust = new Color("#ffd9b0"), neon = new Color("#ff6aa6");
const middle = new Vector3(), from = new Vector3(), { lerp, smoothstep } = MathUtils;
export function lightBench(out: Outing, lamps: Lamps, scene: Scene, evening: boolean) {
  // From the cabinet by the window to the machine under the lamp.
  const n = smoothstep(out.near, 0, 1), on = lerp(1, out.light, n), { mood } = out, day = evening ? 0 : 1;
  const mix = (a: number, b: number) => lerp(a, b, n);
  onBenchAt(mix(1.6, 0), 0, mix(.25, 0), middle);
  const shine = (ref: RefObject<DirectionalLight | null>, x: number, y: number, z: number, color: Color, intensity: number) => {
    const light = ref.current!;
    light.position.copy(onBenchAt(x, y, z, from)).sub(benchAt).add(middle);
    light.target.position.copy(middle);
    light.target.updateMatrixWorld();
    light.color.copy(color).lerp(tint.copy(color).multiply(mood), n);
    light.intensity = intensity;
  };
  shine(lamps.sun, mix(-.75, -1.05), 2.1, mix(1.7, 1.15), white, mix(day ? 2.2 : .5, day ? 2.3 : 1.3) * on);
  shine(lamps.rim, .9, 1.35, mix(-1, -1.3), cool, mix(day ? 1.9 : 1.1, 1.5) * on);
  shine(lamps.fill, 1.2, .7, 1.7, dust, mix(day ? .45 : .16, .3) * on);
  const lamp = lamps.practical.current!, key = lamps.key.current!, glow = lamps.glow.current!, low = out.game === "squash";
  lamp.position.copy(onBenchAt(mix(1.35, -.42), mix(1.32, .8), mix(.85, .12), from)); lamp.color.copy(warm); lamp.intensity = mix(day ? .4 : .2, .42) * on; lamp.distance = mix(1.6, 1.3);
  key.position.copy(onBenchAt(mix(1.9, .5), mix(1.02, .74), mix(1.35, .5), from)); key.color.copy(cool).lerp(tint.copy(cool).multiply(mood), n); key.intensity = mix(day ? .3 : .16, .05 + .05 * on); key.distance = 1.4;
  glow.position.copy(onBenchAt(mix(1.5, 0), mix(.98, low ? .42 : .62), mix(.62, low ? 0 : .3), from)); glow.color.copy(neon).lerp(out.glow, n); glow.intensity = mix(day ? .06 : .11, .035 * out.glowPower); glow.distance = 1;
  lamps.sky.current!.color.copy(dust).lerp(tint.copy(dust).multiply(mood), n);
  lamps.sky.current!.intensity = lerp(.03, mix(day ? .4 : .13, .3), on);
  scene.environmentIntensity = lerp(.022, mix(day ? .24 : .09, .2), on);
}
const tint = new Color();

export function BenchLights({ out, evening }: { out: Outing; evening: boolean }) {
  const practical = useRef<PointLight>(null), key = useRef<PointLight>(null), glow = useRef<PointLight>(null);
  const sun = useRef<DirectionalLight>(null), rim = useRef<DirectionalLight>(null), fill = useRef<DirectionalLight>(null), sky = useRef<HemisphereLight>(null);
  const map = useMemo(() => studioMap(), []);
  useEffect(() => () => map.dispose(), [map]);
  useFrame(({ scene }) => lightBench(out, { practical, key, glow, sun, rim, fill, sky }, scene, evening));
  return <>
    <primitive object={map} attach="environment" />
    <color attach="background" args={["#1a120e"]} />
    <hemisphereLight ref={sky} args={["#d8e7ff", "#f6c59e", .3]} />
    <directionalLight ref={sun} castShadow shadow-mapSize={[1536, 1536]} shadow-bias={-.00035} shadow-normalBias={.0014} shadow-camera-near={.1} shadow-camera-far={5}
      shadow-camera-left={-1} shadow-camera-right={1} shadow-camera-top={1.25} shadow-camera-bottom={-.75} shadow-radius={6} />
    <directionalLight ref={rim} /><directionalLight ref={fill} />
    <pointLight name="deskLampLight" ref={practical} /><pointLight ref={key} /><pointLight ref={glow} />
  </>;
}
