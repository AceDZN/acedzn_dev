import { RepeatWrapping, type Mesh, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from "three";
import { detailHand } from "./hand";
import { randomStream, surface } from "./workshop-model";

function forearmDetail() {
  const random = randomStream();
  const map = surface(512, 512, c => {
    c.fillStyle = "white";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1650; i++) {
      const x = 512 * random(), y = 512 * random();
      const length = 6 + 15 * random(), slant = 18 * random() - 3;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + length * .64, y + slant * .2 - 3, x + length, y + slant);
      c.lineWidth = .55 + random();
      c.strokeStyle = "rgba(94,47,18," + (.05 + .16 * random()) + ")";
      c.stroke();
    }
  });
  map.wrapS = map.wrapT = RepeatWrapping;
  return map;
}

// Costume adjustments for the seated pose and the close lens.
export function portrait(model: Object3D) {
  const material = (name: string) => (model.getObjectByName(name) as Mesh).material as MeshStandardMaterial;
  const skin = detailHand(model.getObjectByName("WavingHand") as SkinnedMesh, model);
  const cotton = material("Body");
  cotton.color.setRGB(.755, .79, .78);
  cotton.roughness = .82;
  // Use bind-space coordinates so the weave and seams travel with the cloth.
  // In the close-up the ribbed neckline follows the flared neck opening.
  const detail = forearmDetail();
  const dress = cotton.onBeforeCompile.bind(cotton);
  cotton.customProgramCacheKey = () => "lab-body";
  cotton.onBeforeCompile = (shader, renderer) => {
    dress(shader, renderer);
    shader.uniforms.skinDetail = { value: detail };
    shader.fragmentShader = "uniform sampler2D skinDetail;\n" + shader.fragmentShader
      .replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        // Keep high-frequency weave in bind space. The stitch lines and
        // folds need to deform with each joint, especially the lifted knee.
        float cloth = (1. - smoothstep(304.,338.,p.y)) * smoothstep(74.,90.,p.y) * (1. - smoothstep(125.,150.,x));
        float shirt = smoothstep(371.,401.,p.y) * (1. - smoothstep(.035,.115,warm));
        float thread = sin(4.15 * p.y + 2.45 * (p.x + p.z)) * cos(2.12 * p.z - 4.33 * p.x);
        float nap = fract(52.982 * fract(dot(floor(p * 2.), vec3(.06711, .00584,.0531)))) - .5;

        // Topstitched cargo flap and side seam. Unroll the fabric over the
        // outer thigh so the pocket still wraps the leg in the seated pose.
        float along = p.y + .1 * p.z;
        float around = 35. * atan(p.z - 10., x - 62.);
        float outside = smoothstep(60.,90.,x) * cloth;
        float seam = abs(around - 5. + 1.6 * sin(.067 * along));
        vec2 panel = abs(vec2(around + 13., along - 161.)) - vec2(16.,14.);
        float border = max(panel.x, panel.y);
        float flap = max(panel.x - 1., abs(along - 168. + .11 * abs(around + 13.)) - 4.);
        float pleat = (1. - smoothstep(.1,1.5,abs(around + 12.))) * (1. - smoothstep(8.,11.,abs(along-156.)));
        float piping = min(seam, min(abs(border), abs(flap)));
        float threadLine = 1. - smoothstep(.15,.62,abs(piping - 1.6));
        float tack = .45 + .55 * sin(2.5 * (along + around));
        float pocket = smoothstep(-1.,1.,-border) + .9 * smoothstep(-1.,1.,-flap);
        float welting = 1. - smoothstep(.12,1.1,piping);
        float crease = .57 * sin(.31 * along + 2.4 * sin(.056 * around));
        crease *= exp(-.002 * (along - 149.) * (along - 149.));
        float ridge = outside * (.265 * pocket - .3 * pleat - .45 * welting + .31 * tack * threadLine + crease);
        vec3 twill = vec3(.363,.198,.099) * (.95 + .7 * (diffuseColor.r - .15));
        diffuseColor.rgb = mix(diffuseColor.rgb, twill, cloth);
        diffuseColor.rgb *= 1. + outside * (.034 * pocket - .33 * welting + .21 * threadLine * tack);

        // Sleeve cuff, armhole stitching and soft gathers radiating from
        // the underarm. Preserve the ink on the centre of the chest.
        float sleeve = smoothstep(65.,99.,x) * shirt;
        float axilla = .63 * (x - 97.) - .77 * (p.y - 541.);
        float across = .77 * (x - 97.) + .63 * (p.y - 541.);
        float yoke = -5.2 + .24 * across + .006 * p.z * p.z;
        float wrinkle = sin(.38 * axilla + .113 * across + sin(.115 * p.z));
        float rolls = sin(.21 * axilla + .08 * p.z + sin(.22 * across));
        float gathered = exp(-.0009 * (across + 6.) * (across + 6.));
        float armpit = exp(-.0012 * (p.y - 485.) * (p.y - 485.));
        float stitch = min(abs(axilla - yoke),abs(axilla - 63.));
        float joinLine = 1. - smoothstep(.15,1.7,stitch);
        float needle = (1. - smoothstep(.14,.68,abs(stitch - 2.))) * step(.35,fract(.34 * (across + p.z)));
        float folds = (wrinkle * .69 + rolls * .73) * (.27 + .73 * gathered);
        ridge += sleeve * (folds - .9 * joinLine + .28 * needle);
        ridge += .68 * shirt * armpit * smoothstep(45.,70.,x) * sin(p.y * .33 + p.x * .085 - .12 * p.z);
        diffuseColor.rgb *= 1. + .31 * ridge + sleeve * (.24 * needle - .18 * joinLine);
        diffuseColor.rgb *= 1. + (shirt + cloth) * (.116 * thread + .22 * nap);
        float wrist = smoothstep(194.,217., -p.x);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.54, .235, .1), wrist);
        float arm = smoothstep(112.,154.,x) * smoothstep(.05,.15,warm) * smoothstep(361.,400.,p.y);
        vec2 armUV = vec2(.68 * x - .74 * p.y, .74 * x + .68 * p.y + .57 * p.z);
        vec3 fuzz = texture2D(skinDetail, armUV / 85.).rgb;
        diffuseColor.rgb *= mix(vec3(1.), fuzz * 1.024 + .074 * nap, arm);
        roughnessFactor = mix(roughnessFactor, .94, cloth + shirt) - .065 * smoothstep(135.,174.,x);
      `)
      .replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        normal = normalize(mix(normal, nonPerturbedNormal, max(wrist, .53 * cloth)));
        vec2 slope = clamp(vec2(dFdx(ridge),dFdy(ridge)),vec2(-.24),vec2(.24));
        normal = normalize(normal - vec3(slope, 0.) * 1.55);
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
        // Broad diffuse bounce softens the baked-in folds at the knee.
        float grazing = 1. - max(0., dot(normal, normalize(vViewPosition)));
        vec3 bounce = diffuseColor.rgb * vec3(1.34,1.265,1.15);
        outgoingLight = mix(outgoingLight, bounce, cloth * .34);
        outgoingLight += (shirt * .028 + cloth * .063) * grazing * grazing * vec3(1.,.86,.74);
        float exposed = smoothstep(.08,.16,warm) * smoothstep(361., 385., p.y);
        vec3 skin = diffuseColor.rgb * vec3(1.01, 1.12, 1.14);
        outgoingLight = mix(outgoingLight, skin, .275 * exposed);
        #include <opaque_fragment>
      `);
  };
  const portrait = model.getObjectByName("Face") as Mesh;
  const sculpt = portrait.material = (portrait.material as MeshStandardMaterial).clone();
  sculpt.roughness = .52;
  const teeth = model.getObjectByName("UpperTeeth") as Mesh;
  const ivory = teeth.material = (teeth.material as MeshStandardMaterial).clone();
  ivory.emissive.setRGB(.325, .29, .25);
  ivory.roughness = .35;
  // Keep the interproximal edges in shade even in the strong fill light.
  ivory.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float edge = 1. - smoothstep(.2, .67, max(0., dot(normal, normalize(vViewPosition))));
      outgoingLight *= 1. - .59 * edge;
      #include <opaque_fragment>
    `);
  };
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
        vec3 scattering = diffuseColor.rgb * vec3(1.19, 1.18, 1.41);
        outgoingLight = mix(outgoingLight, scattering, skin * .34);
        // A broad window reflected in the cheek and on the lip of the nose.
        vec3 windowHalf = normalize(normalize(vViewPosition) + normalize(vec3(-.44,.53,1.)));
        float sheen = pow(max(0., dot(normal, windowHalf)), 58.);
        outgoingLight += skin * vec3(.069,.068,.064) * sheen;
        float lip = 1. - smoothstep(.018,.045, length((portraitPoint.xy - vec2(0., .586)) * vec2(.32, 1.)));
        outgoingLight *= mix(vec3(1.), vec3(1.1,.92,1.), lip);
        // Broken stubble and a peach undertone on the beard line.
        vec2 grainUV = portraitPoint.xy * vec2(450.,270.) + portraitPoint.z * 98.;
        float grain = fract(52.982 * fract(dot(floor(grainUV),vec2(.06711,.00584))));
        float beard = 1. - smoothstep(.055,.108,abs(portraitPoint.x));
        beard *= 1. - smoothstep(.49,.568,portraitPoint.y);
        outgoingLight *= mix(vec3(1.), vec3(.984,.931,1.057), skin) * (1. + .091 * (grain-.5) * skin);
        outgoingLight *= 1. + beard * .65 * (grain - .4);
        float r = length(local);
        float pupil = 1. - smoothstep(.009, .013, r);
        float ring = 1. - smoothstep(.019, .023, r);
        vec3 blue = vec3(.01, .078, .17) + smoothstep(-.002, .019, -local.y) * vec3(.041,.118,.203);
        vec3 reflection = vec3(1.5, 1.7, 2.) * (1. - smoothstep(.0019, .0053, distance(local,vec2(-.005,.005))));
        vec3 lens = mix(vec3(.004,.01,.019), blue, ring * (1. - pupil)) + reflection;
        outgoingLight = mix(outgoingLight, lens, .94 * iris);
        float lid = (1. - smoothstep(.016,.037,abs(local.y))) * (1. - smoothstep(.045,.066,abs(local.x)));
        outgoingLight *= 1. + .48 * lid * (1. - iris);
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
    detail.dispose();
    skin.dispose();
    sculpt.dispose();
    ivory.dispose();
  };
}
