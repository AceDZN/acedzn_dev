import { workshopMaterials } from "./workshop-model";

// Apply the finish after merging each assembly. The shared millimetre-space
// coordinates keep the fine powder-coat texture fixed to the moving parts.
export function hardwareMaterials() {
  const paints = workshopMaterials();
  paints.metal.roughness = .225;
  paints.metal.metalness = .86;
  paints.silk.roughness = .41;
  paints.silk.metalness = .19;
  for (const paint of [paints.silk, paints.metal]) {
    paint.onBeforeCompile = shader => {
      const varyings = "varying vec3 vPart; varying float vWear;\n";
      shader.vertexShader = varyings + shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        vPart = position;
        // Edges rounded by a bevel catch a line of bare metal.
        vec3 direction = abs(normal);
        vWear = smoothstep(.02, .25, 1. - max(max(direction.x,direction.y),direction.z));
      `);
      shader.fragmentShader = varyings + shader.fragmentShader.replace("#include <metalnessmap_fragment>", `
        #include <metalnessmap_fragment>
        vec3 grain = fract(floor(vPart * 1.42) * vec3(.1031, .1030, .0973));
        grain += dot(grain, grain.yxz + 33.33);
        float fleck = fract((grain.x + grain.y) * grain.z);
        float wear = vWear * (.68 + .32 * fleck);
        diffuseColor.rgb *= .93 + .11 * fleck;
        diffuseColor.rgb += vec3(.098,.088,.071) * wear * wear;
        roughnessFactor = clamp(roughnessFactor + .045 * (fleck - .5) - .042 * wear, .12, .65);
      `);
    };
  }
  return paints;
}
