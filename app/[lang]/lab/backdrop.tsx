import { useEffect, useMemo } from "react";
import { Mesh, type Material, type Texture } from "three";
import { Assembly, workshopMaterials } from "./workshop-model";
import { deskLamp, pothos, room, shelf, wallFurniture, walnut } from "./workshop-room";
import type { Room } from "./rooms";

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

function dress(view: Room, portraitMode: boolean) {
  const paints = workshopMaterials();
  const a = new Assembly(paints);
  const archive = view === "archive" || view === "resume";
  room(a, true);
  const start = portraitMode && archive ? -1250 : view === "notes" ? (portraitMode ? -396 : -463) : view === "contact" ? -393 : -195;
  const finish = walnut();
  finish.map!.repeat.set(1.8,1);
  a.box([(1900+start)/2,282,-20],[1900-start,50,880],"white",9,finish);
  a.box([(1900+start)/2,250,-30],[1890-start,18,862],"#6f361d",4);
  const contact = view === "contact";
  if (portraitMode && archive) readingCorner(a);
  else a.at([-193, 158, -174], [0,Math.PI,0], () => deskLamp(a));
  if (archive && !portraitMode) {
    a.at([view === "resume" && !portraitMode ? -1380 : -954,182,0],[0,0,0],()=>shelf(a));
    a.at([-1450,30,0],[0,0,0],()=>wallFurniture(a));
  } else if (!archive) {
    a.at([-855,936,-216],[0,.6,0],()=>pothos(a,true));
    if (contact) {
      if (portraitMode) {
        a.at([-1162, 135, 0], [0,0,0], () => shelf(a));
        a.at([-894, 42, 0], [0,0,0], () => wallFurniture(a));
      } else {
        a.at([-791, 1028, -261], [0,.13,0], () => pothos(a,true));
        a.at([129, 1064, -290], [0,.55,0], () => pothos(a,true));
      }
    }
  }
  // A brass-lined timber trestle is visible under the desk at laptop ratios.
  for (const x of [start + 80, 724]) {
    a.box([x, 96, 287], [43, 303, 58], "#72442d", 7);
    a.box([x, 227, 287], [45, 9, 60], "#b88553", 2, "metal");
  }
  a.at(view === "notes" ? [-481,219,810] : [-426,260,810],[0,.5,0],()=>pothos(a,false,true));
  return a.build();
}

export function Backdrop({ view, portraitMode }: { view: Room; portraitMode: boolean }) {
  const model = useMemo(()=>dress(view, portraitMode),[view, portraitMode]);
  useEffect(()=>()=> {
    const materials = new Set<Material>();
    const maps = new Set<Texture>();
    model.traverse(child=>{
      if (child instanceof Mesh) {
        child.geometry.dispose();
        materials.add(child.material);
        if (child.material.map) maps.add(child.material.map);
      }
    });
    materials.forEach(m=>m.dispose());
    maps.forEach(t=>t.dispose());
  },[model]);
  return <primitive object={model} />;
}
