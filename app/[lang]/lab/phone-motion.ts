import { type RefObject, useLayoutEffect, useRef } from "react";
import styles from "./lab.module.css";
import { views } from "./rooms";

type Portrait = {
  scene: number;
  panel: HTMLElement | null;
  image: string;
  position: string;
  top: number;
  height: number;
};

// Each sheet follows the bone rig and camera from the lower scene index
// to the higher one. Both directions share the same 20 rendered frames.
const columns = 5, rows = 4, count = columns * rows;
const duration = 860;
function sequence(reverse: boolean) {
  return Array.from({ length: count + 1 }, (_, step) => {
    const frame = Math.min(step, count - 1);
    const i = reverse ? count - 1 - frame : frame;
    return {
      transform: `translate3d(${-(i % columns) * 100 / columns}%, ${-Math.floor(i / columns) * 100 / rows}%, 0)`,
      easing: "steps(1, end)",
      offset: step / count,
    };
  });
}
const forwards = sequence(false), backwards = sequence(true);

async function decode(url: string, priority: "auto" | "high" = "auto") {
  const image = new Image();
  image.fetchPriority = priority;
  image.src = url;
  await image.decode();
  return image;
}

function sheetPath(a: number, b: number, evening: boolean) {
  const pair = `${Math.min(a, b)}${Math.max(a, b)}`;
  return `/lab/motion/${evening ? "night/" : ""}${pair}.webp`;
}

export function usePhoneMotion(
  root: RefObject<HTMLElement | null>, enabled: boolean, scene: number,
  imageBase: string, evening: boolean, reduced: boolean,
) {
  const last = useRef<Portrait | null>(null);
  useLayoutEffect(() => {
    const layer = root.current?.querySelector<HTMLElement>("." + styles.previous);
    const visual = layer?.parentElement;
    const strip = layer?.firstElementChild as HTMLElement | null;
    if (!enabled || !layer || !strip || !visual) {
      last.current = null;
      return;
    }
    const stage = visual.parentElement!;
    const style = getComputedStyle(visual);
    const from = last.current;
    const to = {
      panel: stage.querySelector<HTMLElement>(":scope > :is(article,section):not([inert])"),
      scene, image: style.backgroundImage, position: style.backgroundPosition,
      top: visual.offsetTop, height: visual.offsetHeight,
    };
    // Keep the measured About intro height current after fonts or rotation.
    const observer = new ResizeObserver(() => {
      to.top = visual.offsetTop;
      to.height = visual.offsetHeight;
    });
    observer.observe(visual);
    last.current = to;
    if (!from || from.image === to.image || reduced) return () => observer.disconnect();

    let done = false;
    let timer: number;
    let clip: Animation | undefined;
    const layout: Animation[] = [];
    let outgoing: HTMLElement | undefined;
    const finish = () => {
      done = true;
      window.clearTimeout(timer);
      clip?.cancel();
      for (const a of layout) a.cancel();
      outgoing?.remove();
      strip.replaceChildren();
      layer.style.backgroundImage = "";
      layer.style.opacity = "";
      visual.inert = false;
    };
    layer.style.backgroundImage = from.image;
    layer.style.backgroundPosition = from.position;
    layer.style.opacity = "1";
    visual.inert = true;
    // Keep the previous frame while decoding. Neither a failed download
    // nor an interrupted gesture should lock the new scene's hit targets.
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    // The arcade is in the other corner of the room, so it dissolves instead.
    const corner = views.indexOf("arcade"), dissolve = from.scene === corner || scene === corner;
    const url = from.scene !== scene && !saveData && !dissolve ? sheetPath(from.scene, scene, evening) : null;
    const motion = url && decode(url, "high");
    const still = decode(`${imageBase}.webp`);
    if (!motion) {
      timer = window.setTimeout(finish, 650);
      const reveal = () => {
        if (done) return;
        if (!dissolve || from.scene === scene) return finish();
        window.clearTimeout(timer);
        const fade = layer.animate([{ opacity: 1 }, { opacity: 0 }], { id: "lab-phone", duration: 380, easing: "ease-in-out", fill: "both" });
        layout.push(fade);
        fade.onfinish = finish;
      };
      still.then(reveal, reveal);
    } else {
      const reverse = from.scene > scene;
      // About places the portrait below the intro. Follow the actual layout
      // displacement while the lens changes from portrait to landscape.
      const start = `translateY(${from.top - to.top}px) scaleY(${from.height / to.height})`;
      const timing = { id: "lab-phone", duration, easing: "cubic-bezier(.42,0,.3,1)", fill: "both" } as const;
      layout.push(visual.animate([{ transform: start }, { transform: "none" }], timing));
      // Keep the old copy in frame until the camera moves. Only the
      // destination owns live controls, IDs, media and form fields.
      if (from.panel && !from.panel.isConnected && (from.scene === 0 || scene !== 0)) {
        outgoing = from.panel.cloneNode(true) as HTMLElement;
        outgoing.inert = true;
        outgoing.setAttribute("aria-hidden", "true");
        outgoing.classList.add(styles.departing);
        outgoing.querySelectorAll("form,iframe,video,audio,dialog").forEach(el => el.remove());
        outgoing.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
        if (from.scene !== 0) outgoing.style.top = from.height + "px";
        stage.append(outgoing);
        const depart = outgoing.animate([
          { transform: "none", opacity: 1 },
          { transform: `translateY(${from.scene === 0 ? -from.top : -10}px)`, opacity: 0 },
        ], from.scene === 0 ? timing : { ...timing, duration: 235, easing: "ease-in" });
        depart.onfinish = () => outgoing?.remove();
        layout.push(depart);
      }
      if (from.top !== to.top) {
        const below = stage.querySelector(`:scope > :is(article,section,.${styles.switches}):not(.${styles.intro})`);
        const dy = from.top + from.height - to.top - to.height;
        if (below) layout.push(below.animate([{ translate: `0 ${dy}px` }, { translate: "none" }], timing));
      }
      // Let the copy and layout respond to the tap even on a cold connection.
      const panel = to.panel;
      if (panel) {
        layout.push(panel.animate([
          { opacity: 0, transform: "translateY(10px)" },
          { opacity: 1, transform: "none" },
        ], { id: "lab-phone", duration: 350, delay: scene === 0 || from.scene === 0 ? 0 : 175,
          easing: "cubic-bezier(.25,.65,.22,1)", fill: "backwards" }));
      }
      // A slow high-resolution still must never block the rig. Hold its
      // final pose if the still is catching up. Bound stalled requests so
      // equipment controls always recover, even if the browser goes offline.
      let posterReady = false;
      let landed = false;
      const settle = () => {
        if (done) return;
        landed = true;
        visual.inert = false;
        if (posterReady) finish();
      };
      const reveal = () => {
        posterReady = true;
        if (landed && !done) finish();
      };
      still.then(reveal, reveal);
      timer = window.setTimeout(finish, 5000);
      motion.then(image => {
        if (done) return;
        window.clearTimeout(timer);
        // Use the decoded image itself. Setting a CSS URL here can cause
        // WebKit to request the whole sheet a second time on a cold load.
        strip.append(image);
        clip = strip.animate(reverse ? backwards : forwards, { id: "lab-motion", duration, fill: "both" });
        clip.onfinish = settle;
        timer = window.setTimeout(finish, duration + 1500);
      }).catch(settle);
    }
    return () => {
      observer.disconnect();
      if (!done && (!clip || Number(clip.currentTime) < duration / 2)) last.current = from;
      finish();
    };
  }, [root, enabled, scene, imageBase, evening, reduced]);
}
