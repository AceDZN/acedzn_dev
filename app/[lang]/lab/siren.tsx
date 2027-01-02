"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import type { Outing } from "./outing";
import { sirenGlass, sirenLight } from "./siren-model";
import type { Travel } from "./travel";

// On top of the radio, where the bad news comes from.
const spot = [.532, .432, -.05] as const, scale = .92;

// The way into the safe room. Like the lava lamp, the page owns the button and
// this keeps it on the glass. The lamp runs the clock of the exit for both.
export function Siren({ outing, button, progress, away, travel, dusk, shown, reduced }: {
  outing: Outing; button: RefObject<HTMLButtonElement | null>; progress: RefObject<number>; away: RefObject<number>;
  travel: Travel; dusk: RefObject<number>; shown: boolean; reduced: boolean;
}) {
  const siren = useMemo(() => { const made = sirenLight(); made.root.scale.multiplyScalar(scale); return made; }, []);
  useEffect(() => () => siren.dispose(), [siren]);
  const heat = useRef(0), at = useRef(new Vector3());
  useFrame(({ camera, size }, delta) => {
    if (!shown) return;
    const dt = Math.min(delta, .05), el = button.current, point = at.current, mine = outing.bound === "mamad";
    siren.root.position.set(spot[0] + .436 * progress.current + 1.45 * Math.max(away.current, travel.wide > .999 ? 1 : 0), spot[1], spot[2]);
    const keen = el?.matches(":hover, :focus-visible"), going = mine && outing.fleeing;
    heat.current = reduced ? 0 : MathUtils.damp(heat.current, going ? 1 : keen ? .55 : 0, going ? 4 : 5, dt);
    siren.move(reduced ? 0 : dt, heat.current, dusk.current);
    if (el && !outing.fled) {
      const project = (x: number, y: number) => {
        point.copy(siren.root.position); point.x += x * .001 * scale; point.y += y * .001 * scale; point.project(camera);
        return [(1 + point.x) * size.width / 2, (1 - point.y) * size.height / 2 - outing.bar];
      };
      const [left, top] = project(-sirenGlass.radius, sirenGlass.top), [right, bottom] = project(sirenGlass.radius, 0);
      for (const [key, value] of Object.entries({ left: left - 3, top: top - 3, width: right - left + 6, height: bottom - top + 3 })) {
        const px = Math.round(value) + "px";
        if (el.style.getPropertyValue(key) !== px) el.style.setProperty(key, px);
      }
    }
    if (mine && outing.dive) outing.plunge(camera as PerspectiveCamera, point.copy(siren.root.position).setY(spot[1] + sirenGlass.middle * .001 * scale));
  }, -1.35);
  return shown ? <primitive object={siren.root} /> : null;
}
