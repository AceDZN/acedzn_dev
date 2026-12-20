"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Group, LatheGeometry, MathUtils, Mesh, MeshStandardMaterial, TorusGeometry, Vector2,
} from "three";
import { Assembly, type Point, workshopMaterials } from "./workshop-model";
import { cuttingMat } from "./workshop-room";
import { fountainPen } from "./workshop-props";
import { cvSlip, receipt, reel, tube } from "./tape-art";

type Props = {
  room: "archive" | "resume";
  selection: number;
  portraitMode: boolean;
  reduced: boolean;
  onAction: (index: number) => void;
};

const front: Point = [Math.PI / 2, 0, 0];
const amber = "#dca353", ink = "#211b1d", bone = "#edd3b5";

function television(a: Assembly) {
  // Front face is the origin of the shell, with the picture tube centred on X.
  a.box([31, 0, -120], [424, 337, 240], bone, 32, "silk");
  a.box([31, 0, -46], [428, 340, 72], "#a88d73", 24);
  a.box([31, 0, -20], [428, 339, 61], bone, 25);
  a.box([0, 0, 6], [354, 293, 24], "#b1967b", 21, "silk");
  a.box([0, 0, 16], [342, 282, 14], "#594034", 18);
  a.box([0, 0, 23], [329, 264, 21], ink, 19, "silk");
  for (let i = 0; i < 13; i++) {
    a.box([207, 129 - 7 * i, 11], [40, 4, 2], "#5b432e", .7);
    a.box([244, 110 - 15 * i, -96], [2, 7, 83], "#815b43", .9);
  }
  for (const y of [-2, -58]) {
    a.cylinder([206, y, 13], 20, 7, "#56381e", "silk", front);
    a.cylinder([206, y, 20], 17, 11, amber, "metal", front);
    a.cylinder([206, y, 27], 14, 6, "#655346", "metal", front);
    a.box([206, y + 10, 30], [1.5, 7, 1], "#fae7ba");
    for (let k = -5; k <= 5; k++) {
      const angle = k * .39;
      a.box([206 + 23 * Math.sin(angle), y + 23 * Math.cos(angle), 11], [1, 3, 1], "#735848", 0, "matte", [0, 0, -angle]);
    }
  }
  a.box([206, -104, 12], [20, 14, 5], "#80470b", 2, "metal");
  a.box([206, -104, 15], [15, 9, 3], "#ffcb3f", 1.5, "bulb");
  a.box([29, -176, -100], [342, 17, 171], "#af9275", 5);

  // Beneath the monitor a single hinged tape flap and mechanical transport.
  a.box([29, -244, -99], [468, 117, 253], "#322b2a", 8, "silk");
  a.box([29, -242, 26], [461, 104, 8], "#504543", 3, "metal");
  a.box([57, -225, 31], [221, 47, 6], "#110e10", 2);
  a.box([57, -225, 34], [209, 39, 5], "#38302c", 1.5, "silk");
  a.label([-85, -227, 31], [43, 25], [110, 64], c => {
    c.fillStyle = "#fff2d3"; c.font = "bold 43px Arial"; c.fillText("VHS", 12, 49);
    c.strokeStyle = "#fff2d3"; c.lineWidth = 3; c.strokeRect(6, 6, 98, 52);
  });
  for (let i = 0; i < 4; i++) {
    const x = -6 + 56 * i;
    a.box([x, -271, 35], [55, 29, 13], ink, 2, "silk");
    a.box([x, -271, 41], [52, 25, 5], "#715e50", 1.5, "metal");
    a.label([x, -271, 44], [28, 16], [90, 54], c => {
      c.fillStyle = "#fff2d3";
      if (i === 1) c.fillRect(28, 11, 34, 34);
      else {
        if (!i) { c.translate(90, 0); c.scale(-1, 1); }
        for (const k of i === 2 ? [28] : [8, 42]) {
          c.beginPath(); c.moveTo(k, 6); c.lineTo(k + 35, 27); c.lineTo(k, 48); c.fill();
        }
      }
    });
  }
  a.box([218, -270, 34], [29, 28, 11], ink, 2, "metal");
  a.box([218, -242, 32], [17, 6, 6], "#ffb527", 1, "bulb");
  for (const x of [-134, 192]) a.cylinder([x, -306, -12], 24, 9, ink);
}

function cassette(a: Assembly, title: string, tag: string) {
  a.box([0, 0, 0], [304, 40, 145], ink, 4, "silk");
  a.box([0, 1, 0], [305, 1, 146], "#504643", 0, "metal");
  for (const x of [-91, 91]) {
    a.box([x, 20, 0], [78, 2, 77], "#594f51", 3, "silk");
    a.cylinder([x, 21, 0], 32, 2, "#1e191e");
    a.cylinder([x, 22, 0], 19, 2, "#cfbdad");
    a.cylinder([x, 23, 0], 9, 2, ink);
  }
  for (let i = 0; i < 18; i++) a.box([-132 + 2.5 * i, -5, 73], [1, 20, 1], "#52443e");
  a.label([24, 0, 74], [210, 31], [525, 80], c => {
    c.fillStyle = "#ffecd0"; c.beginPath(); c.roundRect(0, 0, 525, 80, 9); c.fill();
    c.fillStyle = tag; c.fillRect(488, 0, 30, 80);
    c.fillStyle = ink; c.font = "italic bold 39px Arial"; c.fillText(title, 28, 54, 439);
  });
}

function printer(a: Assembly) {
  a.box([0, 15, -60], [327, 30, 259], "#805335", 7);
  a.box([0, 36, -60], [244, 15, 166], ink, 4);
  a.box([0, 101, -60], [283, 129, 212], "#eed9c4", 19, "silk");
  a.box([0, 106, -59], [208, 130, 214], "#b69071", 17);
  a.box([0, 106, -57], [205, 132, 214], "#fff0dd", 16, "silk");
  a.box([0, 172, -61], [189, 5, 96], "#967661", 2);
  a.box([0, 175, -61], [181, 5, 87], ink, 2);
  a.cylinder([81, 113, 52], 12, 5, "#5c871c", "metal", front);
  a.cylinder([81, 113, 56], 7, 4, "#b4ff45", "bulb", front);
  for (let i = 0; i < 4; i++) a.box([142, 73 + 10 * i, -62], [2, 5, 85], "#85685a", 1);
  a.label([-49, 88, 51], [87, 24], [260, 72], c => {
    c.fillStyle = ink; c.font = "bold 63px Arial"; c.fillText("AceDZN", 4, 62, 251);
  });
}

function clipboard(a: Assembly, list: boolean) {
  a.box([0, 0, 0], [357, 483, 24], "#ab6e3b", 11);
  a.box([0, 0, 10], [347, 472, 8], "#ce9359", 4);
  a.label([0, 0, 15], [307, 425], [524, 724], c => {
    c.fillStyle = "#ffeedc"; c.fillRect(0, 0, 524, 724);
    if (list) {
      c.fillStyle = ink; c.font = "bold 59px Arial"; c.fillText("CV", 52, 128);
      ["Experience", "Leadership", "Projects", "Skills", "Education"].forEach((line, i) => {
        const y = 194 + 99 * i;
        c.strokeStyle = "#ac8772"; c.lineWidth = 2;
        c.strokeRect(37, y, 447, 1); c.strokeRect(52, y + 25, 44, 44);
        c.fillStyle = ink; c.font = "italic 45px Arial"; c.fillText(line, 123, y + 64);
        c.fillStyle = "#4c2288"; c.fillText("✓", 55, y + 59);
      });
      return;
    }
    for (let i = 0; i < 19; i++) {
      c.strokeStyle = i % 3 ? "#57290816" : "#7839124d";
      c.strokeRect(17, 31 + 19 * i, 490, 1); c.strokeRect(38 + 24 * i, 12, 1, 407);
    }
    c.lineWidth = 2; c.strokeStyle = "#532615";
    for (const y of [100, 214]) {
      c.beginPath();
      c.moveTo(156, y+55); c.lineTo(257, y); c.lineTo(359, y+55);
      c.lineTo(257, y+111); c.closePath(); c.stroke();
    }
    for (const [x,y] of [[156,155],[257,100],[359,155],[257,211]]) {
      c.beginPath(); c.moveTo(x,y); c.lineTo(x,y+114); c.stroke();
    }
  });
  a.box([0, 242, 31], [83, 92, 24], amber, 11, "metal");
  a.add(new TorusGeometry(21, 10, 12, 32), [0, 301, 31], amber, "metal");
  a.box([0, 217, 45], [177, 49, 25], amber, 10, "metal");
  a.cylinder([0, 231, 55], 13, 177, "#e2b36a", "metal", [0, 0, Math.PI / 2]);
}

function coffee(a: Assembly) {
  a.shadow(0, 0, 226, 190, .6);
  a.cylinder([0, 6, 0], 76, 12, "#613821");
  const profile = [[0, 12], [44, 12], [48, 14], [49, 18], [49, 118], [48, 120], [46, 120], [45, 119], [45, 20]];
  a.add(new LatheGeometry(profile.map(([x,y]) => new Vector2(x,y)), 54), [0,0,0], "#d9a359", "metal");
  a.cylinder([0, 104, 0], 45, 1, "#301809", "silk");
  a.label([0, 68, 50], [66, 22], [204, 66], c => {
    c.fillStyle = "#1a1010"; c.font = "bold 57px Arial"; c.fillText("AceDZN", 4, 54, 195);
  });
  const handle = new TorusGeometry(28, 6, 12, 24, Math.PI);
  handle.scale(1.18, 1, 1);
  a.add(handle, [52, 67, 0], amber, "metal", [0,0,-Math.PI/2]);
  for (const y of [34, 100]) a.cylinder([50, y, 0], 9, 9, amber, "metal", [0,0,Math.PI/2]);
}

function folio(a: Assembly) {
  a.shadow(0, 0, 384, 255, .5);
  a.box([0, 22, 0], [271, 33, 168], "#e3c5a4", 3);
  for (const y of [4, 41]) a.box([0, y, 0], [282, 7, 177], ink, 3, "silk");
  a.box([-138, 22, 0], [13, 44, 177], ink, 6, "silk");
  for (let i = 0; i < 9; i++) a.box([0, 8 + 3 * i, 84], [266, .45, 1], "#b08b6c");
  a.box([78, 22, 0], [21, 47, 181], "#b57a41", 4, "silk");
}

function build(room: Props["room"], mobile: boolean) {
  const finish = workshopMaterials();
  const surface = new Assembly(finish);
  const equipment = new Assembly(finish);
  const root = new Group();
  const moving = new Group();
  root.scale.setScalar(.001);
  root.position.y = .307;
  const archive = room === "archive";

  if (!mobile) {
    surface.at(archive ? [654, -295, 33] : [636, -295, -14], [0, -.083, 0], () => cuttingMat(surface));
    surface.at(archive ? [548, -295, 323] : [453, -295, 248], [0, .26, 0], () => fountainPen(surface));
    surface.at(archive ? [634, 0, 82] : [444, 0, 359], [0, -.25, 0], () => folio(surface));
    surface.at(archive ? [379, 0, 181] : [641, 4, 243], [0, -.21, 0], () => coffee(surface));
  }

  if (archive) {
    equipment.at([0, 311, 0], [0,0,0], () => television(equipment));
    surface.at(mobile ? [171, 20, 236] : [115, 20, 244], [0,-.14,0], () => cassette(surface, "Global loyalty   2014–2016", "#358154"));
    surface.at(mobile ? [168, 61, 231] : [105, 61, 239], [0,-.099,0], () => cassette(surface, "AceDesigns   2013–2014", "#814196"));
    surface.shadow(mobile ? 174 : 103, 245, 467, 258, .9);
    moving.position.set(0, 311, 34);
    for (let i = 0; i < 3; i++) {
      const image = new Assembly(finish);
      image.label([0, 0, 0], [315, 249], [640, 500], c => reel(c, i), undefined, true, tube());
      const frame = image.build();
      frame.scale.setScalar(1);
      moving.add(frame);
    }
  } else {
    printer(equipment);
    surface.at(mobile ? [-93, 239, -88] : [734, 268, -177], [-.25,-.117,-.04], () => clipboard(surface, mobile));
    const paper = new Assembly(finish);
    paper.label([0, 0, 0], [161, 249], [387, 600], cvSlip, undefined, false, receipt());
    const slip = paper.build();
    slip.scale.setScalar(1);
    moving.add(slip);
    moving.position.set(0, 173, -29);
  }
  const machine = equipment.build();
  machine.scale.setScalar(1);
  machine.add(moving);
  machine.position.set(...(archive
    ? mobile ? [-32, 0, 53] : [17, 0, -66]
    : mobile ? [153, 0, 129] : [632, 0, 55]) as Point);
  machine.rotation.y = archive ? -.21 : -.13;
  machine.scale.setScalar(archive ? (mobile ? 1.2 : 1.108) : mobile ? 1.31 : 1.06);
  surface.shadow(machine.position.x, machine.position.z - 54, 682, 341, .5);
  const desk = surface.build();
  desk.scale.setScalar(1);
  root.add(machine, desk);

  function dispose() {
    root.traverse(child => {
      if (!(child instanceof Mesh)) return;
      child.geometry.dispose();
      if (child.material instanceof MeshStandardMaterial && !child.material.vertexColors) {
        child.material.map?.dispose();
        child.material.dispose();
      }
    });
    finish.print.map?.dispose();
    finish.shade.map?.dispose();
    for (const material of Object.values(finish)) if (typeof material !== "function") material.dispose();
  }
  function animate(t: number, selection: number) {
    if (archive) {
      moving.children.forEach((frame, i) => { frame.visible = i === selection; });
      moving.scale.y = .012 + .988 * MathUtils.smoothstep(t, 0, .28);
    } else {
      // Retract and advance the paper in short steps, like a thermal printer.
      const feed = MathUtils.smoothstep(t, .18, .84);
      const length = 1 - .94 * (MathUtils.smoothstep(t, 0, .16) - feed);
      moving.scale.y = length + Math.sin(feed * Math.PI * 32) * .007;
    }
  }
  return { root, machine, moving, dispose, animate };
}

export function TapeDeck({room, selection, portraitMode, reduced, onAction}: Props) {
  const model = useMemo(() => build(room, portraitMode), [room, portraitMode]);
  const last = useRef(selection);
  const elapsed = useRef(1);
  const archive = room === "archive";
  useEffect(() => () => model.dispose(), [model]);
  useFrame((_, dt) => {
    if (last.current !== selection) {
      elapsed.current = 0;
      last.current = selection;
    }
    const t = elapsed.current = reduced ? 1 : Math.min(elapsed.current + dt, 1);
    model.animate(t, selection);
  });

  return (
    <primitive object={model.root}
      onClick={(event: import("@react-three/fiber").ThreeEvent<MouseEvent>) => {
        if (event.object.parent === model.machine || event.object.parent?.parent === model.moving) {
          event.stopPropagation();
          onAction(archive ? (selection + 1) % 3 : 0);
        }
      }}
    />
  );
}
