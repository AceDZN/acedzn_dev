"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CatmullRomCurve3, CylinderGeometry, Group, MathUtils, Mesh, MeshStandardMaterial,
  Points, PointsMaterial, SphereGeometry, Sprite, SpriteMaterial, Vector3,
} from "three";
import { partyFor, type Prop, type Quirks } from "./quirks";
import { randomStream, surface } from "./workshop-model";

const { damp, smoothstep } = MathUtils;

function atmosphere() {
  const root = new Group();
  const wisp = surface(64, 64, c => {
    const glow = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, "#ffffffb0");
    glow.addColorStop(.5, "#ffffff38");
    glow.addColorStop(1, "#ffffff00");
    c.fillStyle = glow;
    c.fillRect(0, 0, 64, 64);
  });
  const steam = Array.from({ length: 6 }, () => {
    const sprite = new Sprite(new SpriteMaterial({ map: wisp, transparent: true, depthWrite: false, color: "#fff3e4" }));
    sprite.raycast = () => {};
    root.add(sprite);
    return sprite;
  });
  // Dust in the window light. Each mote drifts on its own slow loop.
  const random = randomStream();
  const seeds = Array.from({ length: 46 }, () => [random() * 1.5 - .75, .36 + random() * .6, random() * .5 - .12, random() * 6.28]);
  const positions = new BufferAttribute(new Float32Array(seeds.length * 3), 3);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", positions);
  const motes = new Points(geometry, new PointsMaterial({
    map: wisp, size: .0085, transparent: true, opacity: .42, depthWrite: false, blending: AdditiveBlending, color: "#ffe2ae",
  }));
  motes.frustumCulled = false;
  motes.raycast = () => {};
  root.add(motes);
  return {
    root,
    move(t: number, sip: number) {
      const extra = Math.exp(-sip * .9);
      steam.forEach((sprite, i) => {
        const p = (t * .19 + i / steam.length) % 1;
        sprite.position.set(.193 + .011 * Math.sin(t * 1.3 + i * 2 + p * 5) * (.3 + p), .392 + p * (.1 + .05 * extra), .164);
        sprite.scale.setScalar(.026 + .05 * p);
        sprite.material.opacity = (.2 + .4 * extra) * smoothstep(p, 0, .2) * (1 - smoothstep(p, .45, 1));
      });
      seeds.forEach(([x, y, z, phase], i) => positions.setXYZ(i,
        x + .05 * Math.sin(t * .13 + phase), y + .04 * Math.sin(t * .17 + phase * 2), z + .03 * Math.cos(t * .11 + phase)));
      positions.needsUpdate = true;
    },
    dispose() {
      steam.forEach(sprite => sprite.material.dispose());
      wisp.dispose();
      geometry.dispose();
      (motes.material as PointsMaterial).dispose();
    },
  };
}

function beetle() {
  const root = new Group();
  const shell = new MeshStandardMaterial({ color: "#12b981", roughness: .22, metalness: .45 });
  const dark = new MeshStandardMaterial({ color: "#14161c", roughness: .5 });
  const dome = new SphereGeometry(1, 20, 14), leg = new CylinderGeometry(.09, .06, 1.25, 6);
  const add = (material: MeshStandardMaterial, position: [number, number, number], scale: [number, number, number]) => {
    const part = new Mesh(dome, material);
    part.position.set(...position);
    part.scale.set(...scale);
    root.add(part);
  };
  // Built flat against the wall: +Y is forward, +Z is away from the board.
  add(shell, [-.42, -.2, .2], [.52, 1.12, .62]);
  add(shell, [.42, -.2, .2], [.52, 1.12, .62]);
  add(dark, [0, 1.02, .16], [.52, .42, .38]);
  add(dark, [0, -.1, .1], [.7, 1.1, .3]);
  for (const x of [-.4, .4]) add(dark, [x, .25, .72], [.17, .2, .12]);
  for (const x of [-.42, .42]) add(dark, [x, -.6, .7], [.15, .18, .12]);
  const legs = [-1, 1].flatMap(side => [-.75, 0, .75].map(y => {
    const pivot = new Group();
    const part = new Mesh(leg, dark);
    part.position.x = side * 1.1;
    part.rotation.z = Math.PI / 2 + side * .25;
    pivot.position.set(0, y - .1, .05);
    pivot.add(part);
    root.add(pivot);
    return pivot;
  }));
  root.traverse(part => { part.castShadow = true; });
  root.scale.setScalar(.0088);
  const path = new CatmullRomCurve3([
    [.215, .625], [.25, .735], [.36, .76], [.43, .705], [.545, .775], [.61, .69], [.555, .56], [.45, .585], [.33, .53],
  ].map(([x, y]) => new Vector3(x, y, -.318)), true, "centripetal");
  const at = new Vector3(), ahead = new Vector3();
  let distance = .12;
  return {
    root,
    move(t: number, dt: number, scare: number) {
      // Scuttle, stop, look around. Run when somebody gets close.
      const walking = scare < 1.6 ? 5 : smoothstep(Math.sin(t * .74) + .5 * Math.sin(t * 1.9), -.1, .4);
      distance = (distance + dt * walking * .022) % 1;
      path.getPointAt(distance, at);
      path.getPointAt((distance + .006) % 1, ahead);
      root.position.copy(at);
      root.rotation.z = Math.atan2(ahead.y - at.y, ahead.x - at.x) - Math.PI / 2 + (walking < .1 ? .16 * Math.sin(t * 7) : 0);
      legs.forEach((pivot, i) => { pivot.rotation.z = .34 * Math.min(1, walking) * Math.sin(t * (walking > 1 ? 44 : 23) + i * 2.1); });
    },
    dispose() { dome.dispose(); leg.dispose(); shell.dispose(); dark.dispose(); },
  };
}

export function QuirksStage({ quirks, bubble, shown, reduced, onProp }: {
  quirks: Quirks; bubble: RefObject<HTMLDivElement | null>; shown: boolean; reduced: boolean; onProp: (prop: Prop) => void;
}) {
  const air = useMemo(() => atmosphere(), []);
  const bug = useMemo(() => beetle(), []);
  const scene = useThree(state => state.scene);
  const canvas = useThree(state => state.gl.domElement);
  const anchor = useRef<Group>(null);
  const crawler = useRef<Group>(null);
  const point = useRef(new Vector3());
  useEffect(() => () => { air.dispose(); bug.dispose(); }, [air, bug]);
  useEffect(() => () => { canvas.style.removeProperty("cursor"); }, [canvas, shown]);

  useFrame(({ clock, camera, size }, delta) => {
    const dt = Math.min(delta, .05), t = clock.elapsedTime;
    quirks.settle(reduced ? 0 : damp(quirks.sleep, Number(quirks.napping), quirks.napping ? 1.4 : 11, dt));
    const head = scene.getObjectByName("mixamorigHead"), mount = scene.getObjectByName("HeadMount"), hat = scene.getObjectByName("BucketHat");
    if (!head || !mount || !hat) return;
    if (!reduced) {
      const nap = quirks.sleep;
      const poke = quirks.since("poke"), sip = quirks.since("sip"), party = quirks.since("party");
      const flinch = poke < .8 ? Math.sin(poke * 24) * Math.exp(-6 * poke) : 0;
      const nod = nap * (.2 + .035 * Math.sin(t * 1.25)) + (sip < 1 ? .1 * Math.sin(Math.PI * sip) : 0);
      const groove = party < partyFor ? smoothstep(party, 0, .4) * (1 - smoothstep(party, partyFor - .6, partyFor)) : 0;
      if (nod || groove || flinch) {
        head.rotateX(nod + groove * .07 * Math.abs(Math.sin(t * Math.PI * 2)));
        head.rotateZ(.13 * flinch + groove * .1 * Math.sin(t * Math.PI * 2));
      }
      // Up, one full turn, and back on with a bounce.
      const tip = quirks.since("hat");
      if (tip < 1.25) {
        const air = Math.min(1, tip / .85);
        hat.position.y += .2 * 4 * air * (1 - air) + (tip > .85 ? .022 * Math.sin((tip - .85) * 18) * Math.exp(-9 * (tip - .85)) : 0);
        hat.rotation.y += Math.PI * 2 * smoothstep(air, 0, 1);
        hat.rotation.z += .35 * Math.sin(Math.PI * air);
        const hair = scene.getObjectByName("SweptHair") as Mesh | undefined;
        if (hair && air > .06 && air < .94) hair.morphTargetInfluences![hair.morphTargetDictionary!.Uncovered] = 1;
      }
      air.move(t, sip);
      bug.move(t, dt, quirks.since("scare"));
    }
    mount.updateWorldMatrix(true, false);
    if (anchor.current) mount.matrixWorld.decompose(anchor.current.position, anchor.current.quaternion, anchor.current.scale);
    crawler.current?.position.copy(bug.root.position);
    const el = bubble.current;
    if (!el) return;
    // Beside the brim, on the side with more room.
    const p = point.current.set(.22, .92, 0).applyMatrix4(mount.matrixWorld).project(camera);
    el.style.setProperty("left", Math.round(MathUtils.clamp((1 + p.x) * size.width / 2, 20, size.width - 270)) + "px");
    el.style.setProperty("top", Math.round(MathUtils.clamp((1 - p.y) * size.height / 2, 78, size.height - 120)) + "px");
  }, .6);

  const target = (prop: Prop) => ({
    onPointerOver: (event: { stopPropagation: () => void }) => {
      event.stopPropagation();
      canvas.style.setProperty("cursor", "pointer");
      if (prop === "bug") quirks.mark("scare");
    },
    onPointerOut: () => { canvas.style.removeProperty("cursor"); },
    onClick: (event: { stopPropagation: () => void }) => { event.stopPropagation(); onProp(prop); },
  });
  return <group visible={shown}>
    {shown && <>
      {!reduced && <primitive object={air.root} />}
      <primitive object={bug.root} />
      <group ref={anchor}>
        <mesh position={[0, .7, .03]} {...target("head")}><boxGeometry args={[.27, .3, .3]} /><meshBasicMaterial visible={false} /></mesh>
        <mesh position={[0, .915, 0]} {...target("hat")}><boxGeometry args={[.36, .14, .36]} /><meshBasicMaterial visible={false} /></mesh>
      </group>
      <group ref={crawler}><mesh {...target("bug")}><sphereGeometry args={[.021, 8, 6]} /><meshBasicMaterial visible={false} /></mesh></group>
      <mesh position={[.198, .343, .166]} {...target("mug")}><cylinderGeometry args={[.047, .042, .09, 10]} /><meshBasicMaterial visible={false} /></mesh>
    </>}
  </group>;
}
