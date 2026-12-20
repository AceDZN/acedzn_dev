import type { Mesh, MeshStandardMaterial, Object3D } from "three";

// Costume adjustments for the seated pose and the close lens.
export function portrait(model: Object3D) {
  const material = (name: string) => (model.getObjectByName(name) as Mesh).material as MeshStandardMaterial;
  const hand = model.getObjectByName("WavingHand") as Mesh;
  const skin = hand.material = (hand.material as MeshStandardMaterial).clone();
  skin.color.setRGB(.77, .83, .83);
  skin.roughness = .61;
  const cotton = material("Body");
  cotton.color.setRGB(.69, .84, .88);
  cotton.roughness = .66;
  // Use bind-space coordinates so the weave and seams travel with the cloth.
  // In the close-up the ribbed neckline follows the flared neck opening.
  const dress = cotton.onBeforeCompile.bind(cotton);
  cotton.customProgramCacheKey = () => "lab-body";
  cotton.onBeforeCompile = (shader, renderer) => {
    dress(shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        vec3 thread = fabricPoint;
        float cloth = (1. - smoothstep(295.,342.,thread.y)) * smoothstep(80.,100.,thread.y);
        float shirt = smoothstep(366., 390., thread.y) * (1. - smoothstep(.035,.1,warm));
        float twill = sin(6.3 * thread.y + 2.5 * (thread.x + thread.z));
        float knee = thread.y + .35 * thread.x;
        float seam = abs(thread.z + 2. + 4. * sin(thread.y * .055));
        float crease = sin(.32*knee + 1.6*sin(.088*thread.z)) * exp(-.0008*(knee-162.)*(knee-162.));
        float fold = sin(.245 * thread.y + .05 * thread.x + 2. * sin(.071*thread.x));
        float gathering = smoothstep(44.,93.,abs(thread.x)) + (1. - smoothstep(383.,435.,thread.y));
        float hem = (1. - smoothstep(1., 2.2, seam)) * cloth;
        float ridge = cloth * crease * .8 + shirt * fold * gathering * .48 + .5 * hem;
        diffuseColor.rgb *= 1. + cloth * vec3(.98, .7, .58);
        diffuseColor.rgb *= 1. + .13 * ridge + .055 * twill * (shirt + cloth);
        diffuseColor.rgb *= 1. - hem * (.22 - .15 * step(.4,fract(thread.y * .4)));
        float wrist = smoothstep(194.,217., -fabricPoint.x);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.54, .235, .1), wrist);
        roughnessFactor -= .065 * smoothstep(135., 174., abs(fabricPoint.x));
      `)
      .replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        vec2 slope = clamp(vec2(dFdx(ridge),dFdy(ridge)),vec2(-.24),vec2(.24));
        normal = normalize(normal - vec3(slope, 0.) * .75);
      `)
      .replace("#include <metalnessmap_fragment>", `
        #include <metalnessmap_fragment>
        float opening = length(vec2(p.x, p.z * 1.04));
        float neckline = p.y - 599. + .464 * p.z;
        float neck = smoothstep(535., 549., p.y) * (1. - smoothstep(50.,61.,opening));
        float bound = 48. - opening;
        float blend = max(10. - abs(bound - neckline), 0.);
        float collarEdge = min(neckline, bound) - blend * blend * .025;
        float collarStitch = smoothstep(0.,.75,fract(.39 * p.x + .23 * p.z));
        float rib = 1. - smoothstep(.04, .54, abs(collarEdge + 6.));
        float collar = smoothstep(-10.,-8.,collarEdge) * (1. - smoothstep(-.3,.6,collarEdge));
        vec3 band = vec3(.018,.014,.016) * (1. + .25 * cos(collarEdge) + (.85 * collarStitch - .55) * rib);
        diffuseColor.rgb = mix(diffuseColor.rgb, band, neck * collar);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.53,.221,.098), neck * smoothstep(-.4,.6,collarEdge));
      `)
      .replace("#include <opaque_fragment>", `
        float exposed = smoothstep(.08,.16,warm) * smoothstep(361., 385., p.y);
        vec3 skin = diffuseColor.rgb * vec3(1.08, 1.04, 1.02);
        outgoingLight = mix(outgoingLight, skin, .22 * exposed);
        #include <opaque_fragment>
      `);
  };
  const portrait = model.getObjectByName("Face") as Mesh;
  const sculpt = portrait.material = (portrait.material as MeshStandardMaterial).clone();
  sculpt.roughness = .56;
  const teeth = model.getObjectByName("UpperTeeth") as Mesh;
  const ivory = teeth.material = (teeth.material as MeshStandardMaterial).clone();
  ivory.emissive.setRGB(.18, .157, .129);
  // Catchlight confined to the blue irises, so it disappears on blink.
  sculpt.onBeforeCompile = shader => {
    shader.vertexShader = "varying vec3 portraitPoint;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nportraitPoint = position;");
    shader.fragmentShader = "varying vec3 portraitPoint;\n" + shader.fragmentShader.replace(
      "#include <opaque_fragment>", `
        vec2 local = portraitPoint.xy - vec2(portraitPoint.x < 0. ? -.117 : .112, .854);
        float iris = (1. - smoothstep(.022, .035, length(local)))
            * smoothstep(-.002, .006, diffuseColor.b - diffuseColor.r);
        float skin = smoothstep(.015,.22,diffuseColor.r - diffuseColor.b);
        vec3 scattering = diffuseColor.rgb * vec3(1.34, 1.13, 1.12);
        outgoingLight = mix(outgoingLight, scattering, skin * .38);
        float r = length(local);
        float pupil = 1. - smoothstep(.009, .013, r);
        float ring = 1. - smoothstep(.019, .023, r);
        vec3 blue = vec3(.012, .094, .184) + smoothstep(-.002, .019, -local.y) * vec3(.035,.1,.19);
        vec3 reflection = vec3(1.5, 1.7, 2.) * (1. - smoothstep(.001, .0046, distance(local,vec2(-.005,.005))));
        vec3 lens = mix(vec3(.004,.01,.019), blue, ring * (1. - pupil)) + reflection;
        outgoingLight = mix(outgoingLight, lens, .88 * iris);
        #include <opaque_fragment>
      `);
  };
  const hat = material("PrintedCanvas");
  const canvas = hat.onBeforeCompile.bind(hat);
  hat.roughness = .72;
  hat.customProgramCacheKey = () => "lab-hat";
  hat.onBeforeCompile = (shader, renderer) => {
    canvas(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      float angle = atan(fabricPoint.x, fabricPoint.z);
      float edge = abs(fabricPoint.y - 64.);
      float weave = sin(4.8 * fabricPoint.y + 282. * angle) * sin(416. * angle);
      float thread = 1. - smoothstep(.18,.95,abs(edge - 4.));
      float stitch = smoothstep(.15,.45,fract(angle * 34.));
      diffuseColor.rgb *= 1.19 + .125 * weave;
      diffuseColor.rgb += vec3(.035) * thread * stitch;
      roughnessFactor += .07 * weave;
    `);
  };
  return () => {
    skin.dispose();
    sculpt.dispose();
    ivory.dispose();
  };
}
