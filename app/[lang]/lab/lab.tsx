"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cartridges, employers, hasCartridge, href, notes, portfolioPaths } from "./paths";
import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Download, FlaskConical, Menu, Moon, Radio, Square, Sun, Volume2, VolumeX, X } from "lucide-react";
import { Component, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { playSound } from "./sound";
import { Dream } from "./dream";
import dreamStyle from "./dream.module.css";
import { MusicRadio, stationName } from "./music-radio";
import { ProjectPanel } from "./projects";
import { Catalogue, ProjectStory, projectRoot, type LabProject } from "./catalogue";
import { duration } from "./incident-timing";
import { Workbook } from "./workbook";
import type { Cv } from "@/lib/cv";
import { projects as projectTapes, reels } from "./reels";
import { Archive, Receiver } from "./archive";
import { Resume, resumeItems } from "./history";
import { FieldPanels } from "./field-panels";
import { rooms, hebrewTitles, titles, type Room } from "./rooms";
import styles from "./lab.module.css";

class Fallback extends Component<{ onFail: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const Scene = dynamic(() => import("./scene"), { ssr: false });
const views = ["about", "projects", ...rooms] as const;

// Eye midpoint and spacing in each portrait, in a 390px-wide frame.
// Match the faces at the cut so the scenery changes around one character.
const portraits = {
  about: [220, 93, 30], projects: [191, 69, 27],
  archive: [133, 58, 20], resume: [133, 58, 20],
  notes: [111, 78, 17], contact: [146, 65, 23],
} as const;
type Portrait = keyof typeof portraits;

function matchPortraits(from: Portrait, to: Portrait, width: number) {
  const a = portraits[from], b = portraits[to];
  const x = (a[0] + b[0]) / 2;
  const y = Math.min((a[1] + b[1]) / 2, 1.1 * Math.min(a[1], b[1]));
  // The inner frames are 390 × 279. Match the eye spacing at the
  // smallest shared zoom that keeps all four edges covered.
  const spacing = Math.max(...[a, b].map(([eyeX, eyeY, gap]) => gap * Math.max(
    1.12, x / eyeX, (390 - x) / (390 - eyeX), (279 - y) / (279 - eyeY),
  )));
  function frame([eyeX, eyeY, gap]: typeof a) {
    const scale = spacing / gap;
    const dx = (x - scale * eyeX) * width / 390;
    const dy = (y - scale * eyeY) * width / 390;
    return `translate(${dx}px, ${dy}px) scale(${scale})`;
  }
  return [frame(a), frame(b)];
}

function portraitFor(path: string): Portrait {
  const section = path.split("/")[0];
  return views.find(view => view === section) ?? "about";
}

function decodePortrait(url: string) {
  const image = new window.Image();
  image.src = url;
  return { image, ready: image.decode() };
}

// The URL changes immediately. For a phone room change, finish the short
// push-in on the current panel before switching the text and portrait together.
// Inner links, initial loads and reduced motion always render the URL directly.
function usePhoneCut(target: string, animate: boolean, root: RefObject<HTMLElement | null>) {
  const [shown, setShown] = useState(target);
  const preload = useRef<ReturnType<typeof decodePortrait> | null>(null);
  const from = portraitFor(shown), to = portraitFor(target);
  const moving = animate && from !== to;
  if (!moving && shown !== target) setShown(target);

  useLayoutEffect(() => {
    if (!moving) return;
    const layer = root.current?.querySelector<HTMLElement>("." + styles.previous);
    const panel = root.current?.querySelector(`.${styles.stage} > :is(article,section):not([inert])`);
    const visual = layer?.parentElement;
    // Share a single decode with the incoming shot. Give a cold request
    // one extra beat, then let the panel open even on a stalled connection.
    const slug = target.split("/")[1];
    const poster = to === "projects" && hasCartridge(slug) ? slug : to;
    const folder = root.current?.dataset.evening === "true" ? "night/" : "";
    const shot = decodePortrait(`/lab/${folder}${poster}.webp`);
    preload.current = shot;
    const duration = 150;
    let cancelled = false;
    const hold = new Promise<void>(resolve => window.setTimeout(resolve, duration));
    const deadline = window.setTimeout(() => setShown(target), 320);
    Promise.allSettled([hold, shot.ready]).then(() => {
      if (!cancelled) setShown(target);
    });
    const fade = panel?.animate([{ opacity: 1 }, { opacity: .45 }], {
      id: "lab-phone", duration, easing: "ease-in", fill: "forwards",
    });
    let push: Animation | undefined;
    if (layer && visual) {
      const current = getComputedStyle(visual);
      layer.style.backgroundImage = current.backgroundImage;
      layer.style.backgroundPosition = current.backgroundPosition;
      const [out] = matchPortraits(from, to, visual.clientWidth);
      push = layer.animate([{ transform: "none", opacity: 1 }, { transform: out, opacity: 1 }], {
        id: "lab-phone", duration, easing: "cubic-bezier(.32,.08,.25,1)", fill: "forwards",
      });
    }
    return () => {
      cancelled = true;
      window.clearTimeout(deadline);
      fade?.cancel();
      push?.cancel();
    };
  }, [from, moving, root, target, to]);
  return [moving ? shown : target, preload] as const;
}

// Start after the route change has committed the new panel, before its first
// paint. Keep the camera independent so a second navigation can interrupt it.
function enterView(root: HTMLElement, direction: number, live: boolean, room?: Room) {
  const stage = root.querySelector("." + styles.stage)!;
  const visual = stage.querySelector<HTMLElement>("." + styles.visual)!;
  const panel = stage.querySelector(":scope > :is(article,section):not([inert])");
  const animations: Animation[] = [];
  const ease = "cubic-bezier(.2,.78,.2,1)";
  const moving = live && root.dataset.ready === "true";
  if (live) {
    // The prop hit areas travel with the camera until it rounds the corner.
    visual.inert = moving;
  } else {
    animations.push(visual.animate([
      { transform: `translateX(${direction * 2.7}%) scale(.948)` },
      { transform: "none" },
    ], { duration: 440, easing: ease }));
  }
  if (panel) {
    const hinge = direction > 0 ? "left center" : "right center";
    const start = `perspective(1300px) translateX(${direction * 18}%) rotateY(${direction * 21}deg)`;
    animations.push(panel.animate([
      { opacity: 0, transform: start, transformOrigin: hinge },
      { opacity: 1, transform: "none", transformOrigin: hinge },
    ], { delay: live ? 0 : 55, duration: live ? 454 : 360, easing: ease, fill: "backwards" }));

    // Cascade the top-level controls and the social links as a group.
    // Leave the nested demos and dialogs to manage their own interactions.
    const controls = panel.querySelectorAll(
      ":scope > :is(div,form) > :is(button,a,label), :scope > :is(a,article), :scope > div > div:has(> a[target=_blank])",
    );
    let index = 0;
    for (const control of controls) {
      if (control.parentElement?.dataset.expanded === "false") continue;
      const delay = live ? 61 + Math.min(175, index * 32) : 130 + Math.min(100, index * 22);
      animations.push(control.animate([
        { opacity: 0, pointerEvents: "none", transform: live ? "perspective(650px) translateY(14px) rotateX(-18deg)" : "translateY(8px)" },
        { opacity: 1, pointerEvents: "auto", transform: "none" },
      ], { duration: live ? 285 : 215, delay, easing: ease, fill: "backwards" }));
      index++;
    }
  }
  // A slow frame can leave the camera behind a wall-clock delay. Hold
  // the first keyframe until the machine clears the panel in this shot.
  const landing = room === "contact" ? .835 : room === "archive" || room === "notes" ? .865 : .69;
  let pending = moving;
  if (pending) for (const animation of animations) animation.pause();
  return {
    advance(phase: number) {
      if (!pending || phase < landing) return;
      pending = false;
      visual.inert = false;
      for (const animation of animations) animation.play();
    },
    cancel() {
      visual.inert = false;
      for (const animation of animations) animation.cancel();
    },
  };
}

type Props = {
  font: string;
  locale: "en" | "he";
  pdf: string;
  cvData: Cv;
  contact: string;
  title: string;
  bio: string;
  pillars: { title: string; description: string }[];
  projects: LabProject[];
};

export function Lab({ font, locale, pdf, cvData, contact, title, bio, pillars, projects }: Props) {
  const he = locale === "he";
  const router = useRouter();
  const pathname = usePathname();
  const [mode, setMode] = useState<"mobile" | "poster" | "webgl" | null>(null);
  const [reduced, setReduced] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const destination = pathname.split("/").slice(2).join("/").replace(/\/$/, "");
  const [path, preload] = usePhoneCut(destination, mode === "mobile" && !reduced, stage);
  const [section, slug] = path.split("/");
  const room = rooms.find(key => key === section);
  const book = section === "projects";
  const employer = room === "resume" ? employers.indexOf(slug) : -1;
  const initialSelection = room === "archive" && slug === "bikoreshet" ? projectTapes.length
    : room === "notes" ? notes.indexOf(slug) : 0;
  const roomNames = he ? ["ארכיון","קורות חיים","רשימות","צרו קשר"] : ["Archive","Resume","Notes","Contact"];
  const [preview, setPreview] = useState<Room>();
  const [evening, setEvening] = useState(false);
  const [tuning, setTuning] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selection, setSelection] = useState(initialSelection);
  const displaySelection = room === "notes" ? Math.max(0, selection) : selection;
  const knobs = useRef<HTMLDivElement>(null);
  const [dialTurns, setDialTurns] = useState([0, 0]);
  const [lastProject, setLastProject] = useState("");
  const [, activeProject, projectView] = (book ? path : lastProject).split("/");
  const network = projectView === "network";
  const project = projects.find(p => p.slug === activeProject);
  const root = project && projectRoot(projects, project);
  const cartridge = root && hasCartridge(root.slug) ? root.slug : "projects";
  const [skill, setSkill] = useState<number>();
  const detail = employer >= 0 ? employer : skill;
  const [copied, setCopied] = useState("");
  const [transition, setTransition] = useState(false);
  const [ejecting, setEjecting] = useState(false);
  const [menu, setMenu] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [sound, setSound] = useState(false);
  const [requested, setRequested] = useState<number | null>(null);
  const [pillar, setPillar] = useState<number | null>(null);
  const [egg, setEgg] = useState(false);
  const [repaired, setRepaired] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const [dream, setDream] = useState<"toss" | "battle" | null>(null);
  const dreamButton = useRef<HTMLButtonElement>(null);
  const mist = useRef<HTMLDivElement>(null);
  const battleMusic = useRef<HTMLAudioElement>(null);
  const resumeRadio = useRef<HTMLAudioElement | null>(null);
  const onBattle = useCallback(() => setDream(value => value ? "battle" : null), []);
  const [radioOpen, setRadioOpen] = useState(false);
  const radioLabel = he ? "הרדיו של אלכס" : "Alex’s radio";
  const tunerLabel = tuning ? radioLabel + " · " + stationName(tuning, he) : radioLabel;
  const radioToggle = useRef<HTMLButtonElement>(null);
  const stopLabel = he ? "עצירת הרדיו" : "Stop radio";
  const effectsLabel = he ? "אפקטים קוליים" : "Sound effects";
  const menuToggle = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  // Keep the last decoded portrait sharp while the next one loads. The
  // panels and navigation remain independent of the image request.
  const photo = useRef<{ image: string; position: string; view: Portrait } | null>(null);
  useLayoutEffect(() => {
    if (mode !== "mobile" || playing) {
      photo.current = null;
      return;
    }
    const layer = stage.current?.querySelector<HTMLElement>("." + styles.previous);
    if (!layer?.parentElement) return;
    const visual = layer.parentElement;
    const current = getComputedStyle(visual);
    const image = current.backgroundImage;
    const position = current.backgroundPosition;
    const url = image.match(/^url\(["']?([^"')]+)["']?\)$/)?.[1];
    if (!url) return;
    const view: Portrait = room ?? (book ? "projects" : "about");
    const previous = photo.current;
    const next = { image, position, view } as const;
    let cancelled = false;
    let arrival: Animation | undefined;
    const reveal = () => {
      layer.style.opacity = "0";
      layer.style.transform = "none";
      layer.style.backgroundImage = "none";
      arrival?.cancel();
      visual.inert = false;
    };
    if (previous && previous.image !== image) {
      layer.style.backgroundImage = previous.image;
      layer.style.backgroundPosition = previous.position;
      layer.style.transform = view === previous.view || reduced
        ? "none" : matchPortraits(previous.view, view, visual.clientWidth)[0];
      layer.style.opacity = "1";
      visual.inert = true;
    }
    const pending = preload.current;
    preload.current = null;
    const decoded = pending?.image.src === url ? pending.ready : decodePortrait(url).ready;
    // A stalled image must never lock out the prop controls.
    const timeout = window.setTimeout(reveal, 1200);
    decoded.then(() => {
      if (cancelled) return;
      window.clearTimeout(timeout);
      photo.current = next;
      if (!previous || view === previous.view || reduced || !visual.inert) return reveal();
      const [, into] = matchPortraits(previous.view, view, visual.clientWidth);
      layer.style.backgroundImage = image;
      layer.style.backgroundPosition = position;
      arrival = layer.animate([{ transform: into }, { transform: "none" }], {
        id: "lab-phone", duration: 260, easing: "cubic-bezier(.25,.65,.22,1)", fill: "forwards",
      });
      arrival.onfinish = () => { if (!cancelled) reveal(); };
    }).catch(() => { if (!cancelled) reveal(); });
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      reveal();
    };
  }, [mode, room, book, cartridge, evening, playing, reduced, preload]);

  const lastView = useRef<(typeof views)[number] | undefined>(undefined);
  const travelCue = useRef<((room: Room | undefined, phase: number) => void) | null>(null);
  const onTravel = useCallback((room: Room | undefined, phase: number) => travelCue.current?.(room, phase), []);
  const onArrive = useCallback(() => setTransition(false), []);
  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => {
    setFailed(true);
    setReady(false);
    setTransition(false);
    setEjecting(false);
  }, []);
  const live = mode === "webgl" && !failed;
  const transitioning = live && ready && transition && !reduced;
  // Loading and camera travel must never gate navigation indefinitely.
  useEffect(() => {
    if (!live || (ready && !transitioning)) return;
    const timer = window.setTimeout(onFail, ready ? 4000 : 15000);
    return () => window.clearTimeout(timer);
  }, [live, ready, transitioning, onFail]);

  const tossing = dream === "toss";
  useEffect(() => {
    if (!tossing) return;
    // Posters have no rig, and a tab can lose WebGL mid-throw.
    const timer = window.setTimeout(onBattle, reduced ? 0 : live && ready ? 5500 : 1250);
    return () => window.clearTimeout(timer);
  }, [tossing, live, ready, reduced, onBattle]);

  function fallAsleep() {
    if (dream) return;
    const radio = document.querySelector<HTMLAudioElement>("#lab-radio audio");
    resumeRadio.current = radio && !radio.paused ? radio : null;
    radio?.pause();
    if (tuning > 1) setTuning(0);
    setRadioOpen(false);
    setMenu(false);
    const track = battleMusic.current!;
    track.currentTime = 0;
    track.volume = .55;
    void track.play().catch(() => {});
    setDream(reduced ? "battle" : "toss");
  }
  const wake = useCallback(() => {
    battleMusic.current?.pause();
    setDream(null);
    if (resumeRadio.current) void resumeRadio.current.play().catch(() => {});
    resumeRadio.current = null;
    dreamButton.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const hash = location.hash.slice(1);
    if (path || !hash) return;
    const target = hasCartridge(hash.split("/")[0]) ? "projects/" + hash : hash;
    if (hash === "about" || portfolioPaths(projects.map(p => p.slug)).includes(target)) {
      router.replace(href(he, hash === "about" ? "" : target), { scroll: false });
    }
  }, [path, he, projects, router]);

  // Reset transient controls before painting the next route. The initial
  // render (including the static HTML) already reflects its URL.
  const [menuPath, setMenuPath] = useState(destination);
  if (menuPath !== destination) {
    setMenuPath(destination);
    setMenu(false);
  }
  const [previousPath, setPreviousPath] = useState(path);
  if (previousPath !== path) {
    const [previous] = previousPath.split("/");
    const animate = live && ready && !reduced && (
      (previous === "" && book) || (previous === "projects" && path === "")
    );
    setPreviousPath(path);
    if (previous === "projects") setLastProject(previousPath);
    setTransition(animate);
    setEjecting(animate && !book);
    setPlaying(false);
    setSelection(initialSelection);
    if (section !== "resume" || slug) setSkill(undefined);
    setRadioOpen(false);
    setCopied("");
    setRepaired(false);
    setEgg(false);
  }

  useEffect(() => {
    if (!ejecting) return;
    const timer = window.setTimeout(() => setEjecting(false), 300);
    return () => window.clearTimeout(timer);
  }, [ejecting]);

  const visited = useRef(path);
  useLayoutEffect(() => {
    if (path === visited.current) return;
    visited.current = path;
    if (dream) queueMicrotask(wake);
    const article = mode === "mobile" && room === "notes" && slug
      ? stage.current?.querySelector("article[aria-live]") : null;
    if (article) article.scrollIntoView({ block: "nearest", behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [path, dream, wake, mode, room, slug]);

  const cv = `/${locale}/cv`;

  useLayoutEffect(() => {
    if (!mode || !stage.current) return;
    const previous = lastView.current;
    const next = room ?? (book ? "projects" : "about");
    lastView.current = next;
    if (!previous || previous === next || reduced) return;
    // The 3D workbench already choreographs About ↔ Projects and ejection.
    if (live && !room && (previous === "about" || previous === "projects")) return;
    const direction = Math.sign(views.indexOf(next) - views.indexOf(previous));
    if (mode === "mobile") {
      const panel = stage.current.querySelector(`.${styles.stage} > :is(article,section):not([inert])`);
      const entrance = panel?.animate([
        { opacity: .65, transform: `translate(${(he ? -direction : direction) * 10}px, 6px)` },
        { opacity: 1, transform: "none" },
      ], { id: "lab-phone", duration: 260, easing: "cubic-bezier(.32,.04,.16,1)" });
      return () => entrance?.cancel();
    }
    const view = enterView(stage.current, he ? -direction : direction, live, room);
    // Pin clicks, reel and printer cues use the same clock as the props.
    const beats = room === "notes" ? [.61, .68, .74, .81] : [room === "resume" ? .675 : .75];
    let beat = 0;
    travelCue.current = (destination, phase) => {
      if (room !== destination) return;
      view.advance(phase);
      if (room && beat < beats.length && phase >= beats[beat]) {
        beat++;
        const ctx = audio.current;
        if (ctx?.state === "running") playSound(ctx, room === "archive" ? "tape" : room === "resume" ? "print" : "click");
      }
      if (phase === 1) travelCue.current = null;
    };
    const watchdog = window.setTimeout(() => view.advance(1), 1900);
    return () => {
      window.clearTimeout(watchdog);
      travelCue.current = null;
      view.cancel();
    };
  }, [book, he, live, mode, reduced, room]);

  useEffect(() => {
    const mouse = window.matchMedia("(min-width: 960px) and (min-aspect-ratio: 6/5) and (hover: hover) and (pointer: fine)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReduced(motion.matches);
    const update = () => {
      try { setEvening(localStorage.getItem("lab-theme") === "dark"); } catch { /* Private browsing */ }
      // React Three Fiber creates its renderer asynchronously. Stay on the
      // poster when the browser has disabled WebGL or offers software only.
      if (mouse.matches) {
        try {
          const context = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
          setMode(context ? "webgl" : "poster");
          context?.getExtension("WEBGL_lose_context")?.loseContext();
        } catch {
          setMode("poster");
        }
      } else {
        setMode("mobile");
        setReady(false);
        setTransition(false);
        setEjecting(false);
      }
      updateMotion();
      setMenu(false);
    };
    update();
    mouse.addEventListener("change", update);
    motion.addEventListener("change", updateMotion);
    return () => {
      mouse.removeEventListener("change", update);
      motion.removeEventListener("change", updateMotion);
      void audio.current?.close();
    };
  }, []);

  function cue(name: Parameters<typeof playSound>[1]) {
    if (sound && audio.current) playSound(audio.current, name);
  }

  function toggleLamp() {
    cue("click");
    setEvening(!evening);
    try { localStorage.setItem("lab-theme", evening ? "light" : "dark"); } catch { /* Session only */ }
  }

  function toggleSound() {
    if (!sound) {
      const ctx = audio.current ??= new AudioContext();
      void ctx.resume();
      playSound(ctx, "click");
    } else {
      void audio.current?.suspend();
    }
    setSound(!sound);
  }

  function navigate(path: string) {
    router.push(href(he, path), { scroll: false });
  }

  function onProject(slug: string) {
    if (book && slug === activeProject && !projectView) return;
    cue("click");
    navigate("projects/" + slug);
  }

  function visit(to: Room) {
    cue("click");
    navigate(to);
  }

  function onEmployer(index: number) {
    cue("click");
    navigate("resume/" + employers[index]);
  }

  function ejectProject() {
    cue("eject");
    navigate("");
  }

  useEffect(() => {
    if (transitioning || (!book && !egg)) return;
    const repair = room === "contact" && egg;
    const delay = repair ? duration(selection === 1) : egg ? 2600 : 40;
    const timer = window.setTimeout(() => {
      if (egg) setEgg(false);
      if (repair) setRepaired(true);
      if ((!egg || repair) && audio.current?.state === "running") playSound(audio.current, "boot");
    }, delay);
    return () => clearTimeout(timer);
  }, [egg, book, transitioning, room, selection]);

  useEffect(() => {
    if (!repaired) return;
    const timer = window.setTimeout(() => setRepaired(false), 2500);
    return () => clearTimeout(timer);
  }, [repaired]);

  useEffect(() => {
    if (transitioning) return;
    const focus = window.setTimeout(() => {
      if (room) document.getElementById("room-heading")?.focus({ preventScroll: true });
      else if (book) document.getElementById(activeProject === "workbook" && !projectView ? "workbook-heading" : "project-heading")?.focus({ preventScroll: true });
    }, 0);
    return () => clearTimeout(focus);
  }, [room, book, transitioning, activeProject, projectView]);

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (radioOpen) {
        minimizeRadio();
      } else if (menu) {
        setMenu(false);
        menuToggle.current?.focus();
      } else if (playing) {
        ejectTape();
      } else if (egg) {
        setEgg(false);
      } else if (room || book) router.push(href(he));
      else { setRequested(null); setPillar(null); }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [menu, book, room, egg, playing, radioOpen, router, he]);

  function selectPillar(index: number) {
    const next = index === requested ? null : index;
    setRequested(next);
    if (!live || reduced || !ready || (next ?? 0) === (pillar ?? 0)) {
      setPillar(next);
      cue("click");
    }
  }

  function surprise() {
    if (book) return;
    if (egg) return setEgg(false);
    setRepaired(false);
    cue("alarm");
    setEgg(true);
  }

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(""), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  function ejectTape() {
    setPlaying(false);
    document.querySelector<HTMLAnchorElement>("[data-selected=true]")?.focus({preventScroll: true});
  }

  function openRadio() {
    cue("click");
    setMenu(false);
    setRadioOpen(true);
  }

  function minimizeRadio() {
    setRadioOpen(false);
    radioToggle.current?.focus({ preventScroll: true });
  }

  function tune(station: number) {
    if (station) setPlaying(false);
    setTuning(station);
  }

  async function onAction(index: number) {
    if (room === "archive") {
      cue("tape");
      if (index < 0) return ejectTape();
      setRadioOpen(false);
      setTuning(0);
      setSelection(index);
      setPlaying(true);
      return;
    }
    if ((!room || room === "notes") && !book && index === 4) {
      return openRadio();
    }
    if (room === "contact" && index === 1) return surprise();
    if (room === "contact" && egg && index === 2) return;
    cue(room === "resume" ? "print" : "click");
    if (room === "contact") {
      if (index === 2) return setSelection(value => 1 - value);
      try {
        await navigator.clipboard.writeText(contact);
        setCopied(he ? "הכתובת הועתקה" : "Email copied");
      } catch {
        setCopied(he ? "אפשר להעתיק את הכתובת ידנית" : "Select the email to copy it");
      }
    } else if (room === "resume") {
      setSkill(undefined);
      setSelection(value => value + 1);
      if (index === 0) {
        const link = document.createElement("a");
        link.href = pdf;
        link.download = "";
        link.click();
      } else window.print();
    } else if (room === "notes") {
      navigate(index < 0 ? "notes" : "notes/" + notes[index]);
    } else setSelection(index);
  }

  function inspectResume(next?: number) {
    cue("print");
    if (employer >= 0) navigate("resume");
    setSkill(next);
    setSelection(value => value + 1);
  }

  const { roles, skills } = resumeItems(cvData);
  const slip = detail === undefined ? undefined
    : roles[detail]?.company.split(" (החוברת)")[0] ?? skills[detail - roles.length]?.label;
  const controls = (
    <>
      <button className={styles.lighting} aria-label={he ? "מצב כהה" : "Dark mode"}
        title={he ? "מצב כהה" : "Dark mode"} aria-pressed={evening} onClick={toggleLamp}>
        {evening ? <Sun /> : <Moon />}
      </button>
      <button aria-label={effectsLabel} title={effectsLabel} aria-pressed={sound} onClick={toggleSound}>
        {sound ? <Volume2 /> : <VolumeX />}
      </button>
      <a href={href(!he, path)} dir="ltr" hrefLang={he ? "en" : "he"}
        onClick={() => { document.cookie = `NEXT_LOCALE=${he ? "en" : "he"}; path=/; max-age=31536000; SameSite=Lax`; }}
        aria-label={he ? "English" : "עברית"}>EN · HE</a>
    </>
  );

  return (
    <div ref={stage} className={`${font} ${styles.lab}`} dir={he ? "rtl" : "ltr"}
      data-mode={failed ? "poster" : mode ?? "static"} data-evening={evening} data-room={room} data-playing={playing} data-project={book ? cartridge : undefined} data-transition={transitioning} data-book={book} data-ready={live && ready} data-egg={egg}
      onPointerDown={(e) => {
        if (!(e.target as Element).closest("[data-radio]")) setRadioOpen(false);
        if (!nav.current?.contains(e.target as Node) && !menuToggle.current?.contains(e.target as Node)) setMenu(false);
      }}>
      <header className={styles.bar} data-tuned={!!tuning} data-expanded={radioOpen}>
        <Link scroll={false} className={styles.brand} dir="ltr" href={href(he)} onClick={() => setMenu(false)}>
          <Image src="/AceDZN_Logo.svg" width={52} height={52} alt="" /><span>Alex Sindalovsky</span>
        </Link>
        <nav ref={nav} id="lab-nav" data-open={menu} aria-label={he ? "ניווט" : "Main"}>
          <Link scroll={false} href={href(he)} aria-current={!room && !book ? "page" : undefined} onClick={() => { setMenu(false); cue("eject"); }}>{he ? "אודות" : "About"}</Link>
          <Link scroll={false} href={href(he, "projects")} aria-current={book ? "page" : undefined} onClick={() => { setMenu(false); cue("click"); }}>{he ? "פרויקטים" : "Projects"}</Link>
          {rooms.map((key,i) => (
            <Link scroll={false} key={key} data-preview={preview === key} href={href(he, key)} aria-current={room === key ? "page" : undefined}
              onClick={() => { setMenu(false); if (room !== key) cue("click"); }}>
              {roomNames[i]}
            </Link>
          ))}
          <div>{controls}</div>
        </nav>
        <div className={styles.tools}>
          <div className={styles.tuner} data-radio>
            <button ref={radioToggle} aria-label={tunerLabel}
              title={tunerLabel} aria-haspopup="dialog" aria-expanded={radioOpen} aria-controls="lab-radio"
              onClick={radioOpen ? minimizeRadio : openRadio}>
              <Radio aria-hidden="true" />
            </button>
            {!!tuning && <button title={stopLabel} aria-label={stopLabel} onClick={() => { tune(0); minimizeRadio(); }}>
              <Square fill="currentColor" />
            </button>}
          </div>
          {controls}
          <a className={styles.cv} href={cv}>
            <span>{he ? "קורות חיים" : "Plain resume"}</span>
            <span>CV <ArrowUpRight /></span>
          </a>
          <button aria-label={he ? "תפריט" : "Menu"} aria-controls="lab-nav" ref={menuToggle}
            aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
        </div>
      </header>
      <audio ref={battleMusic} src="/lab/ash/qzwfu2574587.mp3" preload="none" loop />
      {dream && <Dream mist={mist} live={live && ready} he={he} tossing={tossing} reduced={reduced} onWake={wake} music={battleMusic.current!}/>}
      <MusicRadio open={radioOpen} onMinimize={minimizeRadio} he={he} title={radioLabel} tuning={tuning} tune={tune} />
      <div className={styles.stage} data-toss={tossing}>
        {!room && (!book || transitioning) && <section className={styles.intro} inert={book || transitioning}>
            <h1>{title}</h1>
            <p aria-live="polite">
              <span className={pillar !== null ? styles.mobileBio : undefined}>{bio}</span>
              {pillar !== null && <span className={styles.pillar}>
                <strong>{pillars[pillar].title}</strong><br />{pillars[pillar].description}
              </span>}
            </p>
            <div><b>{he ? "אלכס סינדלובסקי" : "Alex Sindalovsky"}</b> · <bdi>VP R&amp;D · Context Engineer</bdi></div>
            <div className={styles.actions}>
              <Link scroll={false} className={styles.primary} href={href(he, "projects")} data-explore onClick={() => cue("click")}>
                <FlaskConical />{he ? "למעבדה" : "Explore the lab"}<ArrowRight />
              </Link>
              <a href={pdf} download><Download />{he ? "הורדת קו״ח" : "Download CV"}</a>
            </div>
        </section>}
        {live && !ready && <div className={styles.loader}>
          <span role="status">{he ? "טוענים את המעבדה בתלת־ממד" : "Loading 3D lab"}</span>
          <button onClick={onFail}>{he ? "להמשיך ללא תלת־ממד" : "Use still version"}</button>
        </div>}
        <div className={styles.visual} dir="ltr" aria-hidden={live && (!!room || book)}
          style={evening && mode && !(live && ready) && !playing ? {
            backgroundImage: `url("/lab/night/${room ?? (book ? cartridge : "about")}${mode === "mobile" ? "" : "-wide"}.webp")`
          } : undefined}>
          {live && (
            <Fallback onFail={onFail}>
              <Scene mist={mist} dream={dream} dreamButton={dreamButton} onBattle={onBattle} onPreview={setPreview} onVisit={visit} evening={evening} onLamp={toggleLamp} tuning={tuning} playing={playing} slip={slip} room={room} email={contact} selection={displaySelection} onAction={onAction} {...{ knobs, dialTurns, book, reduced, egg, transitioning, onArrive, onTravel, onReady, onFail }}
                pillar={requested ?? 0} onLatch={index => {
                  if (index === (requested ?? 0) && requested !== pillar) {
                    setPillar(requested);
                    cue("click");
                  }
                }} onPillar={selectPillar} activeProject={cartridge} onEmployer={onEmployer} onProject={onProject} onEject={ejectProject}
                onLoad={() => onProject("workbook")} onEgg={surprise} />
            </Fallback>
          )}
          {!room && !book && !transitioning && !egg &&
            <button ref={dreamButton} onClick={fallAsleep} aria-haspopup="dialog"
              className={dreamStyle.trigger} data-model={live && ready} data-phone={mode === "mobile"}
              aria-label={he ? "כדור חלומות · קרב פוקימון" : "Dream ball · Pokémon battle"}>
              <span />
            </button>}
          {mode === "mobile" && <span aria-hidden="true" className={styles.previous} />}
          {!live && !book && (!room || room === "notes") && (
            <button className={styles.radio} aria-label={radioLabel} aria-haspopup="dialog" onClick={openRadio} />
          )}
          {room && mode === "mobile" && !playing && (
            <TouchTargets {...{room, he, onAction}} selection={displaySelection} />
          )}
          {!room && mode === "mobile" && !playing && (book ? (
            <>
              {root && cartridge !== "projects" && <button className={styles.cartridge}
                aria-label={he ? "שליפת מחסנית " + root.name : "Eject " + root.name + " cartridge"}
                onClick={ejectProject} />}
              {cartridges.map((slug, i) => {
                if (slug === cartridge) return null;
                const name = projects.find(p => p.slug === slug)?.name;
                return <button key={slug} className={styles.slot} style={{ top: (3.4 + i * 11.6) + "%" }}
                  aria-label={he ? "טעינת " + name : "Load " + name} onClick={() => onProject(slug)} />;
              })}
              {[3, 2, 4].map((index, i) => (
                <button key={index} className={styles.badge} style={{ top: (29.3 + i * 7.3) + "%" }}
                  aria-label={cvData.experience[index].company} onClick={() => onEmployer(index)} />
              ))}
            </>
          ) : (
            <>
              <button className={styles.console} aria-label={he ? "פתיחת Workbook" : "Load Workbook"}
                onClick={() => onProject("workbook")} />
              <div className={styles.levers}>
                {pillars.map(({ title }, i) => (
                  <button key={title} aria-label={title} aria-pressed={pillar === i} data-lit={(pillar ?? 0) === i}
                    onClick={() => selectPillar(i)} />
                ))}
              </div>
              {rooms.map((to, i) => <Link prefetch={false} scroll={false} key={to} data-desk={to} href={href(he, to)} aria-label={roomNames[i]}
                onClick={() => cue("click")} className={styles.deskLink} />)}
              <button className={styles.alarm} aria-label={he ? "הכפתור האדום" : "Red button"}
                onClick={surprise} />
            </>
          ))}
        </div>
        {room === "archive" && playing && <Receiver {...{he, selection}} live={live && ready} play={onAction} stop={ejectTape} />}
        {room === "archive" && <Archive {...{he, selection, playing}} knobs={live ? knobs : undefined}
          posterTurns={mode === "mobile" && !playing ? dialTurns : undefined} turn={channel => {
          if (channel === Number(selection >= projectTapes.length)) cue("click");
          setDialTurns(turns => turns.map((count, i) => count + Number(channel === i)));
        }} play={onAction} seek={index => {
          cue("tape");
          const broadcast = index >= projectTapes.length;
          if (broadcast !== (selection >= projectTapes.length)) {
            navigate(broadcast ? "archive/bikoreshet" : "archive");
            return;
          }
          setPlaying(false);
          setSelection(index);
        }} />}
        {room === "resume" && <Resume detail={detail} setDetail={inspectResume} cv={cvData} {...{he, selection, onAction}} />}
        {(room === "notes" || room === "contact") && (
          <FieldPanels key={room} {...{room, selection, onAction, he, copied, egg}} email={contact} />
        )}
        {((book && !transitioning) || ejecting) && (
          !project ? <Catalogue {...{he, projects, ejecting}} />
          : projectView === "details" || !hasCartridge(project.slug) ? <ProjectStory key={activeProject} {...{he, project, projects, ejecting, onProject}} />
          : project.slug === "workbook" ? <Workbook {...{he, network, projects, onProject, ejecting}} eject={ejectProject} />
          : <ProjectPanel key={activeProject} {...{he, project, projects, onProject, ejecting}} eject={ejectProject} />
        )}
        {!room && !book && (
          <div className={styles.switches} data-live={mode === null || live}>
            <h2>{he ? "מה אני עושה" : "What I do"}</h2>
            {pillars.map((item, i) => (
              <button key={item.title} aria-pressed={i === pillar} onClick={() => selectPillar(i)}>{item.title}</button>
            ))}
            <button onClick={surprise}>{he ? "לא ללחוץ" : "Do not push"}</button>
            <p aria-live="polite">{pillar === null ?
              he ? "מאסטרטגיה ועד להשקת המוצר." : "From strategy to shipped products." :
              pillars[pillar].description}</p>
          </div>
        )}
        {room === "contact" && (egg || repaired) && (
          <div className={styles.repair} data-complete={repaired}>
            <span role="status">{repaired ? he ? "200 OK · הכול תקין" : "200 OK · Back online"
              : he ? `מתקנים תקלה עם ${selection === 1 ? "4 סוכנים" : "סוכן אחד"}` : `Patching with ${selection === 1 ? "4 agents" : "1 agent"}`}</span>
            {egg && <button onClick={() => setEgg(false)}>{he ? "איפוס" : "Reset"}</button>}
            {egg && <i aria-hidden="true" style={{ animationDuration: duration(selection === 1) + "ms" }} />}
          </div>
        )}
        {egg && !room && <div role="status" className={styles.incident}>
          {he ? "אופס. שחזרתי את הגרסה הקודמת." : "Oops. Rolled back to the last good build."}
        </div>}
      </div>
    </div>
  );
}

// Hit areas follow the physical controls in each portrait render. The panels
// below expose the same actions as text for keyboard and screen reader users.
function TouchTargets({ room, he, selection, onAction }: {
  room: Room;
  he: boolean;
  selection: number;
  onAction: (index: number) => void;
}) {
  const targets: [string, number, number, number, number, number][] = room === "archive"
    ? [[he ? "ניגון קלטת" : "Play tape", selection, 58, 44, 32, 40]]
    : room === "resume"
      ? [[he ? "הורדת PDF" : "Download PDF", 0, 73, 58, 34, 53]]
      : room === "contact" ? [
        [he ? "העתקת כתובת דוא״ל" : "Copy email", 0, 71, 33, 29, 31],
        [he ? "הכפתור האדום" : "Red button", 1, 77, 69, 15, 23],
        [he ? "מספר הסוכנים" : "Toggle agents", 2, 59, 64, 15, 20],
      ] : (he ? hebrewTitles : titles)
        .map((title, i) => [title, i, 56.4 + 23.6 * (i % 2), 24.5 + 23.5 * Math.floor(i / 2), 22, 20]);
  return <>
    {room === "archive" && <span key={selection} className={styles.channel} data-broadcast={selection >= projectTapes.length} aria-hidden="true"
      style={{ backgroundImage: reels[selection].mark ? `url(/lab/reel-${reels[selection].mark}.webp)` : undefined }}>
      {selection > 0 && !reels[selection].mark && <b>{selection >= projectTapes.length && <small>BIKORESHET · CH 02</small>}{reels[selection].title}<small>{reels[selection].period} · {reels[selection].time}</small></b>}
    </span>}
    {room === "resume" && selection > 0 && <span key={selection} className={styles.feed} aria-hidden="true" />}
    {room === "contact" && <span className={styles.agents} data-team={selection === 1} aria-hidden="true" />}
    {room === "notes" && selection >= 0 && <span key={selection} className={styles.underline} aria-hidden="true" style={{
      left: (47.3 + 23.6 * (selection % 2)) + "%",
      top: (32 + 23.5 * Math.floor(selection / 2)) + "%",
      backgroundColor: ["#842ad3", "#f39605", "#0b9a64", "#2052ce"][selection],
    }} />}
    {targets.map(([label, index, x, y, w, h]) => (
      <button key={label} className={styles.touchTarget} aria-label={label} onClick={() => onAction(index)}
        aria-pressed={room === "notes" ? index === selection : room === "contact" && index === 2 ? selection === 1 : undefined}
        style={{ left: x + "%", top: y + "%", width: w + "%", height: h + "%" }} />
    ))}
  </>;
}
