"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Loading } from "./loading-screen";
import s from "./lava.module.css";

// The engine, three.js included, is fetched only once this page is open.
const LavaGame = dynamic(() => import("./lava-game"), { ssr: false });

export function LavaDoor({ he, title, about }: { he: boolean; title: string; about: string }) {
  // It lives out here so that it carries on unbroken from the first paint until
  // the game has faded in on top of it.
  const [part, setPart] = useState(0), [gone, setGone] = useState(false), ready = part >= 1;
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => setGone(true), 1200);
    return () => window.clearTimeout(timer);
  }, [ready]);
  return <main className={s.door} dir={he ? "rtl" : "ltr"}>
    {/* The game itself arrives later, so the page says what it is from the start. */}
    <div className={s.hidden}><h1>{title}</h1><p>{about}</p></div>
    {!gone && <Loading he={he} part={part} />}
    <LavaGame he={he} part={part} setPart={setPart} />
  </main>;
}
