"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Download, FlaskConical, Menu, Moon, Radio, Square, Sun, Volume2, VolumeX, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { playSound } from "./sound";
import { MusicRadio, stationName } from "./music-radio";
import { ProjectPanel } from "./projects";
import { Catalogue, ProjectStory, hasCartridge, projectPath, projectRoot, type LabProject } from "./catalogue";
import { duration } from "./incident-timing";
import { Workbook } from "./workbook";
import type { Cv } from "@/lib/cv";
import { projects as projectTapes, reels } from "./reels";
import { Archive, Receiver } from "./archive";
import { employers, Resume, resumeItems } from "./history";
import { FieldPanels } from "./field-panels";
import { rooms, titles, type Room } from "./rooms";
import styles from "./lab.module.css";

const Scene = dynamic(() => import("./scene"), { ssr: false });
const views = ["about", "projects", ...rooms] as const;

// Start after the hash change has committed the new panel, before its first
// paint. Keep the camera independent so a second navigation can interrupt it.
function enterView(root: HTMLElement, direction: number, mobile: boolean, live: boolean, room?: Room) {
  const stage = root.querySelector("." + styles.stage)!;
  const visual = stage.querySelector<HTMLElement>("." + styles.visual)!;
  const panel = stage.querySelector(":scope > :is(article,section):not([inert])");
  const animations: Animation[] = [];
  const ease = "cubic-bezier(.2,.78,.2,1)";
  const moving = live && root.dataset.ready === "true";
  const previous = visual.querySelector<HTMLElement>("." + styles.previous);
  if (live) {
    // The prop hit areas travel with the camera until it rounds the corner.
    visual.inert = moving;
  } else {
    // Hold the decoded poster across the change. Slide the old image
    // aside like a print, keeping the incoming controls on their own layer.
    if (previous?.style.backgroundImage) {
      animations.push(previous.animate([
        { opacity: 1, transform: "none" },
        { opacity: 1, offset: .17 },
        { opacity: 0, transform: `translateX(${-direction * 86}%) rotate(${-direction * 6}deg)` },
      ], { duration: 396, easing: "cubic-bezier(.47,0,.25,1)" }));
    }
    animations.push(visual.animate([
      { transform: `translateX(${direction * 2.7}%) scale(.948)` },
      { transform: "none" },
    ], { duration: 440, easing: ease }));
  }
  if (panel) {
    const hinge = direction > 0 ? "left center" : "right center";
    const start = mobile ? "translateY(18px)" :
      `perspective(1300px) translateX(${direction * 18}%) rotateY(${direction * 21}deg)`;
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
      if (!mobile && control.parentElement?.dataset.expanded === "false") continue;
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
  const roomNames = he ? ["ארכיון","קורות חיים","רשימות","צרו קשר"] : ["Archive","Resume","Notes","Contact"];
  const [preview, setPreview] = useState<Room>();
  const [room, setRoom] = useState<Room>();
  const [evening, setEvening] = useState(false);
  const [tuning, setTuning] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selection, setSelection] = useState(0);
  const knobs = useRef<HTMLDivElement>(null);
  const [dialTurns, setDialTurns] = useState([0, 0]);
  const [activeProject, setActiveProject] = useState("workbook");
  const network = activeProject === "workbook/network";
  const project = projects.find(p => projectPath(p.slug) === (network ? "workbook" : activeProject));
  const root = project && projectRoot(projects, project);
  const cartridge = root && hasCartridge(root.slug) ? root.slug : "projects";
  const [detail, setDetail] = useState<number>();
  const [copied, setCopied] = useState("");
  const [book, setBook] = useState(false);
  const [transition, setTransition] = useState(false);
  const [ejecting, setEjecting] = useState(false);
  const [menu, setMenu] = useState(false);
  const [mode, setMode] = useState<"mobile" | "poster" | "webgl" | null>(null);
  const [reduced, setReduced] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [sound, setSound] = useState(false);
  const [requested, setRequested] = useState<number | null>(null);
  const [pillar, setPillar] = useState<number | null>(null);
  const [egg, setEgg] = useState(false);
  const [repaired, setRepaired] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const [radioOpen, setRadioOpen] = useState(false);
  const radioLabel = he ? "הרדיו של אלכס" : "Alex’s radio";
  const radioToggle = useRef<HTMLButtonElement>(null);
  const stopLabel = he ? "עצירת הרדיו" : "Stop radio";
  const effectsLabel = he ? "אפקטים קוליים" : "Sound effects";
  const menuToggle = useRef<HTMLButtonElement>(null);
  const explore = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const lastView = useRef<(typeof views)[number] | undefined>(undefined);
  const travelCue = useRef<((room: Room | undefined, phase: number) => void) | null>(null);
  const onTravel = useCallback((room: Room | undefined, phase: number) => travelCue.current?.(room, phase), []);
  const onArrive = useCallback(() => setTransition(false), []);
  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setFailed(true), []);
  const live = mode === "webgl" && !failed;
  const transitioning = live && ready && transition && !reduced;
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
    const view = enterView(stage.current, he ? -direction : direction, mode === "mobile", live, room);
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
    return () => {
      travelCue.current = null;
      view.cancel();
    };
  }, [book, he, live, mode, reduced, room]);

  useEffect(() => {
    const mouse = window.matchMedia("(min-width: 960px) and (min-aspect-ratio: 6/5) and (hover: hover) and (pointer: fine)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReduced(motion.matches);
    const update = () => {
      // React Three Fiber creates its renderer asynchronously. Stay on the
      // poster when the browser has disabled WebGL or offers software only.
      if (mouse.matches) {
        const context = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
        setMode(context ? "webgl" : "poster");
        context?.getExtension("WEBGL_lose_context")?.loseContext();
      } else setMode("mobile");
      if (!mouse.matches) setReady(false);
      updateMotion();
      setMenu(false);
    };
    let exitTimer: number;
    const sync = (event?: Event) => {
      if (!event) {
        try { setEvening(localStorage.getItem("lab-theme") === "dark"); } catch { /* Private browsing */ }
      }
      const [slug, detail] = location.hash.slice(1).split("/");
      const path = location.hash.slice(1);
      const panel = slug === "projects" || hasCartridge(slug);
      const nextRoom = rooms.find(key => key === slug);
      const companyIndex = employers.indexOf(detail);
      if (event && !mouse.matches && !motion.matches) {
        const previous = stage.current?.querySelector<HTMLElement>("." + styles.previous);
        if (previous?.parentElement) {
          const photo = getComputedStyle(previous.parentElement);
          previous.style.backgroundImage = photo.backgroundImage;
          previous.style.backgroundPosition = photo.backgroundPosition;
        }
      }
      setDetail(nextRoom === "resume" && companyIndex >= 0 ? companyIndex : undefined);
      if (panel) setActiveProject(path);
      setRoom(nextRoom);
      setRadioOpen(false);
      setPlaying(false);
      setCopied("");
      setRepaired(false);
      setSelection(nextRoom === "archive" && detail === "bikoreshet" ? projectTapes.length : 0);
      const animate = panel !== (stage.current?.dataset.book === "true") && !nextRoom && !stage.current?.dataset.room && !!event && !motion.matches && stage.current?.dataset.ready === "true";
      const exit = animate && !panel && stage.current?.dataset.book === "true";
      window.clearTimeout(exitTimer);
      setEjecting(exit);
      if (exit) exitTimer = window.setTimeout(() => setEjecting(false), 300);
      setTransition(animate);
      setBook(panel);
      setMenu(false);
      setEgg(false);
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    sync();
    update();
    window.addEventListener("hashchange", sync);
    mouse.addEventListener("change", update);
    motion.addEventListener("change", updateMotion);
    return () => {
      window.clearTimeout(exitTimer);
      window.removeEventListener("hashchange", sync);
      mouse.removeEventListener("change", update);
      motion.removeEventListener("change", updateMotion);
      void audio.current?.close();
    };
  }, [projects]);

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

  function onProject(slug: string) {
    if (book && projectPath(slug) === activeProject) return;
    cue("click");
    location.hash = projectPath(slug);
  }

  function visit(to: Room) {
    cue("click");
    location.hash = to;
  }

  function onEmployer(index: number) {
    cue("click");
    location.hash = "resume/" + employers[index];
  }

  function changeView(next: boolean) {
    setMenu(false);
    if (!room && next === book && (!book || activeProject === "projects")) return;
    cue(next ? "click" : "eject");
    location.hash = next ? "projects" : "about";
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
      else if (book) document.getElementById(activeProject === "workbook" ? "workbook-heading" : "project-heading")?.focus({ preventScroll: true });
      else if (location.hash === "#about") explore.current?.focus({ preventScroll: true });
    }, 0);
    return () => clearTimeout(focus);
  }, [room, book, transitioning, activeProject]);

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
      } else if (room || book) location.hash = "about";
      else { setRequested(null); setPillar(null); }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [menu, book, room, egg, playing, radioOpen]);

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
    document.querySelector<HTMLButtonElement>("[data-selected=true]")?.focus({preventScroll: true});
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
      setDetail(undefined);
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
    cue("print");
    setDetail(next);
    setSelection(value => value + 1);
  }

  const { roles, skills } = resumeItems(cvData);
  const slip = detail === undefined ? undefined
    : roles[detail]?.company.split(" (החוברת)")[0] ?? skills[detail - roles.length]?.label;
  const languageTarget = room === "resume" && detail !== undefined && employers[detail]
    ? "resume/" + employers[detail]
    : room === "archive" && selection >= projectTapes.length ? "archive/bikoreshet"
    : room ?? (book ? activeProject : "");

  const controls = (
    <>
      <button className={styles.lighting} aria-label={he ? "מצב כהה" : "Dark mode"}
        title={he ? "מצב כהה" : "Dark mode"} aria-pressed={evening} onClick={toggleLamp}>
        {evening ? <Sun /> : <Moon />}
      </button>
      <button aria-label={effectsLabel} title={effectsLabel} aria-pressed={sound} onClick={toggleSound}>
        {sound ? <Volume2 /> : <VolumeX />}
      </button>
      <a href={`/${he ? "en" : "he"}/lab${languageTarget ? "#" + languageTarget : ""}`} dir="ltr"
        aria-label={he ? "English" : "עברית"}>EN · HE</a>
    </>
  );

  return (
    <div ref={stage} className={`${font} ${styles.lab}`} dir={he ? "rtl" : "ltr"}
      data-evening={evening} data-room={room} data-playing={playing} data-project={book ? cartridge : undefined} data-transition={transitioning} data-book={book} data-ready={live && ready} data-egg={egg}
      onPointerDown={(e) => {
        if (!(e.target as Element).closest("[data-radio]")) setRadioOpen(false);
        if (!nav.current?.contains(e.target as Node) && !menuToggle.current?.contains(e.target as Node)) setMenu(false);
      }}>
      <header className={styles.bar} data-tuned={!!tuning} data-expanded={radioOpen}>
        <button className={styles.brand} dir="ltr" onClick={() => changeView(false)}>
          <Image src="/AceDZN_Logo.svg" width={52} height={52} alt="" /><span>Alex Sindalovsky</span>
        </button>
        <nav ref={nav} id="lab-nav" data-open={menu} aria-label={he ? "ניווט" : "Main"}>
          <button aria-current={!room && !book ? "page" : undefined} onClick={() => changeView(false)}>{he ? "אודות" : "About"}</button>
          <button aria-current={book ? "page" : undefined} onClick={() => changeView(true)}>{he ? "פרויקטים" : "Projects"}</button>
          {rooms.map((key,i) => (
            <a key={key} data-preview={preview === key} href={`#${key}`} aria-current={room === key ? "page" : undefined}
              onClick={() => { setMenu(false); if (room !== key) cue("click"); }}>
              {roomNames[i]}
            </a>
          ))}
          <div>{controls}</div>
        </nav>
        <div className={styles.tools}>
          <div className={styles.tuner} data-radio>
            <button ref={radioToggle} aria-label={tuning ? radioLabel + " · " + stationName(tuning, he) : radioLabel}
              title={radioLabel} aria-haspopup="dialog" aria-expanded={radioOpen} aria-controls="lab-radio"
              onClick={radioOpen ? minimizeRadio : openRadio}>
              <Radio /><bdi>{tuning ? stationName(tuning, he) : he ? "רדיו" : "Radio"}</bdi>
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
      <MusicRadio open={radioOpen} onMinimize={minimizeRadio} he={he} title={radioLabel} tuning={tuning} tune={tune} />
      <div className={styles.stage}>
        {!room && <section className={styles.intro} inert={book || transitioning}>
            <h1>{title}</h1>
            <p aria-live="polite">
              <span className={pillar !== null ? styles.mobileBio : undefined}>{bio}</span>
              {pillar !== null && <span className={styles.pillar}>
                <strong>{pillars[pillar].title}</strong><br />{pillars[pillar].description}
              </span>}
            </p>
            <div><b>{he ? "אלכס סינדלובסקי" : "Alex Sindalovsky"}</b> · <bdi>VP R&amp;D · Context Engineer</bdi></div>
            <div className={styles.actions}>
              <button className={styles.primary} ref={explore} data-explore onClick={() => changeView(true)}>
                <FlaskConical />{he ? "למעבדה" : "Explore the lab"}<ArrowRight />
              </button>
              <a href={pdf} download><Download />{he ? "הורדת קו״ח" : "Download CV"}</a>
            </div>
        </section>}
        <div className={styles.visual} dir="ltr" aria-hidden={live}
          style={evening && mode && !(live && ready) && !playing ? {
            backgroundImage: `url("/lab/night/${room ?? (book ? cartridge : "about")}${mode === "mobile" ? "" : "-wide"}.webp")`
          } : undefined}>
          {live && (
            <Scene onPreview={setPreview} onVisit={visit} evening={evening} onLamp={toggleLamp} tuning={tuning} playing={playing} slip={slip} room={room} email={contact} selection={selection} onAction={onAction} {...{ knobs, dialTurns, book, reduced, egg, transitioning, onArrive, onTravel, onReady, onFail }}
              pillar={requested ?? 0} onLatch={index => {
                if (index === (requested ?? 0) && requested !== pillar) {
                  setPillar(requested);
                  cue("click");
                }
              }} onPillar={selectPillar} activeProject={cartridge} onEmployer={onEmployer} onProject={onProject} onEject={() => changeView(false)}
              onLoad={() => onProject("workbook")} onEgg={surprise} />
          )}
          {mode === "mobile" && <span aria-hidden="true" className={styles.previous} />}
          {!live && !book && (!room || room === "notes") && (
            <button className={styles.radio} aria-label={radioLabel} aria-haspopup="dialog" onClick={openRadio} />
          )}
          {room && mode === "mobile" && !playing && (
            <TouchTargets {...{room, he, selection, onAction}} />
          )}
          {!room && mode === "mobile" && !playing && (book ? (
            <>
              {root && cartridge !== "projects" && <button className={styles.cartridge}
                aria-label={he ? "שליפת מחסנית " + root.name : "Eject " + root.name + " cartridge"}
                onClick={() => changeView(false)} />}
              {["workbook", "fuzzbox", "tapecut", "goeddy"].map((slug, i) => {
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
              {rooms.map((to, i) => <a key={to} href={`#${to}`} aria-label={roomNames[i]}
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
            location.hash = broadcast ? "archive/bikoreshet" : "archive";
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
          : !hasCartridge(project.slug) ? <ProjectStory key={activeProject} {...{he, project, projects, ejecting, onProject}} />
          : project.slug === "workbook" ? <Workbook {...{he, network, projects, onProject, ejecting}} eject={() => changeView(false)} />
          : <ProjectPanel key={activeProject} {...{he, project, projects, onProject, ejecting}} eject={() => changeView(false)} />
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
      ? [[he ? "הורדת PDF" : "Download PDF", 0, 76, 62, 35, 60]]
      : room === "contact" ? [
        [he ? "העתקת כתובת דוא״ל" : "Copy email", 0, 76, 32, 34, 33],
        [he ? "הכפתור האדום" : "Red button", 1, 79, 69, 17, 24],
        [he ? "מספר הסוכנים" : "Toggle agents", 2, 60, 64, 17, 20],
      ] : (he ? ["הנדסת הקשר", "ארכיטקטורת MCP", "סוכנים", "קינמטיקה הפוכה"] : titles)
        .map((title, i) => [title, i, 56.4 + 23.6 * (i % 2), 25.1 + 26.6 * Math.floor(i / 2), 22, 22]);
  return <>
    {room === "archive" && <span key={selection} className={styles.channel} data-broadcast={selection >= projectTapes.length} aria-hidden="true"
      style={{ backgroundImage: reels[selection].mark ? `url(/lab/reel-${reels[selection].mark}.webp)` : undefined }}>
      {selection > 0 && !reels[selection].mark && <b>{selection >= projectTapes.length && <small>BIKORESHET · CH 02</small>}{reels[selection].title}<small>{reels[selection].period} · {reels[selection].time}</small></b>}
    </span>}
    {room === "resume" && selection > 0 && <span key={selection} className={styles.feed} aria-hidden="true" />}
    {room === "contact" && <span className={styles.agents} data-team={selection === 1} aria-hidden="true" />}
    {room === "notes" && <span key={selection} className={styles.underline} aria-hidden="true" style={{
      left: (47.3 + 23.6 * (selection % 2)) + "%",
      top: (33.8 + 26.6 * Math.floor(selection / 2)) + "%",
      backgroundColor: ["#842ad3", "#f39605", "#0b9a64", "#2052ce"][selection],
    }} />}
    {targets.map(([label, index, x, y, w, h]) => (
      <button key={label} className={styles.touchTarget} aria-label={label} onClick={() => onAction(index)}
        aria-pressed={room === "notes" ? index === selection : room === "contact" && index === 2 ? selection === 1 : undefined}
        style={{ left: x + "%", top: y + "%", width: w + "%", height: h + "%" }} />
    ))}
  </>;
}
