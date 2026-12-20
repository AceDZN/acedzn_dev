import { useEffect, useMemo, useRef } from "react";
import { Group, MathUtils, Mesh, type Material, type MeshBasicMaterial, type Texture } from "three";
import { Assembly, workshopMaterials } from "./workshop-model";
import { deskLamp, pothos, plaster, shelf, wallFurniture, walnut } from "./workshop-room";
import { useFrame } from "@react-three/fiber";
import { bookReturn } from "./signal-props";
import type { Travel } from "./travel";

// The portrait crop looks down the short end of the desk. Frame the
// standing pose with a brass reading light and a print on the rear wall.
function readingCorner(a: Assembly) {
  const brass = "#d89c4e";
  const upright = -750;
  a.at([-571, 1154, -343], [0,-.37,0], () => pothos(a,true));
  a.shadow(upright,-132,299,213,307.6);
  a.cylinder([upright,328,-132], 92, 40, brass, "metal", undefined, 99);
  a.cylinder([upright,348,-132], 84, 7, "#b77934", "silk");
  a.cylinder([upright,565,-132], 10, 462, brass, "metal");
  for (const y of [369,418,774]) a.cylinder([upright,y,-132], 15, 33, brass, "metal");
  a.bar([upright,791,-132],[-677,841,-132],9,brass,"metal");
  a.ball([upright,791,-132],20,brass);
  a.at([-650,729,-132],[-.24,0,.244], () => {
    a.cylinder([0,123,0], 18, 45, "#c18741", "metal");
    a.cylinder([0,95,0], 25, 26, brass, "metal", undefined, 53);
    a.cylinder([0,65,0], 53, 36, brass, "metal", undefined, 81);
    a.cylinder([0,23,0], 81, 48, brass, "metal", undefined, 98);
    a.cylinder([0,-1,0], 98, 5, "#efbc64", "metal");
    a.cylinder([0,-4,0], 93, 2, "#ffe6ae", "bulb");
    a.ball([0,9,0], 32, "#ffffea", "bulb");
  });
  a.box([308,909,-350],[384,434,39],"#b48863",8);
  a.box([308,909,-330],[379,429,8],"#edd3b8",4);
  a.label([308,918,-324],[298,326],[298,326], c => {
    c.fillStyle = "#242335";
    c.fillRect(0,0,298,326);
    for (const [r, color] of [[265,"#9762a6"],[157,"#272532"],[81,"#e49539"]] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(269,210,r,0,Math.PI * 2);
      c.fill();
    }
  });
  a.shadow(340,27,171,108,307.5);
  a.cylinder([340,406,27], 50, 198, "#a57955", "metal");
  a.cylinder([340,504,27], 52, 6, "#e2bc8e", "metal");
  a.cylinder([340,508,27], 47, 2, "#30252a");
  for (const [i,color] of ["#172744","#d39c42","#4e3028","#233e6b"].entries()) {
    a.bar([338,443,27],[285+34*i,575+32*(i%3),21+9*i],9,color,"silk");
  }
}


// Let the window light cross the plaster behind the moving shelves.
// Both layers live behind the room geometry.
export function Plaster({ travel }: { travel: Travel }) {
  const maps = useMemo(() => [plaster(false), plaster(true)], []);
  const layer = useRef<MeshBasicMaterial>(null);
  useEffect(() => () => maps.forEach(map => map.dispose()), [maps]);
  useFrame(() => {
    layer.current!.opacity = travel.wide;
    layer.current!.visible = travel.wide > 0;
  });
  return <>
    <mesh position={[0,.575,-.381]}>
      <planeGeometry args={[3.4,1.7]} />
      <meshBasicMaterial map={maps[0]} />
    </mesh>
    <mesh position={[0,.575,-.38]} renderOrder={-1}>
      <planeGeometry args={[3.4,1.7]} />
      <meshBasicMaterial transparent ref={layer} map={maps[1]} depthWrite={false} />
    </mesh>
  </>;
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
  const lamp = piece(a => {
    if (standing) readingCorner(a);
    else a.at([-193,158,-174],[0,Math.PI,0],()=>deskLamp(a));
  });
  const books = piece(a => a.at([-954,182,0],[0,0,0],()=>shelf(a)));
  const pinboard = piece(a => a.at([-1450,30,0],[0,0,0],()=>wallFurniture(a)));
  const ivy = piece(a => a.at([-855,936,-216],[0,.6,0],()=>pothos(a,true)));
  const plants = piece(a => {
    if (!portrait) {
      a.at([-791,1028,-261],[0,.13,0],()=>pothos(a,true));
      a.at([129,1064,-290],[0,.55,0],()=>pothos(a,true));
    }
  });
  const extension = piece(a => bookReturn(a, portrait));
  const front = piece(a => a.at([-426,260,810],[0,.5,0],()=>pothos(a,false,true)));

  function move(travel: Travel) {
    const { archive, resume, contact, notes } = travel.weights;
    const wide = travel.wide;
    const library = standing ? 0 : archive + resume + (portrait ? contact : 0);
    root.visible = wide > 0;
    table.position.x = 1.29 * (1 - MathUtils.smoothstep(wide, 0, .61)) - notes * (portrait ? .201 : .268) - contact * .198;
    // Retract the return first so the shoe can swing over the edge.
    const clearance = 4 * notes * (1 - notes);
    table.position.x += .39 * clearance;
    extension.visible = notes > 0;
    extension.position.x = -1.09 * (1 - notes);
    lamp.position.y = .89 * (1 - MathUtils.smoothstep(wide, .04, .56));
    const hang = MathUtils.smoothstep(library, .015, .73);
    books.visible = pinboard.visible = library > 0;
    books.position.set(-.426 * resume - (portrait ? .208 * contact : 0),
      .88 * (1 - hang) - (portrait ? .047 * contact : 0),0);
    pinboard.position.set(-.96 * (1 - hang) + (portrait ? .556 * contact : 0),
      portrait ? .012 * contact : 0, 0);
    ivy.visible = notes + contact > 0;
    ivy.position.y = .93 * (1 - notes - contact);
    plants.visible = contact > 0;
    plants.position.y = .81 * (1 - contact);
    front.position.set(-.055 * notes, -.041 * notes - .66 * (1 - wide), 0);
  }

  function dispose() {
    const materials = new Set<Material>();
    const maps = new Set<Texture>();
    root.traverse(child => {
      if (child instanceof Mesh) {
        child.geometry.dispose();
        materials.add(child.material);
        if (child.material.map) maps.add(child.material.map);
      }
    });
    materials.forEach(m => m.dispose());
    maps.forEach(t => t.dispose());
  }
  return { root, move, dispose };
}

export function Backdrop({ travel, portraitMode, standing }: { travel: Travel; portraitMode: boolean; standing: boolean }) {
  const model = useMemo(() => dress(portraitMode, standing), [portraitMode, standing]);
  useEffect(() => () => model.dispose(), [model]);
  useFrame(() => model.move(travel));
  return <primitive object={model.root} />;
}
