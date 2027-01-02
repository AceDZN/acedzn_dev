"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cartridges, employers, gamePages, hasCartridge, href, portfolioPaths } from "./paths";
import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Download, FlaskConical, Gamepad2, Menu, Moon, Radio, Shirt, Square, Sun, X } from "lucide-react";
import { Component, type CSSProperties, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useWardrobe } from "./use-wardrobe";
import { usePhoneMotion } from "./phone-motion";
import { stations, type Cue } from "./sound";
import { SoundButton, SoundContext, useStudio } from "./studio";
import { Dream } from "./dream";
import dreamStyle from "./dream.module.css";
import lavaStyle from "./lava-lamp.module.css";
import { loadLavaPictures } from "../lava/loading-screen";
import { MeltdownFilm } from "./meltdown-film";
import { Meltdown, type MeltdownPhase } from "./meltdown";
import { Arcade, gameList } from "./arcade";
import type { Pick as GamePick } from "./corner-cabinet";
import { GameHud } from "./game-hud";
import { Outing, type Game } from "./outing";
import { lines, pokes, Quirks, sips, type Prop } from "./quirks";
import { album, endingAlbum, secretAlbum, stickers, useStickers, type Secret } from "./stickers";
import { MusicRadio } from "./music-radio";
import { ProjectPanel } from "./projects";
import { Catalogue, ProjectStory, projectRoot, type LabProject } from "./catalogue";
import { duration } from "./incident-timing";
import { Workbook } from "./workbook";
import type { Cv } from "@/lib/cv";
import { projects as projectTapes, reels } from "./reels";
import { Archive, Receiver } from "./archive";
import { companyName } from "./company-name";
import { Resume, resumeItems } from "./history";
import { Contact } from "./field-panels";
import { rooms, views, type Room } from "./rooms";
import { bodyFile, rigFile } from "./rig-files";
import styles from "./lab.module.css";

class Fallback extends Component<{ onFail: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

// Match the physical desk, phone hotspots and navigation bar.
const roomSound: Record<Room, Cue> = {
  archive: "tape", resume: "stamp", notes: "paper", contact: "bubble",
};
const levers: Cue[] = ["switch", "clank", "ratchet", "keyDown"];
const gameSound: Record<Game, Cue> = { prod: "rattle", squash: "thud", signal: "static" };

const Wardrobe = dynamic(() => import("./wardrobe"), { ssr: false });
const Scene = dynamic(() => import("./scene"), { ssr: false });
// Fetched when somebody presses the lava lamp, while Alex runs for the door.
const loadLava = () => import("../lava/lava-game");
const loadMamad = () => import("../red-alert/mamad-game");

// Screens that get the live scene. Everyone else sees pictures of it.
const sceneMedia = "(min-width: 960px) and (min-aspect-ratio: 6/5) and (hover: hover) and (pointer: fine)";
// Fetch the scene's code along with hydration instead of after it.
if (typeof window !== "undefined" && window.matchMedia(sceneMedia).matches && !/\/cv\/?$/.test(location.pathname)) {
  import("./scene").catch(() => {});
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
  children: ReactNode;
};

export function Lab({ font, locale, pdf, cvData, contact, title, bio, pillars, projects, children }: Props) {
  const he = locale === "he";
  const displayName = cvData.name;
  const router = useRouter();
  const pathname = usePathname();
  const [mode, setMode] = useState<"mobile" | "poster" | "webgl" | null>(null);
  const [reduced, setReduced] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const path = pathname.split("/").slice(2).join("/").replace(/\/$/, "");
  const [section, slug] = path.split("/");
  const room = rooms.find(key => key === section);
  const book = section === "projects";
  const arcade = section === "arcade";
  const desk = !room && !book && !arcade;
  const plainCv = path === "cv";
  const employer = room === "resume" ? employers.indexOf(slug) : -1;
  const initialSelection = room === "archive" && slug === "bikoreshet" ? projectTapes.length
    : room === "notes" ? -1 : 0;
  const roomNames = he ? ["ארכיון","קורות חיים","רשימות","צרו קשר"] : ["Archive","Resume","Notes","Contact"];
  const [preview, setPreview] = useState<Room>();
  const [evening, setEvening] = useState(false);
  const [tuning, setTuning] = useState(0);
  const [radioPlaying, setRadioPlaying] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [selection, setSelection] = useState(initialSelection);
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
  const [requested, setRequested] = useState<number | null>(null);
  const [pillar, setPillar] = useState<number | null>(null);
  const [egg, setEgg] = useState(false);
  const [repaired, setRepaired] = useState(false);
  const { found, fresh, award } = useStickers();
  const [quirks] = useState(() => new Quirks());
  const [outing] = useState(() => new Outing());
  const [game, setGame] = useState<Game>();
  const [playingGame, setPlayingGame] = useState(false);
  const [cameFrom, setCameFrom] = useState<string>();
  const [leaving, setLeaving] = useState(false);
  const [speech, setSpeech] = useState<{ text: string; held?: boolean }>();
  const [masterBall, setMasterBall] = useState(false);
  const bubble = useRef<HTMLDivElement>(null);
  const tally = useRef({ poke: 0, sip: 0, lamp: [] as number[], melody: "" });
  const say = useCallback((line: readonly [string, string], held = false) => setSpeech({ text: line[he ? 1 : 0], held }), [he]);
  const [control] = useState(() => new Meltdown());
  const [meltdown, setMeltdown] = useState<MeltdownPhase>("idle");
  const panicking = meltdown === "armed" || meltdown === "defuse" || meltdown === "boom";
  // "up": he is on his way out. "melt": the lava takes the screen.
  const [flight, setFlight] = useState<"up" | "melt">();
  const [dream, setDream] = useState<"toss" | "battle" | null>(null);
  // External embeds own their audio while selected. Leave Signal Lock's voices
  // and the defuse countdown unobstructed, and soften the loop at the bench.
  const quiet = playing || radioPlaying || tuning === 2 || game === "signal" || meltdown !== "idle" || !!flight;
  const audio = useStudio(dream ? "battle" : quiet ? "quiet" : game ? "game" : "desk", he);
  const { studio } = audio;
  const { cue } = studio;
  const dreamButton = useRef<HTMLButtonElement>(null);
  const lavaButton = useRef<HTMLButtonElement>(null);
  const sirenButton = useRef<HTMLButtonElement>(null);
  const [bound, setBound] = useState<"lava" | "mamad">("lava");
  const mist = useRef<HTMLDivElement>(null);
  const resumeRadio = useRef<HTMLAudioElement | null>(null);
  const onBattle = useCallback(() => setDream(value => value ? "battle" : null), []);
  const [radioOpen, setRadioOpen] = useState(false);
  const radioLabel = he ? "הרדיו של אלכס" : "Alex’s radio";
  const tunerLabel = tuning ? radioLabel + " · " + stations[tuning - 1].label : radioLabel;
  const radioToggle = useRef<HTMLButtonElement>(null);
  const stopLabel = he ? "עצירת הרדיו" : "Stop radio";
  const menuToggle = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const scene = views.indexOf(room ?? (book ? "projects" : arcade ? "arcade" : "about"));
  const poster = room ?? (book ? cartridge : arcade ? "arcade" : "about");
  // Notes has illustrations only. Reuse that render across languages.
  const imageBase = `/lab/${he && poster !== "notes" ? "he/" : ""}${evening ? "night/" : ""}${poster}`;
  usePhoneMotion(stage, !plainCv && mode === "mobile" && !playing, scene, imageBase, evening, reduced);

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
  const live = !plainCv && mode === "webgl" && !failed;
  const { wardrobe, update: updateOutfit } = useWardrobe(live);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const wardrobeLabel = he ? "המלתחה של אלכס" : "Alex’s wardrobe";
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

  function pauseRadio() {
    const radio = document.querySelector<HTMLAudioElement>("#lab-radio audio");
    resumeRadio.current = radio && !radio.paused ? radio : null;
    radio?.pause();
    if (tuning > 1) tune(0);
    setRadioOpen(false);
    setMenu(false);
  }

  function fallAsleep() {
    if (dream) return;
    pauseRadio();
    cue("sweep", .7, 1.2);
    setDream(reduced ? "battle" : "toss");
  }
  // Two things on the desk make him run: the lava lamp and the siren.
  function runTo(goal: "lava" | "mamad") {
    if (flight || game || dream || meltdown !== "idle") return;
    pauseRadio();
    cue(goal === "lava" ? "bubble" : "alarm");
    if (desk) say(lines[goal], true);
    router.prefetch(href(he, gamePages[goal]));
    if (goal === "lava") { loadLava().catch(() => {}); loadLavaPictures(); } else loadMamad().catch(() => {});
    setBound(goal);
    outing.bound = goal;
    // In the arcade he is on his feet already, so the glow comes at once.
    if (!live || !ready || reduced || arcade) return setFlight("melt");
    outing.flee(true);
    setFlight("up");
  }
  const onDive = useCallback(() => {
    cue("sweep", .8, .8);
    setSpeech(undefined);
    setFlight("melt");
  }, [cue]);
  const stayHere = useCallback(() => {
    outing.flee(false);
    setFlight(undefined);
    setSpeech(undefined);
    if (resumeRadio.current) void resumeRadio.current.play().catch(() => {});
    resumeRadio.current = null;
  }, [outing]);
  const enterLava = useCallback(() => router.push(href(he, gamePages[bound]) + (arcade ? "?from=arcade" : "")), [router, he, arcade, bound]);
  // Neither a lost canvas nor a throttled tab may leave him halfway.
  useEffect(() => {
    if (!flight) return;
    const timer = window.setTimeout(enterLava, flight === "up" ? 6000 : 2500);
    return () => window.clearTimeout(timer);
  }, [flight, enterLava]);
  const standDown = useCallback(() => {
    control.go("idle");
    setMeltdown("idle");
    if (resumeRadio.current) void resumeRadio.current.play().catch(() => {});
    resumeRadio.current = null;
  }, [control]);
  const onBattleResult = useCallback((result: "won" | "caught") => award(result === "won" ? "champion" : "caught"), [award]);
  const onMeltdown = useCallback((phase: MeltdownPhase) => {
    setMeltdown(phase);
    if (phase === "boom") award("boom");
    if (phase === "saved") award("hero");
  }, [award]);
  const closeGame = useCallback(() => {
    outing.reset();
    setGame(undefined);
    setPlayingGame(false);
    setLeaving(false);
    if (resumeRadio.current) void resumeRadio.current.play().catch(() => {});
    resumeRadio.current = null;
  }, [outing]);
  const onOuting = useCallback((end: "there" | "home") => {
    if (end === "there") {
      setSpeech(undefined);
      return setPlayingGame(true);
    }
    closeGame();
    if (desk) say(lines.home);
    else document.getElementById("room-heading")?.focus({ preventScroll: true });
  }, [closeGame, say, desk]);
  const hangShelves = useCallback((element: HTMLDivElement | null) => outing.hang(element ?? undefined), [outing]);
  const wake = useCallback(() => {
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
  const [menuPath, setMenuPath] = useState(path);
  if (menuPath !== path) {
    setMenuPath(path);
    setMenu(false);
  }
  const [previousPath, setPreviousPath] = useState(path);
  if (previousPath !== path) {
    const [previous] = previousPath.split("/");
    const animate = live && ready && !reduced && (
      (previous === "" && book) || (previous === "projects" && path === "")
    );
    setPreviousPath(path);
    if (plainCv) setReady(false);
    setWardrobeOpen(false);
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
    setCameFrom(previous === "arcade" ? "arcade" : undefined);
    setSpeech(undefined);
  }

  useEffect(() => {
    if (!ejecting) return;
    const timer = window.setTimeout(() => setEjecting(false), 300);
    return () => window.clearTimeout(timer);
  }, [ejecting]);

  const visited = useRef(path);
  useLayoutEffect(() => {
    if (path === visited.current) return;
    const visitedResume = visited.current.split("/")[0] === "resume";
    visited.current = path;
    if (dream) queueMicrotask(wake);
    if (control.phase !== "idle") queueMicrotask(standDown);
    if (game) queueMicrotask(closeGame);
    if (flight) queueMicrotask(stayHere);
    if (room === "resume" && visitedResume) return;
    const article = mode === "mobile" && room === "notes" && slug
      ? stage.current?.querySelector("article[data-note]") : null;
    if (article) article.scrollIntoView({ block: "start", behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [path, dream, wake, mode, room, slug, control, standDown, game, closeGame, flight, stayHere]);

  useLayoutEffect(() => {
    // The document has no stage to animate into or out of.
    if (plainCv) {
      lastView.current = undefined;
      return;
    }
    if (!mode || !stage.current) return;
    const previous = lastView.current;
    const next = room ?? (book ? "projects" : arcade ? "arcade" : "about");
    lastView.current = next;
    if (!previous || previous === next || reduced) return;
    // The 3D workbench already choreographs About ↔ Projects and ejection.
    if (live && !room && (arcade || previous === "arcade" || previous === "about" || previous === "projects")) return;
    const direction = Math.sign(views.indexOf(next) - views.indexOf(previous));
    if (mode === "mobile") return;
    const view = enterView(stage.current, he ? -direction : direction, live, room);
    // Pin clicks, reel and printer cues use the same clock as the props.
    const beats = room === "notes" ? [.61, .68, .74, .81] : [room === "resume" ? .675 : .75];
    let beat = 0;
    travelCue.current = (destination, phase) => {
      if (room !== destination) return;
      view.advance(phase);
      if (room && beat < beats.length && phase >= beats[beat]) {
        beat++;
        if (room === "notes") cue("tick", .4, 1.18);
        else if (room === "archive") cue("motor", .6);
        else if (room === "resume") cue("print", .65);
        else cue("keyUp", .6);
      }
      if (phase === 1) travelCue.current = null;
    };
    const watchdog = window.setTimeout(() => view.advance(1), 1900);
    return () => {
      window.clearTimeout(watchdog);
      travelCue.current = null;
      view.cancel();
    };
  }, [arcade, book, cue, he, live, mode, plainCv, reduced, room]);

  useEffect(() => {
    const mouse = window.matchMedia(sceneMedia);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReduced(motion.matches);
    const update = () => {
      try { setEvening(localStorage.getItem("lab-theme") === "dark"); } catch { /* Private browsing */ }
      // React Three Fiber creates its renderer asynchronously. Stay on the
      // poster when the browser has disabled WebGL or offers software only.
      if (plainCv) {
        setMode("poster");
      } else if (mouse.matches) {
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
      setWardrobeOpen(false);
      updateMotion();
      setMenu(false);
    };
    update();
    mouse.addEventListener("change", update);
    motion.addEventListener("change", updateMotion);
    return () => {
      mouse.removeEventListener("change", update);
      motion.removeEventListener("change", updateMotion);
    };
  }, [plainCv]);

  function onProp(prop: Prop) {
    const count = tally.current;
    if (prop === "bug") return openGame("squash");
    if (prop === "key") return openGame("prod");
    if (prop === "hat") {
      cue("boing");
      quirks.mark("hat");
      say(lines.hat);
      award("hat");
    } else if (prop === "mug") {
      cue("sip");
      quirks.mark("sip");
      say(sips[Math.min(sips.length - 1, count.sip++)]);
      if (count.sip >= 3) award("coffee");
    } else {
      cue("pop");
      quirks.mark("poke");
      say(pokes[count.poke++ % pokes.length]);
      if (count.poke >= pokes.length) award("poke");
    }
  }

  function toggleLamp() {
    const now = performance.now();
    const flicks = tally.current.lamp = [...tally.current.lamp.filter(at => now - at < 4000), now];
    if (flicks.length >= 5) {
      tally.current.lamp = [];
      say(lines.lamp);
    }
    cue(evening ? "switch" : "eject", .95);
    setEvening(!evening);
    try { localStorage.setItem("lab-theme", evening ? "light" : "dark"); } catch { /* Session only */ }
  }

  function navigate(path: string) {
    router.push(href(he, path), { scroll: false });
  }

  function onProject(slug: string) {
    if (book && slug === activeProject && !projectView) return;
    cue("tape");
    navigate("projects/" + slug);
  }

  function visit(to: Room) {
    cue(roomSound[to]);
    navigate(to);
  }

  function onEmployer(index: number) {
    cue("paper");
    navigate("resume/" + employers[index]);
  }

  function ejectProject() {
    cue("eject");
    navigate("");
  }

  useEffect(() => {
    if (transitioning || (!egg && (!book || !activeProject))) return;
    const repair = room === "contact" && egg;
    const delay = repair ? duration(selection === 1) : egg ? 2600 : 40;
    const timer = window.setTimeout(() => {
      if (egg) setEgg(false);
      if (repair) setRepaired(true);
      if (!egg || repair) cue("boot");
    }, delay);
    return () => clearTimeout(timer);
  }, [cue, egg, book, activeProject, transitioning, room, selection]);

  useEffect(() => {
    if (!repaired) return;
    const timer = window.setTimeout(() => setRepaired(false), 2500);
    return () => clearTimeout(timer);
  }, [repaired]);

  useEffect(() => {
    if (transitioning) return;
    const focus = window.setTimeout(() => {
      const panel = room === "resume" && document.getElementById("resume-detail");
      if (panel) {
        panel.focus({ preventScroll: true });
        panel.closest("aside")?.scrollIntoView({ block: "nearest" });
      } else if (room || arcade || plainCv) document.getElementById("room-heading")?.focus({ preventScroll: true });
      else if (book) document.getElementById(activeProject === "workbook" && !projectView ? "workbook-heading" : "project-heading")?.focus({ preventScroll: true });
    }, 0);
    return () => clearTimeout(focus);
  }, [room, arcade, slug, detail, book, plainCv, transitioning, activeProject, projectView]);

  const ejectTape = useCallback(() => {
    cue("eject");
    setPlaying(false);
    document.querySelector<HTMLAnchorElement>("[data-selected=true]")?.focus({preventScroll: true});
  }, [cue]);

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (flight) {
        if (flight === "melt") return;
        stayHere();
        say(lines.safe);
        (bound === "lava" ? lavaButton : sirenButton).current?.focus({ preventScroll: true });
      } else if (radioOpen) {
        minimizeRadio();
      } else if (menu) {
        setMenu(false);
        menuToggle.current?.focus();
      } else if (playing) {
        ejectTape();
      } else if (egg) {
        setEgg(false);
      } else if (room === "resume" && detail !== undefined) {
        setSkill(undefined);
        if (slug) router.push(href(he, "resume"), { scroll: false });
      } else if (room === "notes" && slug) router.push(href(he, "notes"), { scroll: false });
      else if (room || book || arcade || plainCv) router.push(href(he));
      else { setRequested(null); setPillar(null); }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [menu, book, arcade, plainCv, room, slug, detail, egg, playing, radioOpen, router, he, ejectTape, flight, bound, stayHere, say]);

  function selectPillar(index: number) {
    const melody = tally.current.melody = (tally.current.melody + index).slice(-7);
    if (melody === "0123210") {
      quirks.mark("party");
      cue("sparkle");
      // Phones show a still image, so the party lights are a filter there.
      if (mode === "mobile" && !reduced) stage.current?.querySelector("." + styles.visual)?.animate(
        [0, 90, 200, 300, 360].map(hue => ({ filter: `hue-rotate(${hue}deg) saturate(1.5)` })), { duration: 1800, iterations: 4 });
      say(lines.disco);
      award("disco");
    }
    const next = index === requested ? null : index;
    setRequested(next);
    if (!live || reduced || !ready || (next ?? 0) === (pillar ?? 0)) {
      setPillar(next);
      cue(levers[next ?? 0] ?? "switch");
    }
  }

  function openGame(next: Game) {
    if (game || meltdown !== "idle") return;
    pauseRadio();
    cue(gameSound[next], .85, next === "signal" ? 1.8 : 1);
    if (desk) say(lines[next]);
    outing.reset();
    setPlayingGame(false);
    setLeaving(false);
    setGame(next);
  }
  function leaveGame() {
    cue("eject");
    setPlayingGame(false);
    if (!live || !ready || !outing.away) return closeGame();
    setLeaving(true);
    outing.finish();
  }
  // One shelf of the cabinet. Two of the games are played at his desk, so
  // walk back there first.
  function onPick(pick: GamePick) {
    if (pick === "lava" || pick === "mamad") return runTo(pick);
    if (pick === "prod" || pick === "squash" || pick === "signal") return openGame(pick);
    cue(pick === "dare" ? "impact" : "sparkle");
    navigate("");
    window.setTimeout(() => {
      if (location.pathname.replace(/\/$/, "") !== href(he)) return;
      if (pick === "dare") surprise();
      else fallAsleep();
    }, reduced ? 150 : live && ready ? 2300 : 1000);
  }

  function surprise() {
    if (book) return;
    if (egg) return setEgg(false);
    setRepaired(false);
    // The console on Contact keeps its repair crew. The one on the desk
    // is a different kind of button.
    if (!room) {
      if (meltdown !== "idle") return;
      pauseRadio();
      control.go("armed");
      setMeltdown("armed");
      return;
    }
    cue("alarm");
    setEgg(true);
  }

  useEffect(() => {
    if (!speech || speech.held) return;
    const timer = window.setTimeout(() => setSpeech(undefined), 3200);
    return () => window.clearTimeout(timer);
  }, [speech]);

  // Above any open game: a popover joins the top layer after the dialog.
  const toast = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = toast.current;
    if (fresh) cue("bell", .65);
    if (!fresh || !el?.showPopover) return;
    el.showPopover();
    return () => { if (el.isConnected) el.hidePopover(); };
  }, [fresh, cue]);

  const complete = found.length === album.length;
  useEffect(() => {
    if (!fresh || !complete) return;
    const timer = window.setTimeout(() => say(lines.album), 3400);
    return () => window.clearTimeout(timer);
  }, [fresh, complete, say]);

  // Left alone at the desk for a while, he nods off.
  const idle = !path && !dream && !game && !flight && !wardrobeOpen && meltdown === "idle" && mode !== null;
  useEffect(() => {
    if (!idle) return;
    let timer = 0;
    const doze = () => {
      quirks.nap(true);
      say(lines.nap, true);
      award("nap");
    };
    const stir = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(doze, 40_000);
      if (!quirks.napping) return;
      quirks.nap(false);
      say(lines.wake);
    };
    stir();
    const events = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach(event => window.addEventListener(event, stir, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach(event => window.removeEventListener(event, stir));
      if (quirks.napping) {
        quirks.nap(false);
        setSpeech(undefined);
      }
    };
  }, [idle, quirks, say, award]);

  useEffect(() => {
    const code = "ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a".split(" ");
    let typed: string[] = [];
    const press = (pressed: string) => {
      typed = [...typed, pressed].slice(-code.length);
      // The two letters sit on the same physical keys on a Hebrew layout.
      const heard = typed.map(key => key === "נ" ? "b" : key === "ש" ? "a" : key);
      if (heard.join() !== code.join()) return;
      setMasterBall(true);
      say(lines.konami);
      award("konami");
    };
    const listen = (event: KeyboardEvent) => press(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    // On a phone: eight swipes, then two taps.
    let from = { x: 0, y: 0 };
    const down = ({ changedTouches: [touch] }: TouchEvent) => { from = { x: touch.clientX, y: touch.clientY }; };
    const up = ({ changedTouches: [touch] }: TouchEvent) => {
      const x = touch.clientX - from.x, y = touch.clientY - from.y;
      if (Math.max(Math.abs(x), Math.abs(y)) < 24) press(typed.at(-1) === "b" ? "a" : "b");
      else if (Math.abs(x) > Math.abs(y)) press(x > 0 ? "ArrowRight" : "ArrowLeft");
      else press(y > 0 ? "ArrowDown" : "ArrowUp");
    };
    window.addEventListener("keydown", listen);
    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchend", up, { passive: true });
    return () => {
      window.removeEventListener("keydown", listen);
      window.removeEventListener("touchstart", down);
      window.removeEventListener("touchend", up);
    };
  }, [say, award]);

  useEffect(() => {
    let title = "";
    const away = () => {
      if (document.hidden) {
        title = document.title;
        document.title = he ? "אלכס מחכה לך ☕" : "Alex kept your seat warm ☕";
      } else if (title) document.title = title;
    };
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
  }, [he]);

  useEffect(() => {
    console.log("%cYou opened the back of the machine.%c\nIt runs on Next.js, three.js and too much coffee.\n" + album.length + " stickers are hidden around the lab. If you like finding out how things work, say hi: " + location.origin + href(he, "contact"),
      "font: 800 18px system-ui; color: #f23b32", "font: 14px system-ui");
  }, [he]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(""), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  function openSignal() {
    setMenu(false);
    setRadioOpen(false);
    if (desk || arcade) return openGame("signal");
    // From any other room the way to the bench goes past the cabinet.
    cue("static", .65, 1.8);
    navigate("arcade");
    window.setTimeout(() => {
      if (location.pathname.replace(/\/$/, "") === href(he, "arcade")) openGame("signal");
    }, reduced ? 150 : live && ready ? 2300 : 700);
  }

  function openRadio() {
    cue("rattle", .76, 1.55);
    setMenu(false);
    setRadioOpen(true);
  }

  function minimizeRadio() {
    setRadioOpen(false);
    radioToggle.current?.focus({ preventScroll: true });
  }

  function tune(station: number) {
    if (station !== tuning) cue(station ? "static" : "switch", .65, 1.6);
    if (station) setPlaying(false);
    setRadioPlaying(false);
    setTuning(station);
  }

  async function onAction(index: number) {
    if (room === "archive") {
      if (index < 0) return ejectTape();
      cue("tape");
      setRadioOpen(false);
      tune(0);
      setSelection(index);
      setPlaying(true);
      return;
    }
    if ((!room || room === "notes") && !book && index === 4) {
      return openRadio();
    }
    if (room === "contact" && index === 1) return surprise();
    if (room === "contact" && egg && index === 2) return;
    if (room === "contact") {
      cue(index === 2 ? "switch" : "shutter");
      if (index === 2) return setSelection(value => 1 - value);
      try {
        await navigator.clipboard.writeText(contact);
        setCopied(he ? "הכתובת הועתקה" : "Email copied");
      } catch {
        setCopied(he ? "אפשר להעתיק את הכתובת ידנית" : "Select the email to copy it");
      }
    } else if (room === "resume") {
      cue("print");
      setSkill(undefined);
      setSelection(value => value + 1);
      if (index === 0) {
        const link = document.createElement("a");
        link.href = pdf;
        link.download = "";
        link.click();
      } else window.print();
    } else setSelection(index);
  }

  function inspectResume(next?: number) {
    cue(next === undefined ? "brush" : "paper");
    if (employer >= 0) navigate("resume");
    setSkill(next);
    setSelection(value => value + 1);
  }

  const { roles, skills } = resumeItems(cvData);
  const slip = detail === undefined ? undefined
    : roles[detail] ? companyName(roles[detail].company, he) : skills[detail - roles.length]?.label;
  const language = locale.toUpperCase();
  const switchLanguage = he ? "מעבר לאנגלית" : "Switch to Hebrew";
  const balloon = <div ref={bubble} dir={he ? "rtl" : "ltr"} className={styles.speech} role="status" data-shown={!!speech && desk}>{desk && speech?.text}</div>;
  const arcadeLabel = he ? "ארקייד" : "Arcade";
  const shelf = fresh && (secretAlbum.includes(fresh as Secret) ? secretAlbum : endingAlbum);
  const controls = (
    <>
      <Link scroll={false} className={styles.pad} href={href(he, "arcade")} aria-current={arcade ? "page" : undefined}
        aria-label={arcadeLabel} title={arcadeLabel} onClick={() => { setMenu(false); if (!arcade) cue("coin"); }}><Gamepad2 /></Link>
      <button className={styles.lighting} aria-label={he ? "מצב כהה" : "Dark mode"}
        title={he ? "מצב כהה" : "Dark mode"} aria-pressed={evening} onClick={toggleLamp}>
        {evening ? <Sun /> : <Moon />}
      </button>
      <a className={styles.language} href={href(!he, path)} dir="ltr" hrefLang={he ? "en" : "he"}
        onClick={() => { document.cookie = `NEXT_LOCALE=${he ? "en" : "he"}; path=/; max-age=31536000; SameSite=Lax`; }}
        title={switchLanguage} aria-label={`${language} · ${switchLanguage}`}>{language}</a>
    </>
  );

  function unlock(event: React.SyntheticEvent) {
    if (!(event.target as Element).closest("[data-sound]")) studio.unlock();
  }

  return (
    <SoundContext value={audio}>
    <div ref={stage} className={`${font} ${styles.lab}`} dir={he ? "rtl" : "ltr"}
      data-cv={plainCv || undefined}
      data-mode={failed ? "poster" : mode ?? "static"} data-evening={evening} data-room={room ?? (arcade ? "arcade" : undefined)} data-playing={playing} data-project={book ? cartridge : undefined} data-transition={transitioning} data-book={book} data-ready={live && ready} data-egg={egg || panicking} data-meltdown={meltdown !== "idle"} data-game={flight && live && ready ? "live" : game && live && ready ? leaving ? "leaving" : "live" : undefined} data-from={cameFrom}
      onPointerDownCapture={e => { if (e.pointerType === "mouse" && e.button === 0) unlock(e); }}
      onKeyDownCapture={e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== "Escape") unlock(e); }}
      onClickCapture={unlock}
      onClick={e => {
        const control = (e.target as Element).closest("button, a[href], summary");
        if (control && !control.hasAttribute("data-sound")) studio.tap(control);
      }}
      onPointerDown={(e) => {
        if (!(e.target as Element).closest("[data-radio]")) setRadioOpen(false);
        if (!nav.current?.contains(e.target as Node) && !menuToggle.current?.contains(e.target as Node)) setMenu(false);
      }}>
      {/* The model is most of the download. Start it with the page, behind the
          poster and the scripts, on the screens that will show it. */}
      {!plainCv && [rigFile, bodyFile].map(file => <link key={file} rel="preload" as="fetch" href={file}
        type="model/gltf-binary" media={sceneMedia} crossOrigin="anonymous" fetchPriority="low" />)}
      <header className={styles.bar} data-tuned={!!tuning} data-expanded={radioOpen}>
        <Link scroll={false} className={styles.brand} href={href(he)} onClick={() => setMenu(false)}>
          <Image src="/AceDZN_Logo.svg" width={52} height={52} alt="" /><span>{displayName}</span>
        </Link>
        <nav ref={nav} id="lab-nav" data-open={menu} aria-label={he ? "ניווט" : "Main"}>
          <Link scroll={false} href={href(he)} aria-current={!path ? "page" : undefined} onClick={() => { setMenu(false); cue("eject"); }}>{he ? "אודות" : "About"}</Link>
          <Link scroll={false} href={href(he, "projects")} aria-current={book ? "page" : undefined} onClick={() => { setMenu(false); cue("drawer"); }}>{he ? "פרויקטים" : "Projects"}</Link>
          {rooms.map((key,i) => (
            <Link scroll={false} key={key} data-preview={preview === key} href={href(he, key)} aria-current={room === key ? "page" : undefined}
              onClick={() => { setMenu(false); if (room !== key) cue(roomSound[key]); }}>
              {roomNames[i]}
            </Link>
          ))}
          <div>{controls}</div>
        </nav>
        <div className={styles.tools}>
          {live && ready && <button className={styles.wardrobe} aria-haspopup="dialog" title={wardrobeLabel}
            aria-label={wardrobeLabel} onClick={() => { cue("fabric"); setRadioOpen(false); setWardrobeOpen(true); }}>
            <Shirt />
          </button>}
          <div className={styles.tuner} data-radio>
            <button ref={radioToggle} aria-label={tunerLabel}
              title={tunerLabel} aria-haspopup="dialog" aria-expanded={radioOpen} aria-controls="lab-radio"
              onClick={radioOpen ? minimizeRadio : openRadio}>
              <Radio aria-hidden="true" />
            </button>
            {(radioPlaying || tuning === 2) && <button title={stopLabel} aria-label={stopLabel} onClick={() => { tune(0); minimizeRadio(); }}>
              <Square fill="currentColor" />
            </button>}
          </div>
          <SoundButton />
          {controls}
          <Link className={styles.cv} href={href(he, "cv")} aria-current={plainCv ? "page" : undefined}
            onClick={() => { setMenu(false); cue("stamp"); }}>
            <span>{he ? "קו״ח להדפסה" : "Plain resume"}</span>
            <span>{he ? "קו״ח" : "CV"} <ArrowUpRight /></span>
          </Link>
          <button aria-label={he ? "תפריט" : "Menu"} aria-controls="lab-nav" ref={menuToggle}
            aria-expanded={menu} onClick={() => { cue(menu ? "keyUp" : "fabric", .8, 1.5); setMenu(!menu); }}>{menu ? <X /> : <Menu />}</button>
        </div>
      </header>
      {dream && <Dream mist={mist} live={live && ready} he={he} tossing={tossing} reduced={reduced} master={masterBall} onResult={onBattleResult} onWake={wake}/>}
      <div ref={toast} popover="manual" role="status" className={styles.toast}>{fresh && <>
        <i aria-hidden="true">{stickers[fresh].icon}</i>
        <span><small>{he ? "מדבקה חדשה" : "New sticker"} · <bdi dir="ltr">{shelf!.filter(id => found.includes(id)).length}/{shelf!.length}</bdi></small><b>{he ? stickers[fresh].he : stickers[fresh].name}</b></span>
      </>}</div>
      {flight && <div className={lavaStyle.lava} data-melt={flight === "melt"} data-to={bound} data-now={!live || !ready} aria-hidden="true"
        onAnimationEnd={event => { if (event.pseudoElement === "::after") enterLava(); }} />}
      {game && <GameHud key={game} {...{ game, he, reduced, found, evening }} out={outing} home={arcade ? he ? "חזרה לארקייד" : "Back to the arcade" : he ? "חזרה לשולחן" : "Back to the desk"} live={live && ready} playing={playingGame} onArrive={onOuting} onAward={award} onLeave={leaveGame} />}
      {meltdown !== "idle" && <MeltdownFilm {...{ he, reduced, control }} live={live && ready} phase={meltdown} setPhase={onMeltdown} onClose={standDown} />}
      {live && ready && wardrobe && wardrobeOpen && <Wardrobe he={he} outfit={wardrobe.custom ?? wardrobe.daily}
        daily={!wardrobe.custom} change={outfit => { cue("fabric", .7, 1.35); updateOutfit(outfit); }} onClose={() => setWardrobeOpen(false)} />}
      <MusicRadio open={radioOpen} onMinimize={minimizeRadio} onSignal={openSignal} he={he} title={radioLabel} tuning={tuning} tune={tune} onPlayback={setRadioPlaying} />
      {plainCv ? <div className={he ? undefined : font}>{children}</div> : <div className={styles.stage} data-toss={tossing}>
        {!room && !arcade && (!book || transitioning) && <section className={styles.intro} inert={book || transitioning}>
            <h1>{title}</h1>
            <p aria-live="polite">
              <span className={pillar !== null ? styles.mobileBio : undefined}>{bio}</span>
              {pillar !== null && <span className={styles.pillar}>
                <strong>{pillars[pillar].title}</strong><br />{pillars[pillar].description}
              </span>}
            </p>
            <div><b>{displayName}</b> · <bdi>{he ? "סמנכ״ל פיתוח · הנדסת הקשר ל־AI" : "VP R&D · Context Engineer"}</bdi></div>
            <div className={styles.actions}>
              <Link scroll={false} className={styles.primary} href={href(he, "projects")} data-explore onClick={() => cue("drawer")}>
                <FlaskConical />{he ? "למעבדה" : "Explore the lab"}<ArrowRight />
              </Link>
              <a href={pdf} download><Download />{he ? "הורדת קו״ח" : "Download CV"}</a>
            </div>
        </section>}
        {live && !ready && <div className={styles.loader}>
          <span role="status">{he ? "טוענים את המעבדה בתלת־ממד" : "Loading 3D lab"}</span>
          <button onClick={onFail}>{he ? "להמשיך ללא תלת־ממד" : "Use still version"}</button>
        </div>}
        <div className={styles.visual} dir="ltr" aria-hidden={live && !desk && !arcade}
          style={{ "--wide": `url("${imageBase}-wide.webp")`, "--phone": `url("${imageBase}.webp")` } as CSSProperties}>
          {live && wardrobe && (
            <Fallback onFail={onFail}>
              <Scene {...{ quirks, bubble, onProp, lavaButton, sirenButton, onDive }} onSignal={openSignal} corner={arcade} outing={outing} game={live && ready ? game : undefined} onOuting={onOuting} egg={egg || panicking} he={he} outfit={wardrobe.custom ?? wardrobe.daily} mist={mist} dream={dream} dreamButton={dreamButton} onBattle={onBattle} onPreview={setPreview} onVisit={visit} evening={evening} onLamp={toggleLamp} tuning={tuning} playing={playing} slip={slip} room={room} email={contact} selection={selection} onAction={onAction} {...{ knobs, dialTurns, book, reduced, control, meltdown, transitioning, onArrive, onTravel, onReady, onFail }}
                pillar={requested ?? 0} onLatch={index => {
                  if (index === (requested ?? 0) && requested !== pillar) {
                    setPillar(requested);
                    cue(levers[index] ?? "switch");
                  }
                }} onPillar={selectPillar} activeProject={cartridge} onEmployer={onEmployer} onProject={onProject} onEject={ejectProject}
                onLoad={() => onProject("workbook")} onEgg={surprise} />
            </Fallback>
          )}
          {desk && !transitioning && !egg && !game && meltdown === "idle" &&
            <button ref={dreamButton} onClick={fallAsleep} aria-haspopup="dialog"
              className={dreamStyle.trigger} data-model={live && ready} data-phone={mode === "mobile"}
              aria-label={he ? "כדור חלומות · קרב פוקימון" : "Dream ball · Pokémon battle"}>
              <span />
            </button>}
          {desk && !transitioning && !egg && !game && meltdown === "idle" &&
            <button ref={lavaButton} className={lavaStyle.lamp} data-model={live && ready} data-phone={mode === "mobile"}
              onClick={() => runTo("lava")} aria-label={he ? "מנורת לבה · הרצפה היא לבה" : "Lava lamp · The Floor Is Lava"}>
              <span />
            </button>}
          {desk && !transitioning && !egg && !game && meltdown === "idle" &&
            <button ref={sirenButton} className={lavaStyle.siren} data-model={live && ready} data-phone={mode === "mobile"}
              onClick={() => runTo("mamad")} aria-label={he ? "משואת אזעקה · צבע אדום" : "Siren · Red Alert"}>
              <span />
            </button>}
          {mode === "mobile" && <span aria-hidden="true" className={styles.previous}><span /></span>}
          {!live && (desk || room === "notes") && (
            <button className={styles.radio} aria-label={radioLabel} aria-haspopup="dialog" onClick={openRadio} />
          )}
          {room && room !== "notes" && mode === "mobile" && !playing && (
            <TouchTargets {...{room, he, onAction}} selection={selection} />
          )}
          {arcade && mode === "mobile" && gameList.map(({ id, title }) => <button key={id} data-shelf={id} className={styles.shelf}
            aria-label={title[he ? 1 : 0]} onClick={() => onPick(id)} />)}
          {arcade && live && <div ref={hangShelves} hidden className={styles.shelves} onPointerLeave={() => outing.aimAt()}>
            {gameList.map(({ id, title, info }) => <button key={id} data-shelf={id} aria-label={title[he ? 1 : 0] + ". " + info[he ? 1 : 0]}
              onPointerEnter={() => outing.aimAt(id)} onFocus={() => outing.aimAt(id)} onBlur={() => outing.aimAt()} onClick={() => onPick(id)} />)}
          </div>}
          {(desk || book) && mode === "mobile" && !playing && (book ? (
            <>
              {root && cartridge !== "projects" && <button className={styles.cartridge}
                aria-label={he ? "הוצאת המחסנית של " + root.name : "Eject " + root.name + " cartridge"}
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
              <button className={styles.console} aria-label={he ? "פתיחת החוברת" : "Load Workbook"}
                onClick={() => onProject("workbook")} />
              <div className={styles.levers}>
                {pillars.map(({ title }, i) => (
                  <button key={title} aria-label={title} aria-pressed={pillar === i} data-lit={(pillar ?? 0) === i}
                    onClick={() => selectPillar(i)} />
                ))}
              </div>
              {rooms.map((to, i) => <Link prefetch={false} scroll={false} key={to} data-desk={to} href={href(he, to)} aria-label={roomNames[i]}
                onClick={() => cue(roomSound[to])} className={styles.deskLink} />)}
              <button className={styles.hat} aria-label={he ? "הכובע של אלכס" : "Alex’s hat"} onClick={() => onProp("hat")} />
              <button className={styles.face} aria-label={he ? "אלכס" : "Alex"} onClick={() => onProp("head")} />
              <button className={styles.mug} aria-label={he ? "ספל הקפה" : "Coffee mug"} onClick={() => onProp("mug")} />
              <button className={styles.key} aria-label={he ? "המפתח ללא לגעת בפרודקשן" : "Key to Don’t Touch Prod"} onClick={() => onProp("key")} />
              <button className={styles.beetle} aria-label={he ? "חיפושית: מחץ באגים" : "Beetle: Bug Squash"} onClick={() => onProp("bug")} />
              {balloon}
              <button className={styles.alarm} aria-label={he ? "הכפתור האדום" : "Red button"}
                onClick={surprise} />
            </>
          ))}
        </div>
        {room === "archive" && playing && <Receiver {...{he, selection}} live={live && ready} play={onAction} stop={ejectTape} />}
        {room === "archive" && <Archive {...{he, selection, playing}} knobs={live ? knobs : undefined}
          posterTurns={mode === "mobile" && !playing ? dialTurns : undefined} turn={channel => {
          if (channel === Number(selection >= projectTapes.length)) cue("tick");
          setDialTurns(turns => turns.map((count, i) => count + Number(channel === i)));
        }} play={onAction} seek={index => {
          cue("rattle", .65, 1.55);
          const broadcast = index >= projectTapes.length;
          if (broadcast !== (selection >= projectTapes.length)) {
            navigate(broadcast ? "archive/bikoreshet" : "archive");
            return;
          }
          setPlaying(false);
          setSelection(index);
        }} />}
        {room === "resume" && <Resume detail={detail} setDetail={inspectResume} cv={cvData} {...{he, selection, onAction}} />}
        {room === "contact" && <Contact {...{selection, onAction, he, copied, egg}} email={contact} />}
        {mode !== "mobile" && balloon}
        {children}
        {((book && !transitioning) || ejecting) && (
          !project ? <Catalogue {...{he, projects, ejecting}} />
          : projectView === "details" || !hasCartridge(project.slug) ? <ProjectStory key={activeProject} {...{he, project, projects, ejecting, onProject}} />
          : project.slug === "workbook" ? <Workbook {...{he, network, projects, onProject, ejecting}} eject={ejectProject} />
          : <ProjectPanel key={activeProject} {...{he, project, projects, onProject, ejecting}} eject={ejectProject} />
        )}
        {arcade && <Arcade {...{ he, found, onPick }} away={!!game && !leaving} />}
        {desk && (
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
      </div>}
    </div>
    </SoundContext>
  );
}

// Hit areas follow the physical controls in each portrait render. The panels
// below expose the same actions as text for keyboard and screen reader users.
function TouchTargets({ room, he, selection, onAction }: {
  room: Exclude<Room, "notes">;
  he: boolean;
  selection: number;
  onAction: (index: number) => void;
}) {
  const targets: [string, number, number, number, number, number][] = room === "archive"
    ? [[he ? "ניגון קלטת" : "Play tape", selection, 58, 44, 32, 40]]
    : room === "resume"
      ? [[he ? "הורדת PDF" : "Download PDF", 0, 73, 58, 34, 53]]
      : [
        [he ? "העתקת כתובת דוא״ל" : "Copy email", 0, 71, 33, 29, 31],
        [he ? "הכפתור האדום" : "Red button", 1, 77, 69, 15, 23],
        [he ? "מספר הסוכנים" : "Toggle agents", 2, 59, 64, 15, 20],
      ];
  return <>
    {room === "archive" && <span key={selection} className={styles.channel} data-broadcast={selection >= projectTapes.length} aria-hidden="true"
      style={{ backgroundImage: reels[selection].mark ? `url(/lab/reel-${reels[selection].mark}.webp)` : undefined }}>
      {selection > 0 && !reels[selection].mark && <b dir={he ? "rtl" : "ltr"}>
        {selection >= projectTapes.length && <small>{he ? "ביקורשת · ערוץ 02" : "BIKORESHET · CH 02"}</small>}
        {he ? reels[selection].he : reels[selection].title}
        <small><bdi dir="auto">{he ? reels[selection].periodHe : reels[selection].period}</bdi> · {reels[selection].time}</small>
      </b>}
    </span>}
    {room === "resume" && selection > 0 && <span key={selection} className={styles.feed} aria-hidden="true" />}
    {room === "contact" && <span className={styles.agents} data-team={selection === 1} aria-hidden="true" />}
    {targets.map(([label, index, x, y, w, h]) => (
      <button key={label} className={styles.touchTarget} aria-label={label} onClick={() => onAction(index)}
        aria-pressed={room === "contact" && index === 2 ? selection === 1 : undefined}
        style={{ left: x + "%", top: y + "%", width: w + "%", height: h + "%" }} />
    ))}
  </>;
}
