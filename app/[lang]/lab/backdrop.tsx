import { useEffect, useMemo } from "react";
import { Mesh, type Material, type Texture } from "three";
import { Assembly, workshopMaterials } from "./workshop-model";
import { deskLamp, pothos, room, shelf, wallFurniture, walnut } from "./workshop-room";
import type { Room } from "./rooms";

function dress(view: Room, portraitMode: boolean) {
  const paints = workshopMaterials();
  const a = new Assembly(paints);
  const archive = view === "archive" || view === "resume";
  room(a, true);
  const start = portraitMode && archive ? -1250 : view === "notes" ? -1150 : view === "contact" ? -393 : -195;
  const finish = walnut();
  finish.map!.repeat.set(1.8,1);
  a.box([(1900+start)/2,282,-20],[1900-start,50,880],"white",9,finish);
  a.box([(1900+start)/2,250,-30],[1890-start,18,862],"#6f361d",4);
  a.at([-203,184,-236],[0,Math.PI,0],()=>deskLamp(a));
  if (archive) {
    a.at([view === "resume" && !portraitMode ? -1380 : -954,182,0],[0,0,0],()=>shelf(a));
    a.at([-1450,30,0],[0,0,0],()=>wallFurniture(a));
  } else {
    a.at([-854,974,-225],[0,.6,0],()=>pothos(a,true));
  }
  a.at([-426,260,810],[0,.5,0],()=>pothos(a,false,true));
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
