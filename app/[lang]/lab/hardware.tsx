"use client";

import { type RefObject, useEffect, useMemo, useRef } from "react";
import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial,
} from "three";

import { alarm, cartridge, player, rack, sled, switchBar } from "./hardware-model";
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
  // A billboard cuts through the latch at an oblique camera angle.
  // Keep this glow parallel to the lens in the face of the cartridge bay.
  const slotLight = new Mesh(new PlaneGeometry(177, 40), new MeshBasicMaterial({
    color: "#76ff29", map: glow, blending: AdditiveBlending, transparent: true,
    depthWrite: false, toneMapped: false,
  }));
  slotLight.position.set(4, 147, 41);
  slotLight.material.color.multiplyScalar(3.8);
  slotLight.raycast = () => {};
  machine.add(console.base, console.handle, console.activity, slotLight, power, console.hood, console.intake);
  root.add(machine, controls, panic, shelf);
  for (const cart of carts) root.add(cart.shell, cart.shadow);
  const tray = sled(finishes);
  machine.add(tray);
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
  // Share the same mechanical stops on the way back out. The slide
  // reaches the top as the magazine settles, then locks before power.
  const deployAt = .27;
  const uprightAt = .686;
  const presentedAt = .742;
  const seatedAt = .815;
  const powerAt = .86;
  // Workbook takes the centre lane once Tapecut clears the intake.
  // The other cartridges ride the hinged magazine behind it.
  const feeds = [
    { lane: -1, start: .009, end: .103, slot: 397 },
    { lane: 0, start: .021, end: .115, slot: 327 },
    { lane: 0, start: .077, end: .19, slot: null },
    { lane: 1, start: .031, end: .138, slot: 257 },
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
      // Keep the caps level as the selected stem tilts toward the grip.
      const raised = smoothstep(stem.rotation.x, -.41, .41);
      const depth = 24 * (1 - raised);
      stem.position.y = 60 - depth * Math.cos(stem.rotation.x) - 19 * raised;
      stem.position.z = -39 - depth * Math.sin(stem.rotation.x);
    });
    status.position.set((active - 1.5) * 64, 28, 69);
    status.visible = active >= 0;
    status.scale.setScalar(51);
    status.material.color.set(badgeColor[active] ?? badgeColor[0]).multiplyScalar(15);
    hinge = damp(hinge, egg ? -1.72 : hover === "egg" ? -.38 : 0, 14, dt);
    button.cover.rotation.x = hinge;
    button.cap.position.y = damp(button.cap.position.y, egg && hinge < -1 ? -10 : 0, 18, dt);

    const travel = smoothstep(p, .18, .46);
    const settle = Math.sin(Math.PI * smoothstep(p, .46, .55));
    const unfold = smoothstep(p, .28, .60);
    machine.position.set(lerp(-459, 159, travel) + 6 * settle, 0, 274 - 93 * unfold);
    machine.rotation.y = lerp(.14, .04, travel);
    machine.scale.set(lerp(.57, 1, unfold), lerp(.4, 1, unfold), lerp(.6, 1, unfold));

    // Fold the hood down into the base as the console opens.
    const closed = 1 - smoothstep(p, .26, .425);
    const recess = -14 * smoothstep(p, .255, .345);
    console.hood.visible = closed > 0;
    console.hood.scale.y = closed;
    console.hood.position.z = console.intake.position.z = recess;
    const open = smoothstep(p, 0, .032) - smoothstep(p, .169, .228);
    console.intake.visible = closed > 0;
    console.intake.scale.y = closed;
    console.intake.position.y = 42 * open;
    console.base.visible = console.handle.visible = closed < 1;
    console.base.scale.y = 1 - closed;
    console.handle.position.y = 81 * (1 - closed);
    console.handle.scale.setScalar(smoothstep(p, .346, .43));
    if (closed > .5) power.position.set(112, 84 * closed, 111 + recess);
    else power.position.set(49, 107 * (1 - closed), 104);
    const on = smoothstep(p, powerAt, .95);
    console.handle.rotation.x = Math.PI / 2 + (.5 - on);
    power.material.color.set(on > .5 ? "#7dff44" : "#ff9e45").multiplyScalar(4.2);
    slotLight.visible = console.activity.visible = on > .5;
    power.scale.setScalar((39 - 4 * on) * Math.abs(1 - 2 * closed) + 28 * Math.sin(Math.PI * on));

    // Swing the loaded magazine out of the rear of the case. The pivot
    // carries every cartridge so the labels never stretch as it opens.
    const extend = smoothstep(p, deployAt, .432);
    const rise = smoothstep(p, .292, uprightAt);
    const stop = Math.sin(Math.PI * smoothstep(p, uprightAt, presentedAt));
    const angle = -1.4 * (1 - rise) + .026 * stop;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const pivotY = 54 * extend + 86 * rise;
    const pivotZ = machine.position.z - (53 + 71 * rise) * machine.scale.z;
    const size = machine.scale.x * extend;
    shelf.visible = extend > 0;
    shelf.position.set(machine.position.x - 28 * size,
      pivotY + 185 * cos * size, pivotZ + 185 * sin * size);
    shelf.rotation.x = angle - .163;
    shelf.scale.set(.933 * size, .87 * size, size);

    lift = damp(lift, hover === "load" ? 10 : 0, 16, dt);
    // Raise the selected cartridge on a physical slide, then close the
    // clamp. The slide retracts under the deck after the latch catches.
    const present = smoothstep(p, .512, presentedAt);
    const insert = smoothstep(p, presentedAt, seatedAt);
    const retract = smoothstep(p, seatedAt, powerAt);
    const impact = Math.sin(Math.PI * retract);
    const height = 81 + 158 * present - 59 * insert - 3.5 * impact;
    tray.visible = height > 110 && retract < 1;
    tray.position.set(4, height - 50 * retract, -3);

    carts.forEach(({ shell, shadow }, i) => {
      const { lane, start, end, slot } = feeds[i];
      const workbook = slot === null;
      shadow.visible = false;
      if (p < deployAt) {
        const x = -417 + i * 45;
        const z = 438 - i * 9;
        const feed = smoothstep(p, start, end);
        // Follow the angled intake. The purple cartridge first pulls back
        // into the free strip between the green one and the player.
        const back = i === 3 ? smoothstep(feed, 0, .24) : 0;
        const align = smoothstep(feed, i === 3 ? .23 : 0, .56);
        const slide = smoothstep(feed, .51, 1);
        const offset = workbook ? 14 * smoothstep(p, .025, .074) : 0;
        const flat = Math.max(align, back);
        const level = lerp(17.5 + lift, 7.4, flat) + 7.6 * smoothstep(feed, .48, .57);
        shell.visible = feed < 1;
        shell.position.set(lerp(x, -446 + 47 * lane, align) - 19 * slide, level,
          lerp(z + offset, 381 - lane * 7, flat) - 137 * slide);
        shell.rotation.set(lerp(1.22, Math.PI / 2, flat),
          Math.PI + lerp(.65 - i * .02, .14, flat), 0, "YXZ");
        shell.scale.set(.273, workbook ? .68 : .91, lerp(.405, .31, flat));
        shadow.visible = slide < 1;
        shadow.position.set(shell.position.x, 0, shell.position.z);
        shadow.scale.setScalar(.57 * (1 - slide));
      } else if (workbook) {
        // The transformation takes place inside the case. Keep the jaw
        // spacing constant from the moment the top clears the opening.
        shell.visible = present > 0;
        shell.position.set(4, height, -3).multiply(machine.scale).applyEuler(machine.rotation).add(machine.position);
        shell.rotation.copy(machine.rotation);
        shell.scale.set(1.19, 1.02, 1).multiply(machine.scale);
      } else {
        shell.visible = extend > 0;
        const y = slot - 331;
        const click = Math.sin(Math.PI * smoothstep(p, .604 + .024 * i, .676 + .024 * i));
        const depth = 5 - y * .163 - click * 6;
        shell.position.set(shelf.position.x,
          shelf.position.y + (y * cos - depth * sin) * size,
          shelf.position.z + (y * sin + depth * cos) * size);
        shell.rotation.copy(shelf.rotation);
        shell.scale.set(1.08 * size, .88 * size, size);
      }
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
    glow.dispose();
    finishes.print.map?.dispose();
    finishes.shade.map?.dispose();
  }
  return { root, animate, hit, dispose, applyMarks: finishes.applyMarks };
}

export function Hardware({ progress, pillar, egg, reduced, onLoad, onPillar, onEgg }: Props) {
  const model = useMemo(() => hardware(), []);
  const canvas = useThree(s => s.gl.domElement);
  const hover = useRef<Hit>(null);
  const invalidate = useThree(s => s.invalidate);
  useEffect(() => model.applyMarks(invalidate), [model, invalidate]);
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
