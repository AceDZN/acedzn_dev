"use client";

import { type RefObject, useEffect, useMemo, useRef } from "react";
import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial,
} from "three";

import { alarm, cartridge, carriage, player, rack, switchBar } from "./hardware-model";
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
  const slotLight = new Mesh(new PlaneGeometry(155, 35), new MeshBasicMaterial({
    color: "#76ff29", map: glow, blending: AdditiveBlending, transparent: true,
    depthWrite: false, toneMapped: false,
  }));
  slotLight.position.set(4, 147, 41);
  slotLight.material.color.multiplyScalar(2.8);
  slotLight.raycast = () => {};
  machine.add(console.base, console.handle, console.activity, slotLight, power, console.hood, console.intake);
  root.add(machine, controls, panic, shelf);
  for (const cart of carts) root.add(cart.shell, cart.shadow);
  const rails = carriage(finishes);
  root.add(rails);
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
  const slots = [397, 327, 0, 257];
  const deployAt = .38;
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
      // Inactive toggles park low. The selected stem slides up to the grip.
      const depth = 24 * (1 - smoothstep(stem.rotation.x, -.41, .41));
      stem.position.y = 60 - depth * Math.cos(stem.rotation.x);
      stem.position.z = -39 - depth * Math.sin(stem.rotation.x);
    });
    status.position.set((active - 1.5) * 64, 28, 67);
    status.visible = active >= 0;
    status.material.color.set(badgeColor[active] ?? badgeColor[0]).multiplyScalar(4.1);
    hinge = damp(hinge, egg ? -1.72 : hover === "egg" ? -.38 : 0, 14, dt);
    button.cover.rotation.x = hinge;
    button.cap.position.y = damp(button.cap.position.y, egg && hinge < -1 ? -10 : 0, 18, dt);

    // The desktop is splitting under the player as it travels. Extend two
    // rails across that gap before the carriage moves, then retract them.
    const bridge = smoothstep(p, .03, .16) - smoothstep(p, .42, .6);
    const span = 539 * p * bridge;
    rails.visible = bridge > 0;
    rails.position.set(93 - 156 * p - span * .5, 0, 273);
    rails.scale.x = (span + 10) / 300;

    const travel = smoothstep(p, .134, .46);
    const settle = Math.sin(Math.PI * smoothstep(p, .46, .55));
    const unfold = smoothstep(p, .34, .56);
    machine.position.set(lerp(-459, 157, travel) + 6 * settle, 0, 274 - 90 * unfold);
    machine.rotation.y = lerp(.14, -.135, travel);
    machine.scale.set(lerp(.57, 1, unfold), lerp(.4, 1, unfold), lerp(.6, 1, unfold));

    // Fold the hood down into the base as the console opens.
    const closed = 1 - smoothstep(p, .26, .425);
    console.hood.visible = closed > 0;
    console.hood.scale.y = closed;
    const open = smoothstep(p, 0, .032) - smoothstep(p, .122, .18);
    console.intake.visible = closed > 0;
    console.intake.scale.y = closed;
    console.intake.position.y = 42 * open;
    console.base.visible = console.handle.visible = closed < 1;
    console.base.scale.y = 1 - closed;
    console.handle.position.y = 81 * (1 - closed);
    console.handle.scale.setScalar(1 - closed);
    if (closed > .5) power.position.set(112, 84 * closed, 111);
    else power.position.set(49, 107 * (1 - closed), 104);
    const on = smoothstep(p, .86, .95);
    console.handle.rotation.x = Math.PI / 2 + (.5 - on);
    power.material.color.set(on > .5 ? "#7dff44" : "#ff9e45").multiplyScalar(4.2);
    slotLight.visible = console.activity.visible = on > .5;
    power.scale.setScalar(39 * Math.abs(1 - 2 * closed) + 28 * Math.sin(Math.PI * on));

    // Keep the magazine keyed to the player, telescoping up out of its
    // rear housing. Each tray locks a fraction later than the previous one.
    const rise = smoothstep(p, deployAt, .625);
    const stop = Math.sin(Math.PI * smoothstep(p, .625, .7));
    const extension = rise + .018 * stop;
    const mount = 40 * (1 - rise);
    shelf.visible = rise > 0;
    shelf.position.set(machine.position.x - 38 * machine.scale.x, mount + 331 * extension,
      machine.position.z - 127 * machine.scale.z);
    shelf.rotation.x = -.10;
    shelf.scale.set(.933 * machine.scale.x, .87 * extension, machine.scale.z);

    lift = damp(lift, hover === "load" ? 10 : 0, 16, dt);
    const launch = smoothstep(p, .024, .24);
    carts.forEach(({ shell, shadow }, i) => {
      const x = -425 + i * 48;
      const z = 447 - i * 7;
      const workbook = i === 2;
      const feed = smoothstep(p, .009 + i * .012, .108 + i * .012);
      const contact = workbook ? 1 - launch : 1 - feed;
      shadow.visible = contact > 0;
      shadow.position.set(x, 0, z);
      shadow.scale.setScalar(.57 * contact);

      if (workbook) {
        // The chosen cartridge goes over the carriage, turning its label
        // towards camera before the narrow, straight insertion stroke.
        const across = smoothstep(p, .18, .55);
        const flip = smoothstep(p, .202, .50);
        const apex = Math.sin(Math.PI * across);
        const align = smoothstep(p, .43, .642);
        const insert = smoothstep(p, .641, .78);
        const impact = Math.sin(Math.PI * smoothstep(p, .78, .845));
        const grow = smoothstep(p, .24, .497);
        // Tip the green case toward camera as the purple one slides under it.
        const tip = launch * (1 - flip);
        const release = 14.7 + lift + 26 * smoothstep(p, .019, .069) + 23 * launch;
        const arc = lerp(release, 302, smoothstep(p, .103, .56)) - 51 * apex;
        shell.position.set(
          lerp(x, 161, across) + 72 * apex + 27 * tip,
          arc - 23 * align - 99 * insert - impact * 3.5,
          lerp(z, 181, align) + 89 * apex + 14 * tip,
        );
        shell.rotation.set(
          1.25 * (1 - flip) - .32 * tip,
          lerp(Math.PI + .22, -.135, flip), -.22 * apex, "YXZ",
        );
        shell.scale.set(lerp(.29, 1.19, grow), lerp(.675, 1.02, grow), lerp(.31, 1, grow));
      } else if (p < deployAt) {
        // Retract the remaining three into the low front of the player.
        shell.visible = feed < 1;
        const lane = i === 3 ? 1 : i - 1;
        const enter = smoothstep(feed, 0, .52);
        const slide = smoothstep(feed, .48, 1);
        const level = lerp(14.7 + lift, 7.4, enter) + 7.6 * smoothstep(feed, .48, .61);
        shell.position.set(lerp(x, -455 + 47 * lane, enter), level,
          lerp(z, 396 - lane * 7, enter) - 154 * slide);
        shadow.position.set(shell.position.x, 0, shell.position.z);
        shell.rotation.set(1.25 + .32 * enter, Math.PI + .22 - .08 * enter, 0, "YXZ");
        shell.scale.set(.29, .89, .31);
      } else {
        shell.visible = rise > 0;
        const height = slots[i];
        const click = Math.sin(Math.PI * smoothstep(p, .56 + .028 * i, .64 + .028 * i));
        shell.position.set(shelf.position.x, mount + height * extension,
          shelf.position.z + (5 + (331 - height) * .1) * machine.scale.z - click * 6);
        shell.rotation.set(-.10, 0, 0, "YXZ");
        shell.scale.set(.98 * machine.scale.x, .88 * extension, machine.scale.z);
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
