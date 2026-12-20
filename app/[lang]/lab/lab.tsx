"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Download, FlaskConical, Menu, Volume2, VolumeX, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { playSound } from "./sound";
import { Workbook, type ProjectLink } from "./workbook";
import type { Cv } from "@/lib/cv";
import { Archive, Resume } from "./history";
import { FieldPanels } from "./field-panels";
import { rooms, type Room } from "./rooms";
import styles from "./lab.module.css";

const Scene = dynamic(() => import("./scene"), { ssr: false });

type Props = {
  font: string;
  locale: "en" | "he";
  pdf: string;
  cvData: Cv;
  contact: string;
  title: string;
  bio: string;
  pillars: { title: string; description: string }[];
  projects: ProjectLink[];
};

export function Lab({ font, locale, pdf, cvData, contact, title, bio, pillars, projects }: Props) {
  const he = locale === "he";
  const [room, setRoom] = useState<Room>();
  const [selection, setSelection] = useState(0);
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
  const [pillar, setPillar] = useState<number | null>(null);
  const [egg, setEgg] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const explore = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const onArrive = useCallback(() => setTransition(false), []);
  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setFailed(true), []);
  const live = mode === "webgl" && !failed;
  const transitioning = live && ready && transition && !reduced;
  const cv = `/${locale}/cv`;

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
      const panel = location.hash === "#workbook";
      const nextRoom = rooms.find(key => location.hash === "#" + key);
      setRoom(nextRoom);
      setCopied("");
      setSelection(0);
      const animate = !nextRoom && !stage.current?.dataset.room && !!event && !motion.matches && stage.current?.dataset.ready === "true";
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
  }, []);

  function cue(name: Parameters<typeof playSound>[1]) {
    if (sound && audio.current) playSound(audio.current, name);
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

  function changeView(next: boolean) {
    setMenu(false);
    if (!room && next === book) return;
    cue(next ? "click" : "eject");
    location.hash = next ? "workbook" : "about";
  }

  useEffect(() => {
    if (transitioning || (!book && !egg)) return;
    const timer = window.setTimeout(() => {
      if (egg) setEgg(false);
      else if (audio.current?.state === "running") playSound(audio.current, "boot");
    }, egg ? 2600 : 40);
    return () => clearTimeout(timer);
  }, [egg, book, transitioning]);

  useEffect(() => {
    if (transitioning) return;
    const focus = window.setTimeout(() => {
      if (room) document.getElementById("room-heading")?.focus({ preventScroll: true });
      else if (book) document.getElementById("workbook-heading")?.focus({ preventScroll: true });
      else if (location.hash === "#about") explore.current?.focus({ preventScroll: true });
    }, 0);
    return () => clearTimeout(focus);
  }, [room, book, transitioning]);

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (menu) {
        setMenu(false);
        menuToggle.current?.focus();
      } else if (room || book) location.hash = "about";
      else {
        setEgg(false);
        setPillar(null);
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [menu, book, room]);

  function selectPillar(index: number) {
    cue("click");
    setPillar(index === pillar ? null : index);
  }

  function surprise() {
    if (book || egg) return;
    cue("alarm");
    setEgg(true);
  }

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(""), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function onAction(index: number) {
    if (room === "contact" && index === 1) return surprise();
    cue("click");
    if (room === "contact") {
      if (index === 2) return setSelection(value => 1 - value);
      try {
        await navigator.clipboard.writeText(contact);
        setCopied(he ? "הכתובת הועתקה" : "Email copied");
      } catch {
        setCopied(he ? "אפשר להעתיק את הכתובת ידנית" : "Select the email to copy it");
      }
    } else if (room === "resume") {
      setSelection(value => value + 1);
      if (index === 0) {
        const link = document.createElement("a");
        link.href = pdf;
        link.download = "";
        link.click();
      } else window.print();
    } else setSelection(index);
  }

  const controls = (
    <>
      <button aria-label={he ? "צלילים" : "Sound"} aria-pressed={sound} onClick={toggleSound}>
        {sound ? <Volume2 /> : <VolumeX />}
      </button>
      <a href={`/${he ? "en" : "he"}/lab${room ? "#" + room : book ? "#workbook" : ""}`} dir="ltr"
        aria-label={he ? "English" : "עברית"}>EN · HE</a>
    </>
  );

  return (
    <div ref={stage} className={`${font} ${styles.lab}`} dir={he ? "rtl" : "ltr"}
      data-room={room} data-transition={transitioning} data-book={book} data-ready={live && ready} data-egg={egg}
      onPointerDown={(e) => {
        if (!nav.current?.contains(e.target as Node) && !menuToggle.current?.contains(e.target as Node)) setMenu(false);
      }}>
      <header className={styles.bar}>
        <button className={styles.brand} dir="ltr" onClick={() => changeView(false)}>
          <Image src="/AceDZN_Logo.svg" width={52} height={52} alt="" />AceDZN
        </button>
        <nav ref={nav} id="lab-nav" data-open={menu} aria-label={he ? "ניווט" : "Main"}>
          <button aria-current={!room && !book ? "page" : undefined} onClick={() => changeView(false)}>{he ? "אודות" : "About"}</button>
          <button aria-current={book ? "page" : undefined} onClick={() => changeView(true)}>{he ? "פרויקטים" : "Projects"}</button>
          {rooms.map((key,i) => (
            <a key={key} href={`#${key}`} aria-current={room === key ? "page" : undefined}
              onClick={() => { setMenu(false); if (room !== key) cue("click"); }}>
              {(he ? ["ארכיון","קורות חיים","רשימות","צרו קשר"] : ["Archive","Resume","Notes","Contact"])[i]}
            </a>
          ))}
          <div>{controls}</div>
        </nav>
        <div className={styles.tools}>
          {controls}
          <a className={styles.cv} href={cv}>
            <span>{he ? "קורות חיים" : "Plain resume"}</span>
            <span>CV <ArrowUpRight /></span>
          </a>
          <button aria-label={he ? "תפריט" : "Menu"} aria-controls="lab-nav" ref={menuToggle}
            aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
        </div>
      </header>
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
        <div className={styles.visual} dir="ltr" aria-hidden={live}>
          {live && (
            <Scene room={room} email={contact} selection={selection} onAction={onAction} {...{ book, reduced, egg, transitioning, onArrive, onReady, onFail }}
              pillar={pillar ?? 0} onPillar={selectPillar} onLoad={() => changeView(true)} onEgg={surprise} />
          )}
          {!room && mode === "mobile" && (book ? (
            <button className={styles.cartridge} aria-label={he ? "שליפת מחסנית Workbook" : "Eject Workbook cartridge"}
              onClick={() => changeView(false)} />
          ) : (
            <>
              <button className={styles.console} aria-label={he ? "פתיחת Workbook" : "Load Workbook"}
                onClick={() => changeView(true)} />
              <div className={styles.levers}>
                {pillars.map(({ title }, i) => (
                  <button key={title} aria-label={title} aria-pressed={pillar === i} data-lit={(pillar ?? 0) === i}
                    onClick={() => selectPillar(i)} />
                ))}
              </div>
              <button className={styles.alarm} aria-label={he ? "הכפתור האדום" : "Red button"}
                onClick={surprise} />
            </>
          ))}
        </div>
        {room === "archive" && <Archive {...{he, selection, onAction}} />}
        {room === "resume" && <Resume cv={cvData} {...{he, selection, onAction}} />}
        {(room === "notes" || room === "contact") && (
          <FieldPanels key={room} {...{room, selection, onAction, he, copied, egg}} email={contact} />
        )}
        {((book && !transitioning) || ejecting) && (
          <Workbook he={he} projects={projects} ejecting={ejecting} eject={() => changeView(false)} />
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
        {egg && !room && <div role="status" className={styles.incident}>
          {he ? "אופס. שחזרתי את הגרסה הקודמת." : "Oops. Rolled back to the last good build."}
        </div>}
      </div>
    </div>
  );
}
