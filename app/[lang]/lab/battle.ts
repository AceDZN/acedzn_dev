// A turn-based battle with the rules of the handheld games: base stats and
// levels, speed order, STAB, critical hits, stages, status and shake checks.
// Pure state in, list of beats out. The screen only plays the beats.
export type Type = "Dark" | "Fire" | "Flying" | "Dragon" | "Ground" | "Normal" | "Rock" | "Poison";
export type Species = "umbreon" | "charizard" | "garchomp" | "rayquaza";
export type Status = "burn" | "toxic";
type Stat = "atk" | "def" | "spa" | "spd" | "spe";
export type Side = "ally" | "foe";

const chart: Partial<Record<Type, Partial<Record<Type, number>>>> = {
  Dark: { Dark: .5 },
  Fire: { Fire: .5, Dragon: .5, Rock: .5 },
  Flying: { Rock: .5 },
  Dragon: { Dragon: 2 },
  Ground: { Fire: 2, Flying: 0, Poison: 2, Rock: 2 },
  Normal: { Rock: .5 },
  Rock: { Fire: 2, Flying: 2, Ground: .5 },
};
export const effectiveness = (attack: Type, defender: Species) =>
  dex[defender].types.reduce((product, type) => product * (chart[attack]?.[type] ?? 1), 1);

export type MoveId = "foulPlay" | "snarl" | "toxic" | "moonlight" | "flamethrower" | "airSlash" | "dragonPulse" | "willOWisp"
  | "dragonClaw" | "stoneEdge" | "earthquake" | "swordsDance" | "dragonAscent" | "extremeSpeed" | "dragonDance" | "hyperBeam";
type Move = {
  name: string; he: string; type: Type; kind: "physical" | "special" | "status"; power: number; accuracy: number; pp: number;
  priority?: number; crit?: number; flinch?: number; heal?: number; recharge?: boolean;
  inflict?: [Status, number]; self?: [Stat, number][]; foe?: [Stat, number][];
};
export const moves: Record<MoveId, Move> = {
  foulPlay: { name: "Foul Play", he: "משחק מלוכלך", type: "Dark", kind: "physical", power: 95, accuracy: 100, pp: 15 },
  snarl: { name: "Snarl", he: "נהמה", type: "Dark", kind: "special", power: 55, accuracy: 95, pp: 15, foe: [["spa", -1]] },
  toxic: { name: "Toxic", he: "רעל", type: "Poison", kind: "status", power: 0, accuracy: 90, pp: 10, inflict: ["toxic", 1] },
  moonlight: { name: "Moonlight", he: "אור ירח", type: "Normal", kind: "status", power: 0, accuracy: 0, pp: 5, heal: .5 },
  flamethrower: { name: "Flamethrower", he: "להביור", type: "Fire", kind: "special", power: 90, accuracy: 100, pp: 15, inflict: ["burn", .1] },
  airSlash: { name: "Air Slash", he: "להב אוויר", type: "Flying", kind: "special", power: 75, accuracy: 95, pp: 15, flinch: .3 },
  dragonPulse: { name: "Dragon Pulse", he: "פעימת דרקון", type: "Dragon", kind: "special", power: 85, accuracy: 100, pp: 10 },
  willOWisp: { name: "Will-O-Wisp", he: "אש תעתועים", type: "Fire", kind: "status", power: 0, accuracy: 85, pp: 15, inflict: ["burn", 1] },
  dragonClaw: { name: "Dragon Claw", he: "טופר דרקון", type: "Dragon", kind: "physical", power: 80, accuracy: 100, pp: 15 },
  stoneEdge: { name: "Stone Edge", he: "להב אבן", type: "Rock", kind: "physical", power: 100, accuracy: 80, pp: 5, crit: 1 / 8 },
  earthquake: { name: "Earthquake", he: "רעידת אדמה", type: "Ground", kind: "physical", power: 100, accuracy: 100, pp: 10 },
  swordsDance: { name: "Swords Dance", he: "ריקוד החרבות", type: "Normal", kind: "status", power: 0, accuracy: 0, pp: 20, self: [["atk", 2]] },
  dragonAscent: { name: "Dragon Ascent", he: "זינוק דרקון", type: "Flying", kind: "physical", power: 120, accuracy: 100, pp: 5, self: [["def", -1], ["spd", -1]] },
  extremeSpeed: { name: "Extreme Speed", he: "מהירות קיצונית", type: "Normal", kind: "physical", power: 80, accuracy: 100, pp: 5, priority: 2 },
  dragonDance: { name: "Dragon Dance", he: "ריקוד הדרקון", type: "Dragon", kind: "status", power: 0, accuracy: 0, pp: 20, self: [["atk", 1], ["spe", 1]] },
  hyperBeam: { name: "Hyper Beam", he: "קרן הרס", type: "Normal", kind: "special", power: 150, accuracy: 90, pp: 5, recharge: true },
};

export const dex: Record<Species, {
  name: string; he: string; types: Type[]; color: string; level: number; base: [number, number, number, number, number, number]; moves: MoveId[];
}> = {
  umbreon: { name: "Umbreon", he: "אמבריאון", types: ["Dark"], color: "#56efff", level: 65, base: [95, 65, 110, 60, 130, 65],
    moves: ["foulPlay", "toxic", "snarl", "moonlight"] },
  charizard: { name: "Charizard", he: "צ׳ריזארד", types: ["Fire", "Flying"], color: "#ff975d", level: 65, base: [78, 84, 78, 109, 85, 100],
    moves: ["flamethrower", "dragonPulse", "airSlash", "willOWisp"] },
  garchomp: { name: "Garchomp", he: "גארצ׳ומפ", types: ["Dragon", "Ground"], color: "#ffc951", level: 65, base: [108, 130, 95, 80, 85, 102],
    moves: ["dragonClaw", "stoneEdge", "earthquake", "swordsDance"] },
  rayquaza: { name: "Rayquaza", he: "רייקוואזה", types: ["Dragon", "Flying"], color: "#ff7295", level: 70, base: [105, 150, 90, 150, 90, 95],
    moves: ["dragonAscent", "extremeSpeed", "dragonDance", "hyperBeam"] },
};
export const partners = ["umbreon", "charizard", "garchomp"] as const;

export type Mon = {
  id: Species; hp: number; max: number; stats: Record<Stat, number>; stages: Record<Stat, number>;
  status?: Status; poison: number; pp: number[]; recharge: boolean;
};
export type Item = "potion" | "heal" | "revive" | "ball" | "master";
export type Battle = {
  party: Mon[]; active: number; foe: Mon; bag: Record<Item, number>; turn: number;
  phase: "choose" | "replace" | "won" | "caught" | "lost" | "fled";
  /** The last ball thrown, so the scene can draw the right one. */
  thrown?: "ball" | "master";
};
export type Action = { type: "move"; index: number } | { type: "switch"; index: number }
  | { type: "item"; item: Item; index: number } | { type: "run" };

// Every beat carries the state to show once it has played.
export type Beat = {
  text?: Line;
  effect?: { kind: "attack" | "hit" | "status" | "stat" | "heal" | "faint" | "recall" | "send" | "throw" | "shake" | "break" | "caught"; side: Side; type?: Type; move?: MoveId; power?: number; up?: boolean };
  view: Battle;
};
export type Line = { key: LineKey; who?: Species; wild?: boolean; move?: MoveId; stat?: Stat; amount?: number; item?: Item };
export type LineKey = "appeared" | "choose" | "go" | "back" | "used" | "missed" | "critical" | "super" | "weak" | "immune" | "burned" | "poisoned"
  | "hurtBurn" | "hurtPoison" | "failed" | "healed" | "full" | "flinched" | "recharge" | "rose" | "sharply" | "fell" | "fainted" | "item" | "cured"
  | "revived" | "threw" | "threwMaster" | "broke0" | "broke1" | "broke2" | "broke3" | "caught" | "won" | "lost" | "fled" | "noPP";

const bulk = 1.7;
function mon(id: Species): Mon {
  const { base, level, moves: set } = dex[id];
  const value = (b: number) => Math.floor((2 * b + 31) * level / 100) + 5;
  // The legendary holds out longer than a level gap alone would allow.
  const max = Math.floor((Math.floor((2 * base[0] + 31) * level / 100) + level + 10) * (id === "rayquaza" ? bulk : 1));
  return {
    id, hp: max, max, poison: 0, recharge: false, pp: set.map(move => moves[move].pp),
    stats: { atk: value(base[1]), def: value(base[2]), spa: value(base[3]), spd: value(base[4]), spe: value(base[5]) },
    stages: fresh(),
  };
}
const fresh = () => ({ atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
const copy = (b: Battle): Battle => ({
  ...b, bag: { ...b.bag }, party: b.party.map(clone), foe: clone(b.foe),
});
const clone = (m: Mon): Mon => ({ ...m, stats: m.stats, stages: { ...m.stages }, pp: [...m.pp] });
const staged = (n: number) => n >= 0 ? (2 + n) / 2 : 2 / (2 - n);
const speed = (m: Mon) => m.stats.spe * staged(m.stages.spe);

export function begin(lead: number, master = false): Battle {
  return {
    party: partners.map(mon), active: lead, foe: mon("rayquaza"), turn: 1, phase: "choose",
    bag: { potion: 2, heal: 1, revive: 1, ball: 5, master: Number(master) },
  };
}

export function damage(user: Mon, target: Mon, id: MoveId, { critical = false, roll = 1 } = {}) {
  const move = moves[id];
  if (!move.power) return 0;
  const physical = move.kind === "physical";
  // Foul Play swings with the target's own strength.
  const source = id === "foulPlay" ? target : user;
  const up = source.stages[physical ? "atk" : "spa"], guard = target.stages[physical ? "def" : "spd"];
  const attack = source.stats[physical ? "atk" : "spa"] * staged(critical ? Math.max(0, up) : up);
  const defense = target.stats[physical ? "def" : "spd"] * staged(critical ? Math.min(0, guard) : guard);
  let total = Math.floor(Math.floor((2 * dex[user.id].level / 5 + 2) * move.power * attack / defense / 50) + 2);
  total *= (critical ? 1.5 : 1) * roll * (dex[user.id].types.includes(move.type) ? 1.5 : 1) * effectiveness(move.type, target.id);
  if (physical && user.status === "burn") total *= .5;
  const multiplier = effectiveness(move.type, target.id);
  return multiplier ? Math.max(1, Math.floor(total)) : 0;
}

export function catchChance(foe: Mon) {
  const rate = (3 * foe.max - 2 * foe.hp) / (3 * foe.max) * 45 * 2 * (foe.status ? 1.5 : 1);
  return Math.min(1, (rate / 255) ** .1875);
}

export function opening(battle: Battle): Beat[] {
  const { id } = battle.party[battle.active];
  return [
    { text: { key: "choose", who: id }, effect: { kind: "send", side: "ally" }, view: battle },
  ];
}

export function play(battle: Battle, action: Action, random: () => number = Math.random): { battle: Battle; beats: Beat[] } {
  const b = copy(battle);
  const beats: Beat[] = [];
  const say = (text?: Line, effect?: Beat["effect"]) => { beats.push({ text, effect, view: copy(b) }); };
  const ally = () => b.party[b.active];
  const get = (side: Side) => side === "ally" ? ally() : b.foe;
  const line = (key: LineKey, side: Side, more: Partial<Line> = {}): Line => ({ key, who: get(side).id, wild: side === "foe", ...more });
  const other = (side: Side): Side => side === "ally" ? "foe" : "ally";
  const flinched = new Set<Side>();

  function send(index: number) {
    b.active = index;
    const next = ally();
    next.stages = fresh();
    next.recharge = false;
    if (next.status === "toxic") next.poison = 1;
    say(line("go", "ally"), { kind: "send", side: "ally" });
  }

  function shift(side: Side, changes: [Stat, number][]) {
    for (const [stat, amount] of changes) {
      const target = get(side);
      const next = Math.max(-6, Math.min(6, target.stages[stat] + amount));
      if (next === target.stages[stat]) { say(line("failed", side)); continue; }
      target.stages[stat] = next;
      say(line(amount > 1 ? "sharply" : amount > 0 ? "rose" : "fell", side, { stat }), { kind: "stat", side, up: amount > 0 });
    }
  }

  function faint(side: Side) {
    const target = get(side);
    if (target.hp > 0) return false;
    target.status = undefined;
    say(line("fainted", side), { kind: "faint", side });
    return true;
  }

  function attack(side: Side, id: MoveId, slot: number) {
    const user = get(side), foeSide = other(side), target = get(foeSide), move = moves[id];
    if (user.hp <= 0 || target.hp <= 0) return;
    if (flinched.has(side)) return say(line("flinched", side));
    if (user.recharge) {
      user.recharge = false;
      return say(line("recharge", side));
    }
    user.pp[slot] = Math.max(0, user.pp[slot] - 1);
    say(line("used", side, { move: id }));
    if (move.accuracy && random() * 100 >= move.accuracy) return say(line("missed", side));
    if (move.power) {
      const multiplier = effectiveness(move.type, target.id);
      if (!multiplier) return say(line("immune", foeSide));
      const critical = random() < (move.crit ?? 1 / 24);
      const hit = damage(user, target, id, { critical, roll: .85 + .15 * random() });
      beats.push({ effect: { kind: "attack", side, type: move.type, move: id }, view: copy(b) });
      target.hp = Math.max(0, target.hp - hit);
      say(undefined, { kind: "hit", side: foeSide, type: move.type, power: critical ? 3 : multiplier });
      if (critical) say(line("critical", foeSide));
      if (multiplier !== 1) say(line(multiplier > 1 ? "super" : "weak", foeSide));
      if (move.recharge) user.recharge = true;
      if (faint(foeSide)) {
        if (move.self) shift(side, move.self);
        return;
      }
      if (move.flinch && random() < move.flinch) flinched.add(foeSide);
    } else {
      beats.push({ effect: { kind: "status", side, type: move.type, move: id }, view: copy(b) });
    }
    if (move.heal) {
      if (user.hp === user.max) return say(line("full", side));
      user.hp = Math.min(user.max, user.hp + Math.floor(user.max * move.heal));
      say(line("healed", side), { kind: "heal", side });
    }
    if (move.inflict && (move.inflict[1] === 1 || random() < move.inflict[1])) {
      const [status] = move.inflict;
      const immune = status === "burn" && dex[target.id].types.includes("Fire");
      if (target.status || immune) {
        if (!move.power) say(line("failed", side));
      } else {
        target.status = status;
        target.poison = status === "toxic" ? 1 : 0;
        say(line(status === "burn" ? "burned" : "poisoned", foeSide), { kind: "status", side: foeSide, type: status === "burn" ? "Fire" : "Poison" });
      }
    }
    if (move.self) shift(side, move.self);
    if (move.foe) shift(foeSide, move.foe);
  }

  function respond(): MoveId {
    const set = dex.rayquaza.moves, target = ally();
    const usable = set.filter((id, i) => b.foe.pp[i] > 0 && moves[id].power);
    const lethal = (id: MoveId) => damage(b.foe, target, id, { roll: .85 }) >= target.hp;
    // Finish with priority before the slower, heavier options.
    if (usable.includes("extremeSpeed") && lethal("extremeSpeed")) return "extremeSpeed";
    const finishing = usable.find(lethal);
    if (finishing) return finishing;
    if (b.foe.hp > b.foe.max * .45 && b.foe.stages.atk < 2 && random() < .28) return "dragonDance";
    const score = (id: MoveId) => damage(b.foe, target, id) * moves[id].accuracy * (moves[id].recharge ? .58 : 1);
    const ranked = [...usable].sort((a, c) => score(c) - score(a));
    return ranked[random() < .62 ? 0 : Math.floor(random() * ranked.length)] ?? "dragonDance";
  }

  if (action.type === "run") {
    b.phase = "fled";
    say({ key: "fled" });
    return { battle: b, beats };
  }
  if (b.phase === "replace") {
    if (action.type !== "switch" || !b.party[action.index]?.hp) return { battle, beats };
    b.phase = "choose";
    send(action.index);
    return { battle: b, beats };
  }
  if (b.phase !== "choose") return { battle, beats };

  const reply = respond();
  const replySlot = dex.rayquaza.moves.indexOf(reply);
  if (action.type === "move") {
    const id = dex[ally().id].moves[action.index];
    if (!ally().recharge && !ally().pp[action.index]) {
      say(line("noPP", "ally"));
      return { battle, beats };
    }
    const mine = moves[id].priority ?? 0, theirs = b.foe.recharge ? 0 : moves[reply].priority ?? 0;
    const gap = speed(ally()) - speed(b.foe);
    const first = mine !== theirs ? mine > theirs : gap ? gap > 0 : random() < .5;
    const order: Side[] = first ? ["ally", "foe"] : ["foe", "ally"];
    for (const side of order) attack(side, side === "ally" ? id : reply, side === "ally" ? action.index : replySlot);
  } else {
    if (action.type === "switch") {
      if (action.index === b.active || !b.party[action.index]?.hp) return { battle, beats };
      say(line("back", "ally"), { kind: "recall", side: "ally" });
      send(action.index);
    } else {
      const target = b.party[action.index];
      const { item } = action;
      const useless = !b.bag[item]
        || (item === "potion" && (!target.hp || target.hp === target.max)) || (item === "heal" && !target.status)
        || (item === "revive" && target.hp > 0);
      if (useless) {
        say({ key: "failed" });
        return { battle, beats };
      }
      b.bag[item]--;
      if (item === "ball" || item === "master") {
        b.thrown = item;
        say({ key: item === "master" ? "threwMaster" : "threw" }, { kind: "throw", side: "foe" });
        const chance = item === "master" ? 1 : catchChance(b.foe);
        let shakes = 0;
        while (shakes < 4 && random() < chance) shakes++;
        for (let i = 0; i < Math.min(3, shakes); i++) say(undefined, { kind: "shake", side: "foe" });
        if (shakes === 4) {
          b.phase = "caught";
          say({ key: "caught", who: "rayquaza" }, { kind: "caught", side: "foe" });
          return { battle: b, beats };
        }
        say({ key: (["broke0", "broke1", "broke2", "broke3"] as const)[shakes], who: "rayquaza" }, { kind: "break", side: "foe" });
      } else {
        say({ key: "item", item });
        if (item === "potion") target.hp = Math.min(target.max, target.hp + 120);
        if (item === "heal") target.status = undefined;
        if (item === "revive") target.hp = Math.floor(target.max / 2);
        const key = item === "potion" ? "healed" : item === "heal" ? "cured" : "revived";
        say({ key, who: target.id }, action.index === b.active ? { kind: "heal", side: "ally" } : undefined);
      }
    }
    attack("foe", reply, replySlot);
  }

  for (const side of ["ally", "foe"] as Side[]) {
    const target = get(side);
    if (!target.status || target.hp <= 0 || !ally().hp && side === "ally") continue;
    if (!b.foe.hp) break;
    const burn = target.status === "burn";
    target.hp = Math.max(0, target.hp - Math.max(1, Math.floor(target.max * (burn ? 1 : target.poison) / 16)));
    if (!burn) target.poison = Math.min(15, target.poison + 1);
    say(line(burn ? "hurtBurn" : "hurtPoison", side), { kind: "hit", side, type: burn ? "Fire" : "Poison", power: 0 });
    faint(side);
  }
  b.turn++;
  if (!b.foe.hp) {
    b.phase = "won";
    say({ key: "won" });
  } else if (!ally().hp) {
    b.phase = b.party.some(m => m.hp) ? "replace" : "lost";
    if (b.phase === "lost") say({ key: "lost" });
  }
  return { battle: b, beats };
}
