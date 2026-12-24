import { stoneware } from "./stoneware";
import { cuttingMat } from "./workshop-room";
import { fountainPen } from "./workshop-props";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Color, Group, MathUtils, Mesh, type Material, type MeshBasicMaterial, type Texture } from "three";
import { Assembly, workshopMaterials } from "./workshop-model";
import { deskLamp, pothos, plaster, shelf, wallFurniture, walnut } from "./workshop-room";
import { useFrame } from "@react-three/fiber";
import { LampSwitch } from "./lamp-switch";
import { bookReturn } from "./signal-props";
import type { Travel } from "./travel";

// The portrait crop looks down the short end of the desk. Frame the
// standing pose with a brass reading light and a print on the rear wall.
function readingCorner(a: Assembly) {
  const brass = "#976234";
  const upright = -774;

  // A warm plaster return keeps the light behind the miniature
  // from washing out its silhouette in the tighter phone crop.
  a.box([0,776,-376],[2048,980,6],"#c4b9ad");
  // Keep the row of books above the brim. The vine hangs in front
  // of the shelf edge and behind the shade of the reading lamp.
  a.box([-889,926,-288],[532,28,180],"#965c32",4);
  a.box([-889,934,-198],[525,4,2],"#b87d4f",1);
  let spine = -634;
  for (const [i,cover] of ["#292835","#292530","#dbc3a5","#c8ad92","#702c2a","#282734"].entries()) {
    const width = 18 + (i * 11) % 13;
    const front = -215 - i % 3 * 6;
    const x = spine - width / 2;
    a.box([x,1038,front-69],[width,196,138],cover,2);
    a.box([x,953,front],[width*.59,2,1],"#c5965b");
    a.box([x,976,front],[width*.26,6,1],"#ae8558",1);
    spine -= width + 1;
  }
  a.at([-834,940,-306], [0,1.16,0], () => pothos(a,true));
  a.at([-951,631,-346], [0,1.915,0], () => pothos(a,true));

  a.at([-1001,599,-325], [0,1.53,0], () => pothos(a,true));
  a.shadow(upright,-132,299,213,307.6);
  a.cylinder([upright,318,-132], 103, 21, brass, "metal", undefined, 106);
  a.cylinder([upright,337,-132], 87, 20, brass, "metal", undefined, 89);
  a.cylinder([upright,348,-132], 84, 7, "#b77934", "silk");
  a.cylinder([upright,552,-132], 9, 421, brass, "metal");
  for (const y of [369,406,736]) a.cylinder([upright,y,-132], 15, 33, brass, "metal");
  a.bar([upright,761,-132],[-711,803,-147],9,brass,"metal");
  a.ball([upright,761,-132],19,brass);
  a.at([-681,692,-132],[-.114,0,.31], () => {
    a.cylinder([0,123,0], 18, 45, "#c18741", "metal");
    a.cylinder([0,95,0], 25, 26, brass, "metal", undefined, 53);
    a.cylinder([0,65,0], 53, 36, brass, "metal", undefined, 81);
    a.cylinder([0,23,0], 81, 48, brass, "metal", undefined, 98);
    a.cylinder([0,-1,0], 98, 5, "#bf874c", "metal");
    a.cylinder([0,-4,0], 93, 2, "#ffcb7b", "bulb");
    a.ball([0,3,0], 32, "#ffffea", "bulb");
  });
  a.box([280,940,-350],[384,434,39],"#b48863",8);
  a.box([280,940,-330],[379,429,8],"#edd3b8",4);
  a.label([280,949,-324],[298,326],[298,326], c => {
    c.fillStyle = "#242335";
    c.fillRect(0,0,298,326);
    for (const [r, color] of [[265,"#9762a6"],[157,"#272532"],[81,"#e49539"]] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(250,202,r,0,Math.PI * 2);
      c.fill();
    }
  });
  a.shadow(366,27,171,108,307.5);
  a.cylinder([366,406,27], 50, 198, "#a57955", "metal");
  a.cylinder([366,504,27], 52, 6, "#e2bc8e", "metal");
  a.cylinder([366,508,27], 47, 2, "#30252a");
  for (const [i,color] of ["#172744","#d39c42","#4e3028","#233e6b"].entries()) {
    a.bar([364,443,27],[321+28*i,564+29*(i%3),21+9*i],11,color,"silk");
  }
}


// Let the window light cross the plaster behind the moving shelves.
// Both layers live behind the room geometry.
const plasterTint = [new Color(1,1,1), new Color(.022,.049,.134)];
export function Plaster({ travel, dusk }: { travel: Travel; dusk: RefObject<number> }) {
  const maps = useMemo(() => [plaster(false), plaster(true)].map(map => {
    // Continue the edge texels beyond the original framing on wide pans.
    map.repeat.set(3, 2);
    map.offset.set(-1, -.5);
    return map;
  }), []);
  const base = useRef<MeshBasicMaterial>(null);
  const layer = useRef<MeshBasicMaterial>(null);
  useEffect(() => () => maps.forEach(map => map.dispose()), [maps]);
  useFrame(() => {
    base.current!.color.lerpColors(plasterTint[0], plasterTint[1], dusk.current);
    layer.current!.color.copy(base.current!.color);
    layer.current!.opacity = travel.wide;
    layer.current!.visible = travel.wide > 0;
  });
  return <>
    <mesh position={[0,.575,-.381]}>
      <planeGeometry args={[10.2,3.4]} />
      <meshBasicMaterial ref={base} map={maps[0]} />
    </mesh>
    <mesh position={[0,.575,-.38]} renderOrder={-1}>
      <planeGeometry args={[10.2,3.4]} />
      <meshBasicMaterial transparent ref={layer} map={maps[1]} depthWrite={false} />
    </mesh>
  </>;
}

function coffee(a: Assembly) {
  a.shadow(0, 0, 226, 190, .6);
  a.cylinder([0, 6, 0], 68, 12, "#613821");
  a.shadow(0, 0, 138, 138, 12.3);
  a.at([0, 12, 0], [0, 0, 0], () => stoneware(a, 53));
}

function folio(a: Assembly) {
  const ink = "#211b1d";
  a.shadow(0, 0, 384, 255, .5);
  a.box([0, 22, 0], [271, 33, 168], "#e3c5a4", 3);
  for (const y of [4, 41]) a.box([0, y, 0], [282, 7, 177], ink, 3);
  a.box([-138, 22, 0], [13, 44, 177], ink, 6, "silk");
  for (let i = 0; i < 9; i++) a.box([0, 8 + 3 * i, 84], [266, .45, 1], "#b08b6c");
  a.box([78, 22, 0], [21, 47, 181], "#b57a41", 4, "silk");
}

function dress(portrait: boolean, standing: boolean) {
  const paints = workshopMaterials();
  const root = new Group();
  root.name = "wide-desk";
  const piece = (build: (a: Assembly) => void) => {
    const a = new Assembly(paints);
    build(a);
    const group = a.build();
    root.add(group);
    return group;
  };
  // Archive and Résumé share a tabletop. The deck and printer can
  // pass each other without a second cup, pen or journal crossing frame.
  const accessories = portrait ? [] : [
    { object: piece(cuttingMat), begin: 0, end: 1, yaw: -.083, x: .744, y: .019, z: .071, dx: -.108, dy: 0, dz: -.031 },
    { object: piece(fountainPen), begin: 0, end: 0.34, yaw: .26, x: .552, y: .019, z: .367, dx: -.093, dy: 0, dz: -.128 },
    { object: piece(folio), begin: 0.59, end: 1, yaw: -.39, x: .697, y: .307, z: .082, dx: -.25, dy: -.013, dz: .414 },
    { object: piece(coffee), begin: 0.12, end: 0.77, yaw: -.21, x: .365, y: .307, z: .323, dx: .276, dy: .0106, dz: -.013 },
  ];
  const start = standing ? -1250 : -195;
  const table = piece(a => {
    const finish = walnut();
    finish.map!.repeat.set(1.8,1);
    a.box([(1900+start)/2,282,-20],[1900-start,50,880],"white",9,finish);
    a.box([(1900+start)/2,250,-30],[1890-start,18,862],"#6f361d",4);
    for (const x of [start + 80, 724]) {
      a.box([x, 96, 287], [43, 303, 58], "#72442d", 7);
      a.box([x, 227, 287], [45, 9, 60], "#b88553", 2, "metal");
    }
  });
  // Two cloth-bound journals support the elbow shared by the VCR and CV
  // poses. They ride with the return, independent of the sliding machines.
  const journals = piece(a => {
    a.shadow(-155, 169, 165, 236, 308);
    for (const i of [0, 1]) {
      const cover = i ? "#51322a" : "#27312e";
      a.at([-153 - 5 * i, 307 + 38 * i, 165], [0, i ? -.068 : .049, 0], () => {
        a.box([2,19,0],[79,32,152],"#dcc39b",3);
        for (const y of [2,36]) a.box([0,y,0],[90,4,159], cover,1,"silk");
        a.box([-41,19,0],[11,38,159],cover,5,"silk");
        for (const y of [10,15,24,29]) a.box([2,y,76],[76,.55,.4],"#b49475");
        for (const z of [-61,-56,56,61]) a.box([-46.5,19,z],[.6,27,2],"#d4a85c",0,"metal");
        if (i) a.box([23,14,79],[9,2,18],"#a3442e");
      });
    }
    a.shadow(-171, 156, 71, 114, 383.6);
  });
  const lamp = piece(a => {
    if (standing) readingCorner(a);
    else a.at([-737,908,-56],[-.275,0,0], () => {
      a.at([544,-750,-118],[0,Math.PI,0],()=>deskLamp(a, true));
    });
  });
  root.remove(lamp);
  const ivy = piece(a => a.at([-855,936,-216],[0,.6,0],()=>pothos(a,true)));
  // Hang the contact vines from a common rail. The longer left runner
  // falls behind the lamp, the shorter one ends above the drawers.
  const plants = piece(a => {
    if (portrait) {
      a.at([332,65,-312],[0,.88,0],()=>pothos(a,true,true));
    } else {
      a.at([-868,0,-315],[0,.6,.29],()=>pothos(a,true,true));
      a.at([88,0,-322],[0,.75,0],()=>pothos(a,true,true));
    }
  });
  if (!portrait) plants.scale.y *= 1.32;
  const extension = piece(a => bookReturn(a, portrait));
  const front = piece(a => a.at([-426,260,810],[0,.5,0],()=>pothos(a,false,true)));

  function move(travel: Travel) {
    const { archive, resume, contact, notes } = travel.weights;
    const wide = travel.wide;
    root.visible = wide > 0;
    table.position.x = 1.29 * (1 - MathUtils.smoothstep(wide, 0, .327)) - notes * (portrait ? .201 : .268) - contact * .198;
    // Retract the return first so the shoe can swing over the edge.
    table.position.x += travel.clearance + .062 * 4 * wide * (1 - wide);
    const rest = standing ? 0 : archive + resume;
    // Stagger the two lanes. The pen clears the coaster first, then
    // the folio slides forward after the cup has moved to the right.
    const mix = resume / Math.max(.001, rest);
    const retreat = 1.16 * (1 - MathUtils.smoothstep(rest, .19, .88));
    for (const { object, begin, end, yaw, x, y, z, dx, dy, dz } of accessories) {
      object.visible = rest > 0;
      const t = MathUtils.smoothstep(mix, begin, end);
      object.rotation.y = yaw;
      object.position.set(x + dx * t + retreat, y + dy * t, z + dz * t);
    }
    journals.visible = rest > 0;
    journals.position.x = table.position.x + 1.28 * (1 - MathUtils.smoothstep(rest, .04, .61));
    extension.visible = notes > 0;
    extension.position.x = -1.09 * (1 - notes);
    lamp.visible = root.visible;
    lamp.position.y = -.051 * contact + .89 * (1 - MathUtils.smoothstep(wide, .04, .56));
    ivy.visible = notes + contact > 0;
    ivy.position.y = .93 * (1 - notes - contact) + (portrait ? 0 : .128 * contact);
    plants.visible = contact > 0;
    plants.position.y = 1.095 + .81 * (1 - contact);
    front.position.set(-.055 * notes - (portrait ? .044 : .138) * contact, -.023 * notes - (portrait ? 0 : .018) * contact - .66 * (1 - wide), 0);
  }

  return { root, lamp, move, dispose: () => release(root, lamp) };
}

function release(...parts: Group[]) {
  const materials = new Set<Material>();
  const maps = new Set<Texture>();
  for (const part of parts) part.traverse(child => {
    if (child instanceof Mesh) {
      child.geometry.dispose();
      materials.add(child.material);
      if (child.material.map) maps.add(child.material.map);
    }
  });
  materials.forEach(m => m.dispose());
  maps.forEach(t => t.dispose());
}

// One wall spans both desks. Keep the shelf and board mounted when
// the bench retracts, including during an interrupted camera move.
function decorate(portrait: boolean, standing: boolean, he: boolean) {
  const paints = workshopMaterials();
  const wall = new Group();
  const piece = (build: (a: Assembly) => void) => {
    const a = new Assembly(paints);
    build(a);
    const group = a.build();
    wall.add(group);
    return group;
  };
  const books = piece(shelf);
  const pinboard = piece(a => wallFurniture(a, he));

  function move(travel: Travel, bench: number) {
    const { archive, resume, contact } = travel.weights;
    const wide = travel.wide;
    const library = standing ? 0 : archive + resume + (portrait ? contact : 0);
    // Only clear the wall for the whiteboard or the reading corner.
    // Blend the bench and library anchors directly on every other path.
    const clear = MathUtils.smoothstep(wide - library, .37, .968);
    wall.visible = clear < 1;
    wall.position.y = .98 * clear;
    const slide = bench * (1 - wide);
    const phone = portrait ? contact : 0;
    books.position.set(MathUtils.lerp(.006, -.954, wide) - .922 * slide - .426 * resume - .208 * phone,
      .182 * wide - .047 * phone, 0);
    pinboard.position.set(MathUtils.lerp(-.006, -1.318, wide) - 1.405 * slide + .556 * phone,
      .03 * wide + .012 * phone, 0);
  }
  return { wall, move, dispose: () => release(wall) };
}

export function Wall({ travel, portraitMode, standing, progress, he }: {
  he: boolean; travel: Travel; portraitMode: boolean; standing: boolean; progress: RefObject<number>;
}) {
  const model = useMemo(() => decorate(portraitMode, standing, he), [portraitMode, standing, he]);
  useEffect(() => () => model.dispose(), [model]);
  useFrame(() => model.move(travel, progress.current));
  return <primitive object={model.wall} />;
}

export function Backdrop({ travel, portraitMode, standing, toggle }: {
  toggle: () => void; travel: Travel; portraitMode: boolean; standing: boolean;
}) {
  const model = useMemo(() => dress(portraitMode, standing), [portraitMode, standing]);
  useEffect(() => () => model.dispose(), [model]);
  useFrame(() => model.move(travel));
  return <>
    <primitive object={model.root} />
    <LampSwitch lamp={model.lamp} toggle={toggle} />
  </>;
}
