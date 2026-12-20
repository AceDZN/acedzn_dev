import type { MeshStandardMaterial, SkinnedMesh } from "three";

// The separate pointing hand has vertex colors and no UVs. Measure its
// fingertips in wrist space before skinning so details follow every curl.
export function detailHand(hand: SkinnedMesh) {
  const skin = hand.material = (hand.material as MeshStandardMaterial).clone();
  const wrist = hand.skeleton.bones.findIndex(b => b.name === "mixamorigRightHand");
  skin.color.setRGB(.76, .825, .84);
  skin.roughness = .51;
  skin.onBeforeCompile = shader => {
    shader.uniforms.palmFrame = { value: hand.skeleton.boneInverses[wrist] };
    shader.vertexShader = "uniform mat4 palmFrame; varying vec3 palm;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", `
        #include <begin_vertex>
        palm = (palmFrame * vec4(position, 1.)).xyz * 1000.;
      `);
    shader.fragmentShader = `
      varying vec3 palm;
      float nail(vec3 center, vec2 axis, float size) {
        vec3 p = (palm - center) / size;
        vec2 uv = vec2(dot(p.xz, vec2(-axis.y,axis.x)), p.y);
        vec2 edge = abs(uv) - vec2(1.55,2.72);
        return max(length(max(edge,0.)) - 2.6, 3.5 - dot(p.xz,axis));
      }
    ` + shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      float cuticle = nail(vec3(16.4,117.,-7.5),vec2(-.82,-.57), 1.);
      cuticle = min(cuticle,nail(vec3(8.6,124.,6.3),vec2(-.84,-.54),1.04));
      cuticle = min(cuticle,nail(vec3(1.7,117.,20.8),vec2(-.84,-.54),1.));
      cuticle = min(cuticle,nail(vec3(-4.,103.,33.),vec2(-.89,-.46),.82));
      cuticle = min(cuticle,nail(vec3(30.,77.,-17.),vec2(.4,-.9165),1.21));
      float plate = 1. - smoothstep(-.62,.22,cuticle);
      float edge = 1. - smoothstep(.05,.78,abs(cuticle));
      float knuckle = palm.y + .11 * palm.z + .37 * palm.x + 1.5 * sin(.41 * palm.x);
      float joint = min(abs(knuckle - 73.), abs(knuckle - 96.));
      float lines = (1. - smoothstep(.35,3.8,joint)) * (.5 + .5 * cos(3.2 * knuckle));
      float grain = fract(52.982 * fract(dot(floor(palm * 3.), vec3(.06711,.00584,.0531))));
      diffuseColor.rgb *= 1. + .095 * (grain - .5) - .18 * lines;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.79,.36,.25), plate) * (1. - .37 * edge);
      roughnessFactor -= .22 * plate;
    `);
  };
  return skin;
}
