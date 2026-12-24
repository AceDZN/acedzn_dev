import type { Beat, Species, Type } from "./battle";
import type { Cue, Studio } from "./sound";

const attack: Record<Type, Cue> = {
  Fire: "blast", Flying: "sweep", Dragon: "growl", Ground: "boom",
  Rock: "rattle", Poison: "crunch", Dark: "roar", Normal: "impact",
};
const voices: Record<Species, [Cue, number]> = {
  umbreon: ["growl", 1.55], charizard: ["roar", 1.12],
  garchomp: ["growl", .89], rayquaza: ["roar", .68],
};

export function cry(cue: Studio["cue"], id: Species, faint = false) {
  const [name, speed] = voices[id];
  cue(name, .95, speed * (faint ? .7 : 1));
}

export function battleSound(cue: Studio["cue"], action: NonNullable<Beat["effect"]>, id: Species) {
  switch (action.kind) {
    case "attack": return cue(attack[action.type ?? "Normal"], .95, 1.3);
    case "status": return cue("static", .85, 1.8);
    case "hit": {
      const power = action.power ?? 1;
      if (!power) return cue("error");
      return power > 1 ? cue("boom") : cue("thud", power < 1 ? .6 : 1, power < 1 ? 1.3 : 1);
    }
    case "stat": return cue(action.up ? "rise" : "drop", .8, 1.6);
    case "heal": return cue("sparkle");
    case "faint": return cry(cue, id, true);
    case "send": {
      cue("sweep", .8, 1.6);
      const timer = setTimeout(() => cry(cue, id), 620);
      return () => clearTimeout(timer);
    }
    case "throw": return cue("sweep", .88, 1.45);
    case "recall": return cue("drop");
    case "shake": return cue("clank", 1, .78);
    case "break": return cue("pop");
    case "caught": return cue("sparkle");
  }
}
