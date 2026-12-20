"use client";

import { useMemo, useEffect, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Mesh, type Material, type Texture } from "three";
import { Assembly, workshopMaterials } from "./workshop-model";
import { archive, tools } from "./workshop-props";
import { chair, room, wallFurniture } from "./workshop-room";

function makeWorkshop() {
  const materials = workshopMaterials();
  const build = (model: (assembly: Assembly) => void) => {
    const assembly = new Assembly(materials);
    model(assembly);
    return assembly.build();
  };
  const studio = build(room);
  const wall = build(wallFurniture);
  const left = build(archive);
  const right = build(tools);
  const seat = build(chair);
  const groups = [studio, wall, left, right, seat];

  return {
    groups,
    move(t: number) {
      wall.position.x = -.916 * t;
      left.position.x = -.37 * t;
      right.position.x = .436 * t;
      seat.position.x = .04 - .214 * t;
    },
    dispose() {
      const textures = new Set<Texture>();
      const finishes = new Set<Material>();
      groups.forEach(group => group.traverse(obj => {
        if (obj instanceof Mesh) {
          obj.geometry.dispose();
          finishes.add(obj.material);
          if (obj.material.map) textures.add(obj.material.map);
        }
      }));
      textures.forEach(texture => texture.dispose());
      finishes.forEach(material => material.dispose());
    },
  };
}

export function Workshop({ progress }: { progress: RefObject<number> }) {
  const workshop = useMemo(() => makeWorkshop(), []);
  useEffect(() => () => workshop.dispose(), [workshop]);
  useFrame(() => workshop.move(progress.current));
  return workshop.groups.map(group => <primitive key={group.uuid} object={group} />);
}
