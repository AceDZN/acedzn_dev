"use client";

import { type RefObject, useEffect, useMemo, useRef } from "react";
import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial, Vector3,
} from "three";

import { alarm, cartridge, cartridges, player, rack, sled, switchBar } from "./hardware-model";
import { hardwareMaterials } from "./hardware-finish";
import { surface } from "./workshop-model";

type Props = {
  shown: boolean;
  progress: RefObject<number>;
  swapPower: RefObject<number>;
  pillar: number;
  reduced?: boolean;
  egg: boolean;
  activeProject: string;
  onProject: (slug: string) => void;
  onEmployer: (index: number) => void;
  onLoad: () => void;
  onEject: () => void;
  onPillar: (index: number) => void;
  onEgg: () => void;
};

type Hit = "load" | "eject" | "egg" | number | null | typeof cartridges[number]["slug"] | { employer: number };
const employers = [3, 2, 4]; // Magisto, Wibbitz, Initial Rewards
const fullHeight = 91 * 1.02;
const rackHeight = 68 * .88;

function hardware() {
  const finishes = hardwareMaterials();
  const board = switchBar(finishes);
  const button = alarm(finishes);
  const console = player(finishes);
  const shelf = rack(finishes);
  const carts = cartridges.map((_, i) => cartridge(finishes, i));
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
  const reflection = new Mesh(new PlaneGeometry(61, 40), new MeshBasicMaterial({
    color: "#ffc87b", transparent: true, blending: AdditiveBlending, depthWrite: false,
  }));
  reflection.rotation.y = .07;
  reflection.raycast = () => {};
  shelf.add(reflection);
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

  function hit(e: ThreeEvent<MouseEvent>, p: number): Hit {
    const assembly = e.object.parent;
    if (p >= .99) {
      if (assembly === shelf) {
        const local = shelf.worldToLocal(e.point.clone());
        const i = Math.round((-8 - local.y) / 52);
        if (employers[i] && Math.abs(local.x - 147) <= 35 && Math.abs(local.y + 8 + 52 * i) <= 24) {
          return { employer: employers[i] };
        }
      }
      const i = carts.findIndex(c => c.shell === assembly);
      if (i < 0 || i === changing) return null;
      if (i === loaded) return changing < 0 ? "eject" : null;
      return carts[i].slug;
    }
    if (p !== 0) return null;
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
    { lane: -1, start: .009, end: .103 },
    { lane: 0, start: .021, end: .115 },
    { lane: 0, start: .077, end: .19 },
    { lane: 1, start: .031, end: .138 },
  ];
  // One shell per project. A zero slot denotes the reader, other values
  // are the heights of the three openings on the back of the magazine.
  const slots = [397, 327, 0, 257];
  let loaded = slots.indexOf(0);
  let changing = -1;
  let exchange = 0;
  const pull = carts.map(() => 0);
  const held = new Vector3();
  let carried = -1;
  let delivered = false;
  let overDeck = false;

  function grab(e: ThreeEvent<PointerEvent>, canvas: HTMLCanvasElement) {
    const index = carts.findIndex(cart => cart.shell === e.object.parent);
    if (index < 0 || index === loaded || changing >= 0 || carried >= 0) return;
    const camera = e.camera;
    const origin = carts[index].shell.getWorldPosition(new Vector3()).project(camera);
    const start = e.point.clone().project(camera);
    const offset = origin.sub(start);
    // Project onto a plane in front of the player. Test a second plane
    // through the intake so the dragged shell cannot block its own drop.
    const foreground = machine.localToWorld(new Vector3(0, 120, 180)).project(camera).z;
    const deck = machine.localToWorld(new Vector3(0, 120, 28)).project(camera).z;
    const target = new Vector3();
    return {
      move(event: PointerEvent) {
        const rect = canvas.getBoundingClientRect();
        const x = (event.clientX - rect.left) * 2 / rect.width - 1;
        const y = 1 - (event.clientY - rect.top) * 2 / rect.height;
        machine.worldToLocal(target.set(x, y, deck).unproject(camera));
        overDeck = Math.abs(target.x) < 143 && target.y >= 0 && target.y <= 235;
        root.worldToLocal(held.set(x + offset.x, y + offset.y, foreground).unproject(camera));
        carried = index;
      },
      release(drop: boolean) {
        delivered = drop && overDeck && carried === index;
        overDeck = false;
        if (!delivered) carried = -1;
        return delivered ? carts[index].slug : null;
      },
    };
  }

  function seat(index: number) {
    slots[loaded] = slots[index];
    slots[index] = 0;
    loaded = index;
    carried = -1;
    delivered = false;
    changing = -1;
    exchange = 0;
  }

  function swapCartridges(height: number) {
    // The outgoing cartridge passes above the incoming one, keeping the
    // two in separate depth lanes while they cross the magazine rails.
    const out = carts[loaded].shell, incoming = carts[changing].shell;
    const t = exchange;
    const rackY = incoming.position.y;
    const rackZ = incoming.position.z;
    const seatX = out.position.x;
    const seatZ = out.position.z;
    const rackX = incoming.position.x;
    const high = Math.max(rackY + 28, 324);
    const rise = smoothstep(t, .2, .54);
    const settle = smoothstep(t, .62, .81);
    const store = smoothstep(t, .77, .98);
    out.position.set(
      lerp(seatX, rackX, rise),
      lerp(lerp(height, high, rise), rackY, settle),
      seatZ + 19 * rise - (seatZ + 19 - 128) * smoothstep(t, .51, .73) - (128 - rackZ) * store,
    );
    out.rotation.set(lerp(0, shelf.rotation.x, rise), lerp(machine.rotation.y, 0, rise), 0);
    out.scale.set(lerp(1.19, 1.08, rise), lerp(fullHeight, rackHeight, rise) / carts[loaded].height, 1);
    const draw = smoothstep(t, .04, .26);
    const align = smoothstep(t, .25, .58);
    const slide = smoothstep(t, .56, .73);
    incoming.position.set(
      lerp(rackX, seatX, align), lerp(rackY, height, align),
      lerp(rackZ, 128, draw) + (seatZ - 128) * slide,
    );
    incoming.rotation.set(lerp(shelf.rotation.x, 0, align), machine.rotation.y * align, 0);
    incoming.scale.set(lerp(1.08, 1.19, align), lerp(rackHeight, fullHeight, align) / carts[changing].height, 1);
  }

  let lift = 0;
  let hinge = 0;
  let first = true;
  function animate(dt: number, p: number, active: number, egg: boolean, hover: Hit, slug: string, reduced: boolean) {
    const requested = carts.findIndex(c => c.slug === slug);
    if (requested >= 0 && (requested !== loaded || changing >= 0) && (first || reduced || p < deployAt)) {
      seat(requested);
    } else if (changing < 0 && p >= .99 && requested >= 0 && requested !== loaded) {
      changing = requested;
    }
    if (changing >= 0) {
      // Keep the current changeover continuous even if a second click
      // arrives, and lock before the magazine folds on an early eject.
      exchange = Math.max(exchange + Math.min(dt, .06) / .82, 1 - smoothstep(p, seatedAt, .99));
      if (exchange >= 1) seat(changing);
    }
    const employer = hover && typeof hover === "object" ? employers.indexOf(hover.employer) : -1;
    reflection.visible = employer >= 0;
    reflection.position.set(147.5, -8 - employer * 52, 17.5);
    reflection.material.opacity = damp(reflection.material.opacity, employer >= 0 ? .22 : 0, 25, dt);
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
    const powerOff = smoothstep(exchange, 0, .12) - smoothstep(exchange, .86, 1);
    const on = smoothstep(p, powerAt, .95) * (1 - powerOff);
    console.handle.rotation.x = Math.PI / 2 + (.5 - on);
    power.material.color.set(on > .5 ? "#7dff44" : "#ff9e45").multiplyScalar(4.2);
    slotLight.visible = console.activity.visible = on > .5;
    slotLight.scale.setScalar(overDeck ? 2.55 : 1);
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
    const retract = smoothstep(p, seatedAt, powerAt) * (1 - powerOff);
    const impact = Math.sin(Math.PI * retract);
    const advance = smoothstep(exchange, .1, .32) - smoothstep(exchange, .73, .9);
    const height = 81 + 158 * present - 59 * insert - 3.5 * impact + 50 * advance;
    tray.visible = height > 110 && retract < 1;
    tray.position.set(4, height - 50 * retract, -3);

    carts.forEach(({ shell, shadow, height: housing, slug }, i) => {
      const { lane, start, end } = feeds[i];
      const workbook = slug === "workbook";
      const slot = slots[i];
      pull[i] = damp(pull[i], hover === slug && i !== changing && i !== loaded ? 10 : 0, 18, dt);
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
      } else if (i === loaded) {
        // The transformation takes place inside the case. Keep the jaw
        // spacing constant from the moment the top clears the opening.
        shell.visible = present > 0;
        shell.position.set(4, height, -3).multiply(machine.scale).applyEuler(machine.rotation).add(machine.position);
        shell.rotation.copy(machine.rotation);
        shell.scale.set(1.19, fullHeight / housing, 1).multiply(machine.scale);
      } else {
        shell.visible = extend > 0;
        const y = slot - 331;
        const click = Math.sin(Math.PI * smoothstep(p, .604 + .024 * i, .676 + .024 * i));
        const depth = 5 - y * .163 - click * 6 + pull[i];
        shell.position.set(shelf.position.x,
          shelf.position.y + (y * cos - depth * sin) * size,
          shelf.position.z + (y * sin + depth * cos) * size);
        shell.rotation.copy(shelf.rotation);
        shell.scale.set(1.08 * size, rackHeight / housing * size, size);
      }
    });
    if (changing >= 0) swapCartridges(height);
    if (carried >= 0) {
      const shell = carts[carried].shell;
      // Hold the dropped cartridge clear until the old one has risen.
      const follow = delivered ? 1 - smoothstep(exchange, .4, .73) : 1;
      shell.position.lerp(held, follow);
      shell.rotation.x *= 1 - follow;
      shell.rotation.y = lerp(shell.rotation.y, .25, follow);
    }
    if (p > deployAt) {
      for (const cart of carts) if (cart.shell.visible) cart.fitLabel();
    }
    first = false;
    return 1 - powerOff;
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
  return { root, animate, hit, grab, dispose, applyMarks: finishes.applyMarks };
}

export function Hardware({
  shown, progress, swapPower: swapPowerRef, pillar, egg, reduced = false, activeProject,
  onProject, onEmployer, onLoad, onEject, onPillar, onEgg,
}: Props) {
  const model = useMemo(() => hardware(), []);
  const canvas = useThree(s => s.gl.domElement);
  const hover = useRef<Hit>(null);
  const cancelDrag = useRef<(() => void) | null>(null);
  const dragged = useRef(false);
  const invalidate = useThree(s => s.invalidate);
  useEffect(() => model.applyMarks(invalidate), [model, invalidate]);
  useEffect(() => () => cancelDrag.current?.(), [activeProject, model]);
  useEffect(() => () => {
    canvas.style.removeProperty("cursor");
    model.dispose();
  }, [canvas, model]);

  useFrame((_, dt) => {
    if (!shown || progress.current < .99) cancelDrag.current?.();
    if (!shown) {
      hover.current = null;
      return;
    }
    if (progress.current > 0 && progress.current < .99 && hover.current !== null) {
      hover.current = null;
      canvas.style.removeProperty("cursor");
    }
    swapPowerRef.current = model.animate(
      reduced ? 1 : dt, progress.current, pillar, egg, reduced ? null : hover.current, activeProject, reduced,
    );
  });

  function beginDrag(event: ThreeEvent<PointerEvent>) {
    if (event.button !== 0 || !event.isPrimary || cancelDrag.current) return;
    dragged.current = false;
    if (progress.current < .99) return;
    const grab = model.grab(event, canvas);
    if (!grab) return;
    event.stopPropagation();
    const { pointerId, clientX, clientY } = event;
    const listeners = new AbortController();
    const { signal } = listeners;
    canvas.setPointerCapture(pointerId);
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (!dragged.current && Math.hypot(e.clientX - clientX, e.clientY - clientY) < 6) return;
      dragged.current = true;
      hover.current = null;
      grab.move(e);
      canvas.style.cursor = "grabbing";
      invalidate();
    };
    const finish = (drop: boolean) => {
      listeners.abort();
      cancelDrag.current = null;
      if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
      canvas.style.removeProperty("cursor");
      const slug = grab.release(drop && progress.current >= .99);
      if (slug) onProject(slug);
      invalidate();
    };
    const cancel = () => {
      dragged.current = true;
      finish(false);
    };
    cancelDrag.current = cancel;
    canvas.addEventListener("pointermove", move, { signal });
    canvas.addEventListener("pointerup", e => {
      if (e.pointerId !== pointerId) return;
      move(e);
      finish(true);
    }, { signal });
    canvas.addEventListener("pointercancel", cancel, { signal });
    canvas.addEventListener("lostpointercapture", cancel, { signal });
    window.addEventListener("blur", cancel, { signal });
  }

  if (!shown) return null;
  return (
    <primitive object={model.root}
      onPointerDown={beginDrag}
      onPointerMove={(event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        if (cancelDrag.current) return;
        hover.current = model.hit(event, progress.current);
        canvas.style.setProperty("cursor", hover.current === null ? "" : "pointer");
      }}
      onPointerOut={() => {
        if (cancelDrag.current) return;
        hover.current = null;
        canvas.style.removeProperty("cursor");
      }}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        if (dragged.current) {
          event.stopPropagation();
          return;
        }
        const key = model.hit(event, progress.current);
        if (key === null) return;
        event.stopPropagation();
        hover.current = null;
        canvas.style.removeProperty("cursor");
        if (key === "load") onLoad();
        else if (key === "eject") onEject();
        else if (key === "egg") onEgg();
        else if (typeof key === "number") onPillar(key);
        else if (typeof key === "object") onEmployer(key.employer);
        else onProject(key);
      }}
    />
  );
}
