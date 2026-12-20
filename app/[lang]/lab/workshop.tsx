"use client";

import { useMemo, useEffect, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Mesh, type Material, type Texture } from "three";
import { Assembly, workshopMaterials } from "./workshop-model";
import { archive, fountainPen, tools } from "./workshop-props";
import { chair, cuttingMat, deskLamp, desktop, pothos, room, wallFurniture, walnut } from "./workshop-room";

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
  const lamp = build(deskLamp);
  const wood = walnut();
  const benchLeft = build(a => desktop(a, true, wood));
  const benchRight = build(a => desktop(a, false, wood));
  const mat = build(cuttingMat);
  const pen = build(fountainPen);
  const foreground = build(a => pothos(a, false));
  pen.rotation.y = .14;
  // Independent sliding pieces under the same millimetre transform.
  for (const group of [lamp, mat, pen, foreground, benchLeft, benchRight]) {
    group.scale.setScalar(1);
    studio.add(group);
  }
  const groups = [studio, wall, left, right, seat];

  return {
    groups,
    move(t: number) {
      wall.position.x = -.916 * t;
      left.position.x = -.37 * t;
      right.position.x = .436 * t;
      seat.position.x = -.038 - .214 * t;

      const turn = MathUtils.smoothstep(t, .24, .56);
      // Reverse the lamp arm above the frame while the camera crosses.
      const mirrored = t > .5;
      lamp.scale.x = mirrored ? -1 : 1;
      lamp.position.set(-916 * t + (mirrored ? 1032 : 0), 610 * Math.sin(Math.PI * t) - 17 * t, 0);

      benchLeft.position.x = -695 * t;
      benchRight.position.x = -156 * t;
      mat.position.set(turn * 288, 0, turn * 46);
      mat.rotation.y = .59 * turn;
      pen.position.set(935 - 712 * turn, 0, 357);
      const reveal = MathUtils.smoothstep(t, .35, .91);
      foreground.position.set(-410 + 350 * reveal, 75 + 183 * reveal, 610);
      foreground.visible = reveal > 0;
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
