"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending, BoxGeometry, Color, ExtrudeGeometry, Float32BufferAttribute, Group, InstancedMesh, MathUtils, Mesh, NormalBlending,
  MeshStandardMaterial, Object3D, Path, type PerspectiveCamera, Shape, Sprite, SpriteMaterial, Vector3,
} from "three";
import { rewindFor, type Meltdown, type MeltdownPhase } from "./meltdown";
import { randomStream, surface } from "./workshop-model";

const { smoothstep, lerp, damp } = MathUtils;
const debrisCount = 90;
const hatRest = .781;
const heroDelay = 1.55;

function puff(core: string, edge: string) {
  return surface(128, 128, c => {
    // Overlapping lobes break up the outline of a plain radial gradient.
    for (const [x, y, r] of [[64, 64, 60], [44, 52, 36], [84, 50, 34], [54, 84, 34], [82, 80, 36]]) {
      const glow = c.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, core);
      glow.addColorStop(.45, edge);
      glow.addColorStop(1, edge.slice(0, 7) + "00");
      c.fillStyle = glow;
      c.fillRect(0, 0, 128, 128);
    }
  });
}

function sunglasses() {
  const root = new Group();
  const dark = new MeshStandardMaterial({ color: "#08080b", roughness: .08, metalness: .75, envMapIntensity: 2.4 });
  // The tint fades from black at the brow to warm smoke at the cheek.
  const tint = new MeshStandardMaterial({ vertexColors: true, roughness: .1, metalness: .55, envMapIntensity: 2.2 });
  const smoke = new Color("#6b4a33"), black = new Color("#050507"), mix = new Color();
  for (const side of [-1, 1]) {
    const lens = new Shape();
    lens.moveTo(-.043, .022);
    lens.quadraticCurveTo(0, .03, .043, .023);
    lens.quadraticCurveTo(.047, -.012, .023, -.027);
    lens.quadraticCurveTo(-.012, -.035, -.034, -.019);
    lens.quadraticCurveTo(-.045, -.004, -.043, .022);
    const shape = new ExtrudeGeometry(lens, { depth: .003, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 3, curveSegments: 14 });
    const points = shape.attributes.position, colors: number[] = [];
    for (let i = 0; i < points.count; i++) mix.lerpColors(smoke, black, smoothstep(points.getY(i), -.034, .012)).toArray(colors, colors.length);
    shape.setAttribute("color", new Float32BufferAttribute(colors, 3));
    const frame = lens.clone();
    frame.holes.push(new Path(lens.getPoints(14).map(p => p.clone().multiplyScalar(.93))));
    const glass = new Group();
    glass.add(new Mesh(shape, tint), new Mesh(new ExtrudeGeometry(frame, { depth: .006, bevelSize: .0014, bevelThickness: .0014, bevelSegments: 3, curveSegments: 14 }), dark));
    glass.scale.x = side;
    glass.position.set(side * .054, 0, 0);
    glass.rotation.y = side * .24;
    // From the hinge back over the ear.
    const hinge = new Vector3(side * .097, .014, -.007), ear = new Vector3(side * .137, .008, -.18);
    const arm = new Mesh(new BoxGeometry(.005, .009, hinge.distanceTo(ear)), dark);
    arm.position.copy(hinge).lerp(ear, .5);
    arm.lookAt(ear);
    root.add(glass, arm);
  }
  const bridge = new Mesh(new BoxGeometry(.034, .008, .01), dark);
  bridge.position.set(0, .017, .01);
  root.add(bridge);
  root.traverse(part => { part.castShadow = true; part.raycast = () => {}; });
  root.visible = false;
  return { root,
    wear(amount: number) {
      const drop = 1 - amount;
      root.visible = amount > .01;
      root.position.set(0, .764 + .55 * drop, .152 + .05 * drop);
      root.rotation.set(-1.5 * drop, 0, 2.4 * drop);
    },
    dispose() { root.traverse(part => { if (part instanceof Mesh) part.geometry.dispose(); }); dark.dispose(); tint.dispose(); } };
}

function pyrotechnics() {
  const random = randomStream();
  const root = new Group();
  const fire = puff("#ffdb9a", "#ff560c70"), smoke = puff("#4a403dd0", "#2b262590");
  const clouds = Array.from({ length: 34 }, (_, i) => {
    const hot = i < 16;
    const sprite = new Sprite(new SpriteMaterial({
      map: hot ? fire : smoke, transparent: true, depthWrite: false, toneMapped: false,
      blending: hot ? AdditiveBlending : NormalBlending,
    }));
    sprite.raycast = () => {};
    root.add(sprite);
    if (hot) sprite.material.color.setScalar(1.3 + 1.5 * random());
    const angle = random() * Math.PI * 2;
    return { sprite, hot, angle, reach: .1 + .42 * random(), rise: random(), size: .28 + .4 * random(), delay: random() * (hot ? .22 : .5), spin: random() - .5 };
  });
  const chips = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ roughness: .55 }), debrisCount);
  chips.frustumCulled = false;
  chips.castShadow = true;
  chips.raycast = () => {};
  const palette = ["#f4ead9", "#f4ead9", "#ffb12e", "#2c2a33", "#3f7bff", "#db2a1c", "#39c072", "#8a6b4d"];
  const pieces = Array.from({ length: debrisCount }, (_, i) => {
    chips.setColorAt(i, new Color(palette[i % palette.length]));
    const paper = i % 8 < 2;
    const angle = random() * Math.PI * 2;
    const speed = .35 + random() * 1.25;
    return {
      paper, spin: new Vector3(random() * 14 - 7, random() * 14 - 7, random() * 14 - 7),
      velocity: new Vector3(Math.cos(angle) * speed, 1.1 + random() * 1.9, Math.sin(angle) * speed * .55 + .25),
      size: paper ? new Vector3(.05, .0012, .068) : new Vector3().setScalar(.007 + random() * .017),
      from: new Vector3((random() - .5) * .7, 0, (random() - .5) * .16),
    };
  });
  root.add(chips);
  root.visible = false;
  const dummy = new Object3D();
  return {
    root,
    // A closed form of elapsed time, so the rewind can run it backwards.
    show(t: number, still: boolean) {
      root.visible = t > 0 && t < 9;
      if (!root.visible) return;
      for (const { sprite, hot, angle, reach, rise, size, delay, spin } of clouds) {
        const age = t - delay;
        const life = hot ? 1.15 : 5.5;
        const p = MathUtils.clamp(age / life, 0, 1);
        sprite.visible = age > 0 && p < 1 && !still;
        const bloom = 1 - (1 - Math.min(1, age / (hot ? .5 : 1.8))) ** 3;
        sprite.position.set(Math.cos(angle) * reach * bloom, .05 + (rise * .42 + Math.max(0, age) * (hot ? .1 : .085)) * bloom, Math.sin(angle) * .09);
        sprite.scale.setScalar(size * (hot ? 1.05 : 1.35) * bloom);
        sprite.material.rotation = spin * t;
        sprite.material.opacity = hot ? (1 - p) ** 1.4 : .62 * smoothstep(p, 0, .08) * (1 - p) ** 1.3;
      }
      pieces.forEach(({ paper, spin, velocity, size, from }, i) => {
        // Paper drags to a flutter, everything else follows gravity.
        const drag = paper ? 1.7 : .35;
        const travel = (1 - Math.exp(-drag * t)) / drag;
        dummy.position.copy(from).addScaledVector(velocity, travel);
        const fall = paper ? .16 * t * t / (1 + .5 * t) * 2 : 1.9 * t * t;
        dummy.position.y -= fall;
        if (paper) dummy.position.x += .035 * Math.sin(3.1 * t + i);
        dummy.rotation.set(spin.x * travel, spin.y * travel, spin.z * travel);
        dummy.scale.copy(size);
        if (still || dummy.position.y < -.6) dummy.scale.setScalar(0);
        dummy.updateMatrix();
        chips.setMatrixAt(i, dummy.matrix);
      });
      chips.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const { sprite } of clouds) sprite.material.dispose();
      fire.dispose();
      smoke.dispose();
      chips.geometry.dispose();
      (chips.material as MeshStandardMaterial).dispose();
      chips.dispose();
    },
  };
}

// Camera, actor and pyrotechnics for the red button. Sits after Host, so the
// hat, soot and glasses are the last word on the pose for this frame.
export function MeltdownStage({ control, phase, reduced }: { control: Meltdown; phase: MeltdownPhase; reduced: boolean }) {
  const blast = useMemo(() => pyrotechnics(), []);
  const shades = useMemo(() => sunglasses(), []);
  const scene = useThree(s => s.scene);
  const invalidate = useThree(s => s.invalidate);
  const punch = useRef(0);
  const target = useRef(new Vector3());
  const soot = useRef(0);
  const cool = useRef(0);
  const stored = useRef({ blast: 0, hero: 0 });
  const live = useRef({ blast: 0, hero: 0 });
  useEffect(() => () => { blast.dispose(); shades.dispose(); }, [blast, shades]);
  useEffect(() => () => { shades.root.removeFromParent(); }, [shades]);
  useEffect(() => {
    invalidate();
    // Demand rendering needs one more frame for the shadow maps to follow.
    const timer = window.setTimeout(() => invalidate(), 60);
    return () => window.clearTimeout(timer);
  }, [phase, invalidate]);

  // Tighten the lens after Workbench has framed the desk.
  useFrame(({ camera: view, clock }, dt) => {
    const camera = view as PerspectiveCamera;
    const active = phase !== "idle";
    const close = phase === "defuse" ? 1 : phase === "saved" ? 1.12 : phase === "armed" ? smoothstep(control.t, .15, 3) * .8 : phase === "boom" ? .3 : phase === "rewind" ? .6 : 0;
    punch.current = reduced ? close : damp(punch.current, close, active ? 3.4 : 8, Math.min(dt, .05));
    const zoom = punch.current;
    if (zoom < .002) return;
    const head = scene.getObjectByName("HeadMount");
    if (!head) return;
    head.getWorldPosition(target.current);
    const { x, y, z } = camera.position;
    camera.position.set(lerp(x, -.02, zoom * .45), y + .05 * zoom, z - .3 * zoom);
    const quaternion = camera.quaternion.clone();
    camera.lookAt(lerp(0, target.current.x + .06, .85), .51, 0);
    camera.quaternion.slerp(quaternion, 1 - Math.min(1, zoom));
    if (!reduced) {
      const t = clock.elapsedTime;
      const kick = phase === "boom" ? .05 * Math.exp(-2.1 * control.t)
        : phase === "saved" ? .018 * Math.exp(-2.6 * Math.max(0, control.t - heroDelay)) * Number(control.t > heroDelay) : 0;
      const hit = .014 * Math.exp(-7 * (performance.now() - control.jolt) / 1000);
      const slam = phase === "armed" ? .012 * (Math.exp(-5 * control.t) + Math.exp(-5 * Math.max(0, control.t - 1.75)) * Number(control.t > 1.75)) : 0;
      const amount = kick + hit + slam;
      camera.position.x += amount * (Math.sin(t * 61) + .6 * Math.sin(t * 97));
      camera.position.y += amount * (Math.sin(t * 73 + 1) + .6 * Math.sin(t * 113));
      camera.rotateZ(amount * 1.4 * Math.sin(t * 47) + (phase === "defuse" ? .028 * Math.sin(t * .7) : 0));
    }
    camera.updateMatrixWorld();
  }, -1.5);

  useFrame((_, dt) => {
    const head = scene.getObjectByName("HeadMount");
    const hat = scene.getObjectByName("BucketHat");
    const face = scene.getObjectByName("Face") as Mesh | undefined;
    const hair = scene.getObjectByName("SweptHair") as Mesh | undefined;
    if (!head || !hat || !face || !hair) return;
    if (shades.root.parent !== head) head.add(shades.root);

    const now = live.current;
    if (phase === "rewind") {
      const left = reduced ? 0 : 1 - Math.min(1, control.t / rewindFor);
      now.blast = Math.min(3.2, stored.current.blast) * left;
      now.hero = Math.min(3.2, stored.current.hero) * left;
    } else {
      now.blast = phase === "boom" ? reduced ? 8 : control.t : 0;
      now.hero = phase === "saved" ? reduced ? 8 : control.t : 0;
      stored.current.blast = now.blast;
      stored.current.hero = now.hero;
    }
    const heroBlast = Math.max(0, now.hero - heroDelay);
    // He walks away from this one. The failed take goes off in his lap.
    if (now.hero) blast.root.position.set(-.02, .36, -.17);
    else blast.root.position.set(.16, .33, .2);
    blast.root.scale.setScalar(now.hero ? 1.45 : 1);
    blast.show(now.hero ? heroBlast : now.blast, reduced);

    // The hat leaves with the shock wave and lands back crooked.
    const t = now.blast;
    const flying = t > 0 && t < 2.35;
    const settle = t >= 2.35 ? Math.exp(-5 * (t - 2.35)) * Math.abs(Math.cos(9 * (t - 2.35))) : 0;
    const height = flying ? 3.1 * t * (2.35 - t) * .72 : .05 * settle;
    const askew = t >= 2.35 ? 1 : 0;
    hat.position.set(flying ? .1 * Math.sin(t * 2) : .02 * askew, hatRest + height - .012 * askew, 0);
    hat.rotation.set(flying ? 7.5 * t : -.06 * askew, flying ? 3 * t : .5 * askew, flying ? 5 * t : (-.2 - .3 * settle) * askew);
    hair.morphTargetInfluences![hair.morphTargetDictionary!.Uncovered] = flying && height > .05 ? 1 : 0;

    const dirty = t > .02 ? 1 : 0;
    soot.current = reduced || phase === "rewind" ? dirty : damp(soot.current, dirty, dirty ? 40 : 6, dt);
    const uniform = (face.material as MeshStandardMaterial).userData.soot as { value: number } | undefined;
    if (uniform) uniform.value = soot.current;

    // The glasses stay on for the rest of the visit. He earned them.
    const wearing = phase === "saved" ? smoothstep(now.hero, .35, .95) : phase === "rewind" ? smoothstep(now.hero, .35, .95) : phase === "idle" && control.hero ? 1 : 0;
    cool.current = reduced || phase === "saved" || phase === "rewind" ? wearing : damp(cool.current, wearing, 7, dt);
    shades.wear(cool.current);
  }, .5);

  return <primitive object={blast.root} />;
}
