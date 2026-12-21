"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, type Material, type Texture } from "three";
import { Assembly, surface, workshopMaterials, type Point } from "./workshop-model";
import { cuttingMat, walnut } from "./workshop-room";
import { fountainPen } from "./workshop-props";
import { brass, engineeringPrint, fabrication, note, paperShadow, pinboard, radio, stationery, tags } from "./signal-props";
import { base, display, guard, housing, keycap, pass, phoneSelector, selector } from "./signal-device";
import type { Travel } from "./travel";
import { stations } from "./sound";

type Props = {
  travel: Travel;
  tuning: number;
  shown: boolean;
  room: "notes" | "contact";
  selection: number;
  portraitMode: boolean;
  reduced: boolean;
  reveal: RefObject<number>;
  away: RefObject<number>;
  onAction: (index: number) => void;
  egg: boolean;
  email: string;
  titles: string[];
};

// The display is a small texture on the radio itself. Redraw only during
// the tuning sweep. Playback is controlled by the embedded player.
function receiver(unit: Group) {
  const map = surface(288, 135, () => {});
  const c = map.image.getContext("2d")!;
  const display = new Mesh(new PlaneGeometry(96, 45), new MeshBasicMaterial({ map, toneMapped: false }));
  unit.add(display);
  display.position.set(38, 96, 65.35);
  display.visible = false;
  let last = 0, elapsed = 0, frame = -1;
  return (tuning: number, dt: number, reduced: boolean) => {
    display.visible = tuning !== 0;
    if (last !== tuning) { last = tuning; elapsed = 0; frame = -1; }
    if (!tuning) return;
    const station = stations[(tuning - 1) % stations.length];
    const duration = 1.25;
    elapsed = reduced ? duration : Math.min(duration, elapsed + dt);
    const tick = Math.floor(elapsed * 30);
    if (frame === tick) return;
    frame = tick;
    c.fillStyle = "#131715";
    c.fillRect(0, 0, 288, 135);
    c.fillStyle = station.light;
    c.font = "bold 59px monospace";
    c.textAlign = "center";
    c.fillText(station.name, 144, 64, 264);
    for (let i = 0; i < 20; i++) {
      const pulse = Math.exp(-5 * (elapsed / .19 % 1));
      const h = 6 + (13 + 34 * pulse) * (.5 + .5 * Math.sin(tick * .7 + i * .93));
      c.fillRect(16 + i * 13, 120 - h, 8, h);
    }
    map.needsUpdate = true;
  };
}

function assemble(notes: boolean, phone: boolean, email: string, titles: string[]) {
  const paints = workshopMaterials();
  const root = new Group();
  root.scale.setScalar(.001);
  const wall = new Group();
  root.add(wall);

  function part(make: (a: Assembly) => void, at: Point, parent = root, action?: number) {
    const a = new Assembly(paints);
    make(a);
    const group = a.build();
    group.scale.setScalar(1);
    group.position.set(...at);
    parent.add(group);
    if (action !== undefined) group.userData.action = action;
    return group;
  }

  const mat = part(cuttingMat, notes ? [phone ? -9 : -155, 12, 39] : [-11, 12, 74]);
  mat.scale.x = notes ? .6 : 1;
  mat.rotation.y = notes ? -.06 : .04;
  const pen = part(fountainPen, notes ? [phone ? 59 : -105, 12, 301] : [phone ? 227 : 159, 12, 349]);
  pen.rotation.y = notes || phone ? .45 : -.49;
  if (phone && !notes) {
    // Extend the desk toward the portrait lens for the pass and pen.
    part(a => a.box([0, 282, 0], [1192, 50, 296], "white", 7, walnut()), [215, 0, 560]);
    mat.position.set(236, 12, 256);
    mat.rotation.y = -.18;
    mat.scale.x = .67;
    pen.scale.setScalar(1.59);
    pen.position.set(152, 311 - 299 * pen.scale.y, 497);
  }
  const deskItems = part(a => stationery(a, phone, notes), [0, 0, 0]);
  let tune: ReturnType<typeof receiver> | undefined;
  if (notes) {
    const unit = part(radio, [phone ? 283 : 35, 307, 153], root, 4);
    unit.rotation.y = -.27;
    tune = receiver(unit);
  }
  if (!notes && !phone) {
    // Leave room for the waving arm behind the mug and the pass to its right.
    deskItems.scale.setScalar(.86);
    deskItems.position.set(36, 310.6 - 307 * deskItems.scale.y, 274);
  }

  // The waving elbow lands just inside the left edge of the desk.
  // Keep this separate from the moving fingertips near the front.
  const elbowShadow = !notes && !phone ? part(a => {
    a.shadow(10, 0, 86, 131, 307.6);
    a.shadow(0, 0, 51, 69, 308);
  }, [-343, 0, 171]) : null;
  let contactShadow: Group;
  if (notes) {
    // The heel bears weight on the walnut. Follow the angled sole
    // toward the toe, where the raised mat starts farther right on phone.
    contactShadow = part(a => {
      a.shadow(-12, 8, 212, 117, 307.6);
      a.shadow(-42, 1, 94, 83, 308);
      a.shadow(-48, 12, 63, 42, 308);
      a.shadow(-47, 19, 60, 33, 307.8);
      a.shadow(-44, 16, 84, 49, 308);
      a.shadow(39, 26, 167, 102, phone ? 307.6 : 310.7);
      a.shadow(40, 39, 109, 64, phone ? 308 : 311);
      a.shadow(32, 43, 71, 39, phone ? 308 : 311);
    }, [phone ? -268 : -332, 0, 265]);
  } else {
    // Anchor to the index pad, including the portrait rig's 45 mm shift.
    // Stagger the tighter shadows under the fingers along the desk edge.
    contactShadow = part(a => {
      a.shadow(-32, -14, 110, 83, 307.8);
      a.shadow(-3, 0, 37, 31, 308);
      a.shadow(-8, 10, 32, 28, 308);
      a.shadow(-21, 21, 28, 22, 308);
    }, [phone ? -209 : -302, 0, phone ? 443 : 383]);
  }
  const tag = new Group();
  let badge: Group, shade: Group;
  const tether = { held: false, lift: 0, slide: 0 };
  let angle = 0, speed = 0, swing = 0, spin = 0, previousEntry = 1;

  let paintPortrait: ReturnType<typeof pass>;
  let board: Group;
  const papers: Group[] = [];
  const marks: Group[] = [];
  let button: Group, cover: Group, stick: Group, terminal: Group;

  if (notes) {
    board = part(pinboard, [phone ? 60 : -147, 685, -34], wall);
    board.rotation.set(.013, -.04, .015);
    board.scale.setScalar(phone ? 1.06 : .89);
    const shadow = paperShadow();
    titles.forEach((title, i) => {
      const target: Point = [i % 2 ? 160 : -138, i < 2 ? 107 : -108, 24];
      const paper = part(a => note(a, title, i, shadow), target, board, i);
      paper.rotation.z = [.007, -.012, -.018, .008][i];
      papers.push(paper);
      marks.push(part(a => a.box([0, 0, 0], [86, 5, 1], tags[i], .5, "bulb"), [-72, -68, 3], paper));
    });
  } else {
    if (!phone) {
      part(fabrication, [-72, 654, -267], wall);
      part(engineeringPrint, [245, 839, -352], wall).rotation.y = -.22;
    } else {
      part(engineeringPrint, [-741, 684, -349], wall).rotation.y = .16;
    }
    const unit = part(a => housing(a, phone), phone ? [43, 307, 230] : [-27, 307, 21]);
    terminal = unit;
    unit.rotation.y = phone ? -.515 : -.225;
    if (phone) unit.scale.set(1.042, .938, 1.042);
    const screen = part(a => display(a, email, phone), phone ? [0, 406, 31] : [-78, 174, 116], unit, 0);
    screen.rotation.x = -.127;
    if (phone) screen.scale.set(1.33, 1.85, 1);
    const key = part(base, [126, 119, 121], unit, 1);
    key.rotation.x = -.127;
    button = part(keycap, [0, 20, 36], key);
    cover = part(guard, [0, 84, 14], key);
    const lever = part(phone ? phoneSelector : selector, phone ? [-90, 154, 132] : [-65, 72, 128], unit, 2);
    lever.rotation.x = -.127;
    stick = part(a => {
      a.bar([0, 0, 0], [0, 0, 27], 7, brass, "metal");
      a.ball([0, 0, 29], 9, "#ffc044", "metal");
    }, [0, 0, 15], lever);
    stick.visible = !phone;
    tag.position.set(phone ? -89 : -40, 310.6, phone ? 591 : 377);
    tag.scale.setScalar(phone ? 1.018 : 1.08);
    root.add(tag);
    shade = part(a => {
      a.shadow(0, 0, 275, 146, 1);
      a.shadow(0, 26, 242, 54, 1.3);
    }, [0, 0, 0], tag);
    badge = part(a => { paintPortrait = pass(a); }, [0, 0, 0], tag, 3);
    placeBadge();
  }

  // The other stationery shadows share a material. Only this footprint
  // should lighten and spread as the sneaker lifts.
  const sole = notes ? contactShadow.children[0] as Mesh<PlaneGeometry, MeshBasicMaterial> : null;
  if (sole) sole.material = sole.material.clone();

  function placeBadge() {
    // Raise the card from its own centre, with a little inertial roll.
    // Keep the low corner on or above the mat, even during a reversal.
    const roll = .004 + swing * .31 * angle;
    badge.rotation.set(-.98 + .75 * angle, -.095 + .22 * swing * angle, roll, "YXZ");
    badge.position.set(58 * swing * angle, 29.8 + 195 * angle, 9 * angle);
    shade.position.x = badge.position.x;
    shade.scale.setScalar(Math.max(0, 1 - 1.4 * angle));
  }

  function animate(dt: number, reduced: boolean, selected: number, egg: boolean, hover: number | null, entry: number, travel: Travel, away: number) {
    // Only the desk rolls aside for the raised shoe. Keep the wall track independent.
    wall.position.x = -travel.clearance / root.scale.x;
    // Grow the contact shadow as the limb reaches its landing point.
    const contact = MathUtils.smoothstep(notes ? travel.weights.notes : travel.weights.contact, .9, 1);
    if (elbowShadow) {
      elbowShadow.visible = contact > 0;
      elbowShadow.scale.set(contact, 1, contact);
    }
    if (sole) {
      const ankle = travel.leftAnkle;
      const height = Math.max(0, ankle.y - (phone ? .3718 : .3721));
      const weight = MathUtils.smoothstep(travel.weights.notes, .71, .94);
      sole.material.opacity = weight * (1 - MathUtils.smoothstep(height, 0, .09));
      contactShadow.visible = sole.material.opacity > 0;
      if (contactShadow.visible) {
        // The prop trolley and the leg move in different coordinate systems.
        root.worldToLocal(contactShadow.position.copy(ankle));
        contactShadow.position.x += 18;
        contactShadow.position.y = 0;
        contactShadow.position.z += 3;
        const spread = 1 + 4 * height;
        contactShadow.scale.set(spread, 1, spread);
      }
    } else {
      contactShadow.visible = contact > 0;
      contactShadow.scale.set(contact, 1, contact);
    }
    const ease = (value: number, goal: number) => reduced ? goal : MathUtils.damp(value, goal, 14, dt);
    if (notes) {
      // The board hangs on two hooks. It swings from the first until
      // the second catches, then the four cards land in reading order.
      // Lift the board back onto its hooks while the radio rolls sideways.
      // Use the actual rail position so reversals retrace the same path.
      wall.position.x -= 1060 * away;
      // Keep the board on the rear rail until the elbow is behind the knee.
      wall.position.z = -240 * (1 - MathUtils.smoothstep(travel.weights.notes, .56, 1));
      const drop = Math.min(MathUtils.smoothstep(entry, .063, .469),
        1 - MathUtils.smoothstep(away, .01, .71),
        1 - MathUtils.smoothstep(travel.weights.contact, .43, .79));
      const catchHook = Math.sin(Math.PI * MathUtils.smoothstep(entry, .451, .641));
      board.position.y = 685 + 675 * (1 - drop) - 13 * catchHook;
      board.rotation.z = .015 - .27 * (1 - drop) + .029 * catchHook;
      papers.forEach((card, i) => {
        const pin = MathUtils.smoothstep(entry, .268 + .048 * i, .569 + .048 * i);
        card.position.y = (i < 2 ? 107 : -108) + 95 * (1 - pin);
        card.rotation.z = [.007, -.012, -.018, .008][i] + (i % 2 ? -.17 : .17) * (1 - pin);
        // Carry the paper in at its printed size. A gentle tilt flattens
        // against the cork as the pin seats.
        card.scale.setScalar(.94 + .06 * pin);
        card.position.z = ease(card.position.z, 24 + (i === hover ? 13 : i === selected ? 5 : 0));
        card.rotation.x = ease(card.rotation.x, -.28 * (1 - pin) + (i === hover ? -.095 : i === selected ? -.044 : 0));
        marks[i].scale.x = ease(marks[i].scale.x, i === selected ? 1 : 0);
        marks[i].visible = !phone && marks[i].scale.x > .01;
      });
    } else {
      // Let the corkboard lift clear before the shelving enters. Bring
      // the foreground tray in last so the two mugs never trade places.
      if (!phone) {
        wall.position.x += 900 * MathUtils.smoothstep(1 - travel.weights.contact, .02, .59);
        const tray = 680 * (1 - MathUtils.smoothstep(travel.weights.contact, .24, .72));
        deskItems.position.x = 36 + tray;
        tag.position.x = -40 + tray;
        pen.position.x = 159 + tray;
      }
      // The greeting passes through the terminal's resting position.
      // Follow the arm phase in both directions, including reversals.
      // Start the trolley while the wrist is low, keeping its near edge
      // clear until the elbow has lifted above the case.
      const approach = MathUtils.smoothstep(travel.weights.contact, .12, .64);
      const clear = .38 * approach + .62 * MathUtils.smoothstep(travel.weights.contact, .55, .965);
      // The moving leaf already carries the terminal away from the wrist.
      // Only add the remaining clearance as the raised foot comes down.
      const reach = (phone ? 555 : 285) * (1 - clear);
      terminal.position.x = (phone ? 43 : -27) + Math.max(0, reach - travel.clearance / root.scale.x);
      // A small bounce as the trolley brakes.
      if (!reduced && !tether.held && entry >= .754 && previousEntry < .754) {
        speed = 2.2;
        spin = -2.1;
      }
      previousEntry = entry;
      // Substep the spring so a slow frame cannot launch the badge.
      // The card loses most of its energy each time it hits the desk.
      if (!reduced && (tether.held || angle || swing || speed || spin)) {
        const steps = Math.max(1, Math.ceil(Math.min(.08, dt) * 120));
        const h = Math.min(.08, dt) / steps;
        for (let i = 0; i < steps; i++) {
          speed += h * (tether.held ? 325 * (tether.lift - angle) - 28 * speed : -42 * Math.cos(angle) - 4 * speed);
          angle = Math.min(1.12, angle + h * speed);
          if (angle <= 0) {
            angle = 0;
            speed = speed < -1 ? -.24 * speed : 0;
          }
          spin += h * (125 * ((tether.held ? tether.slide : 0) - swing) - 9 * spin);
          swing += h * spin;
        }
        if (!tether.held && Math.abs(spin) + Math.abs(swing) < .002) swing = spin = 0;
        placeBadge();
      } else if (reduced) {
        angle = speed = swing = spin = 0;
        placeBadge();
      }
      stick.rotation.y = ease(stick.rotation.y, selected ? .67 : -.67);
      const latch = MathUtils.smoothstep(entry, .67, .96);
      cover.rotation.x = ease(cover.rotation.x, egg ? -1.8 : hover === 1 ? -1.56 : -1.39 * latch - .27 * Math.sin(latch * Math.PI));
      button.position.z = ease(button.position.z, egg ? 26 : 37);
    }
  }
  function dispose() {
    const textures = new Set<Texture>();
    const materials = new Set<Material>();
    root.traverse(o => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        materials.add(o.material);
        if (o.material.map) textures.add(o.material.map);
      }
    });
    textures.forEach(t => t.dispose());
    materials.forEach(m => m.dispose());
  }
  function loadPortrait(invalidate: () => void) {
    if (!paintPortrait) return;
    const image = new Image();
    image.onload = () => {
      paintPortrait?.(image);
      paints.print.map!.needsUpdate = true;
      invalidate();
    };
    image.src = "/alex-figurine-hero.png";
    return () => { image.onload = null; };
  }
  function pull(held: boolean, lift = 0, slide = 0) {
    tether.held = held;
    tether.lift = lift;
    tether.slide = slide;
  }
  return { root, animate, dispose, loadPortrait, pull, tune };
}

function action(event: ThreeEvent<MouseEvent>) {
  for (let o = event.object; o; o = o.parent!) {
    if (typeof o.userData.action === "number") return o.userData.action as number;
    if (o === event.eventObject) break;
  }
  return null;
}

export function Signal({ travel, room, tuning, selection, portraitMode, reduced, shown, reveal, away, onAction, egg, email, titles }: Props) {
  const canvas = useThree(s => s.gl.domElement);
  const hover = useRef<number | null>(null);
  const model = useMemo(() => assemble(room === "notes", portraitMode, email, titles),
    [room, portraitMode, email, titles]);
  const invalidate = useThree(s => s.invalidate);
  const drag = useRef<(() => void) | null>(null);
  useEffect(() => () => drag.current?.(), [model, reduced, shown]);

  function liftBadge(event: ThreeEvent<PointerEvent>) {
    if (room !== "contact" || reduced || !event.isPrimary || event.button !== 0 || action(event) !== 3 || drag.current) return;
    event.stopPropagation();
    const { clientX, clientY, pointerId } = event;
    const scale = 900 / canvas.clientHeight;
    model.pull(true, .19);
    canvas.style.setProperty("cursor", "grabbing");
    canvas.setPointerCapture(pointerId);
    const listeners = new AbortController();
    const { signal } = listeners;
    function release() {
      listeners.abort();
      model.pull(false);
      drag.current = null;
      canvas.style.removeProperty("cursor");
      if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
    }
    drag.current = release;
    canvas.addEventListener("pointermove", e => {
      if (e.pointerId !== pointerId) return;
      model.pull(true,
        MathUtils.clamp((clientY - e.clientY) * scale / 255, .06, 1.1),
        MathUtils.clamp((e.clientX - clientX) * scale / 240, -.48, .48),
      );
    }, { signal });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      canvas.addEventListener(type, e => { if (e.pointerId === pointerId) release(); }, { signal });
    }
    window.addEventListener("blur", release, { signal });
  }
  useEffect(() => model.loadPortrait(invalidate), [model, invalidate]);
  useEffect(() => () => {
    canvas.style.removeProperty("cursor");
    model.dispose();
  }, [canvas, model]);
  useEffect(() => { invalidate(); }, [selection, tuning, egg, model, invalidate]);
  useFrame((_, dt) => {
    if (shown) {
      model.animate(dt, reduced, selection, egg, hover.current, reveal.current, travel, away.current);
      model.tune?.(tuning, dt, reduced);
    } else hover.current = null;
  });
  if (!shown) return null;
  return <primitive object={model.root}
    onPointerDown={liftBadge}
    onPointerMove={(event: ThreeEvent<PointerEvent>) => {
      // Stop before the backing board or the console shell clears the hit.
      event.stopPropagation();
      if (drag.current) return;
      hover.current = action(event);
      canvas.style.setProperty("cursor", room === "contact" && hover.current === 3 ? (reduced ? "" : "grab") : hover.current === null ? "" : "pointer");
    }}
    onPointerOut={() => {
      if (drag.current) return;
      hover.current = null;
      canvas.style.removeProperty("cursor");
    }}
    onClick={(event: ThreeEvent<MouseEvent>) => {
      const hit = action(event);
      if (hit !== null && (room === "notes" || hit !== 3)) {
        event.stopPropagation();
        onAction(hit);
      }
    }}
  />;
}
