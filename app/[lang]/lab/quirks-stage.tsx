"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending, BufferAttribute, CanvasTexture, BufferGeometry, CatmullRomCurve3, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry,
  Points, PointsMaterial, Sprite, SpriteMaterial, TorusGeometry, Vector3,
} from "three";
import { partyFor, type Prop, type Quirks } from "./quirks";
import { insects } from "./insects";
import { Assembly, randomStream, surface, workshopMaterials } from "./workshop-model";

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
  const root = new Group(), swarm = insects(), insect = swarm.make("scarab");
  // Flat against the wall: its back faces the room.
  insect.root.rotation.set(Math.PI / 2, Math.PI, 0);
  insect.root.scale.setScalar(.036);
  root.add(insect.root);
  let stride = 0;
  const path = new CatmullRomCurve3([
    [.215, .625], [.25, .735], [.36, .76], [.43, .705], [.545, .775], [.61, .69], [.555, .56], [.45, .585], [.33, .53],
  ].map(([x, y]) => new Vector3(x, y, -.318)), true, "centripetal");
  const at = new Vector3(), ahead = new Vector3();
  let distance = .12;
  const crawler = {
    root,
    move(t: number, dt: number, scare: number) {
      // Scuttle, stop, look around. Run when somebody gets close.
      const walking = scare < 1.6 ? 5 : smoothstep(Math.sin(t * .74) + .5 * Math.sin(t * 1.9), -.1, .4);
      distance = (distance + dt * walking * .022) % 1;
      path.getPointAt(distance, at);
      path.getPointAt((distance + .006) % 1, ahead);
      root.position.copy(at);
      root.rotation.z = Math.atan2(ahead.y - at.y, ahead.x - at.x) - Math.PI / 2 + (walking < .1 ? .16 * Math.sin(t * 7) : 0);
stride += dt * walking * 13;
      insect.walk(stride, Math.min(1, walking));
    },
    dispose() { insect.dispose(); swarm.dispose(); },
  };
  // A place to sit when nothing moves.
  crawler.move(0, 0, 99);
  return crawler;
}

// The radio scope is picking something up. It alternates between the stray
// signal and an invitation, and the aerial sends out rings.
function beacon(he: boolean) {
  const root = new Group();
  root.position.set(.530, .295, .020);
  root.rotation.y = -.61;
  const canvas = document.createElement("canvas");
  canvas.width = 368;
  canvas.height = 140;
  const c = canvas.getContext("2d")!, map = new CanvasTexture(canvas);
  map.colorSpace = "srgb";
  const glass = new MeshBasicMaterial({ map, toneMapped: false }), panel = new PlaneGeometry(.092, .035);
  const screen = new Mesh(panel, glass);
  screen.position.set(0, .122, .0667);
  screen.raycast = () => {};
  root.add(screen);
  const hoop = new TorusGeometry(1, .035, 8, 40);
  const rings = Array.from({ length: 3 }, () => {
    const ring = new Mesh(hoop, new MeshBasicMaterial({ color: "#ffb03a", transparent: true, depthWrite: false, toneMapped: false }));
    ring.position.set(.029, .207, -.025);
    ring.raycast = () => {};
    root.add(ring);
    return ring;
  });
  let painted = -1;
  function draw(t: number, invite: boolean) {
    c.fillStyle = "#1c1108";
    c.fillRect(0, 0, 368, 140);
    if (invite) {
      c.fillStyle = "#ffb52e";
      c.fillRect(8, 8, 352, 124);
      c.fillStyle = "#231302";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.direction = he ? "rtl" : "ltr";
      c.font = "900 " + (he ? 58 : 62) + "px ui-monospace, Menlo, monospace";
      c.fillText(he ? "כווננו אותי" : "TUNE ME", 184, 74, 330);
    } else {
      c.strokeStyle = "#ffb52e";
      c.shadowColor = "#ff9d1c";
      c.shadowBlur = 12;
      c.lineWidth = 6;
      c.beginPath();
      for (let x = 0; x <= 368; x += 4) c.lineTo(x, 70 + 42 * Math.sin(x / 17 + t * 7) * Math.sin(x / 61 - t * 1.7) + 7 * Math.sin(x * 9.7 + t * 40));
      c.stroke();
      c.shadowBlur = 0;
    }
    map.needsUpdate = true;
  }
  return {
    root,
    move(t: number, reduced: boolean) {
      if (reduced) { if (painted < 0) { painted = 0; draw(0, true); } }
      else if (t - painted > .07 || painted < 0) { painted = t; draw(t, t % 5 > 3.2); }
      rings.forEach((ring, i) => {
        const p = (t * .45 + i / 3) % 1;
        ring.visible = !reduced;
        ring.scale.setScalar(.008 + .05 * p);
        ring.material.opacity = .75 * (1 - p) ** 1.5;
      });
    },
    dispose() { map.dispose(); glass.dispose(); panel.dispose(); hoop.dispose(); rings.forEach(ring => ring.material.dispose()); },
  };
}

// The key to the machine nobody may touch, hanging off his corkboard.
function forbiddenKey(he: boolean) {
  const paints = workshopMaterials(), a = new Assembly(paints), brass = "#dea35a", front: [number, number, number] = [Math.PI / 2, 0, 0];
  a.cylinder([0, 0, 2], 6.4, 3, "#8f1d12", "metal", front); a.ball([0, 0, 6], 5.4, "#d8301c", "silk");
  a.at([0, -3, 6], [0, 0, .1], () => {
    a.add(new TorusGeometry(9, 1.2, 8, 32), [0, -8, 0], "#c9beb0", "metal");
    a.at([-3, -16, 1], [0, 0, -.16], () => {
      a.add(new TorusGeometry(9.5, 2.6, 10, 32), [0, -9, 0], brass, "metal"); a.bar([0, -19, 0], [0, -58, 0], 2.5, brass, "metal");
      for (const [y, w] of [[-47, 11], [-54, 14], [-57, 9]]) a.box([w / 2, y, 0], [w, 3.2, 2.6], brass, .6, "metal"); a.cylinder([0, -21, 0], 4, 3, brass, "metal");
    });
    a.at([13, -15, 3], [0, 0, .2], () => {
      a.box([0, -24, 0], [32, 48, 1.4], "#a61c10", .6, "silk"); a.add(new TorusGeometry(3.4, .9, 8, 20), [0, -5.5, .8], brass, "metal");
      a.label([0, -29, 1], [30, 34], [240, 272], c => {
        c.fillStyle = "#a61c10"; c.fillRect(0, 0, 240, 272); c.fillStyle = "#fff0d6"; c.textAlign = "center"; c.direction = he ? "rtl" : "ltr"; c.font = "900 76px Arial";
        (he ? ["לא", "לגעת"] : ["DON’T", "TOUCH"]).forEach((line, i) => c.fillText(line, 120, 112 + i * 88, 212)); c.strokeStyle = "#fff0d6"; c.lineWidth = 5; c.strokeRect(12, 26, 216, 226);
      });
    });
  });
  const root = new Group(), model = a.build();
  root.add(model);
  root.position.set(.5, .592, -.318);
  return { root, sway(t: number, since: number) { root.rotation.z = .045 * Math.sin(t * 1.7) + (since < 2 ? .4 * Math.sin(t * 9) * Math.exp(-2.4 * since) : 0); }, dispose() { model.children.forEach(part => (part as Mesh).geometry.dispose()); for (const paint of Object.values(paints)) if (typeof paint !== "function") { paint.map?.dispose(); paint.dispose(); } } };
}

export function QuirksStage({ quirks, bubble, shown, reduced, he, onProp, outing }: {
  outing: import("./outing").Outing;
  quirks: Quirks; bubble: RefObject<HTMLDivElement | null>; shown: boolean; reduced: boolean; he: boolean; onProp: (prop: Prop) => void;
}) {
  const air = useMemo(() => atmosphere(), []);
  const bug = useMemo(() => beetle(), []);
  const call = useMemo(() => beacon(he), [he]);
  const charm = useMemo(() => forbiddenKey(he), [he]);
  useEffect(() => () => charm.dispose(), [charm]);
  useEffect(() => () => call.dispose(), [call]);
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
    if (shown) call.move(t, reduced);
    if (!reduced) charm.sway(t, quirks.since("key"));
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
    el.style.setProperty("top", Math.round(MathUtils.clamp((1 - p.y) * size.height / 2 - outing.bar, 78, size.height - outing.bar - 120)) + "px");
  }, .6);

  const target = (prop: Prop) => ({
    onPointerOver: (event: { stopPropagation: () => void }) => {
      event.stopPropagation();
      canvas.style.setProperty("cursor", "pointer");
      if (prop === "bug") quirks.mark("scare");
      if (prop === "key") quirks.mark("key");
    },
    onPointerOut: () => { canvas.style.removeProperty("cursor"); },
    onClick: (event: { stopPropagation: () => void }) => { event.stopPropagation(); onProp(prop); },
  });
  return <group visible={shown}>
    {shown && <>
      {!reduced && <primitive object={air.root} />}
      <primitive object={bug.root} />
      <primitive object={call.root} />
      <primitive object={charm.root} />
      <mesh position={[.506, .557, -.305]} {...target("key")}><boxGeometry args={[.058, .088, .02]} /><meshBasicMaterial visible={false} /></mesh>
      <group ref={anchor}>
        <mesh position={[0, .7, .03]} {...target("head")}><boxGeometry args={[.27, .3, .3]} /><meshBasicMaterial visible={false} /></mesh>
        <mesh position={[0, .915, 0]} {...target("hat")}><boxGeometry args={[.36, .14, .36]} /><meshBasicMaterial visible={false} /></mesh>
      </group>
      <group ref={crawler}><mesh {...target("bug")}><sphereGeometry args={[.021, 8, 6]} /><meshBasicMaterial visible={false} /></mesh></group>
      <mesh position={[.198, .343, .166]} {...target("mug")}><cylinderGeometry args={[.047, .042, .09, 10]} /><meshBasicMaterial visible={false} /></mesh>
    </>}
  </group>;
}
