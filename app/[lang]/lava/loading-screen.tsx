import s from "./lava.module.css";

export function Loading({ part }: { part: number }) {
  return <div className={s.loading} role="progressbar" aria-label="Loading" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}>
    <i style={{ transform: `scaleX(${.04 + part * .96})` }} />
  </div>;
}
