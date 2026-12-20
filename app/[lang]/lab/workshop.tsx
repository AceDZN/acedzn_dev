"use client";

import { useMemo, useEffect, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, MathUtils, Mesh, type Material, type Texture } from "three";
import { Assembly, workshopMaterials } from "./workshop-model";
import type { Travel } from "./travel";
import { LampSwitch } from "./lamp-switch";
import { archive, fountainPen, tools } from "./workshop-props";
import { chair, cuttingMat, deskLamp, desktop, pothos, shelf, wallFurniture, walnut } from "./workshop-room";

function makeWorkshop() {
  const materials = workshopMaterials();
  const build = (model: (assembly: Assembly) => void) => {
    const assembly = new Assembly(materials);
    model(assembly);
    return assembly.build();
  };
  const studio = new Group();
  studio.scale.setScalar(.001);
  const wall = build(wallFurniture);
  const ledge = build(shelf);
  ledge.scale.setScalar(1);
  wall.add(ledge);
  const left = build(archive);
  const right = build(tools);
  const seat = build(chair);
  // Put the shade pivot inside the mirrored lamp assembly so its aim
  // stays independent of the side of the desk it is mounted on.
  const lamp = new Group();
  const shade = build(a => a.at([-542, -754, 0], [0, 0, 0], () => deskLamp(a)));
  shade.position.set(542, 754, 0);
  shade.scale.setScalar(1);
  lamp.add(shade);
  const wood = walnut();
  const benchLeft = build(a => desktop(a, true, wood));
  const benchRight = build(a => desktop(a, false, wood));
  const mat = build(cuttingMat);
  const pen = build(fountainPen);
  const foreground = build(a => pothos(a, false, true));
  const contact = build(a => a.shadow(0, 0, 312, 129));
  pen.rotation.y = .25;
  foreground.rotation.y = -.23;
  // Independent sliding pieces under the same millimetre transform.
  for (const group of [mat, pen, foreground, benchLeft, benchRight, contact]) {
    group.scale.setScalar(1);
    studio.add(group);
  }
  const groups = [studio, wall, left, right, seat];

  return {
    groups, lamp,
    move(t: number, away: number, wide: number) {
      wall.position.x = -.006 - 1.405 * t;
      ledge.position.x = 12 + 483 * t;
      right.position.x = .436 * t;
      seat.position.x = -.045 - .677 * t;
      seat.rotation.y = 1.04 * t;

      const turn = MathUtils.smoothstep(t, .24, .56);
      // Reverse the lamp arm above the frame while the camera crosses.
      const mirrored = t > .5;
      lamp.scale.x = mirrored ? -1 : 1;
      const swing = MathUtils.smoothstep(t, .54, .95);
      shade.rotation.z = -.156 * swing;
      lamp.position.set(-916 * t + (mirrored ? 1013 : 0) + 18 * swing,
        610 * Math.sin(Math.PI * t) - 24 * t, 43 * swing);

      // Move both leaves together until the player crosses the join.
      // The archive rides the left leaf as it clears Alex's turning knee.
      benchRight.position.x = -156 * t;
      benchLeft.position.x = benchRight.position.x - 539 * MathUtils.smoothstep(t, .16, .62);
      left.position.x = -.023 + benchLeft.position.x * .001;
      mat.position.set(turn * 466, 0, 39 + turn * 194);
      mat.rotation.y = .105 * turn;
      mat.scale.z = .89 - .345 * turn;
      pen.position.set(935 - 628 * turn, 0, 356);
      // Feather the contact as the forearm drops onto the curved return.
      const reach = MathUtils.smoothstep(t, .56, .85);
      contact.position.set(-140 + reach * 95, 0, 191 + reach * 83);
      contact.scale.set(reach, 1, reach);
      contact.visible = reach > 0;
      foreground.position.set(-550 + 855 * t, 75 + 357 * t, 986);
      foreground.scale.setScalar(1 - .42 * t);
      foreground.visible = t > .35;
      // Split the curved desk along its seam. The lamp lifts clear
      // before the next worktop comes in from the right.
      wall.position.y = .98 * MathUtils.smoothstep(away, .31, 1);
      // The left leaf carries the CRT. Hold it outside the moving
      // backrest until Alex has rolled into the opening in the desk.
      const retract = MathUtils.lerp(MathUtils.smoothstep(away, .115, 1), 1, .44 * MathUtils.smoothstep(wide, .31, .73));
      left.position.x -= 1.6 * retract;
      benchLeft.position.x -= 1600 * retract;
      right.position.x += 1.45 * away;
      benchRight.position.x += 1450 * MathUtils.smoothstep(away, .23, 1);
      mat.position.x += 1450 * away;
      pen.position.x += 1450 * away;
      // Pass overhead while the mirror-image shade clears the rear wall.
      lamp.position.y += 970 * Math.max(away, MathUtils.smoothstep(wide, .018, .39));
      contact.position.x += 1450 * away;
      foreground.position.y -= 780 * away;
      seat.position.y = -.72 * MathUtils.smoothstep(wide, .095, .27);
    },
    dispose() {
      const textures = new Set<Texture>();
      const finishes = new Set<Material>();
      [...groups, lamp].forEach(group => group.traverse(obj => {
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

export function Workshop({ progress, away, shown, toggle, travel }: { travel: Travel; toggle: () => void; shown: boolean; progress: RefObject<number>; away: RefObject<number> }) {
  const workshop = useMemo(() => makeWorkshop(), []);
  useEffect(() => () => workshop.dispose(), [workshop]);
  useFrame(() => { if (shown) workshop.move(progress.current, away.current, travel.wide); });
  if (!shown) return null;
  return <>
    {workshop.groups.map(group => <primitive key={group.uuid} object={group} />)}
    <group scale={.001}><LampSwitch lamp={workshop.lamp} toggle={toggle} /></group>
  </>;
}
