"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BoxGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, MathUtils, Mesh, MeshStandardMaterial, type BufferGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { duration } from "./incident-timing";

// All dimensions are millimetres in the console's local frame. The top of
// the metal casing is at 269 mm. Leave the last 65 mm free for the aerial.
const codes = ["404", "CORS", "NaN", "403", "BUG", "500"];
const slot = (i: number) => -195 + 60 * i;
const smooth = MathUtils.smoothstep;
const mint = new Color("#00c778");
const vermilion = new Color("#eb4224");

export function Incident({ team }: { team: boolean }) {
  const start = useRef<number | null>(null);
  const time = useRef(0);
  useFrame(({ clock }) => {
    start.current ??= clock.elapsedTime;
    time.current = clock.elapsedTime - start.current;
  }, -1);
  return (
    <group position={[-.027, .576, .021]} rotation-y={-.225} scale={.001}>
      {codes.map((label, i) => <Keycap key={label} {...{ time, team, i, label }} />)}
      {(team ? [[0, 1], [2], [3], [5, 4]] : [[0, 1, 2, 3, 4, 5]]).map((slots, i) => (
        <Driver key={i} {...{ time, team, i, slots }} />
      ))}
    </group>
  );
}

type Clock = { time: { current: number }; team: boolean; i: number };
function Keycap({ time, team, i, label }: Clock & { label: string }) {
  const root = useRef<Group>(null);
  const resin = useRef<MeshStandardMaterial>(null);
  const error = useRef<Mesh>(null);
  const glints = useRef<Group>(null);
  const check = useRef<Mesh>(null);
  const letters = useMemo(() => legend(label), [label]);
  const tick = useMemo(() => legend("✓"), []);
  const cap = useMemo(() => new RoundedBoxGeometry(54, 50, 49, 2, 6), []);
  useEffect(() => () => {
    cap.dispose();
    letters.dispose();
    tick.dispose();
  }, [cap, letters, tick]);

  useFrame(() => {
    const key = root.current!;
    const flight = time.current - i * .08;
    const repaired = time.current - hit(team, i);
    const scale = 1 - smooth(time.current, duration(team) / 1000 - .8 + .055 * i, duration(team) / 1000 - .37 + .055 * i);
    key.visible = flight > 0 && scale > .001;
    if (!key.visible) return;
    const height = fall(flight);
    const rock = (i % 2 ? -1 : 1) * Math.min(1, height / 330);
    const pitch = .65 * rock, roll = 1.1 * rock;
    key.rotation.set(pitch, .07 + .38 * rock, roll, "YXZ");
    // Support distance of a box swept with a 6 mm fillet.
    const radius = 6 + Math.cos(pitch) * (21 * Math.abs(Math.sin(roll)) + 19 * Math.cos(roll)) + 18.5 * Math.abs(Math.sin(pitch));
    key.position.set(slot(i), height + radius * scale, 6 + 17 * rock);
    key.scale.setScalar(scale);
    resin.current!.color.copy(vermilion).lerp(mint, smooth(repaired, -.03, .08));
    error.current!.visible = repaired < 0;
    check.current!.visible = repaired >= 0;
    glints.current!.visible = repaired > 0 && repaired < .36;
    if (glints.current!.visible) {
      const p = repaired / .36;
      const size = Math.sin(Math.PI * p);
      glints.current!.children.forEach((ray, index) => {
        const side = index ? 1 : -1;
        ray.position.set(side * (14 + 26 * p), 26 + 38 * p - 12 * p * p, 8);
        ray.scale.setScalar(size);
      });
    }
  });
  return (
    <group ref={root}>
      <mesh geometry={cap} castShadow receiveShadow>
        <meshStandardMaterial ref={resin} roughness={.3} />
      </mesh>
      <group ref={glints}>
        {[-1, 1].map(side => (
          <mesh key={side} rotation-z={-side * .85}>
            <boxGeometry args={[4, 14, 4]} />
            <meshBasicMaterial color="#ffe80a" />
          </mesh>
        ))}
      </group>
      <mesh ref={error} geometry={letters}><meshStandardMaterial color="#fff9e7" /></mesh>
      <mesh ref={check} geometry={tick}><meshStandardMaterial color="#fff9e7" /></mesh>
    </group>
  );
}

function hit(team: boolean, i: number) {
  return team ? [1.64, 2.68, 1.79, 1.88, 2.82, 2.01][i] : 1.45 + .65 * i;
}

// Free fall, then three increasingly short ballistic rebounds. Their
// shared gravity keeps the velocity continuous between impacts at any fps.
function fall(t: number) {
  const g = 2100;
  if (t < .48) return g * (.48 ** 2 - t * t);
  t -= .48;
  for (const span of [.36, .15, .06]) {
    if (t < span) return g * t * (span - t);
    t -= span;
  }
  return 0;
}

function Driver({ time, i, slots, team }: Clock & { slots: number[] }) {
  const driver = useRef<Mesh>(null);
  const geometry = useMemo(() => tool(i), [i]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(() => {
    const t = time.current;
    const first = hit(team, slots[0]);
    const last = hit(team, slots[slots.length - 1]);
    driver.current!.visible = t > first - .62 && t < last + .69;
    if (!driver.current!.visible) return;
    let x = slot(slots[0]);
    let lift = 450 * (1 - smooth(t, first - .62, first - .09));
    for (let j = 1; j < slots.length; j++) {
      const turn = smooth(t, hit(team, slots[j - 1]) + .09, hit(team, slots[j]) - .1);
      lift += 62 * Math.sin(Math.PI * turn);
      x += (slot(slots[j]) - slot(slots[j - 1])) * turn;
    }
    lift += 460 * smooth(t, last + .1, last + .69);
    driver.current!.position.set(x, 50 + lift, 6);
    driver.current!.rotation.set(.08, t * 17, .2 * Math.sin(t * 5 + i) * Math.min(1, lift / 60), "ZXY");
  });
  return <mesh ref={driver} geometry={geometry} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.31} metalness={.35} /></mesh>;
}

// A five-row bit font gives the raised legends crisp silhouettes even
// at 40 pixels wide. Each contiguous run is one strip of ivory plastic.
const glyphs: Record<string, number[]> = {
  "0": [7,5,5,5,7], "3": [7,1,7,1,7], "4": [5,5,7,1,1], "5": [7,4,7,1,7],
  C: [7,4,4,4,7], O: [7,5,5,5,7], R: [6,5,6,5,5], S: [7,4,7,1,7],
  N: [5,5,5,5,5], a: [0,6,1,5,7], B: [6,5,6,5,6], U: [5,5,5,5,7], G: [7,4,5,5,7],
};

function legend(text: string) {
  if (text === "✓") return mergeGeometries([
    new BoxGeometry(17, 6, 2).rotateZ(-.8).translate(-8, -3, 25),
    new BoxGeometry(29, 6, 2).rotateZ(.83).translate(5, 1, 25),
  ]);
  const strokes: BufferGeometry[] = [];
  const width = 43 / (text.length * 4 - 1);
  [...text].forEach((char, i) => {
    if (char === "a") {
      strokes.push(new BoxGeometry(9, 3, 2.1).translate(0, -2, 25));
    }
    if (char === "N") {
      strokes.push(new BoxGeometry(3, 16, 2.1).rotateZ(.44).translate((4 * i + 1.5) * width - 21.5, 0, 25));
    }
    glyphs[char].forEach((row, y) => {
      for (let x = 0; x < 3; x++) {
        if (!(row & (4 >> x))) continue;
        const left = x;
        while (row & (2 >> x)) x++;
        const run = x - left + 1;
        const cx = (4 * i + left + run / 2) * width - 21.5;
        strokes.push(new BoxGeometry(width * run, 4, 2.1).translate(cx, 4 * (2 - y), 25));
      }
    });
  });
  return mergeGeometries(strokes);
}

function tool(index: number) {
  const pieces: BufferGeometry[] = [];
  function add(part: BufferGeometry, hex: string) {
    const color = new Color(hex);
    const n = part.getAttribute("position").count;
    const attr = new Float32BufferAttribute(new Float32Array(n * 3), 3);
    for (let i = 0; i < n; i++) attr.setXYZ(i, color.r, color.g, color.b);
    part.setAttribute("color", attr);
    pieces.push(part);
  }
  const paint = ["#ffbb1f", "#00cebd", "#9667fc", "#50abff"][index];
  add(new CylinderGeometry(4, 2, 34, 12).translate(0, 17, 0), "#d1c9bd");
  add(new CylinderGeometry(10, 6, 11, 16).translate(0, 35, 0), "#221e20");
  add(new CylinderGeometry(14, 14, 6, 16).translate(0, 41, 0), paint);
  add(new CylinderGeometry(13, 10, 46, 16).translate(0, 67, 0), "#30252c");
  for (let i = 0; i < 7; i++) {
    add(new CylinderGeometry(2.5, 2.5, 33, 8).translate(11, 69, 0).rotateY(i * Math.PI * 2 / 7), paint);
  }
  add(new CylinderGeometry(12, 14, 8, 16).translate(0, 92, 0), paint);
  return mergeGeometries(pieces);
}
