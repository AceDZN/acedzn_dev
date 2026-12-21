"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import {
  Group, MathUtils, Mesh, MeshStandardMaterial, PlaneGeometry, TorusGeometry, Vector2, Vector3,
} from "three";
import { Assembly, surface as texture, type Point, workshopMaterials } from "./workshop-model";
import { stoneware } from "./stoneware";
import { cuttingMat } from "./workshop-room";
import { fountainPen } from "./workshop-props";
import { periods, reels, stepTape } from "./reels";
import { tv } from "./receiver-camera";
import { cvSlip, reel, roller, tube } from "./tape-art";

type Props = {
  knobs: RefObject<HTMLDivElement | null>;
  dialTurns: number[];
  shown: boolean;
  playing: boolean;
  slip?: string;
  room: "archive" | "resume";
  selection: number;
  portraitMode: boolean;
  reduced: boolean;
  reveal: RefObject<number>;
  onAction: (index: number) => void;
};

const front: Point = [Math.PI / 2, 0, 0];
const amber = "#dca353", ink = "#211b1d", bone = "#edd3b5";
const dialY = [-2, -58];
const notch = Math.PI / 8;

function television(a: Assembly, mobile: boolean) {
  // Front face is the origin of the shell, with the picture tube centred on X.
  a.box([31, 0, -94], [424, 337, 188], bone, 32, "silk");
  a.box([31, 0, -46], [428, 340, 72], "#a88d73", 24);
  a.box([20, 0, -20], [446, 339, 61], "#e1c9ab", 25);
  a.box([0, 0, 6], [353, 296, 24], "#b1967b", 21, "silk");
  a.box([0, 0, 16], [335, 280, 14], "#594034", 18);
  a.box([0, 0, 20], [315, 258, 29], ink, 19, "silk");
  for (let i = 0; i < 13; i++) {
    a.box([207, 129 - 7 * i, 11], [40, 4, 2], "#5b432e", .7);
    a.box([244, 110 - 15 * i, -96], [2, 7, 83], "#815b43", .9);
  }
  for (const y of dialY) {
    a.cylinder([206, y, 13], 20, 7, "#56381e", "silk", front);
    for (let k = 0; k < 16; k++) {
      const angle = k * notch;
      a.box([206 + 23 * Math.sin(angle), y + 23 * Math.cos(angle), 11], [1, 3, 1], "#735848", 0, "matte", [0, 0, -angle]);
    }
  }
  a.box([206, -104, 12], [20, 14, 5], "#80470b", 2, "metal");
  a.box([206, -104, 15], [15, 9, 3], "#ffcb3f", 1.5, "bulb");
  a.box([29, -176, -100], [342, 17, 171], "#af9275", 5);

  // Beneath the monitor a single hinged tape flap and mechanical transport.
  a.box([29, -244, -82], [468, 117, 219], "#322b2a", 8, "silk");
  a.box([29, -242, 26], [461, 104, 8], "#312925", 3, "silk");
  a.box([57, -218, 31], [221, 39, 6], "#110e10", 2);
  if (mobile) a.box([57, -218, 34], [209, 31, 5], "#38302c", 1.5, "silk");
  a.label([-85, -227, 31], [43, 25], [110, 64], c => {
    c.fillStyle = "#fff2d3"; c.font = "bold 43px Arial"; c.fillText("VHS", 12, 49);
    c.strokeStyle = "#fff2d3"; c.lineWidth = 3; c.strokeRect(6, 6, 98, 52);
  });
  for (let i = 0; i < 4; i++) {
    const x = -26 + 56 * i;
    a.box([x, -255, 35], [55, 29, 13], ink, 2, "silk");
    a.box([x, -255, 41], [52, 25, 5], "#54433a", 1.5, "silk");
    a.label([x, -255, 44], [28, 16], [90, 54], c => {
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
  a.box([218, -264, 34], [29, 28, 11], ink, 2, "metal");
  a.box([218, -242, 32], [17, 6, 6], "#ffb527", 1, "bulb");
  for (const x of [-134, 192]) a.cylinder([x, -306, -12], 24, 9, ink);
}

function cassetteShell(a: Assembly) {
  a.box([0, 0, 0], [304, 37, 132], ink, 4);
  a.box([0, 1, 0], [305, 1, 133], "#504643", 0, "metal");
  for (const x of [-91, 91]) {
    a.box([x, 20, 0], [78, 2, 77], "#594f51", 3, "silk");
    a.cylinder([x, 21, 0], 32, 2, "#1e191e");
    a.cylinder([x, 22, 0], 19, 2, "#cfbdad");
    a.cylinder([x, 23, 0], 9, 2, ink);
  }
  for (let i = 0; i < 18; i++) a.box([-132 + 2.5 * i, -5, 67], [1, 20, 1], "#52443e");
}

function cassette(a: Assembly, title: string, tag: string) {
  cassetteShell(a);
  a.label([24, 0, 67], [210, 31], [525, 80], c => {
    c.fillStyle = "#ffecd0"; c.beginPath(); c.roundRect(0, 0, 525, 80, 9); c.fill();
    c.fillStyle = tag; c.fillRect(488, 0, 30, 80);
    c.fillStyle = ink; c.font = "italic bold 39px Arial"; c.fillText(title, 28, 54, 439);
  });
}

// The glass keeps its curvature even while the signal rolls and loses sync.
// The lit finish is reserved for the tube.
function tracking(finish: ReturnType<typeof workshopMaterials>) {
  const phase = { value: 1 };
  finish.lit.onBeforeCompile = shader => {
    shader.uniforms.transport = phase;
    const varying = "varying vec2 vGlass;\n";
    shader.vertexShader = varying + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vGlass = position.xy / vec2(298., 240.) + .5;
    `);
    shader.fragmentShader = varying + "uniform float transport;\n" + shader.fragmentShader.replace("#include <map_fragment>", `
      if (transport >= 1.) {
        #include <map_fragment>
      } else {
        float y = vGlass.y;
        float row = floor(y * 175.);
        float tick = floor(transport * 48.);
        float grain = fract(sin(dot(vec2(floor(vGlass.x * 260.), row + tick), vec2(12.9898, 78.233))) * 43758.54);
        float roll = smoothstep(.52, 1., transport);
        float band = 1. - smoothstep(.0, .102, abs(y - (roll * 1.24 - .12)));
        float drop = smoothstep(.0, .205, transport);
        float lockOn = 1. - drop + smoothstep(.51, .85, transport);
        float shift = band * (.003 + .002 * sin(row * .62 + tick));
        shift *= smoothstep(0., .065, 1. - vGlass.x);
        vec3 picture = texture2D(map, vMapUv + vec2(shift, 0.)).rgb;
        float glow = 1. - smoothstep(.24, .71, length(vGlass - .5));
        vec3 snow = vec3(.027,.035,.058) * (.38 + 1.4 * grain) * (.32 + .68 * glow);
        diffuseColor.rgb *= mix(snow, picture, lockOn) + band * (.018 + .129 * grain);
      }
    `);
  };
  return phase;
}

function transport(machine: Group, finish: ReturnType<typeof workshopMaterials>) {
  const phase = tracking(finish);
  const door = new Assembly(finish);
  door.box([0, -15.5, 0], [209, 31, 5], "#38302c", 1.5, "silk");
  const flap = door.build();
  flap.scale.setScalar(1);
  flap.position.set(57, 108.5, 34);

  const shell = new Assembly(finish);
  cassetteShell(shell);
  const tape = shell.build();
  tape.scale.set(.665, .69, .86);
  machine.add(flap, tape);
  // One small reusable texture instead of an atlas tile per upload.
  const spine = texture(516, 64, () => {});
  const c = spine.image.getContext("2d")!;
  const paper = new Mesh(new PlaneGeometry(258, 32), new MeshStandardMaterial({ map: spine, roughness: .8 }));
  paper.position.set(9, 0, 68);
  tape.add(paper);
  let labeled = -1;
  function print(selection: number) {
    if (selection === labeled) return;
    labeled = selection;
    c.fillStyle = "#fff0d5"; c.fillRect(0, 0, 516, 64);
    c.fillStyle = reels[selection].color;
    c.fillRect(478, 0, 29, 64);
    c.fillStyle = ink; c.font = "italic bold 42px Arial";
    c.fillText(reels[selection].title, 16, 48, 291);
    c.font = "bold 30px Arial";
    c.fillText(reels[selection].period, 319, 45, 150);
    spine.needsUpdate = true;
  }

  let playing = 0;
  return (t: number, selection: number, entering: boolean) => {
    // Lose the old signal on eject. Switch cards only behind the static.
    phase.value = entering ? Math.max(.22, t) : t;
    if (phase.value >= .22) playing = selection;
    const out = MathUtils.smoothstep(t, .05, .3);
    const draw = MathUtils.smoothstep(t, .46, .73);
    const open = MathUtils.smoothstep(t, 0, .1) - MathUtils.smoothstep(t, .7, .805);
    const catchTape = Math.sin(Math.PI * MathUtils.smoothstep(t, .28, .39));
    flap.rotation.x = 1.56 * open;
    tape.visible = out > draw;
    tape.position.set(57, 93, -32 + 116 * (out - draw) + 4 * catchTape);
    tape.rotation.x = .035 * catchTape;
    if (tape.visible) print(selection);
    return playing;
  };
}

function printer(a: Assembly) {
  a.box([0, 15, -60], [309, 30, 242], "#805335", 7);
  a.box([0, 36, -60], [244, 15, 166], ink, 4);
  a.box([0, 101, -60], [283, 129, 212], "#e5c6a5", 19, "silk");
  a.box([0, 106, -59], [203, 131, 214], "#b69071", 7);
  a.box([0, 106, -57], [200, 132, 214], "#e0c1a4", 8, "silk");
  a.box([0, 172, -61], [189, 5, 96], "#967661", 2);
  a.box([0, 175, -61], [181, 5, 87], ink, 2);
  a.cylinder([80, 127, 52], 12, 5, "#5c871c", "metal", front);
  a.cylinder([80, 127, 56], 8, 4, "#89fc31", "bulb", front);
  a.cylinder([80, 127, 59], 5, 3, "#f5ffde", "bulb", front);
  a.box([0, 139, 49.8], [198, 1, .8], "#b39578", .3);
  for (const z of [-90, -61, -33]) a.cylinder([0, 178, z], 6, 167, "#433027", "metal", [0,0,Math.PI/2]);
  for (let i = 0; i < 4; i++) a.box([142, 73 + 10 * i, -62], [2, 5, 85], "#85685a", 1);
}

function clipboard(a: Assembly, list: boolean) {
  a.box([0, 0, 0], [357, 534, 24], "#815030", 11);
  a.box([0, -18, 10], [347, 562, 8], "#af7444", 4);
  a.box([0, -302, 6], [356, 22, 40], "#6a4222", 4);
  a.label([0, 6, 15], [307, 441], [524, 724], c => {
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
    const shade = c.createLinearGradient(0, 0, 0, 440);
    shade.addColorStop(0, "#ae8265");
    shade.addColorStop(.22, "#f4deca");
    shade.addColorStop(.72, "#f7e6d6");
    shade.addColorStop(1, "#c29b81");
    c.fillStyle = shade;
    c.fillRect(0, 0, 524, 724);
    for (let i = 0; i < 21; i++) {
      c.fillStyle = i % 4 ? "#613e332c" : "#63322966";
      c.fillRect(22, 20 + 24 * i, 480, 2);
      c.fillRect(22 + 24 * i, 20, 2, 480);
    }
    // Dimension lines and hidden edges on an isometric construction drawing.
    c.strokeStyle = "#402829";
    c.lineWidth = 2;
    c.stroke(new Path2D("M80 92H262 M80 316H262 M94 78V332 M85 101L103 83 M85 325L103 307"));
    c.fillStyle = "#402829";
    c.font = "bold 21px monospace";
    c.fillText("112", 45, 211);
    c.lineWidth = 3;
    c.setLineDash([10, 7]);
    c.stroke(new Path2D("M165 260L262 204L359 260 M262 92V204"));
    c.setLineDash([]);
    c.lineWidth = 5;
    c.stroke(new Path2D("M262 92L359 148V260L262 316L165 260V148Z M165 148L262 204L359 148 M262 204V316"));
  });
  a.box([0, 266, 31], [83, 92, 24], amber, 11, "metal");
  a.add(new TorusGeometry(21, 10, 12, 32), [0, 325, 31], amber, "metal");
  a.box([0, 241, 45], [177, 49, 25], amber, 10, "metal");
  a.cylinder([0, 255, 55], 13, 177, "#e2b36a", "metal", [0, 0, Math.PI / 2]);
}

function coffee(a: Assembly) {
  a.shadow(0, 0, 226, 190, .6);
  a.cylinder([0, 6, 0], 68, 12, "#613821");
  a.shadow(0, 0, 138, 138, 12.3);
  a.at([0, 12, 0], [0, 0, 0], () => stoneware(a, 53));
}

function folio(a: Assembly) {
  a.shadow(0, 0, 384, 255, .5);
  a.box([0, 22, 0], [271, 33, 168], "#e3c5a4", 3);
  for (const y of [4, 41]) a.box([0, y, 0], [282, 7, 177], ink, 3);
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
  const clip = new Group();
  let advance: ReturnType<typeof roller> | undefined;
  let print: ((title?: string) => void) | undefined;
  root.scale.setScalar(.001);
  root.position.y = .307;
  const archive = room === "archive";

  if (!mobile) {
    surface.at(archive ? [744, -288, 71] : [636, -288, 40], [0, -.083, 0], () => cuttingMat(surface));
    surface.at(archive ? [552, -288, 367] : [459, -288, 239], [0, .26, 0], () => fountainPen(surface));
    surface.at(archive ? [697, 0, 82] : [447, -13, 496], [0, -.39, 0], () => folio(surface));
    surface.at(archive ? [365, 0, 323] : [641, 10.6, 310], [0, -.21, 0], () => coffee(surface));
  }

  let phosphor = 1;
  let updatePicture: ((index: number) => void) | undefined;
  if (archive) {
    equipment.at([0, 311, 0], [0,0,0], () => television(equipment, mobile));
    surface.at(mobile ? [134, 19, 319] : [110, 19, 301], [0,-.14,0], () => cassette(surface, `Rewards   ${periods[3].label}`, periods[3].color));
    surface.at(mobile ? [139, 57, 314] : [104, 57, 296], [0,-.099,0], () => cassette(surface, `AceDesigns   ${periods[0].label}`, periods[0].color));
    surface.shadow(mobile ? 134 : 103, 310, 467, 258, .9);
    moving.position.set(0, 311, 34);
    const image = texture(640, 500, c => reel(c, 0));
    const glass = tube();
    const face = finish.lit;
    face.map = image;
    face.vertexColors = false;
    moving.add(new Mesh(glass, face));
    let channel = 0;
    updatePicture = index => {
      if (channel === index) return;
      const context = image.image.getContext("2d")!;
      context.save();
      reel(context, index);
      context.restore();
      channel = index;
      image.needsUpdate = true;
    };
  } else {
    printer(equipment);
    const stand = new Assembly(finish);
    stand.at([0, 306, 0], [0,0,0], () => clipboard(stand, mobile));
    const board = stand.build();
    board.scale.setScalar(1);
    clip.add(board);
    clip.rotation.set(-.19,-.49,-.14);
    const hinge = new Vector2(mobile ? -149 : 719, mobile ? 55 : -139);
    const boardScale = mobile ? .789 : 1;
    clip.scale.setScalar(boardScale);
    clip.position.set(hinge.x, mobile ? 294 * boardScale : 325, hinge.y);
    clip.translateY(-306 * boardScale);
    root.add(clip);
    const paper = new Assembly(finish);
    // The sheet has its own texture so a new inscription never requires
    // rebuilding the machine or uploading the entire workshop atlas.
    const sheet = texture(387, 600, cvSlip);
    const context = sheet.image.getContext("2d")!;
    let printed: string | undefined;
    print = title => {
      if (printed === title) return;
      context.save();
      cvSlip(context, title);
      context.restore();
      sheet.needsUpdate = true;
      printed = title;
    };
    paper.add(new PlaneGeometry(161, 249, 1, 40), [0, 0, 0], "#fff",
      new MeshStandardMaterial({ map: sheet, roughness: .86 }));
    const slip = paper.build();
    advance = roller((slip.children[0] as Mesh).geometry);
    advance(1);
    slip.scale.setScalar(1);
    moving.add(slip);
    moving.position.set(0, 173, -29);
    moving.rotation.x = -.055;
  }
  const machine = equipment.build();
  machine.scale.setScalar(1);
  machine.add(moving);
  // Batch each moving cap separately from the fixed tick marks on the shell.
  const dials = archive ? dialY.map(y => {
    const cap = new Assembly(finish);
    cap.cylinder([0, 0, -10], 17, 11, amber, "metal", front);
    cap.cylinder([0, 0, -3], 14, 6, "#514035", "metal", front);
    cap.box([0, 8, 1], [3.5, 14, 2], "#fff1c5", .7);
    const dial = cap.build();
    dial.scale.setScalar(1);
    dial.position.set(206, 311 + y, 30);
    machine.add(dial);
    return dial;
  }) : [];
  const top = new Vector3(), bottom = new Vector3();
  const loadTape = archive && !mobile ? transport(machine, finish) : undefined;
  machine.position.set(...(archive
    ? mobile ? [-40, 0, 43] : [tv.x * 1000, 0, tv.z * 1000]
    : mobile ? [104, 0, 127] : [618, 0, 42]) as Point);
  machine.rotation.y = archive ? tv.yaw : -.56;
  machine.scale.setScalar(archive ? (mobile ? 1.107 : tv.scale) : mobile ? 1.122 : 1.035);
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
    if (archive) finish.lit.map?.dispose();
    finish.print.map?.dispose();
    finish.shade.map?.dispose();
    for (const material of Object.values(finish)) if (typeof material !== "function") material.dispose();
  }
  function animate(t: number, selection: number, entry: number, title?: string, playing = false) {
    if (archive) {
      // Turn the glass to the viewer as the VCR hits the end stop.
      const tune = MathUtils.smoothstep(entry, .48, .88);
      machine.rotation.y = tv.yaw - .49 * (1 - tune) + .046 * Math.sin(tune * Math.PI);
      const picture = loadTape?.(t, selection, entry < 1) ?? selection;
      updatePicture?.(picture);
      // Fade the title card behind the player, including the curved edges.
      phosphor = playing ? Math.min(phosphor, 1 - MathUtils.smoothstep(t, .36, .67)) : 1;
      finish.lit.color.setScalar(phosphor);
      if (mobile) moving.scale.y = .012 + .988 * MathUtils.smoothstep(t, 0, .28);
    } else {
      if (t >= .16) print?.(title);
      // Keep the top of the hinged board in front of the back wall.
      const unfold = MathUtils.smoothstep(entry, .34, .82);
      clip.rotation.x = -.19 - .18 * (1 - unfold) + .027 * Math.sin(unfold * Math.PI);
      // Retract and advance the paper in short steps, like a thermal printer.
      const feed = MathUtils.smoothstep(t, .18, .84);
      const length = 1 - .94 * (MathUtils.smoothstep(t, 0, .16) - feed);
      advance?.(length + Math.sin(feed * Math.PI * 32) * .007);
    }
  }
  return { root, machine, moving, dispose, animate, dials, top, bottom };
}

export function TapeDeck({room, knobs, dialTurns, playing, slip, selection, portraitMode, reduced, shown, reveal, onAction}: Props) {
  const model = useMemo(() => build(room, portraitMode), [room, portraitMode]);
  const last = useRef({ selection, slip, playing });
  const elapsed = useRef(1);
  const archive = room === "archive";
  const canvas = useThree(state => state.gl.domElement);
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => () => {
    canvas.style.removeProperty("cursor");
    model.dispose();
  }, [canvas, model]);
  useEffect(() => { invalidate(); }, [selection, playing, dialTurns, model, invalidate]);
  useFrame(({ camera, size }, dt) => {
    if (!shown) return;
    const vcr = archive && !portraitMode;
    const pick = archive ? selection % reels.length : selection;
    if (last.current.selection !== pick || (vcr && playing !== last.current.playing) || (!archive && last.current.slip !== slip)) {
      // Retarget a half-loaded tape at its current depth rather than snapping it back.
      const at = elapsed.current;
      const reverse = MathUtils.mapLinear(at, .46, .73, .3, .05);
      elapsed.current = vcr && at < .73 ? Math.min(at, .3, reverse) : 0;
      last.current.playing = playing;
      last.current.selection = pick;
      last.current.slip = slip;
    }
    const t = elapsed.current = reduced ? 1 : Math.min(elapsed.current + dt, 1);
    const entry = reveal.current;
    const arrival = vcr ? MathUtils.clamp((entry - .37) / .62, 0, 1)
      : archive ? MathUtils.smoothstep(entry, .65, .92) : .17 + .83 * MathUtils.smoothstep(entry, .53, 1);
    model.animate(Math.min(t, arrival), pick, entry, slip, playing);
    if (archive && knobs.current) {
      const { dials, top, bottom } = model;
      dials.forEach((dial, i) => {
        const target = -dialTurns[i] * notch;
        const distance = target - dial.rotation.z;
        dial.rotation.z = reduced || Math.abs(distance) < .003 ? target
          : MathUtils.damp(dial.rotation.z, target, 15, Math.min(dt, .05));
        if (dial.rotation.z !== target) invalidate();
      });
      // Keep native button hit areas centred through the camera's player zoom.
      camera.updateMatrixWorld();
      dials[0].getWorldPosition(top).project(camera);
      dials[1].getWorldPosition(bottom).project(camera);
      const style = knobs.current.style;
      style.setProperty("left", Math.round((1 + top.x) * size.width / 2) + "px");
      style.setProperty("top", Math.round((1 - top.y) * size.height / 2) + "px");
      style.setProperty("width", Math.round((top.y - bottom.y) * size.height / 2) + "px");
      style.setProperty("visibility", entry === 1 ? "visible" : "hidden");
    }
    if (playing && vcr && t < 1) invalidate();
  });

  function hit(event: ThreeEvent<MouseEvent>) {
    return event.object.parent === model.machine || event.object.parent === model.moving ||
      (archive && event.object.parent?.parent === model.machine);
  }

  if (!shown) return null;
  return (
    <primitive object={model.root}
      onPointerMove={(event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        canvas.style.setProperty("cursor", hit(event) ? "pointer" : "");
      }}
      onPointerOut={() => canvas.style.removeProperty("cursor")}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        if (hit(event)) {
          event.stopPropagation();
          if (!archive) return onAction(0);
          const p = model.machine.worldToLocal(event.point.clone());
          // Dial clicks belong to the projected buttons, never the VCR.
          if (p.x > 173 && p.y > 207) return;
          const next = stepTape(selection, 1);
          const previous = stepTape(selection, -1);
          if (p.y < 79) {
            if (p.x < 2) return onAction(previous);
            if (p.x < 58) return onAction(-1);
            if (p.x > 114) return onAction(next);
          }
          onAction(selection);
        }
      }}
    />
  );
}
