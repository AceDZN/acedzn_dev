import { CanvasTexture, Color, Matrix4, Mesh, MeshStandardMaterial, RepeatWrapping, SkinnedMesh, SRGBColorSpace, Texture, type Object3D } from "three";

const hats = [
  { name: "Original", binding: "#191820" },
  { name: "Rally", binding: "#24232a" },
  { name: "Tide", binding: "#142f76" },
  { name: "Daisy", binding: "#682952" },
  { name: "Cosmos", binding: "#15102d" },
  { name: "Sol", binding: "#a33129" },
  { name: "Midnight Wave", binding: "#15233b", print: "midnight" },
  { name: "Ember Wave", binding: "#8d1b0b", print: "ember" },
  { name: "Care Bears", binding: "#ea769e", print: "bears" },
  { name: "Flower Power", binding: "#301737", print: "flower-power" },
  { name: "Neon Surf", binding: "#382255", print: "psychedelic" },
  { name: "Mint Check", binding: "#13191d" },
  { name: "Pink Asanoha", binding: "#ae4f71" },
  { name: "Stardust Skulls", binding: "#22162b", print: "stardust" },
];

const shirts = [
  { name: "Black", color: "#1d1d22" },
  { name: "Sunset", color: "#152d39" },
  { name: "Varsity", color: "#a73332" },
  { name: "Breton", color: "#eee4d1" },
  { name: "Flash", color: "#6443ae" },
  { name: "Namaste", color: "#f4c2d1", print: "namaste" },
  { name: "Pew Pew", color: "#1c1b1f", print: "pew-pew" },
  { name: "Save the Planet", color: "#242943", print: "planet" },
  { name: "Nyan Cat", color: "#211d40", print: "nyan" },
  { name: "Gecko", color: "#0f060a", print: "gecko" },
];

export const choices = {
  bucket: hats.map(hat => hat.name),
  shirt: shirts.map(shirt => shirt.name),
  trousers: ["Khaki", "Denim", "Camo", "Graphite", "Track"],
  shoes: ["Classic", "Cherry", "Lagoon", "Honey", "Royal"],
} as const;
export type Outfit = Record<keyof typeof choices, number>;
export const defaultOutfit: Outfit = { bucket: 0, shirt: 0, trousers: 0, shoes: 0 };
const pants = ["#ab7442", "#456586", "#68724b", "#45464d", "#79233f"];
const sneakers = ["#212125", "#cd3836", "#168b82", "#ee9f1f", "#3452cc"];

export function fabricUrl(slot: keyof Outfit, index: number, swatch = false) {
  const print = slot === "bucket" ? hats[index].print : slot === "shirt" ? shirts[index].print : null;
  return print ? `/Alex-figurine/prints/${print}${swatch ? "-swatch" : ""}.webp` : null;
}

// The picker and the model use the same artwork. One tile wraps around the
// canvas of the bucket hat, or covers the front panel of the shirt.
export function printFabric(canvas: HTMLCanvasElement, slot: keyof Outfit, index: number) {
  const ctx = canvas.getContext("2d")!;
  ctx.save();
  ctx.scale(canvas.width / 256, canvas.height / 256);
  const rect = (color: string, x=0, y=0, w=256, h=256) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const dot = (color: string, x: number, y: number, r: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const path = (color: string, d: string) => {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  };
  const bolt = "M147 18L55 139H117L90 235L203 99H135Z";
  if (slot === "bucket") {
    switch (hats[index].name) {
      case "Original":
        rect("#191820");
        dot("#ff7922",197,171,40);
        path("#f02586","M6 107L97 53L81 158Z");
        rect("#00cecb",42,179,50,52);
        ctx.translate(53,-8);ctx.scale(.76,.67);path("#ffda26",bolt);
        break;
      case "Rally":
        rect("#fff1d6");
        for (let i=0;i<4;i++) for(let j=0;j<4;j++) {
          if ((i+j)%2===0) rect("#24232a",64*i,64*j,64,64);
        }
        rect("#ff5035",0,119,256,13);
        break;
      case "Tide":
        rect("#142f76");
        for (let j=-1;j<=4;j++) for (let i=-1;i<=2;i++) {
          for (let n=0;n<8;n++) dot(n%2 ? "#f3e5c9" : "#143e89", i*128+(j%2)*64,j*64,78-n*9);
        }
        break;
      case "Daisy":
        rect("#91396b");
        for(const [x,y,scale] of [[66,64,1],[194,188,.94],[189,63,.54],[61,194,.55]]) {
          for(let k=0;k<7;k++) {
            const a=k*Math.PI*2/7+.2;
            dot(scale>.75 ? "#fff1d5":"#ffa5ac", x+32*scale*Math.cos(a),y+32*scale*Math.sin(a),19*scale);
          }
          dot("#ffae18",x,y,19*scale);
        }
        break;
      case "Cosmos":
        rect("#1a163d");
        for(const [x,y,s] of [[56,49,.92],[205,192,.94],[52,185,.38],[165,80,.53]]) {
          ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.rotate(-.43);
          dot("#ff9765",0,0,31);
          ctx.strokeStyle="#dbc3ff";ctx.lineWidth=6;ctx.beginPath();ctx.ellipse(0,0,53,10,0,0,Math.PI);ctx.stroke();ctx.restore();
        }
        for(const [x,y,s] of [[123,29,1],[92,119,.8],[224,77,1],[125,208,.7],[33,112,.48],[211,21,.4]]) {
          ctx.save();ctx.translate(x,y);ctx.scale(s,s);
          path("#8cf7ec","M0 -23 Q2 -2 17 0 Q2 2 0 23 Q-2 2 -17 0 Q-2 -2 0 -23");ctx.restore();
        }
        break;
      case "Sol":
        rect("#e16b35");
        for(let i=0;i<24;i++) {
          ctx.save();ctx.translate(128,128);ctx.rotate(i*Math.PI/12);
          path("#ffce68","M0 0L-8 124L8 124Z");ctx.restore();
        }
        dot("#a33129",128,128,59);dot("#ffda80",128,128,46);
        path("#a33129","M80 127Q103 95 127 126T176 127Q146 162 128 136T80 127");
        break;
      case "Mint Check":
        rect("#101317");
        for (let x = 0; x <= 256; x += 128) {
          for (let y = 0; y <= 256; y += 128) {
            ctx.save();
            ctx.translate(x, y);
            path("#58d8c4", "M0 -64L64 0L0 64L-64 0Z");
            ctx.restore();
          }
        }
        break;
      case "Pink Asanoha": {
        rect("#f3a9c7");
        // The six pointed leaves repeat on a staggered triangular lattice.
        const cell = 128;
        ctx.strokeStyle = "#902249";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let row = 0; row <= 4; row++) {
          for (let col = -1; col <= 4; col++) {
            const x = col * cell / 2 + (row % 2) * cell / 4;
            const y = row * cell / 2;
            const corners = [[0,-2/3], [1/2,-1/3], [1/2,1/3], [0,2/3], [-1/2,1/3], [-1/2,-1/3]];
            for (let j = 0; j < 6; j++) {
              const [a,b] = corners[j], [c,d] = corners[(j+1)%6];
              ctx.moveTo(x, y);
              ctx.lineTo(x + a*cell/2, y + b*cell/2);
              ctx.lineTo(x + c*cell/2, y + d*cell/2);
              ctx.moveTo(x, y);
              ctx.lineTo(x + (a+c)*cell/2, y + (b+d)*cell/2);
            }
          }
        }
        ctx.stroke();
        break;
      }
    }
  } else if(slot==="shirt") {
    const base=shirts[index].color;
    rect(base);
    if(index===1) {
      ctx.save();ctx.beginPath();ctx.arc(128,124,99,0,2*Math.PI);ctx.clip();
      ["#ffe198","#ffba5a","#fc8647","#ec5455","#d13768","#7f579c","#4396ad","#66cfca"].forEach((c,i)=>rect(c,0,25+i*25,256,22));
      path(base,"M0 196L90 106L110 127L153 80L256 192Z");
      path("#ffe4b5","M123 116L153 80L180 110L155 98L149 109L144 102Z");
      path(base,"M0 214 Q97 166 260 207L260 220 Q107 179 0 223Z");
      ctx.restore();
    }
    if(index===2) {
      ctx.font="900 152px Arial";ctx.textAlign="center";ctx.lineWidth=12;
      ctx.strokeStyle="#ffdc9f";ctx.strokeText("07",128,185);
      ctx.strokeStyle="#76222a";ctx.lineWidth=7;ctx.strokeText("07",128,185);
      ctx.fillStyle="#fff1d3";ctx.fillText("07",128,185);
      rect("#ffe4bb",57,48,142,6);rect("#ffe4bb",57,208,142,6);
    }
    if(index===3) for(let n=0;n<6;n++)rect(n===1?"#c64335":"#193855",0,42*n,256,19);
    if(index===4) {
      ctx.save();ctx.translate(10,7);path("#f53886",bolt);ctx.restore();path("#ffe156",bolt);
    }
  } else if(slot==="trousers") {
    rect(pants[index]);
    if(index===2) {
      for(let k=0;k<31;k++) {
        const x=128+123*Math.sin(k*17), y=128+121*Math.cos(k*8);
        for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
          ctx.save();ctx.translate(x+256*i,y+256*j);ctx.rotate(k);
          path(["#333f35","#8d8852","#4d5941"][k%3],"M-36 14C-84 -35 8 -16 31 -31S51 18 29 8S-24 43 -36 14");ctx.restore();
        }
      }
    }
    if(index===4) {rect("#f4dfc3",98,0,23);rect("#f4dfc3",137,0,12);}
  } else {
    rect(sneakers[index]);
    path("#fff4e5","M-2 152Q44 172 108 101C144 61 178 161 260 113L260 142C162 193 153 94 120 131Q80 197 -2 182Z");
    rect("#f6ede0",0,225,256,31);
  }
  ctx.restore();
}

const crownNormals = /* glsl */ `
  #include <beginnormal_vertex>
  brimFacing = (objectNormal.yz * hatRotation).x;
  // The scan includes small impressions of the original graphics. Soften
  // them on the straight wall only, retaining the rolled edge and brim.
  if (bucketStyle > 0) {
    vec3 panel = hatSpace((fabricTransform * vec4(position, 1.)).xyz * 1000.);
    float wall = smoothstep(68., 93., panel.y) * (1. - smoothstep(150., 170., panel.y));
    vec2 outward = normalize(vec2(panel.x, panel.z - 1.8) * vec2(1., .965));
    vec3 fabricNormal = vec3(outward.x, hatRotation * vec2(.055, outward.y));
    objectNormal = normalize(mix(objectNormal, fabricNormal, .86 * wall));
  }
`;

const hatSpace = /* glsl */ `
  // The mesh is in millimetres with the top tilted 12 degrees forward.
  const mat2 hatRotation = mat2(.97786, -.20926, .20926, .97786);
  vec3 hatSpace(vec3 point) {
    vec3 p = point - vec3(-3.5, 0., 4.);
    return vec3(p.x, p.yz * hatRotation);
  }
`;

const hatPrint = /* glsl */ `
  if (bucketStyle > 0) {
    float height = fabricPoint.y;
    vec2 plane = fabricPoint.xz;
    vec2 oval = (plane - vec2(0., 1.8)) * vec2(1., .982);
    float radius = length(oval);
    float repeats = hatAtlas ? 1. : hatRepeats;
    float scale = repeats / (6.2831853 * 144.);
    float u = atan(oval.x, oval.y) * .15915494 * repeats + .5;

    // Follow the flared brim and the roll at the shoulder of the crown.
    float side = height - .40 * max(radius - 150., 0.)
                        + .40 * max(142. - radius, 0.) * smoothstep(153., 174., height);
    vec2 wrapUV = vec2(u, (side - 118.) * scale + .5);
    // Photo prints use a continuous 360-degree strip above a square
    // crown panel. Inset both samples to keep mipmaps inside their panel.
    if (hatAtlas) wrapUV.y = .514 + .472 * clamp((side + 25.) / 207., 0., 1.);
    // Differentiate the angle on the circle, avoiding a mip streak where
    // atan jumps from +pi to -pi at the back of the hat.
    vec2 angular = vec2(oval.y, -oval.x) * (.15915494 * repeats / max(dot(oval, oval), 1.));
    vec2 dx = vec2(dot(angular, dFdx(oval)), dFdx(wrapUV.y));
    vec2 dy = vec2(dot(angular, dFdy(oval)), dFdy(wrapUV.y));
    vec3 wall = textureGrad(bucketPrint, wrapUV, dx, dy).rgb;
    // Leave room for one complete racing stripe across the top.
    float topScale = bucketStyle == 1 ? 1. / 146. : scale;
    vec2 topUV = vec2(plane.x, -plane.y) * topScale + .5;
    if (hatAtlas) topUV = vec2(.125, .25) + vec2(plane.x, -plane.y) * vec2(.25, .5) / 297.;
    vec3 top = texture2D(bucketPrint, topUV).rgb;

    // Cut the two panels along the rounded edge. Only the stitch line
    // needs anti-aliasing. Each panel carries a single layer of artwork.
    float seam = (height - radius - 41.) * .7071;
    float aa = max(.08, .5 * fwidth(seam));
    vec3 ink = mix(wall, top, smoothstep(-aa, aa, seam));
    float piping = 1. - smoothstep(1.15 - aa, 1.15 + aa, abs(seam));
    ink = mix(ink, bucketBinding, piping);
    float band = smoothstep(.65, 2.1, abs(height - 65.));
    diffuseColor.rgb = ink * mix(.70, 1., band);
  }
  // The sculpt has a thick rolled brim. Both faces are front-facing
  // polygons, so use its local slope and inner lip, even on Original.
  float brimRadius = length(fabricPoint.xz - vec2(0., 1.8)) + .65 * fabricPoint.y;
  float outside = smoothstep(178., 180., brimRadius) * smoothstep(-.27, -.13, brimFacing);
  float lining = (1. - outside) * (1. - smoothstep(44., 50., fabricPoint.y));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.009, .009, .012), lining);
`;

const outfitPrint = /* glsl */ `
  vec3 p = fabricPoint;
  float x = abs(p.x);
  // On this sculpt the clothes and skin share an atlas. Use the source
  // albedo to trace garment seams inside narrow bands of the bind pose.
  vec3 src = sqrt(max(sampledDiffuseColor.rgb, vec3(0.)));
  float warm = src.r - src.b;
  float khaki = smoothstep(.07,.19,warm);
  float waist = smoothstep(339.,361.,p.y);
  float trouser = step(x,123.) * (1.-waist) * max(khaki,step(85.,p.y)) * step(47.,p.y);
  if(p.y>335.) trouser = step(x,112.) * khaki * (1.-smoothstep(354.,364.,p.y));
  if (topStyle>0 && p.y>338. && x<167.) {
    float cotton = (1.-smoothstep(.04,.16,warm)) * (1.-smoothstep(.17,.49,src.r));
    vec3 printColor = teeColor;
    vec2 front = vec2(p.x,p.y-468.)/126.+.5;
    if (allOver) {
      // Continue the dot print over the shoulders, sleeves and back.
      vec2 torso = vec2(p.x / 167., (p.y - 465.) / 244.) + .5;
      // Unroll each sleeve along the resting upper arm. Mirror the lower
      // half of the shoulder medallion to complete its cropped top.
      vec2 shoulder = vec2(x - 97., p.y - 541.);
      float along = dot(shoulder, vec2(.77, -.64));
      float around = atan(p.z - 4., dot(shoulder, vec2(.64, .77)));
      vec2 motif = vec2(fract(around * .31831 + .27) - .5, (along - 30.) / 127.);
      vec2 sleeve = vec2(.819, .93) - vec2(.91, .50) * abs(motif);
      float arm = smoothstep(82., 98., x) * smoothstep(454., 480., p.y);
      vec3 medallion = mix(texture2D(teePrint, sleeve).rgb, teeColor, smoothstep(.29, .34, length(motif)));
      printColor = mix(texture2D(teePrint, torso).rgb, medallion, arm);
    } else if (topStyle==3) {
      printColor = texture2D(teePrint,vec2(.5,p.y/183.)).rgb;
    } else {
      if (chestPrint) front = vec2(p.x, p.y - printLayout.x) / printLayout.yz + .5;
      // Sample continuously across the panel so mip derivatives remain valid.
      vec2 border = abs(front - .5);
      float mask = (1. - smoothstep(.44, .49, max(border.x, border.y))) * smoothstep(29., 36., p.z);
      printColor = mix(teeColor, texture2D(teePrint, front).rgb, mask);
    }
    float dye = clamp(.33+6.0*src.g,.36,1.36);
    diffuseColor.rgb = mix(diffuseColor.rgb, printColor*dye, cotton);
  }
  if (legStyle>0 && trouser>0.) {
    vec3 dye = legColor;
    if(legStyle==2) dye=texture2D(legPrint, vec2(p.x+.56*p.z,p.y-.31*p.z)/122.).rgb;
    if(legStyle==4 && x>70.) {
      float line = abs(abs(p.z-5.)-6.);
      dye = mix(dye,vec3(.93,.81,.61),1.-smoothstep(2.7,3.8,line));
    }
    diffuseColor.rgb = mix(diffuseColor.rgb,dye * clamp(2.62*src.g,.18,1.38),trouser);
  }
  if (shoeStyle>0 && p.y<88.) {
    float upper = (1.-smoothstep(.34,.68,src.g))*smoothstep(15.,19.,p.y)*(1.-trouser);
    float panel = smoothstep(63.,72.,p.z)*(1.-smoothstep(38.,50.,p.y));
    vec3 dye = mix(shoeColor,shoeColor*.46,panel);
    diffuseColor.rgb = mix(diffuseColor.rgb,dye*clamp(src.g*6.8+.18,.08,1.42),upper);
  }
`;

function fabricTexture(photo?: HTMLImageElement) {
  const map = photo ? new Texture(photo) : new CanvasTexture(document.createElement("canvas"));
  if (!photo) map.image.width = map.image.height = 512;
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

// Each actor owns its materials and only the three selected textures.
export function bindWardrobe(model: Object3D, shirtArt?: (canvas: HTMLCanvasElement) => void) {
  model.updateMatrixWorld(true);
  const canvas = model.getObjectByName("PrintedCanvas") as Mesh;
  const body = model.getObjectByName("Body") as SkinnedMesh;
  const { bones, boneInverses } = body.skeleton;
  // Meshopt stores the scale and translation of skinned positions in the
  // inverse bind matrices. Recover it before playing the first animation.
  const rest = new Matrix4().multiplyMatrices(bones[0].matrixWorld, boneInverses[0]);
  const textures = { bucket: fabricTexture(), shirt: fabricTexture(), trousers: fabricTexture() };
  const uniforms = {
    bucketPrint: { value: textures.bucket }, teePrint: { value: textures.shirt }, legPrint: { value: textures.trousers },
    bucketStyle: { value: 0 }, topStyle: { value: 0 }, legStyle: { value: 0 }, shoeStyle: { value: 0 },
    bucketBinding: { value: new Color() },
    hatAtlas: { value: false }, hatRepeats: { value: 7 },
    // Chest height and panel dimensions in bind-space millimetres.
    printLayout: { value: shirtArt ? [499, 148, 145] : [461, 157, 176] },
    chestPrint: { value: false }, allOver: { value: false },
    teeColor: { value: new Color() }, legColor: { value: new Color() }, shoeColor: { value: new Color() },
  };
  function bind(mesh: Mesh, transform: Matrix4, code: string) {
    const material = (mesh.material as MeshStandardMaterial).clone();
    mesh.material = material;
    material.customProgramCacheKey = () => "alex-" + mesh.name;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms, { fabricTransform: { value: transform } });
      const isHat = mesh === canvas;
      shader.vertexShader = "uniform mat4 fabricTransform; varying vec3 fabricPoint;\n" +
        (isHat ? "uniform int bucketStyle; varying float brimFacing;\n" + hatSpace : "") +
        shader.vertexShader.replace("#include <begin_vertex>", `
          #include <begin_vertex>
          fabricPoint = (fabricTransform * vec4(position,1.)).xyz * 1000.;
          ${isHat ? "fabricPoint = hatSpace(fabricPoint);" : ""}
        `);
      if (isHat) shader.vertexShader = shader.vertexShader.replace("#include <beginnormal_vertex>", crownNormals);
      shader.fragmentShader = `
        ${isHat ? "varying float brimFacing;" : ""}
        varying vec3 fabricPoint;
        uniform sampler2D bucketPrint, teePrint, legPrint;
        uniform int bucketStyle, topStyle, legStyle, shoeStyle;
        uniform bool hatAtlas, chestPrint, allOver;
        uniform float hatRepeats;
        uniform vec3 bucketBinding, teeColor, legColor, shoeColor, printLayout;
      ` + shader.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n"+code);
    };
    return material;
  }
  const bucketMaterial = bind(canvas,canvas.matrix.clone(),hatPrint);
  const originalRoughness = bucketMaterial.roughness;
  const materials = [bucketMaterial,bind(body,rest,outfitPrint)];
  const samplers = { bucket: uniforms.bucketPrint, shirt: uniforms.teePrint, trousers: uniforms.legPrint };
  type Slot = keyof typeof samplers;
  const selected: Partial<Record<Slot, number>> = {};
  const pending: Partial<Record<Slot, HTMLImageElement>> = {};

  function apply(slot: Slot, index: number, image?: HTMLImageElement) {
    const current = samplers[slot].value;
    const map = image || !(current instanceof CanvasTexture) ? fabricTexture(image) : current;
    if (shirtArt && slot === "shirt" && !image) shirtArt(map.image);
    else if (!image) printFabric(map.image, slot, index);
    map.needsUpdate = true;
    if (map !== current) {
      samplers[slot].value = map;
      current.dispose();
    }
    if (slot === "bucket") {
      const hat = hats[index];
      bucketMaterial.roughness = index ? .86 : originalRoughness;
      uniforms.bucketStyle.value = index;
      uniforms.bucketBinding.value.set(hat.binding);
      uniforms.hatAtlas.value = !!image;
      uniforms.hatRepeats.value = hat.name === "Sol" ? 8 : hat.name === "Pink Asanoha" ? 4 : 7;
    } else if (slot === "shirt") {
      uniforms.topStyle.value = index;
      uniforms.teeColor.value.set(shirtArt ? "#19171f" : shirts[index].color);
      uniforms.chestPrint.value = !!image || !!shirtArt;
      uniforms.allOver.value = shirts[index].print === "gecko";
    } else {
      uniforms.legStyle.value = index;
      uniforms.legColor.value.set(pants[index]);
    }
  }

  return {
    change(outfit: Outfit) {
      for (const slot of ["bucket","shirt","trousers"] as const) {
        const index = outfit[slot];
        if (selected[slot] === index) continue;
        selected[slot] = index;
        delete pending[slot];
        const url = fabricUrl(slot, index);
        if (!url) {
          apply(slot, index);
          continue;
        }
        // Commit the image and its mapping together, even on rapid shuffles.
        const image = new Image();
        pending[slot] = image;
        image.onload = () => {
          if (pending[slot] !== image) return;
          delete pending[slot];
          apply(slot, index, image);
        };
        image.onerror = () => {
          if (pending[slot] !== image) return;
          delete pending[slot];
          delete selected[slot];
          apply(slot, 0);
        };
        image.src = url;
      }
      uniforms.shoeStyle.value = outfit.shoes;
      uniforms.shoeColor.value.set(sneakers[outfit.shoes]);
    },
    dispose() {
      materials.forEach(material => material.dispose());
      for (const slot of ["bucket", "shirt", "trousers"] as const) {
        delete pending[slot];
        delete selected[slot];
        samplers[slot].value.dispose();
      }
    },
  };
}
