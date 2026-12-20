"use client";

import { type RefObject, useEffect, useMemo, useRef } from "react";
import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending, Group, MathUtils, Mesh, Sprite, SpriteMaterial,
} from "three";

import { alarm, cartridge, player, rack, switchBar } from "./hardware-model";
import { hardwareMaterials } from "./hardware-finish";
import { surface } from "./workshop-model";

type Props = {
  progress: RefObject<number>;
  pillar: number;
  reduced?: boolean;
  egg: boolean;
  onLoad: () => void;
  onPillar: (index: number) => void;
  onEgg: () => void;
};

type Hit = "load" | "egg" | number | null;

function hardware() {
  const finishes = hardwareMaterials();
  const board = switchBar(finishes);
  const button = alarm(finishes);
  const console = player(finishes);
  const shelf = rack(finishes);
  const carts = Array.from({ length: 4 }, (_, i) => cartridge(finishes, i));
  const glow = surface(64, 64, c => {
    const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(.12, "#ffffff");
    grad.addColorStop(.17, "#ffffff66");
    grad.addColorStop(.3, "#ffffff19");
    grad.addColorStop(.65, "#ffffff04");
    grad.addColorStop(1, "#ffffff00");
    c.fillStyle = grad;
    c.fillRect(0, 0, 64, 64);
  });
  function light() {
    const sprite = new Sprite(new SpriteMaterial({
      map: glow, blending: AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    sprite.scale.setScalar(53);
    sprite.raycast = () => {};
    return sprite;
  }
  const status = light();
  const power = light();
  power.position.set(49, 107, 104);

  // Keep the entire mechanism in millimetres until the outermost group.
  const root = new Group();
  const machine = new Group();
  const controls = new Group();
  const panic = new Group();
  controls.add(board.base, status);
  controls.add(...board.levers);
  panic.add(button.base, button.cap, button.cover);
  const slotLight = light();
  slotLight.position.set(0, 154, 40);
  slotLight.scale.set(131, 21, 1);
  slotLight.material.color.set("#7bff36");
  machine.add(console.base, console.handle, console.activity, slotLight, power);
  root.add(machine, controls, panic, shelf);
  for (const cart of carts) root.add(cart.shell, cart.shadow);
  root.traverse(part => {
    if (part instanceof Group) part.scale.setScalar(1);
    if (part instanceof Mesh && part.material === finishes.shade) part.raycast = () => {};
  });
  root.scale.setScalar(.001);
  root.position.y = .295;
  panic.rotation.y = -.12;
  controls.position.set(-89, 0, 395);
  controls.rotation.y = .086;

  function hit(e: ThreeEvent<MouseEvent>): Hit {
    const assembly = e.object.parent;
    if (assembly?.parent === controls) {
      const local = controls.worldToLocal(e.point.clone());
      return MathUtils.clamp(Math.round(local.x / 64 + 1.5), 0, 3);
    }
    if (assembly?.parent === panic) return "egg";
    if (assembly?.parent === machine || carts.some(c => c.shell === assembly)) return "load";
    return null;
  }

  const { smoothstep, lerp, damp } = MathUtils;
  const badgeColor = ["#4c80ff", "#ff9b45", "#54ef84", "#db5aff"];
  const arcs = [
    { start: .01, end: .425, height: 397, hop: 38 },
    { start: .06, end: .51, height: 327, hop: 56 },
    { start: .173, end: .64, height: 302, hop: 58 },
    { start: .108, end: .585, height: 257, hop: 44 },
  ];
  let lift = 0;
  let hinge = 0;
  let first = true;
  function animate(dt: number, p: number, active: number, egg: boolean, hover: Hit) {
    const clear = smoothstep(p, .02, .27);
    controls.position.z = 391 + 360 * clear;
    controls.visible = clear < 1;
    panic.position.set(400 + clear * 500, 0, 385);
    panic.visible = clear < 1;
    board.levers.forEach((stem, i) => {
      const angle = active === i ? .41 : hover === i ? -.18 : -.41;
      stem.rotation.x = first ? angle : damp(stem.rotation.x, angle, 20, dt);
    });
    status.position.set((active - 1.5) * 64, 19, 73);
    status.visible = active >= 0;
    status.material.color.set(badgeColor[active] ?? badgeColor[0]).multiplyScalar(4.1);
    hinge = damp(hinge, egg ? -1.72 : hover === "egg" ? -.38 : 0, 14, dt);
    button.cover.rotation.x = hinge;
    button.cap.position.y = damp(button.cap.position.y, egg && hinge < -1 ? -10 : 0, 18, dt);

    const travel = smoothstep(p, .11, .66);
    machine.position.set(lerp(-459, 157, travel), 0, lerp(274, 184, travel) + 170 * Math.sin(Math.PI * travel));
    machine.rotation.y = lerp(.14, -.135, travel);
    machine.scale.set(lerp(.57, 1, travel), lerp(.4, 1, travel), lerp(.6, 1, travel));
    const on = smoothstep(p, .86, .95);
    console.handle.rotation.x = Math.PI / 2 + (.5 - on);
    power.material.color.set(on > .5 ? "#7dff44" : "#ff9e45").multiplyScalar(4.2);
    slotLight.visible = console.activity.visible = on > .5;
    power.scale.setScalar(39 + 28 * Math.sin(Math.PI * on));

    const rise = smoothstep(p, .05, .42);
    shelf.visible = rise > 0;
    shelf.position.set(119, 331 - (1 - rise) * 492, 57);
    shelf.rotation.x = -.10;
    shelf.scale.set(.933, .87, 1);
    lift = damp(lift, hover === "load" ? 10 : 0, 16, dt);
    carts.forEach(({ shell, shadow }, i) => {
      const workbook = i === 2;
      const { start, end, height, hop } = arcs[i];
      const t = smoothstep(p, start, end);
      const fly = Math.sin(t * Math.PI);
      const x = -425 + i * 48;
      const z = 447 - i * 7;
      const insert = smoothstep(p, .64, .78);
      // A short compression and rebound when the cartridge hits its stop.
      const latch = workbook ? .78 : end;
      const impact = Math.sin(Math.PI * smoothstep(p, latch, latch + .068));
      const depth = workbook ? 181 : 62 + (331 - height) * .1;
      // Sweep across the desk before lifting, keeping Alex's face clear.
      const across = smoothstep(t, .035, .175) * (1 - (1 - t) ** (i === 0 ? 4.5 : 2.35));
      shell.position.set(
        lerp(x, workbook ? 157 : 119, across),
        lerp(14.7 + lift, height, t) + fly * hop - (workbook ? 113 * insert + impact * 3.5 : 0),
        lerp(z, depth, t) + (workbook ? 148 : 126) * fly - (workbook ? 0 : impact * 6),
      );
      shell.rotation.set(
        lerp(1.25, workbook ? 0 : -.10, t), lerp(Math.PI + .22, workbook ? -.135 : 0, t), 0, "YXZ",
      );
      shell.scale.set(
        lerp(.29, workbook ? 1.07 : .98, t),
        lerp(workbook ? .675 : .89, workbook ? 1.02 : .88, t),
        lerp(.31, 1, t),
      );
      shadow.visible = t < .35;
      shadow.position.set(x, 0, z);
      shadow.scale.setScalar(.57 * Math.max(0, 1 - t / .35));
    });
    first = false;
  }

  function dispose() {
    root.traverse(part => {
      if (part instanceof Mesh) {
        part.geometry.dispose();
        part.material.dispose();
      }
    });
    status.material.dispose();
    power.material.dispose();
    slotLight.material.dispose();
    glow.dispose();
    finishes.print.map?.dispose();
    finishes.shade.map?.dispose();
  }
  return { root, animate, hit, dispose };
}

export function Hardware({ progress, pillar, egg, reduced, onLoad, onPillar, onEgg }: Props) {
  const model = useMemo(() => hardware(), []);
  const canvas = useThree(s => s.gl.domElement);
  const hover = useRef<Hit>(null);
  useEffect(() => () => {
    canvas.style.removeProperty("cursor");
    model.dispose();
  }, [canvas, model]);

  useFrame((_, dt) => {
    if (progress.current > 0 && hover.current !== null) {
      hover.current = null;
      canvas.style.removeProperty("cursor");
    }
    model.animate(reduced ? 1 : dt, progress.current, pillar, egg, reduced ? null : hover.current);
  });

  return (
    <primitive object={model.root}
      onPointerMove={(event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        hover.current = progress.current === 0 ? model.hit(event) : null;
        canvas.style.setProperty("cursor", hover.current === null ? "" : "pointer");
      }}
      onPointerOut={() => {
        hover.current = null;
        canvas.style.removeProperty("cursor");
      }}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        if (progress.current !== 0) return;
        const key = model.hit(event);
        if (key === null) return;
        event.stopPropagation();
        if (key === "load") onLoad();
        else if (key === "egg") onEgg();
        else onPillar(key);
      }}
    />
  );
}
