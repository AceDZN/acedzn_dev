"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import { lampGlass, lavaLamp } from "./lava-lamp-model";
import type { Outing } from "./outing";
import type { Travel } from "./travel";

const spot = [.295, .2955, -.07] as const;

// The way into the lava game. The page owns the button, so it works from the
// keyboard too. This keeps it on the glass, and runs the exit once pressed.
export function LavaLamp({ outing, button, progress, away, travel, dusk, shown, reduced, onDive }: {
  outing: Outing; button: RefObject<HTMLButtonElement | null>; progress: RefObject<number>; away: RefObject<number>;
  travel: Travel; dusk: RefObject<number>; shown: boolean; reduced: boolean; onDive: () => void;
}) {
  const lamp = useMemo(() => lavaLamp(), []);
  useEffect(() => () => lamp.dispose(), [lamp]);
  const heat = useRef(0), at = useRef(new Vector3());
  useFrame(({ camera, size }, delta) => {
    if (!shown) return;
    const dt = Math.min(delta, .05), t = progress.current, el = button.current, mine = outing.bound === "lava";
    // It shares the right hand side of the desk with the printer.
    lamp.root.position.set(spot[0] + .436 * t + 1.45 * Math.max(away.current, travel.wide > .999 ? 1 : 0), spot[1], spot[2]);
    const keen = el?.matches(":hover, :focus-visible");
    heat.current = reduced ? 0 : MathUtils.damp(heat.current, mine && outing.fleeing ? 1 : keen ? .4 : 0, mine && outing.fleeing ? 1.6 : 5, dt);
    lamp.move(reduced ? 0 : dt, heat.current, dusk.current);
    if (outing.run(dt)) onDive();
    const point = at.current;
    if (el && !outing.fled) {
      const project = (x: number, y: number) => {
        point.copy(lamp.root.position); point.x += x * .001; point.y += y * .001; point.project(camera);
        return [(1 + point.x) * size.width / 2, (1 - point.y) * size.height / 2 - outing.bar];
      };
      const [left, top] = project(-lampGlass.radius, lampGlass.top), [right, bottom] = project(lampGlass.radius, lampGlass.bottom);
      const box = { left: left - 4, top, width: right - left + 8, height: bottom - top };
      for (const [key, value] of Object.entries(box)) {
        const px = Math.round(value) + "px";
        if (el.style.getPropertyValue(key) !== px) el.style.setProperty(key, px);
      }
    }
    if (mine && outing.dive) outing.plunge(camera as PerspectiveCamera, point.copy(lamp.root.position).setY(spot[1] + lampGlass.middle * .001));
  }, -1.4);
  return shown ? <primitive object={lamp.root} /> : null;
}
