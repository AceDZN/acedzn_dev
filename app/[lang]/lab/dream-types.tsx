import { dex, type Species, type Type } from "./battle";
import { typeNames } from "./battle-copy";
import s from "./dream.module.css";

export function TypeBadge({ type, he }: { type: Type; he: boolean }) {
  const [local, color] = typeNames[type];
  return <span className={s.type} style={{ background: color }}>{he ? local : type}</span>;
}

export function Types({ id, he }: { id: Species; he: boolean }) {
  return <span className={s.types}>{dex[id].types.map(type => <TypeBadge key={type} {...{ type, he }} />)}</span>;
}
