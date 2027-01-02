"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import s from "./mamad.module.css";

// The engine, three.js included, is fetched only once this page is open.
const MamadGame = dynamic(() => import("./mamad-game"), { ssr: false });

const copy = {
  en: { lines: ["Red", "Alert"], loading: "Loading", tip: "Sealing the door…" },
  he: { lines: ["צבע", "אדום"], loading: "טוען", tip: "סוגרים את הדלת…" },
};

export function MamadDoor({ he, title, about }: { he: boolean; title: string; about: string }) {
  const t = he ? copy.he : copy.en;
  const [part, setPart] = useState(0), [gone, setGone] = useState(false), ready = part >= 1;
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => setGone(true), 900);
    return () => window.clearTimeout(timer);
  }, [ready]);
  return <main className={s.door} dir={he ? "rtl" : "ltr"}>
    {/* The game itself arrives later, so the page says what it is from the start. */}
    <div className={s.hidden}><h1>{title}</h1><p>{about}</p></div>
    {!gone && <div className={s.loading} data-done={ready} role="progressbar" aria-label={t.loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}>
      <p className={s.title} aria-hidden="true"><b>{t.lines[0]}</b><b>{t.lines[1]}</b></p>
      <div className={s.bar} aria-hidden="true"><i style={{ transform: `scaleX(${part})` }} /></div>
      <p className={s.tip} aria-hidden="true">{t.tip}</p>
    </div>}
    <MamadGame he={he} part={part} setPart={setPart} />
  </main>;
}
