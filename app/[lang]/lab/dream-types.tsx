import s from "./dream.module.css";

const elements = {
  Dark: ["אופל", "#554874", "M13 2a10 10 0 1 0 9 14A9 9 0 0 1 13 2Z"],
  Fire: ["אש", "#e94727", "M12 1c3 8-6 7-5 13-2-1-2-3-2-4C0 18 8 23 11 22c-3-4 1-6 2-9 3 4 4 6 1 9 9-2 9-11 3-15l-1 4c0-5-2-8-4-10Z"],
  Flying: ["מעופף", "#4779d7", "M2 20Q4 6 22 4l-3 5-9 3 7-1-3 4-7 1 5 1-3 3Z"],
  Dragon: ["דרקון", "#603de4", "M2 17 9 8 7 3l6 3 7-4-3 7 5 6-3 4-5-2-2-4-3 2 4 1-6 6 1-6Zm12-7 2 3 1-2Z"],
  Ground: ["אדמה", "#ae612b", "M1 19 9 5h5l-8 14Zm8 0 7-12 7 12Z"],
};

const typing = {
  umbreon: ["Dark"], charizard: ["Fire", "Flying"],
  garchomp: ["Dragon", "Ground"], rayquaza: ["Dragon", "Flying"],
} as const;

export function Types({ id, he }: { id: keyof typeof typing; he: boolean }) {
  return <span className={s.types}>{typing[id].map(type => {
    const [local, color, path] = elements[type];
    const label = he ? local : type;
    return <svg key={type} viewBox="0 0 32 32" role="img" aria-label={label}>
      <title>{label}</title>
      <circle cx="16" cy="16" r="15" fill={color} stroke="#ffffff70"/>
      <path transform="translate(4 4)" fill="white" fillRule="evenodd" d={path}/>
    </svg>;
  })}</span>;
}
