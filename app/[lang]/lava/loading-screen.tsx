import { preload } from "react-dom";
import s from "./lava.module.css";

const copy = {
  en: { lines: ["The Floor", "Is Lava"], loading: "Loading", keys: "Space to jump. Hold it to glide.", touch: "The right button jumps. Hold it to glide." },
  he: { lines: ["הרצפה", "היא לבה"], loading: "טוען", keys: "רווח כדי לקפוץ. החזיקו כדי לדאות.", touch: "הכפתור הימני קופץ. החזיקו אותו כדי לדאות." },
};
const crust = "/lab/lava/crust.webp", surf = "/lab/lava/surf.webp";
/** The lab calls this while he runs for the door, so the pictures are here first. */
export const loadLavaPictures = () => [crust, surf].forEach(src => preload(src, { as: "image", fetchPriority: "high" }));

// The lava rises as the game loads, and he rides it. Building the game keeps the
// page busy, so everything that moves here is a transform or an opacity.
export function Loading({ he, part }: { he: boolean; part: number }) {
  const t = he ? copy.he : copy.en;
  loadLavaPictures();
  return <div className={s.loading} role="progressbar" aria-label={t.loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}>
    <p className={s.title} aria-hidden="true"><b>{t.lines[0]}</b><b>{t.lines[1]}</b></p>
    <div className={s.rise} style={{ transform: `translateY(${(1 - part) * 24}%)` }} aria-hidden="true">
      <div className={s.heat} />
      <div className={s.far} />
      <div className={s.ride} style={{ transform: `translateX(${(he ? -1 : 1) * (part - .5) * 22}vw)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={surf} alt="" width={960} height={613} />
      </div>
      <div className={s.near} />
      <div className={s.embers}>{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
    </div>
    <p className={s.tip} aria-hidden="true"><span>{t.keys}</span><span>{t.touch}</span></p>
  </div>;
}
