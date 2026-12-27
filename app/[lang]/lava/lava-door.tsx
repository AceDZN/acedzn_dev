"use client";

import dynamic from "next/dynamic";
import { Loading } from "./loading-screen";
import s from "./lava.module.css";

// The engine, three.js included, is fetched only once this page is open.
const LavaGame = dynamic(() => import("./lava-game"), { ssr: false, loading: () => <Loading part={0} /> });

export function LavaDoor({ he }: { he: boolean }) {
  return <main className={s.door} dir={he ? "rtl" : "ltr"}>
    <LavaGame he={he} />
  </main>;
}
