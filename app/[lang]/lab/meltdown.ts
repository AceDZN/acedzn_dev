// The red button on the About desk. One shared clock drives the film
// overlay, the lights, the camera and Alex, so every beat lands together.
export type MeltdownPhase = "idle" | "armed" | "defuse" | "boom" | "saved" | "rewind";

export const fuse = 25;
export const penalty = 8;
export const armedFor = 3.1;
export const rewindFor = 1.5;

export class Meltdown {
  phase: MeltdownPhase = "idle";
  left = fuse;
  jolt = 0;
  // Set by a successful defusal. Alex keeps the sunglasses on.
  hero = false;
  private since = 0;
  go(phase: MeltdownPhase) {
    this.phase = phase;
    this.since = performance.now();
    if (phase === "armed" || phase === "rewind") this.left = fuse;
    if (phase === "saved") this.hero = true;
  }
  burn(seconds: number) { this.left = Math.max(0, this.left - seconds); }
  slip() {
    this.burn(penalty);
    this.jolt = performance.now();
  }
  get t() { return (performance.now() - this.since) / 1000; }
}

export const colors = {
  red: { hex: "#f23b32", he: "האדום" },
  blue: { hex: "#3b84ff", he: "הכחול" },
  yellow: { hex: "#ffd02e", he: "הצהוב" },
  green: { hex: "#2fce72", he: "הירוק" },
  white: { hex: "#f3efe6", he: "הלבן" },
  violet: { hex: "#a964ff", he: "הסגול" },
} as const;
export type WireColor = keyof typeof colors;

const labels = {
  PROD: ["Cut whatever the users are screaming about!", "תחתכו את זה שהמשתמשים צורחים עליו!"],
  DNS: ["It is ALWAYS the same three letters!", "זה תמיד אותן שלוש אותיות!"],
  FRIDAY: ["Who deploys on THAT day?! Cut it!", "מי מעלה גרסה ביום הזה?! תחתכו!"],
  CACHE: ["Did anyone clear the... YES. That one!", "מישהו ניקה את ה... כן! את זה!"],
  STAGING: ["Nobody checks that environment anyway!", "ממילא אף אחד לא בודק את הסביבה הזאת!"],
  MAIN: ["The branch nobody may push to!", "הענף שאסור לדחוף אליו!"],
} as const;
type Label = keyof typeof labels;
export type Wire = { color: WireColor; label: Label };
export type Clue = { target: number; en: string; he: string; bait?: { en: string; he: string } };

function shuffled<T>(items: readonly T[], random: () => number) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Three cuts on a five-wire loom. Each clue has exactly one answer among
// the wires, and the last one always arrives with a change of heart.
export function rig(random = Math.random) {
  const tags = shuffled(Object.keys(labels) as Label[], random);
  const wires: Wire[] = shuffled(Object.keys(colors) as WireColor[], random).slice(0, 5)
    .map((color, i) => ({ color, label: tags[i] }));
  const [first, second, third, spare] = shuffled([0, 1, 2, 3, 4], random);
  const right = first < 4;
  const neighbour = wires[right ? first + 1 : first - 1].color;
  const clues: Clue[] = [
    right
      ? { target: first, en: `Just LEFT of the ${neighbour} one!`, he: `זה שמשמאל לחוט ${colors[neighbour].he}!` }
      : { target: first, en: `Just RIGHT of the ${neighbour} one!`, he: `זה שמימין לחוט ${colors[neighbour].he}!` },
    { target: second, en: labels[wires[second].label][0], he: labels[wires[second].label][1] },
    {
      target: third, en: `NO WAIT! The ${wires[third].color} one!`, he: `לא, רגע! את ${colors[wires[third].color].he}!`,
      bait: { en: `The ${wires[spare].color} one! Cut the ${wires[spare].color} one!`, he: `את ${colors[wires[spare].color].he}! תחתכו את ${colors[wires[spare].color].he}!` },
    },
  ];
  return { wires, clues };
}
