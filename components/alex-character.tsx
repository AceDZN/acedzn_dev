"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { AnimationMixer, MathUtils, Mesh, Vector3, type AnimationAction, type AnimationClip, type Object3D } from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

import { bindWardrobe } from "./alex-wardrobe";
import { defaultOutfit, type Outfit } from "./alex-outfits";

export const moods = ["Rest", "Smile", "Curious", "Scared"] as const;
export const speech = ["AA", "EE", "OH", "OO", "FV", "MBP"] as const;
export const originalPoses = ["Folded", "Idle", "Wave"] as const;
export const poses = [...originalPoses, "Walking", "Sitting"] as const;
export const hats = ["Bucket", "None"] as const;

export type AlexProps = {
  previousRig?: boolean;
  outfit?: Outfit;
  expression: (typeof moods)[number] | (typeof speech)[number];
  strength: number;
  hat: (typeof hats)[number];
  pose: (typeof poses)[number];
  paused?: boolean;
  blink?: number;
  shirtArt?: (canvas: HTMLCanvasElement) => void;
  /** Optional procedural motion applied after the animation mixer. */
  onPose?: (model: Object3D, dt: number) => void;
};

function bindCharacter(scene: Object3D, previousRig: boolean, shirtArt: AlexProps["shirtArt"]) {
  const model = clone(scene);
  const bucket = model.getObjectByName("BucketHat")!;
  const hair = model.getObjectByName("SweptHair") as Mesh;
  const channels: { weights: number[]; name: string; index: number; eye: boolean; amount: number }[] = [];
  model.traverse((part) => {
    if (!(part instanceof Mesh) || part === hair) return;
    // Wrist travel exceeds the small bracelet's bind-pose bounding sphere.
    if (part.name === "Bracelet" || part.name === "WavingHand" || part.name === "Laces") part.frustumCulled = false;
    for (const [name, index] of Object.entries(part.morphTargetDictionary ?? {})) {
      channels.push({
        weights: part.morphTargetInfluences!,
        amount: part.morphTargetInfluences![index],
        name,
        index,
        eye: part.name === "Eyes" || part.name === "Eyelids",
      });
    }
  });
  // The folded pose stacks the right hand over the left. Separate the
  // palms in an arc as they pass one another during the crossfade.
  const shoulders = previousRig ? [] : ["Right", "Left"].map((side) => {
    const bone = model.getObjectByName("mixamorig" + side + "Shoulder")!;
    const rest = bone.quaternion.clone();
    const axis = new Vector3(1, 0, 0).applyQuaternion(bone.getWorldQuaternion(rest.clone()).invert());
    return { bone, rest, axis, angle: side === "Right" ? -.25 : .17 };
  });
  return {
    model,
    unfold(weight: number) {
      const lift = weight > .5 && weight < 1 ? Math.sin(2 * Math.PI * (1 - weight)) : 0;
      for (const { bone, rest, axis, angle } of shoulders) {
        bone.quaternion.copy(rest);
        if (lift) bone.rotateOnAxis(axis, angle * lift);
      }
    },
    wardrobe: previousRig ? null : bindWardrobe(model, shirtArt),
    dress(hat: AlexProps["hat"]) {
      bucket.visible = hat === "Bucket";
      hair.visible = !previousRig || hat === "None";
      hair.morphTargetInfluences![hair.morphTargetDictionary!.Uncovered] = hat === "None" ? 1 : 0;
    },
    animate(expression: AlexProps["expression"], strength: number, blink: number, dt: number) {
      for (const channel of channels) {
        const { weights, name, index, eye } = channel;
        if (name.startsWith("Blink")) {
          weights[index] = blink;
        } else {
          const target = name === expression ? strength : 0;
          channel.amount = MathUtils.damp(channel.amount, target, 19, dt);
          // The eyelids and pupils share the same aperture during a blink.
          weights[index] = channel.amount * (eye ? 1 - blink : 1);
        }
      }
    },
  };
}

function bindMotion(
  rig: ReturnType<typeof bindCharacter>,
  mixer: AnimationMixer,
  actions: Record<string, AnimationAction>,
  previousRig: boolean,
) {
  let current: AnimationAction | undefined;
  let readyAt = 0;
  return {
    update(pose: AlexProps["pose"], paused: boolean, delta: number) {
      const target = actions[pose] ?? actions.Idle;
      if (!current || (paused && current !== target)) {
        mixer.stopAllAction();
        current = target.reset().play();
        if (paused) current.time = current.getClip().duration / 2;
        readyAt = 0;
      } else if (!paused && current !== target && mixer.time >= readyAt) {
        // Cross the wrists only on the way to or from relaxed arms.
        const crossing = !previousRig && (current === actions.Folded || target === actions.Folded);
        const next = crossing && current !== actions.Idle ? actions.Idle : target;
        const duration = [current, next].includes(actions.Sitting) ? .52 : crossing ? .45 : .32;
        next.reset().play().crossFadeFrom(current, duration, false);
        current = next;
        readyAt = mixer.time + duration;
      }
      mixer.update(paused ? 0 : delta);
      rig.unfold(actions.Folded?.isRunning() ? actions.Folded.getEffectiveWeight() : 0);
    },
    stop() {
      mixer.stopAllAction();
      current = undefined;
    },
  };
}

export const originalRig = "/Alex-figurine/alex-original-rig.glb";

export function AlexCharacter(props: AlexProps) {
  const asset = useGLTF(props.previousRig ? "/Alex-figurine/alex-dynamic.glb" : originalRig);
  return <AlexRig {...props} asset={asset} />;
}

type RigProps = AlexProps & { priority?: number; eyelids?: () => number; asset: { scene: Object3D; animations: AnimationClip[] } };

export function AlexRig({ asset, eyelids, previousRig = false, outfit = defaultOutfit, expression, strength, pose, hat, paused, blink, onPose, shirtArt, priority = 0 }: RigProps) {
  const { scene, animations } = asset;
  const rig = useMemo(() => bindCharacter(scene, previousRig, shirtArt), [scene, previousRig, shirtArt]);
  const mixer = useMemo(() => new AnimationMixer(rig.model), [rig]);
  const actions = useMemo(() => Object.fromEntries(
    animations.map((clip) => [clip.name, mixer.clipAction(clip)]),
  ), [animations, mixer]);
  const motion = useMemo(() => bindMotion(rig, mixer, actions, previousRig), [actions, mixer, rig, previousRig]);
  const time = useRef(0);
  const triggered = useRef(-1);

  const invalidate = useThree(state => state.invalidate);
  useLayoutEffect(() => {
    rig.wardrobe?.change(outfit, invalidate);
  }, [rig, outfit, invalidate]);

  useLayoutEffect(() => () => rig.wardrobe?.dispose(), [rig]);

  useLayoutEffect(() => {
    rig.dress(hat);
  }, [rig, hat]);

  useLayoutEffect(() => () => motion.stop(), [motion]);

  useLayoutEffect(() => {
    if (blink) triggered.current = time.current;
  }, [blink]);

  useFrame((_, dt) => {
    motion.update(pose, !!paused, dt);
    time.current += dt;
    const elapsed = time.current - triggered.current;
    const cycle = paused ? 1 : (time.current + 1.6) % 4.7;
    const t = Math.min(elapsed, cycle);
    const closed = MathUtils.smoothstep(t, 0, 0.08) * (1 - MathUtils.smoothstep(t, 0.105, 0.22));
    rig.animate(expression, strength, Math.max(closed, eyelids?.() ?? 0), dt);
    onPose?.(rig.model, dt);
  }, priority);

  return <primitive object={rig.model} />;
}
