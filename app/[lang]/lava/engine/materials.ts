import { Color, DoubleSide, type IUniform, Material, MeshPhysicalMaterial, MeshStandardMaterial, Vector2, Vector3 } from "three";
import type { Maps, Skin } from "./textures";

// Shared by every shader in the room. The game writes them once a frame.
export const heat: Record<"uTime" | "uLava" | "uFlicker" | "uAir" | "uFar", IUniform<number>> & { uGlow: IUniform<Color>; uHaze: IUniform<Color>; uHome: IUniform<Vector3> } = {
  uTime: { value: 0 }, uLava: { value: 0 }, uFlicker: { value: 1 },
  // How thick the air is near the ground, and over a distance.
  uAir: { value: .05 }, uFar: { value: .006 },
  // Where he is, for everything that travels with him.
  uHome: { value: new Vector3() },
  uGlow: { value: new Color("#ff5a14").multiplyScalar(1.75) },
  uHaze: { value: new Color("#4a1a0c").multiplyScalar(.5) },
};

export const hazeCode = `
  uniform vec3 uHaze;
  uniform float uAir, uFar;
  // Warm air that thins out quickly with height.
  vec3 haze(vec3 color, vec3 at) {
    float far = length(cameraPosition - at);
    float amount = 1. - exp(-far * uAir * exp(-max(at.y - uLava, 0.) * .8) - far * uFar);
    return mix(color, uHaze * (.75 + .25 * uFlicker), amount);
  }
`;

// The lava is an area light the size of the floor. Rather than faking it with
// dozens of lamps, every material adds what its surface would receive from
// below, chars close to the melt, and glows where it touches it.
//
// Whatever comes between the camera and him opens up in fine grain, and so does
// what the camera itself runs into. That way the view never has to jump. "solid"
// is for himself.
export function scorched<T extends Material>(material: T, char = 1, bounce = 1, solid = false) {
  const previous = material.onBeforeCompile;
  // Two materials with patches of their own must not share a program.
  const own = Object.hasOwn(material, "onBeforeCompile") ? material.uuid : "";
  material.onBeforeCompile = (shader, gl) => {
    previous.call(material, shader, gl);
    Object.assign(shader.uniforms, heat);
    shader.vertexShader = "varying vec3 vHeat, vOwn;\n" + shader.vertexShader.replace("#include <project_vertex>", `
      #include <project_vertex>
      vec4 heatAt = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        heatAt = instanceMatrix * heatAt;
      #endif
      vHeat = (modelMatrix * heatAt).xyz; vOwn = transformed;
    `);
    shader.fragmentShader = `
      varying vec3 vHeat, vOwn;
      uniform float uTime, uLava, uFlicker;
      uniform vec3 uGlow, uHome;
      ${hazeCode}
      float ash(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        vec4 a = vec4(0., 1., 57., 58.) + dot(i, vec3(1., 57., 113.));
        vec4 low = fract(sin(a) * 43758.5453), high = fract(sin(a + 113.) * 43758.5453);
        vec4 z = mix(low, high, f.z);
        vec2 y = mix(z.xy, z.zw, f.y);
        return mix(y.x, y.y, f.x);
      }
    ` + (solid ? shader.fragmentShader : shader.fragmentShader.replace("#include <clipping_planes_fragment>", `
      #include <clipping_planes_fragment>
      {
        vec3 way = uHome + vec3(0., .95, 0.) - cameraPosition, here = vHeat - cameraPosition;
        float far = length(way); way /= far;
        float along = dot(here, way), aside = length(here - way * along);
        float open = (1. - smoothstep(.7, 1.3, aside)) * (1. - smoothstep(far - 1.7, far - .9, along)) * step(0., along);
        open = max(open, 1. - smoothstep(.5, 1.5, length(here)));
        if (open > .01 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < open * .97) discard;
      }
    `)).replace("#include <emissivemap_fragment>", `
      #include <emissivemap_fragment>
      {
        vec3 up = inverseTransformDirection(normal, viewMatrix);
        float above = max(vHeat.y - uLava, 0.);
        float under = .5 - .5 * up.y;
        float grit = ash(vHeat * 9.) * .65 + ash(vHeat * 27.) * .35;
        float burnt = (1. - smoothstep(.02, .5, above + (grit - .5) * .34)) * ${char.toFixed(2)};
        diffuseColor.rgb *= mix(vec3(1.), vec3(.1, .075, .065), burnt);
        roughnessFactor = mix(roughnessFactor, .92, burnt * .8);
        // Years of dust, coffee and soldering: broad stains that sit still on
        // the piece, thicker on what faces up, and duller where they lie.
        float stain = smoothstep(.42, .78, ash(vOwn * 3.1 + 7.) * .6 + ash(vOwn * 11.) * .28 + ash(vOwn * 41.) * .12 + max(up.y, 0.) * .06) * ${Math.min(1, char).toFixed(2)};
        diffuseColor.rgb *= mix(vec3(1.), vec3(.62, .55, .47), stain * .75);
        roughnessFactor = clamp(roughnessFactor + stain * .22 - .05, .04, 1.);
        float reach = (.035 + .965 * pow(under, 2.3)) / (1. + above * .9 + above * above * .55);
        totalEmissiveRadiance += diffuseColor.rgb * uGlow * reach * uFlicker * ${bounce.toFixed(2)} * (1. - .55 * metalnessFactor);
        // The edge that has warped in the heat still glows. A flat top that has
        // just gone under is charcoal with glowing pores.
        float ember = exp(-above * 19.) * smoothstep(.25, .75, grit + exp(-above * 45.) * .5) * mix(1., .75 * smoothstep(.56, .74, grit), smoothstep(.4, .8, up.y)) * ${char.toFixed(2)};
        totalEmissiveRadiance += vec3(2.6, .42, .05) * ember * uFlicker;
      }
    `).replace("#include <opaque_fragment>", `
      ${material.name === "led" ? "outgoingLight *= vColor.rgb;" : ""}
      outgoingLight = haze(outgoingLight, vHeat);
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey = () => `heat-${char}-${bounce}-${solid}-${own}-${material.name === "led"}`;
  return material;
}

export type Finish = "wood" | "steel" | "alloy" | "plastic" | "gloss" | "rubber" | "stone" | "fabric" | "wall" | "print" | "screen" | "glass" | "led" | "chrome" | "stucco"
  // Clean surfaces for a room somebody lives in.
  | "enamel" | "plaster" | "linen" | "sleek" | "pet";
export type Finishes = Record<Finish, MeshStandardMaterial>;

// Metres covered by one repeat of the texture.
export const tile: Record<Finish, number> = {
  wood: 1.5, steel: .55, alloy: .45, plastic: .5, gloss: .5, rubber: .3, stone: 1.25, fabric: .22, wall: 2.6, print: 1, screen: 1, glass: 1, led: 1, chrome: .9, stucco: 2,
  enamel: .6, plaster: 1.1, linen: .09, sleek: 1, pet: 1,
};

// wear: how much of the lab's grime the surfaces carry. Another game wants a cleaner room.
export function finishes(skins: Record<Skin, Maps>, wear = 1): Finishes {
  const make = (name: Finish, skin: Skin | undefined, options: Partial<MeshPhysicalMaterial>, relief = 1, char = 1) => {
    const material = options.clearcoat ? new MeshPhysicalMaterial() : new MeshStandardMaterial();
    if (skin) Object.assign(material, skins[skin], { normalScale: new Vector2(relief, relief) });
    material.setValues({ name, vertexColors: true, roughness: 1, ...options });
    return scorched(material, char * wear);
  };
  return {
    wood: make("wood", "wood", { clearcoat: .16, clearcoatRoughness: .45 }, .7),
    // Powder-coated and brushed metal share the same scratches.
    steel: make("steel", "metal", { metalness: .55, roughness: 1.35 }, .7),
    alloy: make("alloy", "metal", { metalness: .95, roughness: .95, envMapIntensity: 1.5 }, .9),
    plastic: make("plastic", "plastic", { roughness: 1 }, .8),
    gloss: make("gloss", "plastic", { roughness: .42, clearcoat: .5, clearcoatRoughness: .2 }, .3),
    rubber: make("rubber", "rubber", { roughness: 1 }),
    stone: make("stone", "stone", { roughness: 1 }, 1.25),
    stucco: make("stucco", "stucco", { roughness: 1 }, .8),
    fabric: make("fabric", "fabric", { roughness: 1 }),
    wall: make("wall", "wall", { roughness: 1 }, .45),
    print: make("print", undefined, { roughness: .82, side: DoubleSide, alphaTest: .4 }, 1, .6),
    screen: make("screen", undefined, { color: new Color("#050607"), roughness: .3 }, 1, 0),
    glass: make("glass", undefined, { color: new Color("#0b1412"), roughness: .09, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: .3, envMapIntensity: 2.4 }, 1, 0),
    // The pot lid: never charred, so it always reads as the thing to ride.
    chrome: make("chrome", "metal", { metalness: .92, roughness: .5, envMapIntensity: 2.2 }, .35, 0),
    // Paint without the grime: these borrow the relief of a skin and leave its stains.
    enamel: make("enamel", undefined, { normalMap: skins.plastic.normalMap, normalScale: new Vector2(.35, .35), roughness: .46, clearcoat: .25, clearcoatRoughness: .35 }),
    plaster: make("plaster", undefined, { normalMap: skins.plastic.normalMap, normalScale: new Vector2(1.1, 1.1), roughness: .94 }),
    linen: make("linen", undefined, { normalMap: skins.fabric.normalMap, normalScale: new Vector2(.3, .3), roughness: .96, side: DoubleSide }),
    // Printed and shiny: labels, wrappers, polished floor tiles. It shares the sheet of the prints.
    sleek: make("sleek", undefined, { roughness: .34, clearcoat: .35, clearcoatRoughness: .25, side: DoubleSide, alphaTest: .4 }),
    // Clear plastic, and the water in it. Looked through it is nearly nothing; along its edge it closes up.
    pet: make("pet", undefined, { roughness: .07, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: .2, depthWrite: false, onBeforeCompile: shader => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        // Seen dead on, rounding takes this just below zero. One pixel that is not a number, and the bloom blacks out the whole picture.
        diffuseColor.a = mix(diffuseColor.a, .8, pow(max(0., 1. - abs(dot(normal, normalize(vViewPosition)))), 2.6));
      `);
    } }),
    led: make("led", undefined, { emissive: new Color("#fff"), emissiveIntensity: 3.4, roughness: .4 }, 1, 0),
  };
}
